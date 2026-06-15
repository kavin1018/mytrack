import React, { useEffect, useState, useCallback } from 'react';
import {
  Typography,
  Grid,
  SwitchProps,
  Box,
  CircularProgress,
  FormControlLabel,
  Checkbox,
  TextField as MUITextField,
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
  getGrade,
} from '@api/admin/excludeGroup';
import { useRouter } from 'next/router';
import ssrModule from '@modules/ssr';
import snackbar from '@modules/snackbar';
import DeleteConfirmationModal from '@components/DeleteModal';

import SvgDeleteIcon from '../../../../assets/actionIcons/delete.svg';
import { GetServerSideProps } from 'next';
import { Row } from 'jspdf-autotable';
import { Searchbar } from '@mmhe/client';
import Autocomplete from '@mui/material/Autocomplete';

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

export default function Relationship(props: LabeledToggleProp) {
  const [editLBVFopen, setEditLBVFOpen] = useState(false);
  const [loading, setLoading] = useState(false);
  const handleEditLBVFOpen = (item: Item) => {
    setFormState(item);
    setEditLBVFOpen(true);
  };
  const handleEditLBVFClose = () => setEditLBVFOpen(false);

  const [keyword, setKeyword] = useState('');
  const [selectedProgram, setSelectedProgram] = useState<string | null>(null);
  const [items, setItems] = useState<Item[]>([]);
  const [formState, setFormState] = useState<{
    ExcludeGroupId: number;
    Type: string | any;
  }>({
    ExcludeGroupId: 0,
    Type: '',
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

  const [GradeTypeoptions, setGradeoptions] = useState<TypeOption[]>([]);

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
      setItems(
        fetchedItems.map((item: any) => ({
          ...item,
          Status: item.Status || 2,
          ModifiedDateFormat: item.ModifiedDateFormat || '',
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
    }, 3000),
    []
  );

  // Handle search input change
  const handleSearchChange = (event: React.ChangeEvent<HTMLInputElement>) => {
    const value = event.target.value;
    setKeyword(value);
    // debouncedSearch(value);
  };

  // Handle dropdown change for Exclude Group
  const handleGradeChange = (value: unknown) => {
    setFormState({
      ...formState,
      Type: value as string,
    });
  };

  // function for create API
  const addForm = async (event: React.FormEvent) => {
    event.preventDefault();

    if (!Array.isArray(formState.Type)) {
      snackbar.open('  Please Select Group', {
        variant: 'error',
      });
      return;
    }

    const itemData = {
      Type: formState.Type,
    };
    try {
      const createdItem = await createItem(itemData);

      const message = `Exclude Group created successfully`;
      snackbar.open(message);
      await fetchItems(
        condition.paginationModel.page,
        condition.paginationModel.pageSize,
        debouncedKeyword
      );
      setFormState({
        ExcludeGroupId: 0,
        Type: '',
      });
    } catch (error: any) {
      console.error('Error creating item:', error);
      const errorMessage = error.response.data.message || 'Unexpected Error';
      snackbar.open({ message: errorMessage, variant: 'error' });
    }
  };

  // Fetch Incomplete Attendance Type options
  useEffect(() => {
    const fetchAttendanceType = async () => {
      try {
        const gradeData = await getGrade();
        const formattedOptions = gradeData.map((item, index) => ({
          id: index,
          value: item.eGroup,
          label: item.eGroup,
        }));
        setGradeoptions(formattedOptions);
      } catch (error) {
        console.error('Error fetching Group Type:', error);
        snackbar.open('Failed to fetch Group Type', {
          variant: 'error',
        });
      }
    };
    fetchAttendanceType();
  }, []);

  // function for edit

  const editForm = async (event: React.FormEvent) => {
    event.preventDefault();

    if (!formState.Type.trim()) {
      snackbar.open('Type is required', {
        variant: 'error',
      });
      return;
    }

    const updatedItemData = {
      Type: formState.Type,
    };

    try {
      const updatedItem = await updateItem(
        formState.ExcludeGroupId,
        updatedItemData
      );
      const message = `Exclude Group updated successfully`;
      snackbar.open(message, { variant: 'success' });

      await fetchItems(
        condition.paginationModel.page,
        condition.paginationModel.pageSize,
        debouncedKeyword
      );

      setFormState({
        ExcludeGroupId: 0,
        Type: '',
      });

      handleEditLBVFClose();
    } catch (error: any) {
      console.error('Error updating item:', error);
      // Extract error message from the API response
      let errorMessage = 'An error occurred while updating the Exclude Group';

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
  const handleDeleteClick = (ExcludeGroupId: number) => {
    setDeleteDimensionId(ExcludeGroupId);
    setDeleteConfirmationOpen(true);
  };

  const handleDeleteConfirm = async () => {
    if (deleteDimesionId !== null) {
      try {
        await deleteItem(deleteDimesionId);
        const updatedItems = items.filter(
          item => item.ExcludeGroupId !== deleteDimesionId
        );
        setItems(updatedItems);
        snackbar.open('Exclude Group Deleted successfully', {
          variant: 'success',
        });
        await fetchItems(
          condition.paginationModel.page,
          condition.paginationModel.pageSize,
          debouncedKeyword
        );
      } catch (error: any) {
        console.error('Error deleting question:', error);
        const errorMessage = error.response.data.message || 'Unexpected Error';
        snackbar.open({ message: errorMessage, variant: 'error' });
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
        item => item.ExcludeGroupId === giftRelationshipId
      );
      const dimensionName = currentDimension ? currentDimension.Type : '';

      const updatedItemData = {
        Type: dimensionName,
        Status: newStatus,
      };

      await updateStatusItem(giftRelationshipId, updatedItemData);

      setItems(prevItems =>
        prevItems.map(item =>
          item.ExcludeGroupId === giftRelationshipId
            ? { ...item, Status: newStatus }
            : item
        )
      );

      const statusLabel = newStatus === 1 ? 'Active' : 'Inactive';
      snackbar.open(`Exclude Group updated to ${statusLabel}`);
    } catch (error: any) {
      console.error('Error updating mmhe status:', error);
      const errorMessage = error.response.data.message || 'Unexpected Error';
      snackbar.open({ message: errorMessage, variant: 'error' });
    }
  };

  const downloadCsv = async () => {
    try {
      setLoading(true);

      const { data: allItems } = await getAllItems(1, 10000, debouncedKeyword);

      if (!allItems.length) {
        snackbar.open('No data available to download.', { variant: 'error' });
        return;
      }

      const csvData = allItems.map(item => ({
        Type: item.Type,
        Reason: item.Reason || 'N/A',
        Justification: item.Justification || 'N/A',
        SalaryDeduction: item.IsSalaryDeduction === 1 ? 'Yes' : 'No',
        Attachment: item.IsAttachment === 1 ? 'Yes' : 'No',
        ModifiedBy: item.ModifiedBy || 'N/A',
        CreatedDate: item.CreatedDate || 'N/A',
      }));

      const csvContent =
        'data:text/csv;charset=utf-8,' +
        [
          'Exclude Group,Reason,Justification,Salary Deduction,Attachment,Modified By,Updated On',
          ...csvData.map(row => Object.values(row).join(',')),
        ].join('\n');

      const encodedUri = encodeURI(csvContent);
      const link = document.createElement('a');
      link.setAttribute('href', encodedUri);
      link.setAttribute('download', 'Day_Status.csv');
      document.body.appendChild(link);
      link.click();
      document.body.removeChild(link);

      snackbar.open('Exclude Group List downloaded successfully.', {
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
                handleToggleChange(row.ExcludeGroupId, checked)
              }
              value={row.Status === 1}
            />
          </Box>
        ),
      },
      {
        headerName: 'Type',
        id: 'Type',
        width: 200,
        getSortValue: row => row.Type,
        getSearchValue: row => row.Type,
        getFilterValue: row => row.Type,
      },

      {
        headerName: 'Modified By',
        id: 'ModifiedBy',
        width: 220,
        getSortValue: row => row.ModifiedBy,
        getSearchValue: row => row.ModifiedBy,
        getFilterValue: row => row.ModifiedBy,
      },
      {
        headerName: 'Updated On',
        id: 'ModifiedDateFormat',
        width: 200,
        getSortValue: (row: any) => row.ModifiedDateFormat,
        getSearchValue: (row: any) => row.ModifiedDate,
        getFilterValue: (row: any) => row.ModifiedDate,
        renderCell: (row: any) => row.ModifiedDate,
      },
    ],
    initialCondition: condition,
  });

  const smallIconStyle = { fontSize: '0.9rem' };
  const getActions = (row: any) => [
    // {
    //   icon: <FontAwesomeIcon icon={faEdit} style={smallIconStyle} />,
    //   label: 'Edit',
    //   onClick: () => {
    //     handleEditLBVFOpen(row);
    //   },
    // },
    {
      icon: <SvgDeleteIcon width={16} height={16} />,
      label: 'Delete',
      onClick: () => {
        handleDeleteClick(row.ExcludeGroupId);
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
                  <Grid container spacing={2} alignItems={'center'}>
                    <Grid item xs={12} sm={4} lg={4}>
                      <Autocomplete
                        multiple
                        options={GradeTypeoptions.filter(
                          opt =>
                            !items.some(item =>
                              Array.isArray(item.Type)
                                ? item.Type.includes(opt.value)
                                : item.Type === opt.value
                            ) && !formState.Type.includes(opt.value)
                        )}
                        getOptionLabel={option => option.label}
                        value={GradeTypeoptions.filter(opt =>
                          Array.isArray(formState.Type)
                            ? formState.Type.includes(opt.value)
                            : false
                        )}
                        onChange={(event, newValue) => {
                          setFormState({
                            ...formState,
                            Type: newValue.map(opt => opt.value),
                          });
                        }}
                        renderInput={params => (
                          <MUITextField
                            {...params}
                            label="Select Group(s)"
                            required
                          />
                        )}
                      />
                    </Grid>

                    <Grid item xs={12} sm={2} lg={2}>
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
              Exclude Group List
            </Typography>
            <Box sx={{ display: 'flex', alignItems: 'center' }}>
              <Searchbar onChange={handleSearchChange} value={keyword} />
              <IconButton
                onClick={() => exportData('excel', 'Exclude Group List')}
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
