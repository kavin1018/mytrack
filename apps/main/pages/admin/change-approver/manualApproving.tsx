import {
  JSXElementConstructor,
  ReactElement,
  ReactFragment,
  ReactPortal,
  useCallback,
  useContext,
  useEffect,
  useState,
} from 'react';
import {
  Box,
  Card,
  CardContent,
  CircularProgress,
  Grid,
  Stack,
  Typography,
} from '@mui/material';
import { Table, TextField } from '@mmhe/client';
import Button from '@mmhe/client/components/Button';
import IconButton from '@mmhe/client/components/IconButtons';
import SelectStaffModal from './SelectStaffModal';
import EmployeeLookup, {
  EmployeeValue,
} from '@components/CustomEmployeeLookup';
import { FontAwesomeIcon } from '@fortawesome/react-fontawesome';
import {
  faAdd,
  faRefresh,
  faSearch,
  faUserPen,
} from '@fortawesome/free-solid-svg-icons';
import { AddStaff } from '@api/admin/staffs';
import snackbar from '@modules/snackbar';
import axios from 'axios';
import { useClientTable } from '@components/CustomTable/utils';
import { useRouter } from 'next/router';
import SvgDeleteIcon from '../../assets/actionIcons/delete.svg';
import { SortModel, Condition } from '@mmhe/client/components/Table/types';
import debounce from 'lodash/debounce';
import Dialog from '@mui/material/Dialog';
import DialogActions from '@mui/material/DialogActions';
import DialogContent from '@mui/material/DialogContent';
import DialogContentText from '@mui/material/DialogContentText';
import DialogTitle from '@mui/material/DialogTitle';

import {
  getItemByEmpId,
  updateRequestItem,
  ApproverInfo,
  getApproversByEmpId,
  createItem,
  approveItem,
  getAllItems,
  Item,
  getAllEmptyApprovers,
} from '@api/admin/change-approver-admin';
import ssrModule from '@modules/ssr';
import UserContext from '@contexts/user/context';
import { GetServerSideProps } from 'next';
import { GetApproversItem } from '@api/user/change-approver';

export const getServerSideProps: GetServerSideProps =
  ssrModule.getServerSideProps(async (context, user) => {
    return {
      props: {
        user,
      },
    };
  });

const ROW_HEIGHT = 30;
const TABLE_MIN_HEIGHT = 280;

const ManualChangeApprover = () => {
  const [editLBVFopen, setEditLBVFOpen] = useState(false);
  const [currentEditingRole, setCurrentEditingRole] = useState<string | number>(
    ''
  );
  const [employeeData, setEmployeeData] = useState<ApproverInfo | any>(null);
  const [basicEmployeeData, setBasicEmployeeData] = useState<AddStaff | any>(
    null
  );
  const [currentApprovers, setCurrentApprovers] = useState<any>([]);
  const [newApprovers, setNewApprovers] = useState<
    Array<{
      name: string;
      employeeId: string;
      department: string;
    }>
  >([]);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const { user } = useContext(UserContext);
  const router = useRouter();
  const [selectedEmployee, setSelectedEmployee] =
    useState<EmployeeValue | null>({
      employeeId: '',
      name: '',
    });
  const [newApproverSelections, setNewApproverSelections] = useState<
    EmployeeValue[]
  >([]);
  const [openConfirmDialog, setOpenConfirmDialog] = useState(false);
  const [confirmRemoveIndex, setConfirmRemoveIndex] = useState<number | null>(
    null
  );
  const [openRemoveConfirmDialog, setOpenRemoveConfirmDialog] = useState(false);
  const handleEditLBVFOpen = (role: string | number) => {
    setCurrentEditingRole(role);
    setEditLBVFOpen(true);
  };
  const [items, setItems] = useState<Item[]>([]);

  const handleEditLBVFClose = () => setEditLBVFOpen(false);

  // handle main tabel values

  const [loading, setLoading] = useState(false);

  const [totalCount, setTotalCount] = useState(0);
  const [debouncedKeyword, setDebouncedKeyword] = useState('');

  const [condition, setCondition] = useState<Condition>({
    paginationModel: { page: 1, pageSize: 10 },
    filters: [],
    sortModel: [] as unknown as SortModel, // Initialize as an empty array of SortModel type
  });

  // function for list API
  const fetchItems = async (
    page: number,
    pageSize: number,
    keyword: string,
    employeeId?: any
  ) => {
    setLoading(true);

    try {
      const { page, pageSize } = condition.paginationModel;
      const { data: fetchedItems, totalCount } = await getAllEmptyApprovers(
        page,
        pageSize,
        keyword,
        employeeId || undefined
      );
      setItems(
        fetchedItems.map((item: any) => ({
          ...item,
          Status: item.Status || 2, // Provide a default value if Status is not present
        }))
      );
      setTotalCount(totalCount);
    } catch (error) {
      console.error('Error fetching items:', error);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchItems(
      condition.paginationModel.page,
      condition.paginationModel.pageSize,
      debouncedKeyword
    );
  }, [condition, debouncedKeyword]);

  const handleConditionChange = (
    newCondition: any,
    changedProperties: string[]
  ) => {
    setCondition(newCondition);
    if (changedProperties.includes('paginationModel')) {
      fetchItems(
        newCondition.paginationModel.page,
        newCondition.paginationModel.pageSize,
        debouncedKeyword
      );
    }
  };

  // Create a debounced function
  const debouncedSearch = useCallback(
    debounce((value: string) => {
      setDebouncedKeyword(value);
    }, 3000), // 300ms delay
    []
  );

  //

  const fetchApproverData = async (employeeId: string) => {
    try {
      const response = await getApproversByEmpId(employeeId);
      if (response.status === 'success' && response.data) {
        setCurrentApprovers(response.data);
        setNewApprovers(
          new Array(response.data.length).fill({
            name: '',
            employeeId: '',
            department: '',
          })
        );
        snackbar.open({
          message: 'Approvers data fetched successfully',
          variant: 'success',
        });
      } else {
        snackbar.open({
          message: 'Failed to fetch approver data',
          variant: 'error',
        });
      }
    } catch (error) {
      console.error('Error fetching approver data:', error);
      snackbar.open({
        message: 'Error fetching approver data',
        variant: 'error',
      });
    }
  };

  const handleSelectStaff = (staff: AddStaff) => {
    if (currentEditingRole === 'employee') {
      setBasicEmployeeData(staff);
      fetchApproverData(staff.EmployeeId.toString());
    } else if (typeof currentEditingRole === 'number') {
      // Handle approver selection
      const updatedApprovers = Array.isArray(employeeData)
        ? [...employeeData]
        : [];
      updatedApprovers[currentEditingRole] = {
        employeeId: staff.EmployeeId,
        name: staff.Name,
      };
      setEmployeeData(updatedApprovers);
      snackbar.open({
        message: `Approver ${currentEditingRole + 1} updated successfully`,
        variant: 'success',
      });
    }
    handleEditLBVFClose();
  };

  const { tableProps } = useClientTable({
    keyword: '',
    rows: items,
    columns: [
      {
        headerName: 'Employee No - Name ',
        id: 'EmployeeId',
        width: 300,
        getFilterValue : row => row.Name ?? '',
        getSearchValue:row => row.Name ?? '',
        getSortValue: row => row.Name ?? '',
        renderCell: row => `${row.EmployeeId} - ${row.Name}`,
      },
      {
        headerName: 'Cost Center',
        id: 'CostCentreCode',
        width: 180,
        getSortValue: row => row.CostCentreCode ?? '',
        getFilterValue : row => row.CostCentreCode ?? '',
        getSearchValue:row => row.CostCentreCode ?? '',
      },

      {
        headerName: 'Divison',
        id: 'Division',
        width: 350,
        getSortValue: row => row.Division ?? '',
        getFilterValue : row => row.Division ?? '',
        getSearchValue: row => row.Division ?? ''
      },
      {
        headerName: 'Designation',
        id: 'Designation',
        width: 350,
        getSortValue: row => row.Designation ??'',
        getFilterValue : row => row.Designation ?? '',
        getSearchValue : row => row.Designation ?? '',
      },
      {
        headerName: 'SGrade',
        id: 'Grade',
        width: 180,
        getSortValue: row => row.Grade ?? '',
        getFilterValue : row => row.Grade ?? '',
        getSearchValue : row => row.Grade ?? '',
      },
    ],
    tableProps: {},
    // initialCondition:condition,
  });

  // Hovering icons
  const smallIconStyle = { fontSize: '0.9rem' };
  const getActions = (row: any) => [
    {
      icon: <FontAwesomeIcon icon={faAdd} style={smallIconStyle} />,
      label: 'Add Approvers',
      onClick: () => {
        setSelectedEmployee({
          employeeId: row.EmployeeId,
          name: row.Name,
        });
        fetchApproverData(row.EmployeeId);
      },
    },
  ];

  const handleCancel = () => {
    router.push('/admin/change-approver/');
  };

  const handleUpdateClick = () => {
    if (!selectedEmployee?.employeeId) {
      snackbar.open({
        message: 'Please Select an Employee',
        variant: 'error',
      });
      return;
    }

    setOpenConfirmDialog(true);
  };

  const handleConfirmUpdate = async () => {
    await handleApprove(); // Call the existing handleApprove function
    setOpenConfirmDialog(false); // Close the dialog after confirmation
  };

  const handleApprove = async () => {
    // if (!newApproverSelections || !newApproverSelections.length) {
    //   snackbar.open({
    //     message: 'No new approvers selected',
    //     variant: 'error',
    //   });
    //   return;
    // }

    if (!selectedEmployee?.employeeId) {
      snackbar.open({
        message:
          'Missing required data for submission or submission in progress',
        variant: 'error',
      });
      return;
    }

    if (selectedEmployee?.employeeId === newApproverSelections[0]?.employeeId) {
      snackbar.open({
        message: `The selected employee can't be assigned as an verifier 1`,
        variant: 'error',
      });
      return;
    }

    if (selectedEmployee?.employeeId === newApproverSelections[1]?.employeeId) {
      snackbar.open({
        message: `The selected employee can't be assigned as an verifier 2`,
        variant: 'error',
      });
      return;
    }
    if (selectedEmployee?.employeeId === newApproverSelections[2]?.employeeId) {
      snackbar.open({
        message: `The selected employee can't be assigned as an approver`,
        variant: 'error',
      });
      return;
    }

    let Approver1;
    let Approver2;
    let Approver3;
    console.log('current Approver length', currentApprovers.length);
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
    } else if (currentApprovers.length === 0) {
      Approver3 =
        newApproverSelections[2]?.employeeId || currentApprovers[2]?.employeeId;
    }

    if (!Approver3) {
      snackbar.open({ message: 'Please select an approver', variant: 'error' });
      return;
    }

    const approverEmployeeIds = [Approver1, Approver2, Approver3]
      .filter(id => id) // Filter out any empty values
      .join(', '); // Join the remaining values with a comma

    const submitData = {
      ApproverEmployeeIds: approverEmployeeIds, // Use new approver IDs or current approver IDs
      EmployeeId: Number(selectedEmployee?.employeeId),
      ApprovalStatus: 'Approved',
      Comment: '',
    };

    try {
      setIsSubmitting(true);
      await approveItem(submitData);
      snackbar.open({
        message: 'Approver updated successfully',
        variant: 'success',
      });
      setOpenConfirmDialog(false);
      router.push('/admin/change-approver');
    } catch (error) {
      console.error('Error submitting approvers:', error);
      snackbar.open({
        message: 'Error submitting approvers',
        variant: 'error',
      });
    } finally {
      setIsSubmitting(false);
    }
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

  const handleApproverSelect = (employee: EmployeeValue | null) => {
    setSelectedEmployee(employee); // Store selected employee details
    fetchApproverData(String(employee?.employeeId));
  };

  const handleNewApproverSelect = (
    employee: EmployeeValue | null,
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

    if (employee) {
      updatedSelections[index] = employee; // Update the specific index with the selected employee
    } else {
      updatedSelections[index] = { employeeId: '', name: '' }; // Reset if no employee is selected
    }
    setNewApproverSelections(updatedSelections);
  };

  return (
    <>
      <Box>
        <Box
          sx={{
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'end',
          }}
        >
          <Box
            sx={{
              display: 'flex',
              marginRight: 'auto',
              flexWrap: 'wrap',
            }}
          >
            <Typography
              sx={{
                color: 'rgb(0, 131, 194)',
                marginTop: 1,
                fontWeight: '600',
                fontSize: '0.875rem',
              }}
            >
              Approvers settings
            </Typography>
          </Box>

          <Button
            color="error"
            variant="outlined"
            sx={{ mx: 1, mb: 1 }}
            onClick={handleCancel}
            disabled={isSubmitting}
          >
            Cancel
          </Button>
          <Button
            color="success"
            variant="contained"
            sx={{ mx: 1, mb: 1 }}
            onClick={handleUpdateClick}
            disabled={isSubmitting}
          >
            Update
          </Button>

          {/* <Button color="secondary" variant="outlined" sx={{ mb: 1 }}>
            Extend Review
          </Button> */}
        </Box>

        <Card
          sx={{
            mb: 1,
            borderRadius: '10px',
            border: '1px solid #DDDDDD',
            backgroundColor: '#FFFFFF',
            boxShadow: 'none',
            p: 0,
          }}
        >
          <CardContent sx={{ m: 0, p: 2 }}>
            <Grid container display={'flex'} alignItems={'center'}>
              <Grid item xs={12} md={1.2}>
                <Typography
                  sx={{
                    color: '#002E48',
                    fontWeight: 700,
                    fontSize: '0.875rem',
                  }}
                >
                  Employee Details
                </Typography>
              </Grid>
              <Grid
                item
                xs={12}
                md={4.2}
                display={'flex'}
                justifyContent={'space-between'}
                alignItems={'center'}
                gap={1}
              >
                <TextField
                  disabled
                  value={
                    basicEmployeeData?.Name || selectedEmployee?.name || ''
                  }
                  fullWidth
                />

                <EmployeeLookup
                  employee={selectedEmployee} // Pass selected employee to EmployeeLookup
                  onChange={handleApproverSelect} // Handle employee selection
                // ... other props as needed ...
                />
              </Grid>
            </Grid>
            <Grid container spacing={1}>
              <Grid item xs={12} md={6}>
                <Card
                  sx={{
                    width: '100%',
                    height: 'auto',
                    boxShadow: 'none',
                  }}
                >
                  <Grid container alignItems={'center'} sx={{ mb: 1 }}>
                    <Grid item xs={12} md={2.5}>
                      <Typography>Current Verifier 1</Typography>
                    </Grid>
                    <Grid
                      item
                      xs={12}
                      md={currentApprovers.length > 1 ? 8.3 : 7.7}
                      display={'flex'}
                      alignItems={'center'}
                      gap={1}
                    >
                      <TextField
                        label=""
                        value={
                          currentApprovers.length === 2 ||
                            currentApprovers.length === 3
                            ? currentApprovers[0]?.name
                            : ''
                        } // Show first approver if two are available
                        disabled
                        fullWidth
                      />
                      {currentApprovers.length > 1 && (
                        <IconButton
                          sx={{
                            visibility:
                              currentApprovers.length > 1 &&
                                currentApprovers[0]?.name
                                ? 'visible'
                                : 'hidden',
                          }}
                          label={'Remove'}
                          icon={<SvgDeleteIcon width={16} height={16} />}
                          onClick={() => handleRemoveApprover(0)}
                        />
                      )}
                    </Grid>
                  </Grid>
                  <Grid container alignItems={'center'} sx={{ mb: 1 }}>
                    <Grid item xs={12} md={2.5}>
                      <Typography>Current Verifier 2</Typography>
                    </Grid>
                    <Grid
                      item
                      xs={12}
                      md={currentApprovers.length === 3 ? 8.3 : 7.7}
                      display={'flex'}
                      alignItems={'center'}
                      gap={1}
                    >
                      <TextField
                        label=""
                        value={
                          currentApprovers.length === 3
                            ? currentApprovers[1]?.name
                            : ''
                        } // Leave empty if two approvers are available
                        disabled
                        fullWidth
                      />
                      {currentApprovers.length === 3 && (
                        <IconButton
                          sx={{
                            visibility:
                              currentApprovers.length === 3 &&
                                currentApprovers[1]?.name
                                ? 'visible'
                                : 'hidden',
                          }}
                          label={'Remove'}
                          icon={<SvgDeleteIcon width={16} height={16} />}
                          onClick={() => handleRemoveApprover(1)}
                        />
                      )}
                    </Grid>
                  </Grid>
                  <Grid container alignItems={'center'}>
                    <Grid item xs={12} md={2.5}>
                      <Typography>Current Approver</Typography>
                    </Grid>
                    <Grid
                      item
                      xs={12}
                      md={currentApprovers.length > 1 ? 8.3 : 8.3}
                      display={'flex'}
                      alignItems={'center'}
                      gap={1}
                    >
                      <TextField
                        label=""
                        value={
                          currentApprovers.length === 1
                            ? currentApprovers[0]?.name
                            : currentApprovers[currentApprovers.length - 1]
                              ?.name || ''
                        } // Show only if one approver or last approver if two are available
                        disabled
                        fullWidth
                      />

                      <IconButton
                        sx={{
                          visibility:
                            currentApprovers.length === 1 &&
                              currentApprovers[0]?.name
                              ? 'visible'
                              : currentApprovers[currentApprovers.length - 1]
                                ?.name || 'hidden',
                        }}
                        label={'Remove'}
                        icon={<SvgDeleteIcon width={16} height={16} />}
                        onClick={() =>
                          handleRemoveApprover(
                            currentApprovers.length === 1
                              ? 0
                              : currentApprovers.length === 2
                                ? 1
                                : 2
                          )
                        }
                      />
                    </Grid>
                  </Grid>
                </Card>
              </Grid>

              <Grid item xs={12} md={6}>
                <Card
                  sx={{
                    width: '100%',
                    height: 'auto',
                    boxShadow: 'none',
                  }}
                >
                  <Grid container alignItems={'center'} sx={{ mb: 1 }}>
                    <Grid item xs={12} md={2}>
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
                        value={newApproverSelections[0]?.name || ''} // Set first new approver as New Verifier 1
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
                  <Grid container alignItems={'center'} sx={{ mb: 1 }}>
                    <Grid item xs={12} md={2}>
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
                        value={newApproverSelections[1]?.name || ''} // Set second new approver as New Verifier 2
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
                  <Grid container alignItems={'center'}>
                    <Grid item xs={12} md={2}>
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
                        employee={newApproverSelections[2] || null} // Pass selected employee to EmployeeLookup
                        onChange={employee =>
                          handleNewApproverSelect(employee, 2)
                        } // Handle employee selection
                      // ... other props as needed ...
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
                </Card>
              </Grid>
            </Grid>
          </CardContent>
        </Card>
      </Box>

      <>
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
            List of Employees with no approvers
          </Typography>
        </Box>
        <Box sx={{ position: 'relative' }}>
          <Table
            {...tableProps}
            loading={loading}
            getActions={getActions}
            rows={items}
            rowCount={totalCount}
            condition={condition}
            onConditionChange={handleConditionChange}
            minHeight={TABLE_MIN_HEIGHT}
            rowMinHeight={ROW_HEIGHT}
          />
        </Box>
      </>

      <SelectStaffModal
        open={editLBVFopen}
        handleClose={handleEditLBVFClose}
        LBVFProgramId={null}
        ProgramId={null}
        existingEmployees={[]}
        onSelectStaff={handleSelectStaff}
        selectedStaff={[]}
        loggedInEmployeeId={undefined}
        selectedEmployees={[]}
        selectedApprovers={[]}
      />

      {/* Confirmation Dialog */}
      <Dialog
        open={openConfirmDialog}
        onClose={() => setOpenConfirmDialog(false)}
      >
        <DialogTitle>Confirm Update</DialogTitle>
        <DialogContent>
          <Box>
            {isSubmitting && (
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
                  backgroundColor: 'rgba(255, 255, 255, 0.8)',
                  zIndex: 1,
                }}
              >
                <CircularProgress />
              </Box>
            )}
            <DialogContentText>
              Are you sure you want to update the approvers?
            </DialogContentText>
          </Box>
        </DialogContent>
        <DialogActions>
          <Button
            onClick={() => setOpenConfirmDialog(false)}
            color="error"
            variant="outlined"
          >
            Cancel
          </Button>
          <Button onClick={handleConfirmUpdate} color="success">
            Update
          </Button>
        </DialogActions>
      </Dialog>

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
};

export default ManualChangeApprover;
