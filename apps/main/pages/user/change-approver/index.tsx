import {
  SetStateAction,
  useEffect,
  useState,
  useContext,
  useCallback,
} from 'react';
import { Box, Card, CardContent, Grid, Stack, Typography } from '@mui/material';
import { Table, TextField } from '@mmhe/client';
import {
  StatusIndicator,
  IndicatorStatusType,
} from '@mmhe/client/components/Indicator';
import Button from '@mmhe/client/components/Button';
import IconButton from '@mmhe/client/components/IconButtons';
import SelectStaffModal from './SelectStaffModal';
import ssrModule from '@modules/ssr';
import { FontAwesomeIcon } from '@fortawesome/react-fontawesome';
import {
  faCancel,
  faPlus,
  faRefresh,
  faTrash,
  faUserPen,
} from '@fortawesome/free-solid-svg-icons';
import { AddStaff } from '@api/admin/staffs';
import snackbar from '@modules/snackbar';
import { constants } from '@mmhe/core';
import { useClientTable } from '@components/CustomTable/utils';
import { downloadCsv } from '@mmhe/client/components/Table/csv';
import { UserContext } from '@contexts/user/context';
import router from 'next/router';
import SvgDeleteIcon from '../../assets/actionIcons/delete.svg';
import axios from 'axios';
import {
  getApproverItem,
  GetApproversItem,
  getApprovers,
  createItem,
} from '@api/user/change-approver';
import { GetServerSideProps } from 'next';
// import EmployeeLookup, {
//   EmployeeValue,
// } from '@mmhe/client/components/EmployeeLookup';
import EmployeeLookup, {
  EmployeeValue,
} from '@components/CustomEmployeeLookup';
import { SortModel, Condition } from '@mmhe/client/components/Table/types';
import Dialog from '@mui/material/Dialog';
import DialogActions from '@mui/material/DialogActions';
import DialogContent from '@mui/material/DialogContent';
import DialogContentText from '@mui/material/DialogContentText';
import DialogTitle from '@mui/material/DialogTitle';
import ChangeApproverCancelModal from '@components/ChangeApproverCancelModal';

export const getServerSideProps: GetServerSideProps =
  ssrModule.getServerSideProps(async (context, user) => {
    return {
      props: {
        user,
      },
    };
  });

const TABLE_MIN_HEIGHT = 350;
const ROW_HEIGHT = 30;

export default function ChangeApproverRequest() {
  const [customApproveOpen, setCustomApproveOpen] = useState(false);
  const [approvers, setApprovers] = useState('');
  const [tableData, setTableData] = useState<any[]>([]);
  const { user } = useContext(UserContext);
  const [items, setItems] = useState<any[]>([]);
  const [keyword, setKeyword] = useState('');
  const [totalCount, setTotalCount] = useState<number>(0);
  const [loading, setLoading] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [currentApprovers, setCurrentApprovers] = useState<any>([]);
  const [newApprovers, setNewApprovers] = useState<any>([]);
  const [modalOpen, setModalOpen] = useState(false);
  const [activeApproverIndex, setActiveApproverIndex] = useState<number | null>(
    null
  );
  const [confirmRemoveIndex, setConfirmRemoveIndex] = useState<number | null>(
    null
  );
  const [openRemoveConfirmDialog, setOpenRemoveConfirmDialog] = useState(false);
  const [confirmModalOpen, setConfirmModalOpen] = useState(false);
  const [newApproverSelections, setNewApproverSelections] = useState<
    EmployeeValue[]
  >([]);

  const [condition, setCondition] = useState<Condition>({
    paginationModel: { page: 1, pageSize: 10 },
    filters: [],
    sortModel: {
      sortBy: 'ReferenceNo',
      orderBy: 'desc' as any,
    } as SortModel, // Initialize as an empty array of SortModel type
  });

  // At the top with other state declarations
  const [approversToSubmit, setApproversToSubmit] = useState<
    Array<{
      employeeId: number;
    }>
  >([]);

  const fetchCurrentApprovers = useCallback(async () => {
    try {
      const response = await getApprovers();
      if (response.status === 'success' && response.data) {
        setCurrentApprovers(response.data);
        setNewApprovers(
          new Array(response.data.length).fill({
            name: '',
            employeeId: '',
            department: '',
          })
        );
      }
    } catch (error: any) {
      console.error('Error fetching approvers:', error);
      let errorMessage = 'Unexpected Error';
      if (axios.isAxiosError(error) && error.response) {
        errorMessage = error.response.data.message || errorMessage;
      }
      snackbar.open({ message: errorMessage, variant: 'error' });
    }
  }, []);

  const handleSelectStaff = useCallback(
    (staff: AddStaff) => {
      if (activeApproverIndex !== null) {
        setNewApprovers((prev: any) => {
          const updated = [...prev];
          updated[activeApproverIndex] = {
            name: staff.Name,
            employeeId: staff.EmployeeId,
          };
          return updated;
        });

        setApproversToSubmit(prev => {
          const updated = [...prev];
          updated[activeApproverIndex] = {
            employeeId: Number(staff.EmployeeId),
          };
          return updated;
        });

        setModalOpen(false);
        setActiveApproverIndex(null);
      }
    },
    [activeApproverIndex]
  );

  const handleNewApproverSelect = (
    employee: EmployeeValue | any,
    index: number
  ) => {
    const updatedSelections = [...newApproverSelections];

    // If employee is being cleared
    if (!employee) {
      updatedSelections[index] = { employeeId: '', name: '' };
      setNewApproverSelections(updatedSelections);
      return;
    }

    // Check duplicate in new approvers
    const isDuplicateInNew = newApproverSelections.some(
      (selection, i) =>
        i !== index && selection?.employeeId === employee?.employeeId
    );

    // Check duplicate in current approvers
    if (currentApprovers.length > 0) {
      const isDuplicateInCurrent = currentApprovers.some(
        (approver: any) => approver?.employeeId === String(employee?.employeeId)
      );

      if (isDuplicateInNew || isDuplicateInCurrent) {
        snackbar.open({
          message: 'Employee already assigned. Choose another.',
          variant: 'error',
        });
        return;
      }
    }

    if (employee) {
      updatedSelections[index] = employee; // Update the specific index with the selected employee
    } else {
      updatedSelections[index] = { employeeId: '', name: '' }; // Reset if no employee is selected
    }
    setNewApproverSelections(updatedSelections);
  };

  const handleOpenModal = (index: number) => {
    setActiveApproverIndex(index);
    setModalOpen(true);
  };

  const getSelectedEmployeeIds = useCallback(() => {
    return newApprovers
      .filter((approver: any) => approver && approver.employeeId)
      .map((approver: any) => approver.employeeId.toString());
  }, [newApprovers]);

  const fetchTableData = useCallback(
    async (
      page: number,
      pageSize: number,
      keyword: string,
      sortModel: SortModel
    ) => {
      if (!user?.employee?.employeeId) return;

      setLoading(true);
      try {
        const { data: response, totalCount } = await getApproverItem(
          page,
          pageSize,
          keyword,
          sortModel.sortBy,
          sortModel.orderBy.toLowerCase()
        );

        setTableData(response);

        setTotalCount(totalCount);
      } catch (error) {
        console.error('Error fetching table data:', error);
        if (axios.isAxiosError(error) && error.response) {
          const errorMessage =
            error.response.data.message || 'Unexpected Error';
          snackbar.open({ message: errorMessage, variant: 'error' });
        }
      } finally {
        setLoading(false);
      }
    },
    [user?.employee?.employeeId]
  );

  // Initial data fetch
  useEffect(() => {
    fetchCurrentApprovers();
  }, [fetchCurrentApprovers]);

  useEffect(() => {
    fetchTableData(
      condition.paginationModel.page,
      condition.paginationModel.pageSize,
      keyword,
      condition.sortModel
    );
  }, [condition.paginationModel, keyword, condition.sortModel, fetchTableData]);

  const handleConditionChange = (newCondition: Condition) => {
    setCondition(newCondition);
  };

  const mapStatusToIndicatorType = (status: string): IndicatorStatusType => {
    switch (status.toUpperCase()) {
      case 'REQUEST':
        return 'SUBMITTED';
      case 'SUBMITTED':
        return 'SUBMITTED';
      case 'APPROVED':
        return 'APPROVED';
      case 'REJECTED':
        return 'REJECTED';
      default:
        return 'DRAFT';
    }
  };

  const handleCancelRequest = async (item: any) => {
    setCustomApproveOpen(true);
    setItems(item);
  };

  const smallIconStyle = { fontSize: '0.9rem' };

  const getActions = (row: any) => [
    {
      icon: (
        <FontAwesomeIcon color="red" icon={faCancel} style={smallIconStyle} />
      ),
      label: 'Cancel',
      onClick: () => handleCancelRequest(row),
      disabled: row.ApprovalStatus !== 'Submitted',
    },
  ];

  const getDisplayStatus = (status: string): string => {
    return status.toUpperCase() === 'REQUEST' ? 'Submitted' : status;
  };

  const { tableProps } = useClientTable({
    keyword,
    rows: tableData.map(item => ({
      id: item.referenceNo
        ? item.referenceNo.toString()
        : `item-${item.EmployeeId}`,
      ...item,
    })),
    columns: [
      {
        headerName: 'Reference No',
        id: 'ReferenceNo',
        width: 150,
        renderCell: params => (
          <Stack direction="row" spacing={1} alignItems="center">
            <Typography>{params.ReferenceNo}</Typography>
          </Stack>
        ),
        getSortValue: row => row.ReferenceNo,
        getSearchValue: row => row.ReferenceNo,
      },
      {
        headerName: 'Requested Verifier 1',
        id: 'Approver1',
        width: 300,
        renderCell: params => {
          let Verifier1;
          if (params.Approver1 && params.Approver2 && params.Approver3) {
            Verifier1 = params.Approver1;
          } else if (
            params.Approver1 &&
            !params.Approver2 &&
            !params.Approver3
          ) {
            Verifier1 = '';
          } else if (
            params.Approver1 &&
            params.Approver2 &&
            !params.Approver3
          ) {
            Verifier1 = params.Approver1;
          }
          return (
            <Stack direction="row" spacing={1} alignItems="center">
              <Typography>{Verifier1}</Typography>
            </Stack>
          );
        },
        getSortValue: row => row.Approver1,
        getSearchValue: row => row.Approver1,
      },
      {
        headerName: 'Requested Verifier 2',
        id: 'Approver2',
        width: 300,
        renderCell: params => (
          <Stack direction="row" spacing={1} alignItems="center">
            <Typography>{params.Approver3 ? params.Approver2 : ''}</Typography>
          </Stack>
        ),
        getSortValue: row => row.Approver2,
        getSearchValue: row => row.Approver2,
      },
      {
        headerName: 'Requested Approver',
        id: 'Approver3',
        width: 300,
        renderCell: params => {
          let Approver;
          if (params.Approver1 && params.Approver2 && params.Approver3) {
            Approver = params.Approver3;
          } else if (
            params.Approver1 &&
            !params.Approver2 &&
            !params.Approver3
          ) {
            Approver = params.Approver1;
          } else if (
            params.Approver1 &&
            params.Approver2 &&
            !params.Approver3
          ) {
            Approver = params.Approver2;
          }
          return (
            <Stack direction="row" spacing={1} alignItems="center">
              <Typography>{Approver}</Typography>
            </Stack>
          );
        },
        getSortValue: row => row.Approver3,
        getSearchValue: row => row.Approver3,
      },

      {
        headerName: 'Status',
        id: 'ApprovalStatus',
        width: 120,
        renderCell: row => (
          <StatusIndicator
            type={mapStatusToIndicatorType(row.ApprovalStatus)}
            label={getDisplayStatus(row.ApprovalStatus)}
          />
        ),
        // getFilterValue: row => ({
        //   label: row.ApprovalStatus,
        //   value: mapStatusToIndicatorType(row.ApprovalStatus),
        // }),
        getSortValue: row => row.ApprovalStatus,
        getSearchValue: row => row.ApprovalStatus,
      },

      {
        headerName: 'Action by',
        id: 'ModifiedBy',
        width: 180,
        // getFilterValue: row => row.ModifiedBy,
        getSearchValue: row => row.ModifiedBy,
        getSortValue: row => row.ModifiedBy,
      },
      {
        headerName: 'Remarks',
        id: 'ApprovalStatusReason',
        width: 180,
        // getFilterValue: row => row.ApprovalStatusReason,
        getSearchValue: row => row.ApprovalStatusReason,
        getSortValue: row => row.ApprovalStatusReason,
      },
      {
        headerName: 'Updated On',
        id: 'ModifiedDateFormat',
        width: 180,
        // getFilterValue: row => row.ModifiedDateFormat,
        getSearchValue: row => row.ModifiedDateFormat,
        getSortValue: row => row.ModifiedDateFormat,
      },
    ],
    tableProps: {},
  });

  const handleSubmitClick = async () => {
    const selectedEmployeeIds = newApproverSelections.map(
      approver => approver?.employeeId
    );

    const hasDuplicates = selectedEmployeeIds.some(
      (id, index) => id && selectedEmployeeIds.indexOf(id) !== index
    );

    if (hasDuplicates) {
      snackbar.open({
        message: 'Duplicate employees selected for approvers',
        variant: 'error',
      });
      return;
    }

    if (selectedEmployeeIds.includes(user?.employee?.employeeId)) {
      snackbar.open({
        message: 'Logged-in employee cannot be selected as an approver',
        variant: 'error',
      });
      return;
    }
    const isAlreadySubmitted = tableData.some(
      row => row.ApprovalStatus === 'Submitted'
    );

    if (isAlreadySubmitted) {
      // Show snackbar error message
      snackbar.open({
        message: 'Request already sent!',
        variant: 'error',
      });
      return; // Stop submission
    }

    let Approver1;
    let Approver2;
    let Approver3;
    if (currentApprovers.length === 1) {
      Approver1 = newApproverSelections[0]?.employeeId || '';
      Approver2 = newApproverSelections[1]?.employeeId || '';
      Approver3 =
        newApproverSelections[2]?.employeeId || currentApprovers[0]?.employeeId;
    } else if (currentApprovers.length === 2) {
      Approver1 =
        newApproverSelections[0]?.employeeId || currentApprovers[0]?.employeeId;
      Approver2 = newApproverSelections[1]?.employeeId || '';
      Approver3 =
        newApproverSelections[2]?.employeeId || currentApprovers[1]?.employeeId;
    } else if (currentApprovers.length === 3) {
      Approver1 =
        newApproverSelections[0]?.employeeId || currentApprovers[0]?.employeeId;
      Approver2 =
        newApproverSelections[1]?.employeeId || currentApprovers[1]?.employeeId;
      Approver3 =
        newApproverSelections[2]?.employeeId || currentApprovers[2]?.employeeId;
    } else if (!currentApprovers.length) {
      Approver1 = newApproverSelections[0]?.employeeId;
      Approver2 = newApproverSelections[1]?.employeeId;
      Approver3 = newApproverSelections[2]?.employeeId;
    }

    if (!Approver3) {
      snackbar.open({ message: 'Please select an approver', variant: 'error' });
      return;
    }

    const approverEmployeeIds = [Approver1, Approver2, Approver3]
      .filter(id => id) // Filter out any empty values
      .join(', '); // Join the remaining values with a comma

    if (!approverEmployeeIds) {
      snackbar.open({ message: 'Please select approvers', variant: 'error' });
      return;
    }

    try {
      setIsSubmitting(true);
      await createItem({
        ApproverEmployeeIds: approverEmployeeIds,
      });

      snackbar.open({
        message: 'Approvers submitted successfully',
        variant: 'success',
      });

      router.reload();

      fetchTableData(
        condition.paginationModel.page,
        condition.paginationModel.pageSize,
        keyword,
        condition.sortModel
      );
      setConfirmModalOpen(false);
    } catch (error) {
      console.error('Error submitting approvers:', error);
      if (axios.isAxiosError(error) && error.response) {
        const errorMessage = error.response.data.message || 'Unexpected Error';
        snackbar.open({ message: errorMessage, variant: 'error' });
      }
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleCancel = () => {
    router.push('/user/dashboard');
  };

  const handleRemoveApprover = (index: number) => {
    setConfirmRemoveIndex(index); // Set the index of the approver to be removed
    setOpenRemoveConfirmDialog(true); // Open the confirmation dialog
  };

  const confirmRemoveApprover = () => {
    if (confirmRemoveIndex !== null) {
      // Clear the respective current approver's value
      setCurrentApprovers((prev: any) => {
        const updated = [...prev];
        updated[confirmRemoveIndex] = { employeeId: '', name: '' }; // Clear the selected approver
        return updated;
      });
      setOpenRemoveConfirmDialog(false); // Close the dialog after removal
    }
  };

  const isAlreadySubmitted = () => {
    const isTrue = tableData.some(row => row.ApprovalStatus === 'Submitted');
    if (isTrue === true) {
      return true;
    }
    return false;
  };

  const handleChangeApproverSuccess = () => {
    fetchTableData(
      condition.paginationModel.page,
      condition.paginationModel.pageSize,
      keyword,
      condition.sortModel
    );
  };

  return (
    <>
      <Box>
        <Box sx={{ display: 'flex', justifyContent: 'end' }}>
          <Button
            variant="outlined"
            color="error"
            sx={{ mr: 1 }}
            onClick={handleCancel}
            disabled={isSubmitting || isAlreadySubmitted()}
          >
            Cancel
          </Button>
          <Button
            variant="contained"
            color="success"
            sx={{ mr: 3 }}
            onClick={handleSubmitClick}
            disabled={isSubmitting || isAlreadySubmitted()}
          >
            Submit
          </Button>
        </Box>
        <Box>
          <Grid container spacing={1}>
            <Grid item xs={12} md={6}>
              <Typography
                sx={{
                  color: '#002e48',
                  fontWeight: '600',
                  fontSize: '0.875rem',
                  mb: 1,
                }}
              >
                Current Approvers
              </Typography>
              <Card
                sx={{
                  p: 1,
                  width: '100%',
                  height: 'auto',
                  boxShadow: 'none',
                  border: '1px solid rgba(0,0,0,.2)',
                }}
              >
                {!currentApprovers?.length && (
                  <Box
                    sx={{
                      display: 'flex',
                      alignItems: 'center',
                      justifyContent: 'center',
                      height: '145px',
                    }}
                  >
                    <Typography>No current approvers available</Typography>
                  </Box>
                )}
                {currentApprovers.length === 1 && (
                  <>
                    <Grid
                      container
                      alignItems={'center'}
                      justifyContent={'center'}
                    >
                      <Grid item xs={12} md={3}>
                        <Typography>Current Verifier 1</Typography>
                      </Grid>
                      <Grid item xs={12} md={8} display={'flex'} gap={1}>
                        <TextField label="" value={''} disabled fullWidth />
                        <IconButton
                          sx={{ visibility: 'hidden' }}
                          label={'Remove'}
                          icon={<SvgDeleteIcon width={16} height={16} />}
                          onClick={() => handleRemoveApprover(0)}
                        />
                      </Grid>
                    </Grid>
                    <Grid
                      container
                      alignItems={'center'}
                      justifyContent={'center'}
                    >
                      <Grid item xs={12} md={3}>
                        <Typography>Current Verifier 2</Typography>
                      </Grid>
                      <Grid item xs={12} md={8} display={'flex'} gap={1}>
                        <TextField label="" value="" disabled fullWidth />
                        <IconButton
                          sx={{ visibility: 'hidden' }}
                          label={'Remove'}
                          icon={<SvgDeleteIcon width={16} height={16} />}
                          onClick={() => handleRemoveApprover(0)}
                        />
                      </Grid>
                    </Grid>
                    <Grid
                      container
                      alignItems={'center'}
                      justifyContent={'center'}
                    >
                      <Grid item xs={12} md={3}>
                        <Typography>Current Approver</Typography>
                      </Grid>
                      <Grid item xs={12} md={8} display={'flex'} gap={1}>
                        <TextField
                          label=""
                          value={currentApprovers[0].name || ''}
                          disabled
                          fullWidth
                        />
                        <IconButton
                          sx={{
                            visibility: currentApprovers[0].name
                              ? 'visible'
                              : 'hidden',
                          }}
                          label={'Remove'}
                          icon={<SvgDeleteIcon width={16} height={16} />}
                          onClick={() => handleRemoveApprover(0)}
                        />
                      </Grid>
                    </Grid>
                  </>
                )}
                {currentApprovers.length === 2 && (
                  <>
                    <Grid
                      container
                      alignItems={'center'}
                      justifyContent={'center'}
                    >
                      <Grid item xs={12} md={3}>
                        <Typography>Current Verifier 1</Typography>
                      </Grid>
                      <Grid item xs={12} md={8} display={'flex'} gap={1}>
                        <TextField
                          label=""
                          value={currentApprovers[0].name || ''}
                          disabled
                          fullWidth
                        />
                        <IconButton
                          label={'Remove'}
                          icon={<SvgDeleteIcon width={16} height={16} />}
                          onClick={() => handleRemoveApprover(0)}
                          sx={{
                            visibility: currentApprovers[0].name
                              ? 'visible'
                              : 'hidden',
                          }}
                        />
                      </Grid>
                    </Grid>
                    <Grid
                      container
                      alignItems={'center'}
                      justifyContent={'center'}
                    >
                      <Grid item xs={12} md={3}>
                        <Typography>Current Verifier 2</Typography>
                      </Grid>
                      <Grid item xs={12} md={8} display={'flex'} gap={1}>
                        <TextField label="" value="" disabled fullWidth />
                        <IconButton
                          sx={{ visibility: 'hidden' }}
                          label={'Remove'}
                          icon={<SvgDeleteIcon width={16} height={16} />}
                          onClick={() => handleRemoveApprover(1)}
                        />
                      </Grid>
                    </Grid>
                    <Grid
                      container
                      alignItems={'center'}
                      justifyContent={'center'}
                    >
                      <Grid item xs={12} md={3}>
                        <Typography>Current Approver</Typography>
                      </Grid>
                      <Grid item xs={12} md={8} display={'flex'} gap={1}>
                        <TextField
                          label=""
                          value={currentApprovers[1].name || ''}
                          disabled
                          fullWidth
                        />
                        <IconButton
                          sx={{
                            visibility: currentApprovers[1].name
                              ? 'visible'
                              : 'hidden',
                          }}
                          label={'Remove'}
                          icon={<SvgDeleteIcon width={16} height={16} />}
                          onClick={() => handleRemoveApprover(1)}
                        />
                      </Grid>
                    </Grid>
                  </>
                )}
                {currentApprovers.length === 3 && (
                  <>
                    <Grid
                      container
                      alignItems={'center'}
                      justifyContent={'center'}
                    >
                      <Grid item xs={12} md={3}>
                        <Typography>Current Verifier 1</Typography>
                      </Grid>
                      <Grid item xs={12} md={8} display={'flex'} gap={1}>
                        <TextField
                          label=""
                          value={currentApprovers[0].name || ''}
                          disabled
                          fullWidth
                        />
                        <IconButton
                          label={'Remove'}
                          icon={<SvgDeleteIcon width={16} height={16} />}
                          onClick={() => handleRemoveApprover(0)}
                          sx={{
                            visibility: currentApprovers[0].name
                              ? 'visible'
                              : 'hidden',
                          }}
                        />
                      </Grid>
                    </Grid>
                    <Grid
                      container
                      alignItems={'center'}
                      justifyContent={'center'}
                    >
                      <Grid item xs={12} md={3}>
                        <Typography>Current Verifier 2</Typography>
                      </Grid>
                      <Grid item xs={12} md={8} display={'flex'} gap={1}>
                        <TextField
                          label=""
                          value={currentApprovers[1].name || ''}
                          disabled
                          fullWidth
                        />
                        <IconButton
                          label={'Remove'}
                          icon={<SvgDeleteIcon width={16} height={16} />}
                          onClick={() => handleRemoveApprover(1)}
                          sx={{
                            visibility: currentApprovers[1].name
                              ? 'visible'
                              : 'hidden',
                          }}
                        />
                      </Grid>
                    </Grid>
                    <Grid
                      container
                      alignItems={'center'}
                      justifyContent={'center'}
                    >
                      <Grid item xs={12} md={3}>
                        <Typography>Current Approver</Typography>
                      </Grid>
                      <Grid item xs={12} md={8} display={'flex'} gap={1}>
                        <TextField
                          label=""
                          value={currentApprovers[2].name || ''}
                          disabled
                          fullWidth
                        />
                        <IconButton
                          sx={{
                            visibility: currentApprovers[2].name
                              ? 'visible'
                              : 'hidden',
                          }}
                          label={'Remove'}
                          icon={<SvgDeleteIcon width={16} height={16} />}
                          onClick={() => handleRemoveApprover(2)}
                        />
                      </Grid>
                    </Grid>
                  </>
                )}
              </Card>
            </Grid>

            <Grid item xs={12} md={6}>
              <Typography
                sx={{
                  color: '#002e48',
                  fontWeight: '600',
                  fontSize: '0.875rem',
                  mb: 1,
                }}
              >
                New Approvers
              </Typography>
              <Card
                sx={{
                  p: 1,
                  width: '100%',
                  height: newApprovers.length === 0 ? '160px' : 'auto',
                  boxShadow: 'none',
                  border: '1px solid rgba(0,0,0,.2)',
                  display: newApprovers.length === 0 ? 'flex' : 'block',
                  alignItems: 'center',
                  justifyContent: 'center',
                }}
              >
                {newApprovers.length === 0 && (
                  <Typography>No new approvers added</Typography>
                )}
                {newApprovers.length === 1 && (
                  <>
                    <Grid
                      container
                      alignItems={'center'}
                      justifyContent={'center'}
                    >
                      <Grid item xs={12} md={3}>
                        <Typography>New Verifier 1</Typography>
                      </Grid>
                      <Grid
                        item
                        xs={12}
                        md={8}
                        display={'flex'}
                        alignItems={'center'}
                        gap={1}
                      >
                        <TextField
                          label=""
                          value={newApproverSelections[0]?.name || ''}
                          disabled
                          fullWidth
                        />
                        <EmployeeLookup
                          employee={newApproverSelections[0] || null} // Pass selected employee to EmployeeLookup
                          onChange={employee =>
                            handleNewApproverSelect(employee, 0)
                          } // Handle employee selection
                        // ... other props as needed ...
                        />
                      </Grid>
                      <Grid item xs={1} pl={1}>
                        {newApproverSelections[0]?.employeeId && ( // Show clear button if an employee is selected
                          <IconButton
                            label={'Clear'}
                            icon={<FontAwesomeIcon icon={faRefresh} />}
                            onClick={() => handleNewApproverSelect(null, 0)} // Clear selection
                          />
                        )}
                      </Grid>
                    </Grid>
                    <Grid
                      container
                      alignItems={'center'}
                      justifyContent={'center'}
                    >
                      <Grid item xs={12} md={3}>
                        <Typography>New Verifier 2</Typography>
                      </Grid>
                      <Grid
                        item
                        xs={12}
                        md={8}
                        display={'flex'}
                        alignItems={'center'}
                        gap={1}
                      >
                        <TextField
                          label=""
                          value={newApproverSelections[1]?.name || ''}
                          disabled
                          fullWidth
                        />
                        <EmployeeLookup
                          employee={newApproverSelections[1] || null} // Pass selected employee to EmployeeLookup
                          onChange={employee =>
                            handleNewApproverSelect(employee, 1)
                          } // Handle employee selection
                        // ... other props as needed ...
                        />
                      </Grid>
                      <Grid item xs={1} pl={1}>
                        {newApproverSelections[1]?.employeeId && ( // Show clear button if an employee is selected
                          <IconButton
                            label={'Clear'}
                            icon={<FontAwesomeIcon icon={faRefresh} />}
                            onClick={() => handleNewApproverSelect(null, 1)} // Clear selection
                          />
                        )}
                      </Grid>
                    </Grid>
                    <Grid
                      container
                      alignItems={'center'}
                      justifyContent={'center'}
                    >
                      <Grid item xs={12} md={3}>
                        <Typography>New Approver</Typography>
                      </Grid>
                      <Grid
                        item
                        xs={12}
                        md={8}
                        display={'flex'}
                        alignItems={'center'}
                        gap={1}
                      >
                        <TextField
                          label=""
                          value={newApproverSelections[2]?.name || ''} // Set last new approver as New Approver
                          disabled
                          fullWidth
                        />
                        <EmployeeLookup
                          employee={newApproverSelections[2] || null}
                          onChange={employee =>
                            handleNewApproverSelect(employee, 2)
                          }
                        />
                      </Grid>
                      <Grid item xs={1} pl={1}>
                        {newApproverSelections[2]?.employeeId && ( // Show clear button if an employee is selected
                          <IconButton
                            label={'Clear'}
                            icon={<FontAwesomeIcon icon={faRefresh} />}
                            onClick={() => handleNewApproverSelect(null, 2)} // Clear selection
                          />
                        )}
                      </Grid>
                    </Grid>
                  </>
                )}
                {newApprovers.length === 2 && (
                  <>
                    <Grid
                      container
                      alignItems={'center'}
                      justifyContent={'center'}
                    >
                      <Grid item xs={12} md={3}>
                        <Typography>New Verifier 1</Typography>
                      </Grid>
                      <Grid
                        item
                        xs={12}
                        md={8}
                        display={'flex'}
                        alignItems={'center'}
                        gap={1}
                      >
                        <TextField
                          label=""
                          value={newApproverSelections[0]?.name || ''} // Set last new approver as New Approver
                          disabled
                          fullWidth
                        />
                        <EmployeeLookup
                          employee={newApproverSelections[0] || null}
                          onChange={employee =>
                            handleNewApproverSelect(employee, 0)
                          }
                        />
                      </Grid>
                      <Grid item xs={1} pl={1}>
                        {newApproverSelections[0]?.employeeId && ( // Show clear button if an employee is selected
                          <IconButton
                            label={'Clear'}
                            icon={<FontAwesomeIcon icon={faRefresh} />}
                            onClick={() => handleNewApproverSelect(null, 0)} // Clear selection
                          />
                        )}
                      </Grid>
                    </Grid>
                    <Grid
                      container
                      alignItems={'center'}
                      justifyContent={'center'}
                    >
                      <Grid item xs={12} md={3}>
                        <Typography>New Verifier 2</Typography>
                      </Grid>
                      <Grid
                        item
                        xs={12}
                        md={8}
                        display={'flex'}
                        alignItems={'center'}
                        gap={1}
                      >
                        <TextField
                          label=""
                          value={newApproverSelections[1]?.name || ''} // Set last new approver as New Approver
                          disabled
                          fullWidth
                        />
                        <EmployeeLookup
                          employee={newApproverSelections[1] || null}
                          onChange={employee =>
                            handleNewApproverSelect(employee, 1)
                          }
                        />
                      </Grid>
                      <Grid item xs={1} pl={1}>
                        {newApproverSelections[1]?.employeeId && ( // Show clear button if an employee is selected
                          <IconButton
                            label={'Clear'}
                            icon={<FontAwesomeIcon icon={faRefresh} />}
                            onClick={() => handleNewApproverSelect(null, 1)} // Clear selection
                          />
                        )}
                      </Grid>
                    </Grid>
                    <Grid
                      container
                      alignItems={'center'}
                      justifyContent={'center'}
                    >
                      <Grid item xs={12} md={3}>
                        <Typography>New Approver</Typography>
                      </Grid>
                      <Grid
                        item
                        xs={12}
                        md={8}
                        display={'flex'}
                        alignItems={'center'}
                        gap={1}
                      >
                        <TextField
                          label=""
                          value={newApproverSelections[2]?.name || ''} // Set last new approver as New Approver
                          disabled
                          fullWidth
                        />
                        <EmployeeLookup
                          employee={newApproverSelections[2] || null}
                          onChange={employee =>
                            handleNewApproverSelect(employee, 2)
                          }
                        />
                      </Grid>
                      <Grid item xs={1} pl={1}>
                        {newApproverSelections[2]?.employeeId && ( // Show clear button if an employee is selected
                          <IconButton
                            label={'Clear'}
                            icon={<FontAwesomeIcon icon={faRefresh} />}
                            onClick={() => handleNewApproverSelect(null, 2)} // Clear selection
                          />
                        )}
                      </Grid>
                    </Grid>
                  </>
                )}
                {newApprovers.length === 3 && (
                  <>
                    <Grid
                      container
                      alignItems={'center'}
                      justifyContent={'center'}
                    >
                      <Grid item xs={12} md={3}>
                        <Typography>New Verifier 1</Typography>
                      </Grid>
                      <Grid
                        item
                        xs={12}
                        md={8}
                        display={'flex'}
                        alignItems={'center'}
                        gap={1}
                      >
                        <TextField
                          label=""
                          value={newApproverSelections[0]?.name || ''}
                          disabled
                          fullWidth
                        />
                        <EmployeeLookup
                          employee={newApproverSelections[0] || null}
                          onChange={employee =>
                            handleNewApproverSelect(employee, 0)
                          }
                        />
                      </Grid>
                      <Grid item xs={1} pl={1}>
                        {newApproverSelections[0]?.employeeId && ( // Show clear button if an employee is selected
                          <IconButton
                            label={'Clear'}
                            icon={<FontAwesomeIcon icon={faRefresh} />}
                            onClick={() => handleNewApproverSelect(null, 0)} // Clear selection
                          />
                        )}
                      </Grid>
                    </Grid>
                    <Grid
                      container
                      alignItems={'center'}
                      justifyContent={'center'}
                    >
                      <Grid item xs={12} md={3}>
                        <Typography>New Verifier 2</Typography>
                      </Grid>
                      <Grid
                        item
                        xs={12}
                        md={8}
                        display={'flex'}
                        alignItems={'center'}
                        gap={1}
                      >
                        <TextField
                          label=""
                          value={newApproverSelections[1]?.name || ''}
                          disabled
                          fullWidth
                        />
                        <EmployeeLookup
                          employee={newApproverSelections[1] || null}
                          onChange={employee =>
                            handleNewApproverSelect(employee, 1)
                          }
                        />
                      </Grid>
                      <Grid item xs={1} pl={1}>
                        {newApproverSelections[1]?.employeeId && ( // Show clear button if an employee is selected
                          <IconButton
                            label={'Clear'}
                            icon={<FontAwesomeIcon icon={faRefresh} />}
                            onClick={() => handleNewApproverSelect(null, 1)} // Clear selection
                          />
                        )}
                      </Grid>
                    </Grid>
                    <Grid
                      container
                      alignItems={'center'}
                      justifyContent={'center'}
                    >
                      <Grid item xs={12} md={3}>
                        <Typography>New Approver</Typography>
                      </Grid>
                      <Grid
                        item
                        xs={12}
                        md={8}
                        display={'flex'}
                        alignItems={'center'}
                        gap={1}
                      >
                        <TextField
                          label=""
                          value={newApproverSelections[2]?.name || ''} // Set last new approver as New Approver
                          disabled
                          fullWidth
                        />
                        <EmployeeLookup
                          employee={newApproverSelections[2] || null}
                          onChange={employee =>
                            handleNewApproverSelect(employee, 2)
                          }
                        />
                      </Grid>
                      <Grid item xs={1} pl={1}>
                        {newApproverSelections[2]?.employeeId && ( // Show clear button if an employee is selected
                          <IconButton
                            label={'Clear'}
                            icon={<FontAwesomeIcon icon={faRefresh} />}
                            onClick={() => handleNewApproverSelect(null, 2)} // Clear selection
                          />
                        )}
                      </Grid>
                    </Grid>
                  </>
                )}
              </Card>
            </Grid>
          </Grid>
        </Box>
        <Box sx={{ display: 'flex', justifyContent: 'end', mt: 2 }}>
          <Typography
            sx={{
              color: 'rgb(0, 131, 194)',
              marginRight: 'auto',
              marginBottom: 0,
              fontWeight: '600',
              fontSize: '0.875rem',
            }}
          >
            Requested Approvers
          </Typography>
        </Box>

        <Box sx={{ position: 'relative' }}>
          <Table
            {...tableProps}
            getActions={getActions}
            minHeight={TABLE_MIN_HEIGHT}
            rowMinHeight={ROW_HEIGHT}
            condition={condition}
            onConditionChange={handleConditionChange}
            rows={tableData}
            rowCount={totalCount}
          />
        </Box>
      </Box>
      <SelectStaffModal
        open={modalOpen}
        handleClose={() => {
          setModalOpen(false);
          setActiveApproverIndex(null);
        }}
        LBVFProgramId={null}
        ProgramId={null}
        existingEmployees={[]}
        onSelectStaff={handleSelectStaff}
        selectedStaff={{}}
        loggedInEmployeeId=""
        selectedEmployees={getSelectedEmployeeIds()}
        selectedApprovers={[]}
      />

      <ChangeApproverCancelModal
        open={customApproveOpen}
        onClose={() => setCustomApproveOpen(false)}
        item={items}
        onApproveSuccess={handleChangeApproverSuccess}
      />

      {/* Confirmation Dialog for removal */}
      <Dialog
        open={openRemoveConfirmDialog}
        onClose={() => setOpenRemoveConfirmDialog(false)}
      >
        <DialogTitle>Confirm</DialogTitle>
        <DialogContent>
          <DialogContentText>
            Are you sure you want to remove this approver?
          </DialogContentText>
        </DialogContent>
        <DialogActions>
          <Button
            onClick={() => setOpenRemoveConfirmDialog(false)}
            color="error"
            variant="outlined"
          >
            Cancel
          </Button>
          <Button onClick={confirmRemoveApprover} color="success">
            Yes
          </Button>
        </DialogActions>
      </Dialog>
    </>
  );
}
