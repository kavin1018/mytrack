import React, { useEffect, useState, useCallback } from 'react';
import {
  Typography,
  Grid,
  SwitchProps,
  Box,
  CircularProgress,
} from '@mui/material';
import TextField from '@mmhe/client/components/TextField';
import { DatePicker } from '@mmhe/client';
import {
  IndicatorStatusType,
  StatusIndicator,
} from '@mmhe/client/components/Indicator/index';
import Button from '@mmhe/client/components/Button';
import Table from '@mmhe/client/components/Table';
import { SortModel, Condition } from '@mmhe/client/components/Table/types';
import debounce from 'lodash/debounce';
import Toggle from '@mmhe/client/components/Toggles/index';
import { constants } from '@mmhe/core';
import { useClientTable } from '@components/CustomTable/utils';
import { FontAwesomeIcon } from '@fortawesome/react-fontawesome';
import { faEdit, faTrash } from '@fortawesome/free-solid-svg-icons';
import IconButton from '@mmhe/client/components/IconButtons';
import {
  getAllItems,
  createItem,
  updateItem,
  deleteItem,
  updateStatusItem,
  Item,
} from '@api/admin/payrollupdate';
import { useRouter } from 'next/router';
import ssrModule from '@modules/ssr';
import snackbar from '@modules/snackbar';
import DeleteConfirmationModal from '@components/DeleteModal';

import SvgDeleteIcon from '../../../../assets/actionIcons/delete.svg';
import { GetServerSideProps } from 'next';
import { Row } from 'jspdf-autotable';
import { Searchbar } from '@mmhe/client';

import DownloadIcon from '@mui/icons-material/Download';
import EditModal from './editmodal';

export const getServerSideProps: GetServerSideProps =
  ssrModule.getServerSideProps(async (context, user) => {
    return {
      props: {
        user,
      },
    };
  });
const ROW_HEIGHT = 30;
const TABLE_MIN_HEIGHT = 330;

type SubmissionStatusType = keyof typeof constants.SubmissionStatus;

type LabeledToggleProp = {
  onChange: (
    event: React.ChangeEvent<HTMLInputElement>,
    checked: boolean
  ) => void;
  value?: boolean;
  label?: string;
  color?: SwitchProps['color'];
};

// Separate type for editing (without PayrollStatus)
type EditFormState = {
  PayRollUpdateId: number;
  Name: string;
  DateFrom: any;
  DateTo: any;
  ClosingDate: any;
};

export default function Relationship(props: LabeledToggleProp) {
  const [editLBVFopen, setEditLBVFOpen] = useState(false);
  const [loading, setLoading] = useState(false);

  const mapStatusToIndicatorType = (status: string): IndicatorStatusType => {
    switch (status) {
      case 'Approved':
        return 'APPROVED';
      case 'Pending':
        return 'PENDING';
      case 'Submitted':
        return 'ACTIVE';
      case 'Yet to Start':
        return 'INACTIVE';
      case 'Completed':
        return 'COMPLETED';
      case 'Cancelled':
        return 'CANCELLED';
      case 'ongoing':
        return 'PENDING';
      case 'Rejected':
        return 'REJECTED';
      case 'Verified':
        return 'INACTIVE';
      case 'Draft':
        return 'DRAFT';
      default:
        return status as IndicatorStatusType;
    }
  };

  const capitalizedStatus = (str: string | undefined) => {
    if (!str) return ''; // Return an empty string if str is undefined or null
    return str.charAt(0).toUpperCase() + str.slice(1);
  };
  const handleEditLBVFOpen = (item: Item) => {
    // Helper function to convert DD/MM/YYYY string to Date object (same as in EditModal)
    const convertApiStringToDate = (
      apiDateString: string | undefined | null
    ): Date | null => {
      if (
        !apiDateString ||
        typeof apiDateString !== 'string' ||
        apiDateString.trim() === ''
      ) {
        return null;
      }

      try {
        const trimmedDate = apiDateString.trim();

        // Check if it matches DD/MM/YYYY format
        if (
          trimmedDate.length !== 10 ||
          trimmedDate.charAt(2) !== '/' ||
          trimmedDate.charAt(5) !== '/'
        ) {
          console.warn(
            'Date string does not match DD/MM/YYYY format:',
            apiDateString
          );
          return null;
        }

        const dayStr = trimmedDate.substring(0, 2);
        const monthStr = trimmedDate.substring(3, 5);
        const yearStr = trimmedDate.substring(6, 10);

        if (
          !/^\d{2}$/.test(dayStr) ||
          !/^\d{2}$/.test(monthStr) ||
          !/^\d{4}$/.test(yearStr)
        ) {
          console.warn('Date parts are not numeric:', {
            dayStr,
            monthStr,
            yearStr,
          });
          return null;
        }

        const day = parseInt(dayStr, 10);
        const month = parseInt(monthStr, 10) - 1; // Month is 0-indexed
        const year = parseInt(yearStr, 10);

        if (
          day < 1 ||
          day > 31 ||
          month < 0 ||
          month > 11 ||
          year < 1900 ||
          year > 2100
        ) {
          console.warn('Invalid date values:', { day, month: month + 1, year });
          return null;
        }

        // Create date at noon to avoid timezone issues
        const date = new Date(year, month, day, 12, 0, 0, 0);

        if (
          date.getFullYear() !== year ||
          date.getMonth() !== month ||
          date.getDate() !== day
        ) {
          console.warn('Invalid date created:', apiDateString);
          return null;
        }

        return date;
      } catch (error) {
        console.error(
          'Error converting API string to date:',
          error,
          apiDateString
        );
        return null;
      }
    };

    // Helper function to format dates properly
    const formatDateForPicker = (dateValue: any) => {
      if (!dateValue) return null;

      // If it's already a Date object, return as-is
      if (dateValue instanceof Date) {
        return dateValue;
      }

      // If it's a string in DD/MM/YYYY format, convert it
      if (typeof dateValue === 'string') {
        return convertApiStringToDate(dateValue);
      }

      // For any other format, try to convert to Date
      try {
        const date = new Date(dateValue);
        return isNaN(date.getTime()) ? null : date;
      } catch (error) {
        console.warn('Could not parse date:', dateValue);
        return null;
      }
    };

    // Create edit form state with properly formatted dates
    const editFormState: EditFormState = {
      PayRollUpdateId: item.PayRollUpdateId,
      Name: item.Name,
      DateFrom: formatDateForPicker(item.DateFrom),
      DateTo: formatDateForPicker(item.DateTo),
      ClosingDate: formatDateForPicker(item.ClosingDate),
    };

    setEditFormState(editFormState);
    setEditLBVFOpen(true);
  };

  const handleEditLBVFClose = () => setEditLBVFOpen(false);

  const [keyword, setKeyword] = useState('');
  const [selectedProgram, setSelectedProgram] = useState<string | null>(null);
  const [items, setItems] = useState<Item[]>([]);
  const [formState, setFormState] = useState<{
    PayRollUpdateId: number;
    DateFrom: any;
    DateTo: any;
    ClosingDate: any;
    PayrollStatus: string;
    Name: string;
  }>({
    PayRollUpdateId: 0,
    DateFrom: '',
    DateTo: '',
    ClosingDate: '',
    PayrollStatus: '',
    Name: '',
  });

  // Separate state for editing
  const [editFormState, setEditFormState] = useState<EditFormState>({
    PayRollUpdateId: 0,
    Name: '',
    DateFrom: '',
    DateTo: '',
    ClosingDate: '',
  });

  const [successMessage, setSuccessMessage] = useState<string | null>(null);
  const router = useRouter();
  const [deleteConfirmationOpen, setDeleteConfirmationOpen] = useState(false);
  const [deleteDimesionId, setDeleteDimensionId] = useState<number | null>(
    null
  );

  const [totalCount, setTotalCount] = useState(0);
  const [debouncedKeyword, setDebouncedKeyword] = useState('');

  const [condition, setCondition] = useState<Condition>({
    paginationModel: { page: 1, pageSize: 10 },
    filters: [],
    sortModel: {
      sortBy: 'ModifiedDateFormat',
      orderBy: 'DESC',
    } as SortModel, // Initialize as an empty array of SortModel type
  });

  // function for list API
  const fetchItems = async () => {
    setLoading(true);

    try {
      const { page, pageSize } = condition.paginationModel;
      const { data: fetchedItems, totalCount } = await getAllItems();
      setItems(
        fetchedItems.map((item: any) => ({
          ...item,
          Status: item.Status || 2, // Provide a default value if Status is not present
          ModifiedDateFormat: item.ModifiedDateFormat,
          DateFromFormat: item.DateFromFormat,
          DateToFormat: item.DateToFormat,
          ClosingDateFormat: item.ClosingDateFormat,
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
    fetchItems();
  }, []);

  const handleConditionChange = (
    newCondition: any,
    changedProperties: string[]
  ) => {
    setCondition(newCondition);
  };

  // Create a debounced function
  const debouncedSearch = useCallback(
    debounce((value: string) => {
      setDebouncedKeyword(value);
    }, 3000), // 300ms delay
    []
  );

  // Handle search input change
  const handleSearchChange = (event: React.ChangeEvent<HTMLInputElement>) => {
    const value = event.target.value;
    setKeyword(value);
    debouncedSearch(value);
  };

  //

  const isValidDimensionName = (name: string): boolean => {
    // Regular expression to match only alphabets, numbers, and spaces
    const regex = /^[A-Za-z0-9\s]+$/;
    // Check if the name matches the regex
    return regex.test(name) && !/\d{4}[-/]\d{2}[-/]\d{2}/.test(name);
  };
  // function for create API
  const addForm = async (event: React.FormEvent) => {
    event.preventDefault();

    if (!formState.Name.trim()) {
      snackbar.open('Payroll Name is required', {
        variant: 'error',
      });
      return;
    }

    // Helper function to create timezone-safe dates
    const createTimezoneSafeDate = (date: any) => {
      if (!date) return null;

      if (date instanceof Date) {
        // Create a new date with the same year, month, day but at noon to avoid timezone issues
        return new Date(date.getFullYear(), date.getMonth(), date.getDate(), 12, 0, 0, 0);
      }

      return date;
    };

    // Process dates to avoid timezone issues
    const processedDateFrom = createTimezoneSafeDate(formState.DateFrom);
    const processedDateTo = createTimezoneSafeDate(formState.DateTo);
    const processedClosingDate = createTimezoneSafeDate(formState.ClosingDate);

    const today = new Date();
    today.setHours(12, 0, 0, 0); // Set to noon to avoid timezone issues

    const payRollStatus = processedClosingDate
      ? today < processedClosingDate
        ? 'Pending'
        : 'Completed'
      : '';

    const itemData = {
      DateFrom: processedDateFrom,
      DateTo: processedDateTo,
      ClosingDate: processedClosingDate,
      Name: formState.Name,
      PayrollStatus: payRollStatus,
    };
    try {
      const createdItem = await createItem(itemData);

      const message = `Payroll Update created successfully`;
      snackbar.open(message);
      await fetchItems();
      setFormState({
        PayRollUpdateId: 0,
        DateFrom: '',
        DateTo: '',
        ClosingDate: '',
        PayrollStatus: '',
        Name: '',
      });
    } catch (error) {
      console.error('Error creating item:', error);
      const errorMessage = 'Incomplete Attendance Type already exists';
      snackbar.open({ message: errorMessage, variant: 'error' });
    }
  };
  //

  // function for edit
  const editForm = async (event: React.FormEvent) => {
    event.preventDefault();

    if (!editFormState.Name.trim()) {
      snackbar.open('Payroll Name is required', {
        variant: 'error',
      });
      return;
    }

    const updatedItemData = {
      Name: editFormState.Name,
      DateFrom: editFormState.DateFrom,
      DateTo: editFormState.DateTo,
      ClosingDate: editFormState.ClosingDate,
    };
    try {
      const updatedItem = await updateItem(
        editFormState.PayRollUpdateId,
        updatedItemData
      );
      const message = `Payroll updated successfully`;
      snackbar.open(message);
      await fetchItems();
      setEditFormState({
        PayRollUpdateId: 0,
        Name: '',
        DateFrom: '',
        DateTo: '',
        ClosingDate: '',
      });
      handleEditLBVFClose();
    } catch (error: any) {
      console.error('Error updating item:', error);
      let errorMessage = 'Unexpected error';
      if (error.response && error.response.data) {
        errorMessage = error.response.data.message || 'Error updating item';
      }
      snackbar.open({
        message: errorMessage,
        variant: 'error',
      });
    }
  };
  //

  // function for delete with confirmation dialog
  const handleDeleteClick = (PayRollUpdateId: number) => {
    setDeleteDimensionId(PayRollUpdateId);
    setDeleteConfirmationOpen(true);
  };

  const handleDeleteConfirm = async () => {
    if (deleteDimesionId !== null) {
      try {
        await deleteItem(deleteDimesionId);
        const updatedItems = items.filter(
          item => item.PayRollUpdateId !== deleteDimesionId
        );
        setItems(updatedItems);
        snackbar.open('Payroll Update Deleted successfully', {
          variant: 'success',
        });
        fetchItems();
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

  const handleToggleChange = async (
    giftRelationshipId: number,
    Status: boolean
  ) => {
    try {
      const newStatus = Status ? 1 : 2;

      const currentDimension = items.find(
        item => item.PayRollUpdateId === giftRelationshipId
      );
      const dimensionName = currentDimension ? currentDimension.DateFrom : '';

      const updatedItemData = {
        DateFrom: dimensionName,
        Status: newStatus,
      };

      await updateStatusItem(giftRelationshipId, updatedItemData);

      // Update the local state
      setItems(prevItems =>
        prevItems.map(item =>
          item.PayRollUpdateId === giftRelationshipId
            ? { ...item, Status: newStatus }
            : item
        )
      );

      const statusLabel = newStatus === 1 ? 'Active' : 'Inactive';
      snackbar.open(`Incomplete Status  updated to ${statusLabel}`);
    } catch (error) {
      console.error('Error updating mmhe status:', error);
      snackbar.open('Error updating mmhe status');
    }
  };

  const downloadCsv = async () => {
    try {
      setLoading(true);

      // Fetch all data (assuming API supports fetching all items)
      const { data: allItems } = await getAllItems(); // Fetching large pageSize

      if (!allItems.length) {
        snackbar.open('No data available to download.', { variant: 'error' });
        return;
      }

      // Format data for CSV
      const csvData = allItems.map(item => ({
        DateFrom: item.DateFrom,
        ModifiedBy: item.ModifiedBy || 'N/A',
        CreatedDate: item.CreatedDate || 'N/A',
      }));

      // Convert data to CSV format
      const csvContent =
        'data:text/csv;charset=utf-8,' +
        [
          'DateFrom,Updated By,Updated On',
          ...csvData.map(row => Object.values(row).join(',')),
        ].join('\n');

      // Create a download link
      const encodedUri = encodeURI(csvContent);
      const link = document.createElement('a');
      link.setAttribute('href', encodedUri);
      link.setAttribute('download', 'Incomplete_Attendance_Type.csv');
      document.body.appendChild(link);
      link.click();
      document.body.removeChild(link);

      snackbar.open('Incomplete Attendance List downloaded successfully.', {
        autoHideDuration: 2000,
      });
    } catch (error) {
      console.error('Error downloading full data:', error);
      snackbar.open('Error downloading CSV', { variant: 'error' });
    } finally {
      setLoading(false);
    }
  };

  const formatDateTime = (d: any) => {
    const [day, month, year] = d.split('/');
    const now = new Date();
    return `${year}-${month}-${day} ${now
      .getHours()
      .toString()
      .padStart(2, '0')}:${now.getMinutes().toString().padStart(2, '0')}:${now
        .getSeconds()
        .toString()
        .padStart(2, '0')}`;
  };

  const { tableProps, exportData } = useClientTable({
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
                handleToggleChange(row.PayRollUpdateId, checked)
              }
              value={row.Status === 1}
            />
          </Box>
        ),
      },
      // Replace your existing payroll period column with this:
      {
        headerName: 'Payroll Period',
        id: 'payrollPeriod',
        width: 250,
        getFilterValue: (row: any) => `${row.DateFromFormat} - ${row.DateToFormat}`,
        getSortValue: (row: any) => `${row.DateFromFormat} - ${row.DateToFormat}`, // You can sort by DateFrom
        renderCell: row => {
          // Format the dates if they exist
          const formatDate = (dateString: string | number | Date) => {
            if (!dateString) return '';

            // If the date is already a formatted string, return as-is
            if (typeof dateString === 'string') {
              return dateString;
            }

            // If it's a Date object, format it
            if (dateString instanceof Date) {
              return dateString.toLocaleDateString(); // or use your preferred format
            }

            // If it's an ISO string or other format, convert to Date first
            try {
              const date = new Date(dateString);
              return date.toLocaleDateString();
            } catch (error) {
              return dateString; // Return original if conversion fails
            }
          };

          const dateFrom = formatDate(row.DateFrom);
          const dateTo = formatDate(row.DateTo);

          // Combine the dates with a separator
          if (dateFrom && dateTo) {
            return `${dateFrom} - ${dateTo}`;
          } else if (dateFrom) {
            return `From: ${dateFrom}`;
          } else if (dateTo) {
            return `To: ${dateTo}`;
          } else {
            return 'N/A';
          }
        },
        getSearchValue: row => row.DateFrom + ' - ' + row.DateTo,
      },

      {
        headerName: 'Name',
        id: 'Name',
        width: 150,
        getSortValue: row => row.Name,
        getSearchValue: row => row.Name || '',
        getFilterValue: row => row.Name || '',
      },
      {
        headerName: 'Closing Date',
        id: 'ClosingDate',
        width: 150,
        getSortValue: (row: any) => row.ClosingDateFormat,
        getSearchValue: row => row.ClosingDate || '',
        getFilterValue: row => row.ClosingDate || '',
      },
      {
        headerName: 'Payroll Status',
        id: 'PayrollStatus',
        width: 180,
        getSortValue: row => row.PayrollStatus,
        renderCell: row => (
          <StatusIndicator
            label={capitalizedStatus(row.PayrollStatus)}
            type={mapStatusToIndicatorType(row.PayrollStatus)}
          />
        ),
        getSearchValue: row => row.PayrollStatus || '',
        getFilterValue: row => capitalizedStatus(row.PayrollStatus) || '',
      },
      {
        headerName: 'Updated By',
        id: 'ModifiedBy',
        width: 300,
        getSortValue: row => row.ModifiedBy,
        getSearchValue: row => row.ModifiedBy || '',
        getFilterValue: row => row.ModifiedBy || '',
      },
      {
        headerName: 'Updated On',
        id: 'ModifiedDateFormat',
        width: 200,
        getSortValue: (row: any) => row.ModifiedDateFormat,
        getSearchValue: (row: any) => row.ModifiedDate || '',
        getFilterValue: (row: any) => row.ModifiedDate || '',
        renderCell: (row: any) => row.ModifiedDate ?? ''

      },
    ],
    initialCondition: condition,
  });

  // Hovering icons
  const smallIconStyle = { fontSize: '0.9rem' };
  const getActions = (row: any) => [
    {
      icon: <FontAwesomeIcon icon={faEdit} style={smallIconStyle} />,
      label: 'Edit',
      onClick: () => {
        handleEditLBVFOpen(row);
      },
    },
    {
      icon: <SvgDeleteIcon width={16} height={16} />,
      label: 'Delete',
      onClick: () => {
        handleDeleteClick(row.PayRollUpdateId);
      },
    },
  ];

  return (
    <Box>
      <Grid container spacing={2}>
        <Grid item sm={12} md={12} xs={12} lg={12}>
          <Typography
            sx={{ marginBottom: '5px', fontWeight: 700, color: '#0083C2' }}
          >
            {/* Add Payroll Update */}
          </Typography>
          <Box
            sx={{
              padding: 2,
              borderRadius: '10px',
              border: '1px solid rgb(221, 221, 221)',
              backgroundColor: 'rgb(255, 255, 255)',
              minHeight: 'auto',
            }}
          >
            <Box>
              <form onSubmit={addForm}>
                <Box>
                  <Grid container spacing={2} columns={15}>
                    <Grid item sm={3} xs={15}>
                      <DatePicker
                        label="Date from "
                        value={formState.DateFrom}
                        onChange={value =>
                          setFormState({
                            ...formState,
                            DateFrom: value,
                          })
                        }
                        // disableBefore={new Date()}
                        required
                      />
                    </Grid>
                    <Grid item sm={3} xs={15}>
                      <DatePicker
                        label="Date To "
                        value={formState.DateTo}
                        onChange={value =>
                          setFormState({
                            ...formState,
                            DateTo: value,
                          })
                        }
                        required
                        disableBefore={formState.DateFrom || new Date()}
                      />
                    </Grid>
                    <Grid item sm={3} xs={15}>
                      <DatePicker
                        label="Closing Date"
                        value={formState.ClosingDate}
                        onChange={value =>
                          setFormState({
                            ...formState,
                            ClosingDate: value,
                          })
                        }
                        disableBefore={formState.DateTo || new Date()}
                        required
                      />
                    </Grid>
                    <Grid item sm={3} xs={15}>
                      <TextField
                        label="Name "
                        value={formState.Name}
                        onChange={e =>
                          setFormState({
                            ...formState,
                            Name: e.target.value,
                          })
                        }
                        required
                      />
                    </Grid>

                    <Grid
                      item
                      sm={12}
                      md={12}
                      xs={12}
                      lg={2}
                      sx={{ mt: 1, textAlign: { xs: 'center', sm: 'end' } }}
                    >
                      <Button
                        color="primary"
                        variant="contained"
                        onClick={addForm}
                      >
                        Create
                      </Button>
                    </Grid>
                  </Grid>
                </Box>
              </form>
            </Box>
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
            <Typography
              sx={{ marginBottom: '5px', fontWeight: 700, color: '#0083C2' }}
            >
              Payroll Update List
            </Typography>
            <Box sx={{ display: 'flex', alignItems: 'center' }}>
              {/* <Searchbar onChange={e => setKeyword(e.target.value)} />
               */}
              <Searchbar onChange={handleSearchChange} />
              <IconButton
                onClick={() => exportData('excel', 'Payroll_Update')}
                title="Download CSV"
                label={'Download CSV'}
                icon={<DownloadIcon />}
              ></IconButton>
            </Box>
          </Box>

          <Table
            {...tableProps}
            getActions={getActions}
            loading={loading}
            minHeight={TABLE_MIN_HEIGHT}
            rowMinHeight={ROW_HEIGHT}
          // noDataImageSource={'submission'}
          />
          <EditModal
            open={editLBVFopen}
            handleClose={handleEditLBVFClose}
            formState={editFormState}
            setFormState={setEditFormState}
            handleSave={editForm}
          />
          <DeleteConfirmationModal
            open={deleteConfirmationOpen}
            onConfirm={handleDeleteConfirm}
            onClose={() => setDeleteConfirmationOpen(false)}
          />
        </Grid>
      </Grid>
    </Box>
  );
}
