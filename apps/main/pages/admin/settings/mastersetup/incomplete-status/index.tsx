import React, { useEffect, useState, useCallback } from 'react';
import {
  Typography,
  Grid,
  SwitchProps,
  Box,
  CircularProgress,
  FormControlLabel,
  Checkbox,
} from '@mui/material';
import TextField from '@mmhe/client/components/TextField';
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
  getDayStatusTypes,
} from '@api/admin/incompleteStatus';
import { useRouter } from 'next/router';
import ssrModule from '@modules/ssr';
import snackbar from '@modules/snackbar';
import DeleteConfirmationModal from '@components/DeleteModal';

import SvgDeleteIcon from '../../../../assets/actionIcons/delete.svg';
import { GetServerSideProps } from 'next';
import { Row } from 'jspdf-autotable';
import { Searchbar, Select } from '@mmhe/client';

import DownloadIcon from '@mui/icons-material/Download';
import EditModal from './editmodal';
import { sortBy } from 'lodash';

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

export default function Relationship(props: LabeledToggleProp) {
  const [editLBVFopen, setEditLBVFOpen] = useState(false);
  const [loading, setLoading] = useState(false);
  const handleEditLBVFOpen = (item: Item) => {
    setFormState(item);
    setEditLBVFOpen(true);
  };
  const handleEditLBVFClose = () => {
    setEditLBVFOpen(false);
    setFormState({
      IncompleteStatusId: 0,
      IncompleteStatus: '',
      Reason: '',
      Justification: '',
      IsAttachment: 0,
    });
  };

  const [keyword, setKeyword] = useState('');
  const [selectedProgram, setSelectedProgram] = useState<string | null>(null);
  const [items, setItems] = useState<Item[]>([]);
  const [formState, setFormState] = useState<{
    IncompleteStatusId: number;
    IncompleteStatus: string;
    Reason: string;
    Justification: string;
    IsAttachment: number;
  }>({
    IncompleteStatusId: 0,
    IncompleteStatus: '',
    Reason: '',
    Justification: '',
    IsAttachment: 0,
  });

  interface TypeOption {
    id: number;
    value: string;
    label: string;
  }
  const [successMessage, setSuccessMessage] = useState<string | null>(null);
  const router = useRouter();
  const [deleteConfirmationOpen, setDeleteConfirmationOpen] = useState(false);
  const [deleteDimesionId, setDeleteDimensionId] = useState<number | null>(
    null
  );

  const [IncompleteAttendanceTypeoptions, setIncompleteAttendanceTypeoptions] =
    useState<TypeOption[]>([]);

  const [totalCount, setTotalCount] = useState(0);
  const [debouncedKeyword, setDebouncedKeyword] = useState('');

  const [condition, setCondition] = useState<Condition>({
    paginationModel: { page: 1, pageSize: 10 },
    filters: [],
    sortModel: {
      sortBy: 'ModifiedDateFormat',
      orderBy: 'desc',
    } as unknown as SortModel,
  });

  // function for list API
  const fetchItems = async () => {
    setLoading(true);

    try {
      const { page, pageSize } = condition.paginationModel;
      const { data: fetchedItems, totalCount } = await getAllItems();
      setItems(
        fetchedItems.map(item => ({
          ...item,
          Status: item.Status || 2,
          ModifiedBy: item.ModifiedBy,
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
    }, 3000),
    []
  );

  // Handle search input change
  const handleSearchChange = (event: React.ChangeEvent<HTMLInputElement>) => {
    const value = event.target.value;
    setKeyword(value);
    debouncedSearch(value);
  };

  const isValidDimensionName = (name: string): boolean => {
    const regex = /^[A-Za-z0-9\s]+$/;
    return regex.test(name) && !/\d{4}[-/]\d{2}[-/]\d{2}/.test(name);
  };

  // Handle dropdown change for Day Status
  const handleDayStatusChange = (value: unknown) => {
    setFormState({
      ...formState,
      IncompleteStatus: value as string,
    });
  };

  const handleAttachmentChange = (
    event: React.ChangeEvent<HTMLInputElement>
  ) => {
    setFormState({
      ...formState,
      IsAttachment: event.target.checked ? 1 : 0,
    });
  };

  // function for create API
  const addForm = async (event: React.FormEvent) => {
    event.preventDefault();

    // if (!formState.IncompleteStatus.trim()) {
    //   snackbar.open('  Please Select Day Status', {
    //     variant: 'error',
    //   });
    //   return;
    // }
    // if (!formState.IncompleteStatus.trim()) {
    //   snackbar.open('Enter Incomplete Attendance Type Type', {
    //     variant: 'error',
    //   });
    //   return;
    // }

    if (!formState.Reason.trim()) {
      snackbar.open('Enter Valid Reason ', {
        variant: 'error',
      });
      return;
    }

    // if (!formState.Justification.trim()) {
    //   snackbar.open('Justification is required', {
    //     variant: 'error',
    //   });
    //   return;
    // }

    const itemData = {
      IncompleteStatus: formState.IncompleteStatus,
      Reason: formState.Reason,
      Justification: formState.Justification,
      IsAttachment: formState.IsAttachment,
    };
    try {
      const createdItem = await createItem(itemData);
      const message = `Incomplete Attendance Type created successfully`;
      snackbar.open(message);
      await fetchItems();
      setFormState({
        IncompleteStatusId: 0,
        IncompleteStatus: '',
        Reason: '',
        Justification: '',
        IsAttachment: 0,
      });
    } catch (error) {
      console.error('Error creating item:', error);
      const errorMessage = 'Incomplete Attendance Type already exists';
      snackbar.open({ message: errorMessage, variant: 'error' });
    }
  };

  // Fetch Incomplete Attendance Type options
  useEffect(() => {
    const fetchAttendanceType = async () => {
      try {
        const travelTypes = await getDayStatusTypes();
        const formattedOptions = travelTypes
          .filter((item: any) => item.Status === 1)
          .map((item: any) => ({
            id: Number(item.DayStatusId),
            value: item.DayStatusType,
            label: item.DayStatusType,
          }));
        setIncompleteAttendanceTypeoptions(formattedOptions);
      } catch (error) {
        console.error('Error fetching Attendance Type:', error);
        snackbar.open('Failed to fetch IncompleteAttendance Type', {
          variant: 'error',
        });
      }
    };
    fetchAttendanceType();
  }, []);

  // function for edit

  const editForm = async (event: React.FormEvent) => {
    event.preventDefault();

    if (!formState.IncompleteStatus.trim()) {
      snackbar.open('Incomplete Attendance Type is required', {
        variant: 'error',
      });
      return;
    }
    if (!formState.Reason.trim()) {
      snackbar.open('Reason is required', {
        variant: 'error',
      });
      return;
    }

    if (!isValidDimensionName(formState.IncompleteStatus)) {
      snackbar.open('Incomplete Attendance Type has Invalid format', {
        variant: 'error',
      });
      return;
    }

    // if (!formState.Justification.trim()) {
    //   snackbar.open('Justification is required', {
    //     variant: 'error',
    //   });
    //   return;
    // }

    const updatedItemData = {
      IncompleteStatus: formState.IncompleteStatus,
      Reason: formState.Reason,
      Justification: formState.Justification,
      IsAttachment: formState.IsAttachment || 0,
      // IsSalaryDeduction: formState.IsSalaryDeduction || 0,
    };

    try {
      const updatedItem = await updateItem(
        formState.IncompleteStatusId,
        updatedItemData
      );

      const message = `Incomplete Attendance Type updated successfully`;
      snackbar.open(message, { variant: 'success' });

      await fetchItems();

      setFormState({
        IncompleteStatusId: 0,
        IncompleteStatus: '',
        Reason: '',
        Justification: '',
        IsAttachment: 0,
      });

      handleEditLBVFClose();
    } catch (error: any) {
      console.error('Error updating item:', error);
      // Extract error message from the API response
      let errorMessage =
        'An error occurred while updating the Incomplete Attendance Type';

      if (error?.response?.data?.message) {
        errorMessage = error.response.data.message;
      } else if (error?.response?.data?.error) {
        errorMessage = error.response.data.error;
      } else if (error?.message) {
        errorMessage = error.message;
      } else if (typeof error === 'string') {
        // If error is a string
        errorMessage = error;
      }
      // Show error message in snackbar
      snackbar.open(errorMessage, { variant: 'error' });
    }
  };

  // function for delete with confirmation dialog
  const handleDeleteClick = (IncompleteStatusId: number) => {
    setDeleteDimensionId(IncompleteStatusId);
    setDeleteConfirmationOpen(true);
  };

  const handleDeleteConfirm = async () => {
    if (deleteDimesionId !== null) {
      try {
        await deleteItem(deleteDimesionId);
        const updatedItems = items.filter(
          item => item.IncompleteStatusId !== deleteDimesionId
        );
        setItems(updatedItems);
        snackbar.open('Incomplete Attendance Type Deleted successfully', {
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

  const handleToggleChange = async (
    giftRelationshipId: number,
    Status: boolean
  ) => {
    try {
      const newStatus = Status ? 1 : 2;

      const currentDimension = items.find(
        item => item.IncompleteStatusId === giftRelationshipId
      );
      const dimensionName = currentDimension ? currentDimension.IncompleteStatus : '';

      const updatedItemData = {
        DayStatus: dimensionName,
        Status: newStatus,
      };

      await updateStatusItem(giftRelationshipId, updatedItemData);

      setItems(prevItems =>
        prevItems.map(item =>
          item.IncompleteStatusId === giftRelationshipId
            ? { ...item, Status: newStatus }
            : item
        )
      );

      const statusLabel = newStatus === 1 ? 'Active' : 'Inactive';
      snackbar.open(`Incomplete Attendance Type updated to ${statusLabel}`);
    } catch (error) {
      console.error('Error updating mmhe status:', error);
      snackbar.open('Error updating mmhe status');
    }
  };

  const downloadCsv = async () => {
    try {
      setLoading(true);

      const { data: allItems } = await getAllItems();

      if (!allItems.length) {
        snackbar.open('No data available to download.', { variant: 'error' });
        return;
      }

      const csvData = allItems.map(item => ({
        DayStatus: item.IncompleteStatus,
        Reason: item.Reason || 'N/A',
        Justification: item.Justification || 'N/A',
        Attachment: item.IsAttachment === 1 ? 'Yes' : 'No',
        ModifiedBy: item.ModifiedBy,
        CreatedDate: item.CreatedDate || 'N/A',
      }));

      const csvContent =
        'data:text/csv;charset=utf-8,' +
        [
          'Incomplete Attendance Type,Reason,Justification,Salary Deduction,Attachment,Updated By,Updated On',
          ...csvData.map(row => Object.values(row).join(',')),
        ].join('\n');

      const encodedUri = encodeURI(csvContent);
      const link = document.createElement('a');
      link.setAttribute('href', encodedUri);
      link.setAttribute('download', 'Day_Status.csv');
      document.body.appendChild(link);
      link.click();
      document.body.removeChild(link);

      snackbar.open(
        'Incomplete Attendance Type List downloaded successfully.',
        {
          autoHideDuration: 2000,
        }
      );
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
        width: 80,
        renderCell: row => (
          <Box sx={{ padding: '8px' }}>
            <Toggle
              onChange={(event, checked) =>
                handleToggleChange(row.IncompleteStatusId, checked)
              }
              value={row.Status === 1}
            />
          </Box>
        ),
      },
      {
        headerName: 'Day Status',
        id: 'IncompleteStatus',
        width: 180,
        getSortValue: (row: any) => row.IncompleteStatus ?? '',
        getFilterValue: (row: any) => row.IncompleteStatus ?? '',
        getSearchValue: (row: any) => row.IncompleteStatus ?? '',
      },
      {
        headerName: 'Reason',
        id: 'Reason',
        width: 280,
        getSortValue: row => row.Reason ?? '',
        getFilterValue: row => row.Reason ?? '',
        getSearchValue: row => row.Reason ?? '',
      },
      {
        headerName: 'Justification',
        id: 'Justification',
        width: 280,
        getSortValue: row => row.Justification ?? '',
        getFilterValue: row => row.Justification ?? '',
        getSearchValue: row => row.Justification ?? '',
      },
      // {
      //   headerName: 'Salary Deduction',
      //   id: 'IsSalaryDeduction',
      //   width: 160,
      //   getSortValue: row => (row.IsSalaryDeduction === 1 ? 'Yes' : 'No'),
      //   getFilterValue: row => (row.IsSalaryDeduction === 1 ? 'Yes' : 'No'),
      //   getSearchValue: row => (row.IsSalaryDeduction === 1 ? 'Yes' : 'No'),
      //   renderCell: row => (row.IsSalaryDeduction === 1 ? 'Yes' : 'No'),
      // },
      {
        headerName: 'Attachment',
        id: 'IsAttachment',
        width: 130,
        getSortValue: row => (row.IsAttachment === 1 ? 'Yes' : 'No'),
        getFilterValue: row => (row.IsAttachment === 1 ? 'Yes' : 'No'),
        getSearchValue: row => (row.IsAttachment === 1 ? 'Yes' : 'No'),
        renderCell: row => (row.IsAttachment === 1 ? 'Yes' : 'No'),
      },
      {
        headerName: 'Updated By',
        id: 'ModifiedBy',
        width: 220,
        getSortValue: row => row.ModifiedBy ?? '',
        getFilterValue: row => row.ModifiedBy ?? '',
        getSearchValue: row => row.ModifiedBy ?? '',
        renderCell: row => row.ModifiedBy,
      },
      {
        headerName: 'Updated On',
        id: 'ModifiedDateFormat',
        width: 170,
        getSortValue: (row: any) => row.ModifiedDateFormat ?? '',
        getFilterValue: (row: any) => row.ModifiedDate ?? '',
        getSearchValue: (row: any) => row.ModifiedDate ?? '',
        renderCell: (row: any) => row.ModifiedDate ?? '',
      },
    ],
    initialCondition: condition,
  });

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
        handleDeleteClick(row.IncompleteStatusId);
      },
    },
  ];

  return (
    <Box>
      <Grid container spacing={2}>
        <Grid item sm={12} md={12} xs={12} lg={12}>
          <Typography
            sx={{ marginBottom: '5px', fontWeight: 700, color: '#0083C2' }}
          ></Typography>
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
                  <Grid container spacing={2}>
                    <Grid item sm={3} xs={12}>
                      <Select
                        label="Select Day Status"
                        value={formState.IncompleteStatus}
                        required
                        options={IncompleteAttendanceTypeoptions}
                        onChange={handleDayStatusChange}
                      />
                    </Grid>
                    <Grid item sm={2} xs={12}>
                      <TextField
                        label="Reason"
                        value={formState.Reason}
                        onChange={e =>
                          setFormState({
                            ...formState,
                            Reason: e.target.value,
                          })
                        }
                        required
                      />
                    </Grid>
                    <Grid item sm={2} xs={12}>
                      <TextField
                        label="Justification"
                        value={formState.Justification}
                        onChange={e =>
                          setFormState({
                            ...formState,
                            Justification: e.target.value,
                          })
                        }
                      />
                    </Grid>
                    {/* <Grid item sm={2} xs={12} mt={'0.5rem'}>
                      <FormControlLabel
                        control={
                          <Checkbox
                            checked={formState.IsSalaryDeduction === 1}
                            onChange={handleSalaryDeductionChange}
                          />
                        }
                        label="Salary Deduction"
                      />
                    </Grid> */}
                    <Grid item sm={2} xs={12} mt={'0.5rem'}>
                      <FormControlLabel
                        control={
                          <Checkbox
                            checked={formState.IsAttachment === 1}
                            onChange={handleAttachmentChange}
                          />
                        }
                        label="Attachment"
                      />
                    </Grid>
                    <Grid
                      item
                      sm={1}
                      xs={12}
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
              Incomplete Attendance Type List
            </Typography>
            <Box sx={{ display: 'flex', alignItems: 'center' }}>
              <Searchbar onChange={handleSearchChange} />
              <IconButton
                onClick={() => exportData('excel', 'Incomplete Status Type')}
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
          />

          <EditModal
            open={editLBVFopen}
            handleClose={handleEditLBVFClose}
            formState={formState}
            setFormState={setFormState}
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
