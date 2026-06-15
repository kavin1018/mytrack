import React, { useEffect, useState, useContext, useCallback } from 'react';
import Table from '@mmhe/client/components/Table';
import {
  Box,
  Button,
  Grid,
  IconButton,
  MenuItem,
  Select,
  TextField,
  Typography,
} from '@mui/material';
import snackbar from '@modules/snackbar';
import { SortModel, Condition } from '@mmhe/client/components/Table/types';
import debounce from 'lodash/debounce';
import {
  getAllItems,
  createItem,
  updateItem,
  deleteItem,
  updateStatusItem,
  Item,
  getIncompleteAttendanceType,
} from '@api/admin/excludeStaff';

import { useRouter } from 'next/router';
import useUserContext from '@hooks/useUserContext';
import { Card, Tooltip, styled, TooltipProps } from '@mui/material';
import {
  faFilePdf,
  faInfoCircle,
  faMagnifyingGlass,
  faMinus,
  faPlus,
  faSitemap,
} from '@fortawesome/free-solid-svg-icons';
import { InputAdornment } from '@mui/material';
import AddEmployeeModal from './AddEmployeeModal';
import ConfirmAddModal from './ConfirmAddModal';

import { Searchbar } from '@mmhe/client';
import { constants } from '@mmhe/core';
import { useClientTable } from '@components/CustomTable/utils';
import DownloadIcon from '@mui/icons-material/Download';
import { FontAwesomeIcon } from '@fortawesome/react-fontawesome';
import { faEdit } from '@fortawesome/free-solid-svg-icons';
import SvgDeleteIcon from '../../../../assets/actionIcons/delete.svg';
import Toggle from '@mmhe/client/components/Toggles/index';
import { FormControlLabel, Checkbox } from '@mui/material';
import { GetServerSideProps } from 'next';
import UserContext from '@contexts/user/context';
import ssrModule from '@modules/ssr';
import DeleteConfirmationModal from '@components/DeleteModal';
export const getServerSideProps: GetServerSideProps =
  ssrModule.getServerSideProps(async (context, user) => {
    return {
      props: {
        user,
      },
    };
  });

type SubmissionStatusType = keyof typeof constants.SubmissionStatus;

export default function Relationship() {
  const [items, setItems] = useState<Item[]>([]);
  const [keyword, setKeyword] = useState('');
  const [dayStatus, setDayStatus] = useState('');
  const [reason, setReason] = useState('');
  const [loading, setLoading] = useState(false);
  const [formState, setFormState] = useState<{
    EmployeeIds: string;
    ExcludeStaffId: number;
  }>({
    EmployeeIds: '',
    ExcludeStaffId: 0,
  });

  interface TypeOption {
    id: number;
    value: string;
    label: string;
  }
  const [totalCount, setTotalCount] = useState(0);
  const [debouncedKeyword, setDebouncedKeyword] = useState('');

  const [condition, setCondition] = useState<Condition>({
    paginationModel: { page: 1, pageSize: 10 },
    filters: [],
    sortModel: {
      sortBy: 'ModifiedDateFormat',
      orderBy: 'DESC',
    } as SortModel,
  });

  // function for list API
  const fetchItems = async (
    page: number,
    pageSize: number,
    keyword: string
  ) => {
    setLoading(true);

    try {
      const { page, pageSize } = condition.paginationModel;
      const { data: fetchedItems, totalCount } = await getAllItems(
        page,
        pageSize,
        keyword
      );

      const finalData = fetchedItems.map((item: any) => ({
        ...item,
        Status: item.Status || 2,
        CostCenter: item.CostCenter?.split('-').slice(1).join('-').trim() || '',
        ModifiedDateFormat: item.ModifiedDateFormat || '',
      }));

      setItems(finalData);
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
    }, 3000),
    []
  );

  // Handle search input change
  const handleSearchChange = (event: React.ChangeEvent<HTMLInputElement>) => {
    const value = event.target.value;
    setKeyword(value);
    debouncedSearch(value);
  };

  // Add confirmation dialog state
  const [addConfirmOpen, setAddConfirmOpen] = useState(false);

  // add  form
  const addForm = async () => {
    // Validation for selected employees
    if (!selectedEmployees || selectedEmployees.length === 0) {
      snackbar.open('Please select at least one employee', {
        variant: 'error',
      });
      setAddConfirmOpen(false);
      return;
    }

    // Prepare data with EmployeeIds as comma-separated string
    const itemData = {
      EmployeeIds: selectedEmployees.join(','), // Convert array to comma-separated string
    };

    try {
      const createdItem = await createItem(itemData);
      const message = `Exclude Staff created successfully for ${selectedEmployees.length} employee(s)`;
      snackbar.open(message);
      // Refresh the table
      await fetchItems(
        condition.paginationModel.page,
        condition.paginationModel.pageSize,
        debouncedKeyword
      );
      // Reset form state
      setFormState({
        ExcludeStaffId: 0,
        EmployeeIds: '',
      });

      // Reset employee selection
      setSelectedEmployees([]);
      setSelectedEmployeeDetails([]);
      setSelectedApprover('');
    } catch (error) {
      console.error('Error creating item:', error);
      const errorMessage = 'Error creating exclude staff entry';
      snackbar.open({ message: errorMessage, variant: 'error' });
    } finally {
      setAddConfirmOpen(false);
    }
  };
  //

  // delete form

  const [deleteConfirmationOpen, setDeleteConfirmationOpen] = useState(false);
  const [deleteDimesionId, setDeleteDimensionId] = useState<number | null>(
    null
  );
  const handleDeleteClick = (ExcludeStaffId: number) => {
    setDeleteDimensionId(ExcludeStaffId);
    setDeleteConfirmationOpen(true);
  };

  const handleDeleteConfirm = async () => {
    if (deleteDimesionId !== null) {
      try {
        await deleteItem(deleteDimesionId);
        const updatedItems = items.filter(
          item => item.ExcludeStaffId !== deleteDimesionId
        );
        setItems(updatedItems);
        snackbar.open('Exclude Staff Deleted successfully', {
          variant: 'error',
        });
        setTimeout(() => {
          router.reload();
        }, 1000);
      } catch (error) {
        console.error('Error deleting question:', error);
        snackbar.open('Error deleting question');
      } finally {
        setDeleteConfirmationOpen(false);
        setDeleteDimensionId(null);
      }
    }
  };
  //

  const isValidDimensionName = (name: string): boolean => {
    const regex = /^[A-Za-z0-9\s]+$/;
    return regex.test(name) && !/\d{4}[-/]\d{2}[-/]\d{2}/.test(name);
  };

  //   user fetch

  const userContext = useUserContext('required');
  const router = useRouter();
  const { user } = useContext(UserContext);

  const [isHR, setIsHR] = useState(false);
  const [userRole, setUserRole] = useState<string | null>(null);
  const [role, setRole] = useState(() => {
    return typeof window !== 'undefined'
      ? localStorage.getItem('currentRole') || 'user'
      : 'user';
  });

  const ROW_HEIGHT = 30;
  const TABLE_MIN_HEIGHT = 330;

  // Function to handle toggle state change
  const handleToggleChange = async (
    giftRelationshipId: number,
    Status: boolean
  ) => {
    try {
      const newStatus = Status ? 1 : 2;

      const currentDimension = items.find(
        item => item.ExcludeStaffId === giftRelationshipId
      );
      const dimensionName = currentDimension ? currentDimension.EmployeeId : '';

      const updatedItemData = {
        EmployeeIds: dimensionName,
        Status: newStatus,
      };

      await updateStatusItem(giftRelationshipId, updatedItemData);

      setItems(prevItems =>
        prevItems.map(item =>
          item.ExcludeStaffId === giftRelationshipId
            ? { ...item, Status: newStatus }
            : item
        )
      );

      const statusLabel = newStatus === 1 ? 'Active' : 'Inactive';
      snackbar.open(`ExcludeStaff updated to ${statusLabel}`);
    } catch (error) {
      console.error('Error updating mmhe status:', error);
      snackbar.open('Error updating mmhe status');
    }
  };

  const { tableProps, downloadCsv, exportData } = useClientTable({
    keyword,
    rows: items,
    columns: [
      {
        headerName: 'Status',
        id: 'Status',
        width: 100,
        renderCell: row => (
          <Box sx={{ padding: '8px' }}>
            <Toggle
              onChange={(event, checked) =>
                handleToggleChange(row.ExcludeStaffId, checked)
              }
              value={row.Status === 1}
            />
          </Box>
        ),
      },
      {
        headerName: 'Employee Id',
        id: 'EmployeeId',
        width: 120,
        getSortValue: row => row.EmployeeId,
        getFilterValue: row => row.EmployeeId.toString() ?? '',
        getSearchValue: row => row.EmployeeId.toString() ?? '',
      },
      {
        headerName: 'Employee Name',
        id: 'Name',
        width: 320,
        getSearchValue: row => row.Name,
        getFilterValue: row => row.Name,
        getSortValue: row => row.Name,
      },

      {
        headerName: 'Cost Center',
        id: 'CostCenter',
        width: 350,
        getSearchValue: (row: any) => row.CostCenter ?? '',
        getFilterValue: (row: any) => row.CostCenter ?? '',
        getSortValue: (row: any) => row.CostCenter ?? '',
      },

      {
        headerName: 'Updated On',
        id: 'ModifiedDateFormat',
        width: 200,
        getSearchValue: row => row.ModifiedDate,
        getFilterValue: row => row.ModifiedDate,
        getSortValue: (row: any) => row.ModifiedDateFormat,
        renderCell: (row: any) => row.ModifiedDate || '',
      },

      {
        headerName: 'Modified by',
        id: 'ModifiedBy',
        width: 250,
        getSearchValue: row => row.ModifiedBy,
        getFilterValue: row => row.ModifiedBy,
        getSortValue: row => row.ModifiedBy,
      },
    ],
    tableProps: {},
    initialCondition: condition,
  });

  const smallIconStyle = { fontSize: '0.9rem' };
  const getActions = (row: any) => [
    {
      icon: <SvgDeleteIcon width={16} height={16} />,
      label: 'Delete',
      onClick: () => {
        handleDeleteClick(row.ExcludeStaffId);
      },
    },
  ];

  // Employee Select

  const [selectedApprover, setSelectedApprover] = useState('');
  const [isAddApproverModalOpen, setIsAddApproverModalOpen] = useState(false);

  const handleOpenApproverModal = () => {
    setIsAddApproverModalOpen(true);
  };

  const handleCloseApproverModal = () => {
    setIsAddApproverModalOpen(false);
  };
  const [selectedEmployeeId, setSelectedEmployeeId] = useState<string | null>(
    null
  );

  const [selectedEmployees, setSelectedEmployees] = useState<string[]>([]); // Store employee IDs
  const [selectedEmployeeDetails, setSelectedEmployeeDetails] = useState<any[]>(
    []
  ); // Store full employee details

  // 2. Update the handleApproverSelect function
  const handleApproverSelect = async (selectedEmployees: any[]) => {
    if (selectedEmployees && selectedEmployees.length > 0) {
      // Extract employee IDs and store details
      const employeeIds = selectedEmployees.map(emp => emp.EmployeeId);
      const employeeNames = selectedEmployees
        .map(emp => `${emp.EmployeeId} - ${emp.Name}`)
        .join(', ');

      setSelectedEmployees(employeeIds);
      setSelectedEmployeeDetails(selectedEmployees);
      setSelectedApprover(employeeNames); // Display all selected employees

      snackbar.open(
        `${selectedEmployees.length} employee(s) selected successfully.`,
        {
          variant: 'success',
        }
      );
    }

    handleCloseApproverModal();
  };

  //

  const handleDownloadCsv = () => {
    if (downloadCsv) {
      downloadCsv('day_status_list');
    }
  };

  return (
    <Box>
      <Grid container spacing={2}>
        <Grid item sm={12} md={12} xs={12} lg={12}>
          <Box
            sx={{
              padding: 2,
              borderRadius: '10px',
              border: '1px solid rgb(221, 221, 221)',
              backgroundColor: 'rgb(255, 255, 255)',
              minHeight: 'auto',
            }}
          >
            <Grid
              container
              alignItems="center"
              spacing={2}
              sx={{
                width: '100%',
                margin: 0, // Remove default margin
                '& .MuiGrid-item': {
                  paddingTop: '8px !important', // Consistent padding for all grid items
                  paddingLeft: '8px !important',
                },
              }}
            >
              <Grid item xs={12} sm={6} md={4}>
                <Box>
                  <TextField
                    variant="outlined"
                    value={selectedApprover}
                    multiline={selectedApprover.length > 2}
                    rows={selectedApprover.length > 2 ? 3 : 0}
                    fullWidth
                    onChange={e => setSelectedApprover(e.target.value)}
                    placeholder="Select Staff ID or Name"
                    size="small"
                    InputProps={{
                      readOnly: true,
                      endAdornment: (
                        <InputAdornment position="end">
                          <Button
                            variant="contained"
                            size="small"
                            sx={{
                              width: 32,
                              height: 32,
                              minWidth: 32,
                              borderRadius: '50%',
                              p: 0,
                              backgroundColor: '#0083C2',
                              '&:hover': {
                                backgroundColor: '#006B9F',
                              },
                            }}
                            onClick={handleOpenApproverModal}
                          >
                            <FontAwesomeIcon
                              icon={faMagnifyingGlass}
                              style={{ fontSize: '12px' }}
                            />
                          </Button>
                        </InputAdornment>
                      ),
                    }}
                    sx={{
                      flex: 1,
                      '& .MuiOutlinedInput-root': {
                        // height: '40px',
                        '& fieldset': {
                          borderColor: 'rgba(0, 0, 0, 0.23)',
                        },
                        '&:hover fieldset': {
                          borderColor: 'rgba(0, 0, 0, 0.87)',
                        },
                        '&.Mui-focused fieldset': {
                          borderColor: '#0083C2',
                        },
                      },
                    }}
                  />
                </Box>
              </Grid>
              <Grid item xs={12} sm={3}>
                <Button
                  color="primary"
                  variant="contained"
                  onClick={() => setAddConfirmOpen(true)}
                >
                  Add
                </Button>
                <ConfirmAddModal
                  open={addConfirmOpen}
                  onConfirm={addForm}
                  onClose={() => setAddConfirmOpen(false)}
                />
              </Grid>
            </Grid>
          </Box>
        </Grid>
      </Grid>
      <Grid container spacing={1}>
        <Grid item xs={12}>
          <Box
            sx={{
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'space-between',
              width: '100%',
            }}
          >
            <Typography sx={{ fontWeight: 700, color: '#0083C2' }}>
              Exclude Staff List
            </Typography>
            <Box sx={{ display: 'flex', alignItems: 'center' }}>
              <Searchbar
                value={keyword}
                onChange={e => setKeyword(e.target.value)}
                placeholder="Search..."
              />
              <IconButton
                aria-label="Download CSV"
                onClick={() => exportData('excel', 'Exclude Staff List')}
              >
                <DownloadIcon />
              </IconButton>
            </Box>
          </Box>
          <Table
            {...tableProps}
            getActions={getActions}
            loading={loading}
            minHeight={TABLE_MIN_HEIGHT}
            rowMinHeight={ROW_HEIGHT}
          />

          <DeleteConfirmationModal
            open={deleteConfirmationOpen}
            onConfirm={handleDeleteConfirm}
            onClose={() => setDeleteConfirmationOpen(false)}
          />
        </Grid>
      </Grid>
      <AddEmployeeModal
        open={isAddApproverModalOpen}
        handleClose={handleCloseApproverModal}
        LBVFProgramId={null}
        ProgramId={null}
        onApproverSelect={handleApproverSelect}
        existingEmployeeIds={items.map(item => item.EmployeeId.toString())}
      />
    </Box>
  );
}
