import React, { useEffect, useState, useCallback } from 'react';
import {
  Typography,
  Grid,
  SwitchProps,
  Box,
  FormControlLabel,
  Checkbox,
  CircularProgress,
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
} from '@api/admin/dayStatus';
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
import { orderBy, sortBy } from 'lodash';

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
      DayStatusId: 0,
      DayStatusType: '',
      IsSalaryDeduction: 0,
    });
  };

  const [keyword, setKeyword] = useState('');
  const [selectedProgram, setSelectedProgram] = useState<string | null>(null);
  const [items, setItems] = useState<Item[]>([]);
  const [formState, setFormState] = useState<{
    DayStatusId: number;
    DayStatusType: string;
    IsSalaryDeduction: number;
  }>({
    DayStatusId: 0,
    DayStatusType: '',
    IsSalaryDeduction: 0,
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
      sortBy: 'ModifiedDate',
      orderBy: 'desc',
    } as unknown as SortModel, // Initialize as an empty array of SortModel type
  });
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

  // function for list API
  const fetchItems = async () => {
    setLoading(true);

    try {
      const { page, pageSize } = condition.paginationModel;
      const { data: fetchedItems, totalCount } = await getAllItems();
      setItems(
        fetchedItems.map(item => ({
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

    if (!formState.DayStatusType.trim()) {
      snackbar.open('Day Status is required', {
        variant: 'error',
      });
      return;
    }

    const itemData = {
      Name: formState.DayStatusType,
      IsSalaryDeduction: formState.IsSalaryDeduction || 0,
    };
    try {
      const createdItem = await createItem(itemData);

      const message = `Day Status created successfully`;
      snackbar.open(message);
      await fetchItems();
      setFormState({
        DayStatusId: 0,
        DayStatusType: '',
        IsSalaryDeduction: 0,
      });
    } catch (error) {
      console.error('Error creating item:', error);
      const errorMessage = 'Day Status already exists';
      snackbar.open({ message: errorMessage, variant: 'error' });
    }
  };
  //

  // function for edit
  const editForm = async (event: React.FormEvent) => {
    event.preventDefault();

    if (!formState.DayStatusType.trim()) {
      snackbar.open('Day Status is required', {
        variant: 'error',
      });
      return;
    }
    if (!isValidDimensionName(formState.DayStatusType)) {
      snackbar.open('Day Status has Invalid format', {
        variant: 'error',
      });
      return;
    }

    const updatedItemData = {
      Name: formState.DayStatusType,
      IsSalaryDeduction: formState.IsSalaryDeduction || 0,
    };
    try {
      const updatedItem = await updateItem(
        formState.DayStatusId,
        updatedItemData
      );

      const message = `Day Status updated successfully`;

      snackbar.open(message);
      await fetchItems();
      setFormState({
        DayStatusId: 0,
        DayStatusType: '',
        IsSalaryDeduction: 0,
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
  const handleDeleteClick = (DayStatusId: number) => {
    setDeleteDimensionId(DayStatusId);
    setDeleteConfirmationOpen(true);
  };

  const handleDeleteConfirm = async () => {
    if (deleteDimesionId !== null) {
      try {
        await deleteItem(deleteDimesionId);
        const updatedItems = items.filter(
          item => item.DayStatusId !== deleteDimesionId
        );
        setItems(updatedItems);
        snackbar.open('Day Status Deleted successfully', {
          variant: 'error',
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
        item => item.DayStatusId === giftRelationshipId
      );
      const dimensionName = currentDimension ? currentDimension.Name : '';

      const updatedItemData = {
        Name: dimensionName,
        Status: newStatus,
      };

      await updateStatusItem(giftRelationshipId, updatedItemData);

      // Update the local state
      setItems(prevItems =>
        prevItems.map(item =>
          item.DayStatusId === giftRelationshipId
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
        Name: item.Name,
        ModifiedBy: item.ModifiedBy || 'N/A',
        CreatedDate: item.CreatedDate || 'N/A',
      }));

      // Convert data to CSV format
      const csvContent =
        'data:text/csv;charset=utf-8,' +
        [
          'Name,Updated By,Updated On',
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
                handleToggleChange(row.DayStatusId, checked)
              }
              value={row.Status === 1}
            />
          </Box>
        ),
      },
      {
        headerName: 'Day Status',
        id: 'DayStatusType',
        width: 400,
        getFilterValue: (row: any) => row.DayStatusType ?? '',
        getSortValue: (row: any) => row.DayStatusType ?? '',
        getSearchValue: (row: any) => row.DayStatusType ?? '',
      },
      {
        headerName: 'Salary Deduction',
        id: 'IsSalaryDeduction',
        width: 200,

        renderCell: row => (row.IsSalaryDeduction === 1 ? 'Yes' : 'No'),
      },
      {
        headerName: 'Updated By',
        id: 'ModifiedBy',
        width: 300,
        getFilterValue: row => row.ModifiedBy ?? '',
        getSortValue: row => row.ModifiedBy ?? '',
        getSearchValue: row => row.ModifiedBy ?? '',
      },
      {
        headerName: 'Updated On',
        id: 'ModifiedDate',
        width: 350,
        getFilterValue: (row: any) => row.ModifiedDate ?? '',
        getSortValue: (row: any) => formatDateTime(row.ModifiedDate),
        getSearchValue: (row: any) => row.ModifiedDate ?? '',
        // renderCell: row => row.CreatedDate,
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
    // {
    //   icon: <SvgDeleteIcon width={16} height={16} />,
    //   label: 'Delete',
    //   onClick: () => {
    //     handleDeleteClick(row.DayStatusId);
    //   },
    // },
  ];

  const handleSalaryDeductionChange = (
    event: React.ChangeEvent<HTMLInputElement>
  ) => {
    setFormState({
      ...formState,
      IsSalaryDeduction: event.target.checked ? 1 : 0,
    });
  };

  return (
    <Box>
      <Grid container spacing={2}>
        <Grid item sm={12} md={12} xs={12} lg={12}>
          <Typography
            sx={{ marginBottom: '5px', fontWeight: 700, color: '#0083C2' }}
          >
            Add Day Status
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
                  <Grid container spacing={2} alignItems={'center'}>
                    <Grid
                      item
                      xs={12}
                      sm={12}
                      md={12}
                      lg={6}
                      display={{ xs: 'block', sm: 'flex' }}
                      gap={2}
                      alignItems={'center'}
                    >
                      <TextField
                        label="Enter Day Status "
                        value={formState.DayStatusType}
                        onChange={e =>
                          setFormState({
                            ...formState,
                            DayStatusType: e.target.value,
                          })
                        }
                        required
                      />
                      <FormControlLabel
                        sx={{ minWidth: '200px' }}
                        control={
                          <Checkbox
                            checked={formState.IsSalaryDeduction === 1}
                            onChange={handleSalaryDeductionChange}
                          />
                        }
                        label="Salary Deduction"
                      />
                    </Grid>
                    <Grid
                      item
                      xs={12}
                      sm={12}
                      md={6}
                      lg={6}
                      sx={{ mt: 1, textAlign: { xs: 'end', sm: 'start' } }}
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
              Day Status List
            </Typography>
            <Box sx={{ display: 'flex', alignItems: 'center' }}>
              {/* <Searchbar onChange={e => setKeyword(e.target.value)} />
               */}
              <Searchbar onChange={handleSearchChange} />
              <IconButton
                onClick={() => exportData('excel', 'Day Status')}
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
