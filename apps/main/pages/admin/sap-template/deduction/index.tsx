import React, { useEffect, useState, useCallback } from 'react';
import Table from '@mmhe/client/components/Table';
import {
  Box,
  Button,
  FormControl,
  FormControlLabel,
  Grid,
  IconButton,
  InputLabel,
  MenuItem,
  Radio,
  RadioGroup,
  Checkbox,
  TextField,
  Typography,
  CircularProgress,
  Dialog,
  DialogActions,
  DialogContent,
  DialogContentText,
  DialogTitle,
} from '@mui/material';
import { DatePicker, Searchbar, Select } from '@mmhe/client';
import { constants } from '@mmhe/core';
import SvgDeleteIcon from '../../../assets/actionIcons/delete.svg';
import { SortModel, Condition } from '@mmhe/client/components/Table/types';
import { useClientTable } from '@components/CustomTable/utils';
import DownloadIcon from '@mui/icons-material/Download';
import CloseIcon from '@mui/icons-material/Close';
import { FontAwesomeIcon } from '@fortawesome/react-fontawesome';
import { faFilePdf } from '@fortawesome/free-solid-svg-icons';
import { GetServerSideProps } from 'next';
import UserContext from '@contexts/user/context';
import ssrModule from '@modules/ssr';
import * as XLSX from 'xlsx';
import {
  createItem,
  getAllItems,
  getFileInfo,
  deleteItem,
  Item,
  updateItem,
} from '@api/admin/deductionSAPTemplate';
import { getPayrollData, PayrollOption } from '@api/admin/updateDeduction';
import snackbar from '@modules/snackbar';

export const getServerSideProps: GetServerSideProps =
  ssrModule.getServerSideProps(async (context, user) => {
    return {
      props: {
        user,
      },
    };
  });

type SubmissionStatusType = keyof typeof constants.SubmissionStatus;

// Removed DateRange type and getCurrentWeekRange function as we're now using payroll period

function formatDateTime(dateString: string) {
  if (!dateString) return '';
  const date = new Date(dateString);
  // Get local time components
  const day = date.getDate().toString().padStart(2, '0');
  const month = (date.getMonth() + 1).toString().padStart(2, '0');
  const year = date.getFullYear();
  let hours = date.getHours();
  const minutes = date.getMinutes().toString().padStart(2, '0');
  const ampm = hours >= 12 ? 'PM' : 'AM';
  hours = hours % 12;
  if (hours === 0) hours = 12;
  const hourStr = hours.toString().padStart(2, '0');
  return `${day}/${month}/${year} @ ${hourStr}:${minutes} ${ampm}`;
}

export default function Relationship() {
  const [keyword, setKeyword] = useState('');
  const [displayMode, setDisplayMode] = useState('byEmployee');
  const [loading, setLoading] = useState(false);
  const [items, setItems] = useState<Item[]>([]);
  const [openDeleteDialog, setOpenDeleteDialog] = useState(false);
  const [recordToDelete, setRecordToDelete] = useState<any>(null);
  // Removed date range state as we're now using payroll period

  // Payroll state
  const [PayrollOptions, setPayrollOptions] = useState<PayrollOption[]>([]);
  const [loadingPayroll, setLoadingPayroll] = useState(false);
  const [formState, setFormState] = useState<{
    Payroll: {
      PayRollUpdateId: number;
      DateFrom: string;
      DateTo: string;
      Name: string;
      ClosingDate: string;
      PayrollStatus: string;
    } | null;
  }>({
    Payroll: null,
  });

  const [condition, setCondition] = useState<Condition>({
    paginationModel: { page: 1, pageSize: 10 },
    filters: [],
    sortModel: {
      sortBy: 'ModifiedDate',
      orderBy: 'DESC',
    } as SortModel,
  });

  const fetchItems = async () => {
    try {
      const response = await getAllItems();
      const formattedData = response.map((item: any) => ({
        ...item,
        id: item.DeductionTemplateId,
        templateName: item.TemplateName,
        fileInfoId: item.FileInfoId,
        download: item.FileInfoId ? `${item.TemplateName}` : 'N/A',
        status: item.TemplateStatus,
        isFinalData: item.IsFinalData,
        createdDate: item.CreatedDateFormat,
        createdBy: item.CreatedBy,
      }));
      setItems(formattedData);
    } catch (error) {
      console.error('Error fetching items:', error);
    }
  };

  // Fetch payroll options
  const fetchPayrollOptions = useCallback(async () => {
    setLoadingPayroll(true);
    try {
      const options = await getPayrollData();

      // Sort options by DateFrom in descending order (latest first)
      const sortedOptions = options.sort((a, b) => {
        // Parse DateFrom (DD/MM/YYYY format)
        const parseDate = (dateStr: string) => {
          const [day, month, year] = dateStr.split('/');
          return new Date(Number(year), Number(month) - 1, Number(day));
        };

        const dateA = parseDate(a.DateFrom);
        const dateB = parseDate(b.DateFrom);
        return dateB.getTime() - dateA.getTime();
      });

      setPayrollOptions(sortedOptions);

      // Auto-select current month's payroll period
      const currentDate = new Date();

      // Find payroll period that contains current date
      const currentPayroll = sortedOptions.find(option => {
        try {
          // Parse DateFrom and DateTo (DD/MM/YYYY format)
          const parseDate = (dateStr: string) => {
            const [day, month, year] = dateStr.split('/');
            return new Date(Number(year), Number(month) - 1, Number(day));
          };

          const fromDate = parseDate(option.DateFrom);
          const toDate = parseDate(option.DateTo);

          // Check if current date falls within the payroll period
          return currentDate >= fromDate && currentDate <= toDate;
        } catch (error) {
          console.warn('Error parsing payroll dates:', error);
          return false;
        }
      });

      if (currentPayroll) {
        setFormState(prev => ({
          ...prev,
          Payroll: {
            PayRollUpdateId: currentPayroll.PayRollUpdateId,
            DateFrom: currentPayroll.DateFrom,
            DateTo: currentPayroll.DateTo,
            Name: currentPayroll.Name,
            ClosingDate: currentPayroll.ClosingDate,
            PayrollStatus: currentPayroll.PayrollStatus,
          },
        }));
      }
    } catch (error: any) {
      console.error('Error fetching payroll options:', error.message || error);
      snackbar.open(
        `Error loading payroll options: ${error.message || 'Unknown error'}`,
        { variant: 'error' }
      );
    } finally {
      setLoadingPayroll(false);
    }
  }, []);

  useEffect(() => {
    fetchItems();
    fetchPayrollOptions();
  }, [fetchPayrollOptions]);

  const ROW_HEIGHT = 30;
  const TABLE_MIN_HEIGHT = 330;

  const { tableProps, downloadCsv, exportData } = useClientTable({
    keyword,
    rows: items,
    columns: [
      {
        headerName: 'Title',
        id: 'templateName',
        width: 320,
        getSortValue: (row: any) => row.templateName ?? '',
        getFilterValue: (row: any) => row.templateName ?? '',
        getSearchValue: (row: any) => row.templateName ?? '',
      },
      {
        headerName: 'Download',
        id: 'download',
        width: 380,
        getSortValue: (row: any) => row.download.toString() ?? '',
        getFilterValue: (row: any) => row.download.toString() ?? '',
        getSearchValue: (row: any) => row.download.toString() ?? '',
        renderCell: (row: any) => (
          <Box sx={{ display: 'flex', alignItems: 'center', gap: 1 }}>
            <a
              href={row.download}
              onClick={e => {
                e.preventDefault();
                handleFileInfoId(row.fileInfoId);
              }}
              style={{
                display: 'flex',
                alignItems: 'center',
                textDecoration: 'underline', // or 'none' if you want plain
                color: '#1976d2', // matches MUI primary color
                fontSize: '0.875rem',
                cursor: 'pointer',
              }}
            >
              {/* <DownloadIcon sx={{ fontSize: 18, marginRight: 4 }} /> */}
              {row.download}
            </a>
          </Box>
        ),
      },
      {
        headerName: 'Status',
        id: 'status',
        width: 100,
        getSortValue: (row: any) => row.status ?? '',
        getFilterValue: (row: any) => row.status ?? '',
        getSearchValue: (row: any) => row.status ?? '',
      },
      {
        headerName: 'Final Data',
        id: 'finalData',
        width: 120,
        getSortValue: (row: any) => row.IsFinalData === 0 ? 'Unchecked' : 'Checked',
        getFilterValue: (row: any) => row.IsFinalData === 0 ? 'Unchecked' : 'Checked',
        getSearchValue: (row: any) => row.IsFinalData === 0 ? 'Unchecked' : 'Checked',
        renderCell: (row: any) => (
          <Checkbox
            checked={row.IsFinalData}
            color="primary"
            inputProps={{ 'aria-label': 'Final Data Checkbox' }}
            onClick={() => handleFinalData(row)}
          />
        ),
      },
      {
        headerName: 'Created Date',
        id: 'CreatedDate',
        width: 180,
        getSearchValue: (row: any) => row.CreatedDateFormat ?? '',
        getFilterValue: (row: any) => row.CreatedDateFormat ?? '',
        getSortValue: (row: any) => row.CreatedDateFormat ?? '',
        renderCell: (row: any) => row.CreatedDateFormat,
      },
      {
        headerName: 'Updated On',
        id: 'ModifiedDate',
        width: 180,
        getSearchValue: (row: any) => row.ModifiedDateFormat ?? '',
        getFilterValue: (row: any) => row.ModifiedDateFormat ?? '',
        getSortValue: (row: any) => row.ModifiedDate ?? '',
        renderCell: (row: any) => row.ModifiedDateFormat,
      },
      {
        headerName: 'Created By',
        id: 'CreatedBy',
        width: 200,
        getSearchValue: (row: any) => row.createdBy ?? '',
        getFilterValue: (row: any) => row.createdBy ?? '',
        getSortValue: (row: any) => row.createdBy ?? '',
      },
      {
        headerName: 'Updated By',
        id: 'ModifiedBy',
        width: 200,
        getSearchValue: (row: any) => row.ModifiedBy ?? '',
        getFilterValue: (row: any) => row.ModifiedBy ?? '',
        getSortValue: (row: any) => row.ModifiedBy ?? '',
      },
    ],
    tableProps: {},
    initialCondition: condition,
  });

  const handleDelete = (row: any) => {
    setRecordToDelete(row);
    setOpenDeleteDialog(true);
  };

  const handleConfirmDelete = async () => {
    if (!recordToDelete) return;

    try {
      setLoading(true);
      const response = await deleteItem(recordToDelete.DeductionTemplateId);
      if (response.status === 'success') {
        snackbar.open({
          message: response.message,
          variant: 'success',
        });
        fetchItems();
      }
    } catch (error: any) {
      console.error('Error deleting deduction template:', error);
      snackbar.open({
        message: error.message || 'Unexpected Error.',
        variant: 'error',
      });
    } finally {
      setLoading(false);
      setOpenDeleteDialog(false);
      setRecordToDelete(null);
    }
  };

  const handleCancelDelete = () => {
    setOpenDeleteDialog(false);
    setRecordToDelete(null);
  };
  const smallIconStyle = { fontSize: '0.9rem' };
  const getActions = (row: any) => {
    if (!row.IsFinalData) {
      return [
        {
          icon: <SvgDeleteIcon width={16} height={16} />,
          label: 'Delete',
          onClick: () => handleDelete(row),
        },
      ];
    }
    return [];
  };

  const handleFileInfoId = async (fileInfoId: number) => {
    if (!fileInfoId) {
      snackbar.open({
        message: 'No file available for download.',
        variant: 'error',
      });
      return;
    }
    try {
      setLoading(true);
      const fileInfo = await getFileInfo(String(fileInfoId));
      if (fileInfo.status === 'success') {
        const fileInfoData = fileInfo.data;
        // Open in new tab and trigger download
        const url =
          fileInfoData.AttachementPath || fileInfoData.AttachementPath;
        if (url) {
          // Create a temporary anchor for download
          const link = document.createElement('a');
          link.href = url;
          link.target = '_blank';
          link.download = fileInfoData.Filename || 'file.xlsx';
          document.body.appendChild(link);
          link.click();
          document.body.removeChild(link);
        } else {
          snackbar.open({
            message: 'File URL not found.',
            variant: 'error',
          });
        }
      }
    } catch (error) {
      console.error('Error loading draft attachment:', error);
      snackbar.open('Error loading existing attachment', { variant: 'error' });
    } finally {
      setLoading(false);
    }
  };

  // Removed handleDateRangeChange as we're now using payroll period

  // Payroll change handler
  const handlePayrollChange = (value: string | null) => {
    if (value) {
      // Find the complete payroll object from options
      const selectedPayroll = PayrollOptions.find(
        option => option.value === value
      );

      setFormState({
        ...formState,
        Payroll: selectedPayroll
          ? {
            PayRollUpdateId: selectedPayroll.PayRollUpdateId,
            DateFrom: selectedPayroll.DateFrom,
            DateTo: selectedPayroll.DateTo,
            Name: selectedPayroll.Name,
            ClosingDate: selectedPayroll.ClosingDate,
            PayrollStatus: selectedPayroll.PayrollStatus,
          }
          : null,
      });
    } else {
      setFormState({
        ...formState,
        Payroll: null,
      });
    }
  };

  // Clear payroll function
  const handleClearPayroll = () => {
    setFormState({
      ...formState,
      Payroll: null,
    });
  };

  const handleCreate = async () => {
    if (!formState.Payroll) {
      snackbar.open({
        message: 'Please select a payroll period.',
        variant: 'error',
      });
      return;
    }

    try {
      // Convert Date or string (DD/MM/YYYY) to YYYY-MM-DD
      const formatToYMD = (input: Date | string): string => {
        let date: Date;

        // If already a Date object
        if (input instanceof Date) {
          date = input;
        } else {
          // If string in DD/MM/YYYY
          const [day, month, year] = input.split('/');
          date = new Date(Number(year), Number(month) - 1, Number(day));
        }

        // Format as YYYY-MM-DD
        const yyyy = date.getFullYear();
        const mm = String(date.getMonth() + 1).padStart(2, '0');
        const dd = String(date.getDate()).padStart(2, '0');

        return `${yyyy}-${mm}-${dd}`;
      };

      const response = await createItem({
        startDate: formatToYMD(formState.Payroll.DateFrom),
        endDate: formatToYMD(formState.Payroll.DateTo),
        deductedPayrollPeriodId: formState.Payroll.PayRollUpdateId,
      });

      if (response.status === 'success'
        // response.data.count === 0
      ) {
        snackbar.open({
          message: response.message,
          variant: 'success',
        });
        fetchItems();
      } else if (response.status === 'success' && response.data.template) {
        snackbar.open({
          message: response.data.message,
          // `Deduction template created successfully.`,
          variant: 'success',
        });
        fetchItems();
      }
    } catch (error: any) {
      console.error('Error creating deduction template:', error);
      snackbar.open({
        message: error.message || 'Unexpected Error.',
        variant: 'error',
      });
    }
  };

  const handleFinalData = async (row: any) => {
    if (!row.DeductionTemplateId) {
      snackbar.open({
        message: 'Invalid template ID.',
        variant: 'error',
      });
      return;
    }

    if (!row.IsFinalData) {
      const alreadyChecked = items.find(item => item.IsFinalData && item.DeductionTemplateId !== row.DeductionTemplateId);
      if (alreadyChecked) {
        snackbar.open({
          message: 'Only one record can be marked as final data.',
          variant: 'error',
        });
        return;
      }
    }

    try {
      setLoading(true);
      const response = await updateItem(row.DeductionTemplateId, {
        IsFinalData: row.IsFinalData ? 0 : 1,
      });
      if (response.status === 'success') {
        snackbar.open({
          message: response.message,
          variant: 'success',
        });
        fetchItems();
      }
    } catch (error: any) {
      console.error('Error updating final data status:', error);
      snackbar.open({
        message: error.message || 'Unexpected Error.',
        variant: 'error',
      });
    } finally {
      setLoading(false);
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
            <Box>
              <Grid
                container
                columns={15}
                spacing={1}
                sx={{ alignItems: 'center' }}
              >
                {/* First row of filters */}
                <Grid item xs={15} sm={6}>
                  <Box
                    sx={{
                      display: 'flex',
                      alignItems: 'center',
                      width: '100%',
                    }}
                  >
                    <Select
                      label="Payroll Period Start - Period Period End"
                      options={PayrollOptions}
                      value={
                        formState.Payroll
                          ? `${formState.Payroll.DateFrom}-${formState.Payroll.DateTo}`
                          : null
                      }
                      onChange={value => handlePayrollChange(value)}
                      fullWidth
                    />
                    {/* {formState.Payroll && (
                      <IconButton
                        aria-label="Clear Payroll Period"
                        size="small"
                        onClick={handleClearPayroll}
                        sx={{
                          ml: 1,
                          bgcolor: 'white',
                          '&:hover': { bgcolor: '#eee' },
                          flexShrink: 0,
                        }}
                      >
                        <CloseIcon fontSize="small" />
                      </IconButton>
                    )} */}
                  </Box>
                </Grid>

                <Grid item xs={15} sm={4}>
                  {/* Container for buttons - aligned to the right */}
                  <Button
                    color="success"
                    variant="contained"
                    onClick={handleCreate}
                  >
                    Generate
                  </Button>
                </Grid>
              </Grid>
              {/* <Grid
                container
                columns={15}
                spacing={1}
                sx={{ alignItems: 'center' }}
              >
                <Grid item xs={12} sm={3}>
                  <FormControlLabel
                    control={<Checkbox checked />}
                    label="View Final Data (already paid)"
                  />
                </Grid>
              </Grid> */}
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
              mt: 1,
              mb: 1,
            }}
          >
            <Typography sx={{ fontWeight: 700, color: '#0083C2' }}>
              SAP Template For Deduction
            </Typography>
          </Box>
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
            minHeight={TABLE_MIN_HEIGHT}
            rowMinHeight={ROW_HEIGHT}
            getActions={getActions}
          />
        </Grid>
      </Grid>

      {/* Delete Confirmation Dialog */}
      <Dialog
        open={openDeleteDialog}
        onClose={handleCancelDelete}
        aria-labelledby="delete-dialog-title"
        aria-describedby="delete-dialog-description"
        maxWidth="sm"
      >
        <DialogTitle id="delete-dialog-title">Confirm Delete</DialogTitle>
        <DialogContent>
          <DialogContentText id="delete-dialog-description">
            Are you sure you want to delete this deduction SAP template?
          </DialogContentText>
        </DialogContent>
        <DialogActions>
          <Button
            onClick={handleCancelDelete}
            color="warning"
            variant="outlined"
          >
            Cancel
          </Button>
          <Button
            onClick={handleConfirmDelete}
            color="error"
            variant="contained"
            disabled={loading}
          >
            {loading ? 'Deleting...' : 'Delete'}
          </Button>
        </DialogActions>
      </Dialog>
    </Box>
  );
}
