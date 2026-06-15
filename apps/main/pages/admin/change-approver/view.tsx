import { SetStateAction, useEffect, useMemo, useState } from 'react';
import {
  Box,
  Card,
  CardContent,
  CircularProgress,
  Grid,
  Stack,
  Tooltip,
  Typography,
} from '@mui/material';
import { Searchbar, Table, TextField } from '@mmhe/client';
import Button from '@mmhe/client/components/Button';
import IconButton from '@mmhe/client/components/IconButtons';
import {
  IndicatorStatusType,
  StatusIndicator,
} from '@mmhe/client/components/Indicator/index';
import Autocomplete from '@mmhe/client/components/AutoComplete';
import SelectStaffModal from './SelectStaffModal';
import ssrModule from '@modules/ssr';
import { FontAwesomeIcon } from '@fortawesome/react-fontawesome';
import {
  faArrowLeft,
  faEye,
  faFileCsv,
  faPlus,
  faSearchPlus,
  faUserCog,
  faUserPen,
  faUserPlus,
  faUserSecret,
} from '@fortawesome/free-solid-svg-icons';
import { AddStaff } from '@api/admin/staffs';
import snackbar from '@modules/snackbar';
import { constants } from '@mmhe/core';
import { useClientTable } from '@components/CustomTable/utils';
import { downloadCsv } from '@mmhe/client/components/Table/csv';
import {
  getItemById,
  getItem,
  updateItem,
  ApproverInfo,
} from '@api/admin/change-approver-admin';
import router from 'next/router';
import CustomApproveModal from '@components/CustomApproverApproveModal';
import { SortModel, Condition } from '@mmhe/client/components/Table/types';
import CustomRejectModal from '@components/RejectApproverCustomDialog';
import React from 'react';
import { GetServerSideProps } from 'next';

export const getServerSideProps: GetServerSideProps =
  ssrModule.getServerSideProps(async (context, user) => {
    return {
      props: {
        user,
      },
    };
  });

type Option = {
  label: string;
  value: string;
};

type ApproverStaff = AddStaff | null;
type ApproverItem = Item;

type SubmissionStatusType = keyof typeof constants.SubmissionStatus;

const mapStatusToIndicatorType = (status: string): IndicatorStatusType => {
  switch (status) {
    case 'Approved':
      return 'APPROVED';
    case 'Pending':
      return 'PENDING';
    case 'Submitted':
      return 'ACTIVE';
    case 'Verified':
      return 'VERIFIED';
    case 'Yet to Start':
      return 'INACTIVE';
    case 'Approved':
      return 'COMPLETED';
    case 'Cancelled':
      return 'CANCELLED';
    case 'Inprogress':
      return 'PENDING';
    case 'Rejected':
      return 'REJECTED';
    case 'Draft':
      return 'DRAFT';
    default:
      return status as IndicatorStatusType;
  }
};

type Item = ApproverInfo;

const ChangeApprover = ({ user }: { user: any }) => {
  const [approverInfo, setApproverInfo] = useState<ApproverInfo | null>(null);
  const [editLBVFopen, setEditLBVFOpen] = useState(false);
  const [currentEditingRole, setCurrentEditingRole] = useState<any>('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [customApproveOpen, setCustomApproveOpen] = useState(false);
  const [customRejectOpen, setCustomRejectOpen] = useState(false);
  const [selectedItem, setSelectedItem] = useState<Item | null>(null);
  const [requestId, setRequestId] = useState<string | any>(null);
  const [selectedEmployeeId, setSelectedEmployeeId] = useState<number | null>(
    null
  );
  const [totalCount, setTotalCount] = useState<number>(0);
  const [currentApproverIndex, setCurrentApproverIndex] = useState<
    number | null
  >(null);
  const [selectedApprovers, setSelectedApprovers] = useState<
    Array<{ ApproverEmployeeId: number; Name: string }>
  >([]);
  const [updatedTableData, setUpdatedTableData] = useState<any>(null);
  const [updatedApprovers, setUpdatedApprovers] = useState<{
    reviewer: { EmployeeId: string; Name: string } | null;
    verifier: { EmployeeId: string; Name: string } | null;
    approver: { EmployeeId: string; Name: string } | null;
  }>({
    reviewer: null,
    verifier: null,
    approver: null,
  });
  const [condition, setCondition] = useState<Condition>({
    paginationModel: { page: 1, pageSize: 10 },
    filters: [],
    sortModel: [] as unknown as SortModel, // Initialize as an empty array of SortModel type
  });
  const capitalizedStatus = (str: string | undefined) => {
    if (!str) return ''; // Return an empty string if str is undefined or null
    return str.charAt(0).toUpperCase() + str.slice(1).toLowerCase();
  };

  useEffect(() => {
    fetchData();
    // Get requestId from URL when component mounts
    const urlRequestId = router.query.requestId;
    setRequestId(urlRequestId);
  }, []);

  useEffect(() => {
    fetchData();
  }, []);

  const fetchData = async () => {
    setLoading(true);
    try {
      const employeeId = router.query.EmployeeId?.toString() || '';
      const referenceNo = router.query.referenceNo?.toString() || '';
      const response = await getItemById(employeeId, referenceNo);
      if (response.status === 'success' && response.data) {
        setApproverInfo(response.data);
      } else {
        setApproverInfo(null);
        console.warn('No data returned from API');
      }

      setTotalCount(response.totalCount);
    } catch (err) {
      setError('An error occurred while fetching data');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    if (approverInfo?.RequestedApprovers) {
      setSelectedApprovers(approverInfo.RequestedApprovers);
    }
  }, [approverInfo]);

  const handleConditionChange = (newCondition: Condition) => {
    setCondition(newCondition);
  };
  const handleEditLBVFOpen = (
    index: number,
    type: 'requestedVerifier' | 'requestedApprover'
  ) => {
    setCurrentApproverIndex(index);
    setCurrentEditingRole(type);
    setEditLBVFOpen(true);
  };

  const handleEditLBVFClose = () => setEditLBVFOpen(false);

  const handleSelectStaff = (staff: { EmployeeId: string; Name: string }) => {
    if (currentApproverIndex !== null) {
      const newSelectedApprovers = [...selectedApprovers];
      newSelectedApprovers[currentApproverIndex] = {
        ApproverEmployeeId: parseInt(staff.EmployeeId),
        Name: staff.Name,
      };
      setSelectedApprovers(newSelectedApprovers);

      // Update the table data with new approvers
      const newTableData = {
        ...approverInfo,
        RequestedApprovers: newSelectedApprovers,
      };
      setUpdatedTableData(newTableData);
    }
    handleEditLBVFClose();
  };

  const handleSelectStaffForRequested = (
    staff: { EmployeeId: string; Name: string },
    index: number,
    type: 'requestedVerifier' | 'requestedApprover'
  ) => {
    const newSelectedApprovers = [...selectedApprovers];
    if (type === 'requestedVerifier') {
      newSelectedApprovers[index] = {
        ApproverEmployeeId: parseInt(staff.EmployeeId),
        Name: staff.Name,
      };
    } else if (type === 'requestedApprover') {
      newSelectedApprovers[index] = {
        ApproverEmployeeId: parseInt(staff.EmployeeId),
        Name: staff.Name,
      };
    }
    setSelectedApprovers(newSelectedApprovers);

    // Update the table data with new approvers
    const newTableData = {
      ...approverInfo,
      RequestedApprovers: newSelectedApprovers,
    };
    setUpdatedTableData(newTableData);
  };

  const handleCancel = () => {
    router.push('/admin/change-approver');
  };

  const handleApproveClick = async () => {
    if (updatedTableData) {
      setSelectedItem({
        ...updatedTableData,
        ChangeApproverRequestId: requestId,
        ApproverEmployeeIds:
          updatedTableData.RequestedApprovers?.map(
            (approver: any) => approver.ApproverEmployeeId
          ).join(',') || '',
      });
      setSelectedEmployeeId(
        updatedTableData.RequestedApprovers?.[0]?.ApproverEmployeeId || null
      );
    } else {
      setSelectedItem({
        ...approverInfo,
        ChangeApproverRequestId: requestId,
        ApproverEmployeeIds:
          approverInfo?.RequestedApprovers?.map(
            (approver: any) => approver.ApproverEmployeeId
          ).join(',') || '',
      } as Item);
      setSelectedEmployeeId(
        approverInfo?.RequestedApprovers?.[0]?.ApproverEmployeeId || null
      );
    }
    setCustomApproveOpen(true);
  };

  // Modify handleRejectClick to include updated data
  const handleRejectClick = async () => {
    if (updatedTableData) {
      setSelectedItem({
        ...updatedTableData,
        ChangeApproverRequestId: requestId,
        ApproverEmployeeIds:
          updatedTableData.RequestedApprovers?.map(
            (approver: any) => approver.ApproverEmployeeId
          ).join(',') || '',
      });
      setSelectedEmployeeId(
        updatedTableData.RequestedApprovers?.[0]?.ApproverEmployeeId || null
      );
    } else {
      setSelectedItem({
        ...approverInfo,
        ChangeApproverRequestId: requestId,
        ApproverEmployeeIds:
          approverInfo?.RequestedApprovers?.map(
            (approver: any) => approver.ApproverEmployeeId
          ).join(',') || '',
      } as Item);
      setSelectedEmployeeId(
        approverInfo?.RequestedApprovers?.[0]?.ApproverEmployeeId || null
      );
    }
    setCustomRejectOpen(true);
  };

  const handleCustomApproveClose = () => {
    setCustomApproveOpen(false);
    setSelectedEmployeeId(null);
    fetchData();
  };

  const handleCustomRejectClose = () => {
    setCustomRejectOpen(false);
    fetchData();
  };

  const handleApproveSuccess = () => {
    fetchData();
    router.push('/admin/change-approver');
  };

  const handleRejectSuccess = () => {
    fetchData();
    setLoading(true);
    router.push('/admin/change-approver');
  };

  const filteredItems = useMemo(() => {
    return approverInfo ? [approverInfo] : [];
  }, [approverInfo]);

  const generateApproverColumns = () => {
    const approverColumns = [];
    const totalCurrentApprovers = approverInfo?.CurrentApprovers?.length || 0;
    const totalRequestedApprovers =
      approverInfo?.RequestedApprovers?.length || 0;

    approverColumns.push({
      headerName: 'Current Verifier 1',
      id: 'currentVerifier1',
      width: 230,
      renderCell: (params: any) => {
        const currentVerifier1 =
          totalCurrentApprovers > 1
            ? approverInfo?.CurrentApprovers?.[0]
            : { Name: '' };
        return (
          <Stack direction="row" spacing={1} alignItems="center">
            <Typography>{currentVerifier1.Name}</Typography>
          </Stack>
        );
      },
      getSortValue: (row: any) => row.currentVeririfer1 || 'N/A',
      getSearchValue: (row: any) => row.currentVeririfer1 || 'N/A',
    });

    // Requested Verifier 1
    approverColumns.push({
      headerName: 'Requested Verifier 1',
      id: 'requestedVerifier1',
      width: 230,
      renderCell: (params: any) => {
        const requestedVerifier1 =
          totalRequestedApprovers > 1
            ? approverInfo?.RequestedApprovers?.[0]
            : { Name: '' };
        return (
          <Stack direction="row" spacing={1} alignItems="center">
            <Typography>{requestedVerifier1.Name || ''}</Typography>
            {/* <IconButton
            label={''}
            icon={<FontAwesomeIcon icon={faUserPlus} />}
            onClick={() => handleEditLBVFOpen(0, 'requestedVerifier')}
          /> */}
          </Stack>
        );
      },
      getSortValue: (row: any) => row.currentVeririfer2 || 'N/A',
      getSearchValue: (row: any) => row.currentVeririfer2 || 'N/A',
    });

    // Current Verifier 2
    approverColumns.push({
      headerName: 'Current Verifier 2',
      id: 'currentVerifier2',
      width: 230,
      renderCell: (params: any) => {
        // Show empty if there are less than 3 approvers
        const currentVerifier2 =
          totalCurrentApprovers > 2
            ? approverInfo?.CurrentApprovers?.[1]
            : { Name: '' };
        return (
          <Stack direction="row" spacing={1} alignItems="center">
            <Typography>{currentVerifier2.Name}</Typography>
          </Stack>
        );
      },
      getSortValue: (row: any) => row.currentVeririfer3 || 'N/A',
      getSearchValue: (row: any) => row.currentVeririfer3 || 'N/A',
    });

    // Requested Verifier 2
    approverColumns.push({
      headerName: 'Requested Verifier 2',
      id: 'requestedVerifier2',
      width: 230,
      renderCell: (params: any) => {
        // Show empty if there are less than 3 requested approvers
        const requestedVerifier2 =
          totalRequestedApprovers > 2
            ? approverInfo?.RequestedApprovers?.[1]
            : { Name: '' };
        return (
          <Stack direction="row" spacing={1} alignItems="center">
            <Typography>{requestedVerifier2.Name}</Typography>
            {/* <IconButton
                  label={''}
                  icon={<FontAwesomeIcon icon={faUserPlus} />}
                  onClick={() => handleEditLBVFOpen(1, 'requestedVerifier')}
                /> */}
          </Stack>
        );
      },
      getSortValue: (row: any) => row.currentVeririfer2 || 'N/A',
      getSearchValue: (row: any) => row.currentVeririfer2 || 'N/A',
    });

    // Current Approver
    approverColumns.push({
      headerName: 'Current Approver',
      id: 'currentApprover',
      width: 230,
      renderCell: (params: any) => {
        const currentApprover =
          totalCurrentApprovers > 0
            ? approverInfo?.CurrentApprovers?.[totalCurrentApprovers - 1]
            : { Name: '' };
        return (
          <Stack direction="row" spacing={1} alignItems="center">
            <Typography>{currentApprover.Name}</Typography>
          </Stack>
        );
      },
      getSortValue: (row: any) => row.currentVeririfer2 || 'N/A',
      getSearchValue: (row: any) => row.currentVeririfer2 || 'N/A',
    });

    // Requested Approver
    approverColumns.push({
      headerName: 'Requested Approver',
      id: 'requestedApprover',
      width: 230,
      renderCell: (params: any) => {
        const requestedApprover =
          totalRequestedApprovers > 0
            ? approverInfo?.RequestedApprovers?.[totalRequestedApprovers - 1]
            : { Name: '' };
        return (
          <Stack direction="row" spacing={1} alignItems="center">
            <Typography>{requestedApprover.Name}</Typography>
            {/* <IconButton
              label={''}
              icon={<FontAwesomeIcon icon={faUserPlus} />}
              onClick={() =>
                handleEditLBVFOpen(
                  totalRequestedApprovers - 1,
                  'requestedApprover'
                )
              }
            /> */}
          </Stack>
        );
      },
      getSortValue: (row: any) => row.currentVeririfer2 || 'N/A',
      getSearchValue: (row: any) => row.currentVeririfer2 || 'N/A',
    });

    return approverColumns;
  };

  const { tableProps } = useClientTable({
    rows: (updatedTableData ? [updatedTableData] : filteredItems).map(item => ({
      id: item.ReferenceNo.toString(),
      ...item,
    })),
    columns: [...generateApproverColumns()],
    tableProps: {},
  });

  const handleBack = () => {
    router.push('/admin/change-approver');
  };
  useEffect(() => {
    if (updatedTableData) {
      setApproverInfo(updatedTableData);
    }
  }, [updatedTableData]);

  return (
    <>
      <Box>
        <Box display={'flex'} alignItems={'center'} mb={1}>
          <IconButton
            label={''}
            icon={<FontAwesomeIcon icon={faArrowLeft} />}
            onClick={handleBack}
          />
          <Typography
            sx={{
              color: 'rgb(0, 131, 194)',
              marginRight: 'auto',
              fontWeight: '600',
              ml: 1,
              fontSize: '0.875rem',
            }}
          >
            Requester Details
          </Typography>
        </Box>
        <Card
          sx={{
            mb: 1,
            borderRadius: '10px',
            border: '1px solid #DDDDDD',
            backgroundColor: '#FFFFF',
            boxShadow: 'none',
            p: 0,
            '& .MuiCardContent-root:last-child': {
              paddingBottom: '10px', // or any other value you prefer
              paddingTop: '10px',
              paddingLeft: '10px',
            },
          }}
        >
          <CardContent sx={{ mx: 2 }}>
            <Grid container spacing={2}>
              <Grid item xs={12} sm={3} md={2}>
                <Stack direction="column">
                  <Typography
                    sx={{
                      fontSize: '0.875rem',
                    }}
                  >
                    Reference No
                  </Typography>
                  <Typography
                    sx={{
                      fontWeight: 700,
                      color: '#002e48',
                      fontSize: '0.875rem',
                    }}
                  >
                    {approverInfo?.ReferenceNo}
                  </Typography>
                </Stack>
              </Grid>
              <Grid item xs={12} sm={4} md={3}>
                <Stack direction="column">
                  <Typography
                    sx={{
                      fontSize: '0.875rem',
                    }}
                  >
                    Requester Name
                  </Typography>
                  <Typography
                    sx={{
                      fontWeight: 700,
                      color: '#002e48',
                      fontSize: '0.875rem',
                    }}
                  >
                    {approverInfo?.EmployeeName ?? ''}
                  </Typography>
                </Stack>
              </Grid>
              <Grid item xs={12} sm={4} md={3}>
                <Stack direction="column">
                  <Typography
                    sx={{
                      fontSize: '0.875rem',
                    }}
                  >
                    Approval Status
                  </Typography>
                  <Typography
                    sx={{
                      fontWeight: 700,
                      color: '#002e48',
                      fontSize: '0.875rem',
                    }}
                  >
                    <StatusIndicator
                      sx={{ textTransform: 'capitalize' }}
                      type={mapStatusToIndicatorType(
                        String(
                          approverInfo?.ApprovalStatus === 'Submitted'
                            ? 'Pending'
                            : approverInfo?.ApprovalStatus
                        )
                      )}
                      label={capitalizedStatus(
                        approverInfo?.ApprovalStatus === 'Submitted'
                          ? 'Pending'
                          : approverInfo?.ApprovalStatus
                      )}
                    />
                  </Typography>
                </Stack>
              </Grid>
            </Grid>
          </CardContent>
        </Card>
      </Box>

      <Box
        sx={{
          display: 'flex',
          alignItems: 'center',
          mt: 0,
          justifyContent: 'end',
        }}
      >
        <Typography
          sx={{
            color: 'rgb(0, 131, 194)',
            marginRight: 'auto',
            marginTop: 1,
            fontWeight: '600',
            fontSize: '0.875rem',
          }}
        >
          Approvers Details
        </Typography>
        <Button
          color="error"
          variant="outlined"
          sx={{ mx: 1, mb: 1 }}
          onClick={handleRejectClick}
          disabled={approverInfo?.ApprovalStatus !== 'Submitted'}
        >
          Reject
        </Button>
        <Button
          color="success"
          variant="contained"
          sx={{ mb: 1 }}
          onClick={handleApproveClick}
          disabled={approverInfo?.ApprovalStatus !== 'Submitted'}
        >
          Approve
        </Button>
      </Box>

      <Box sx={{ position: 'relative', overflowY: 'auto' }}>
        {loading && (
          <Box
            sx={{
              position: 'absolute',
              top: 0,
              left: 0,
              right: 0,
              bottom: 0,
              width: '100%',
              height: '100%',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              zIndex: 2,
              backgroundColor: 'rgba(255, 255, 255, 0.6)',
            }}
          >
            <CircularProgress />
          </Box>
        )}
        <Table
          {...tableProps}
          rows={(updatedTableData ? [updatedTableData] : filteredItems).map(
            item => ({
              id: item.ReferenceNo.toString(),
              ...item,
            })
          )}
          minHeight={420}
          condition={condition}
          onConditionChange={handleConditionChange}
          rowCount={totalCount}
        />
      </Box>

      <SelectStaffModal
        open={editLBVFopen}
        handleClose={handleEditLBVFClose}
        LBVFProgramId={null}
        ProgramId={null}
        existingEmployees={[]}
        onSelectStaff={staff =>
          handleSelectStaffForRequested(
            staff,
            Number(currentApproverIndex),
            currentEditingRole
          )
        }
        selectedStaff={[]}
        loggedInEmployeeId={null}
        selectedEmployees={[]}
        selectedApprovers={selectedApprovers}
      />

      <CustomApproveModal
        open={customApproveOpen}
        onClose={handleCustomApproveClose}
        employeeId={selectedEmployeeId}
        item={selectedItem}
        onApproveSuccess={handleApproveSuccess}
        requestId={requestId}
      />

      <CustomRejectModal
        open={customRejectOpen}
        onClose={handleCustomRejectClose}
        employeeId={selectedEmployeeId}
        item={selectedItem}
        onApproveSuccess={handleRejectSuccess}
        requestId={requestId}
      />
    </>
  );
};

export default ChangeApprover;
