import React, { useState, useEffect, useContext, useCallback } from 'react';
import { Box, Dialog, DialogActions, DialogContent, DialogTitle, Tooltip, Typography, Switch, FormControlLabel, FormGroup } from '@mui/material';
import { FontAwesomeIcon } from '@fortawesome/react-fontawesome';
import { faFileCsv, faPlus, faPenToSquare, faBell } from '@fortawesome/free-solid-svg-icons';
import { UserContext } from '@contexts/user/context';
import Table from '@mmhe/client/components/Table';
import { useClientTable } from '@components/CustomTable/utils';
import Searchbar from '@mmhe/client/components/Searchbar/index';
import { downloadCsv } from '@mmhe/client/components/Table/csv';
import Button from '@mmhe/client/components/Button';
import IconButton from '@mmhe/client/components/IconButtons/index';
import TextField from '@mmhe/client/components/TextField';
import SvgDeleteIcon from '../../../assets/actionIcons/delete.svg';
import dynamic from 'next/dynamic';
import QuillEditor from './QuillEditor';

import axios from 'axios';
import {
  SortModel,
  Condition as BaseCondition,
} from '@mmhe/client/components/Table/types';
import DownloadIcon from '@mui/icons-material/Download';
import StyledQuillWrapper from '@components/RichText/index';
import debounce from 'lodash/debounce';
import DeleteConfirmationModal from '@components/DeleteModal';
import snackbar from '@modules/snackbar';
import { getAllItems, createItem, updateItem, deleteItem, Item, CreateItemData } from "@api/admin/notifications";
import ssrModule from '@modules/ssr';

import { GetServerSideProps } from 'next';

// Add this new API function (you'll need to implement it in your API file)
import { updateNotificationModes } from "@api/admin/notifications";

export const getServerSideProps: GetServerSideProps = ssrModule.getServerSideProps(
  async (context, user) => {
    return {
      props: {
        user,
      },
    };
  }
);

interface TemplateSubmissionData extends CreateItemData { }

const ROW_HEIGHT = 35;
const TABLE_MIN_HEIGHT = 500;

type Row = Item & {
  id: string;
  ByMail?: boolean | null;
  ByInApp?: boolean | null;
};

interface TemplateSubmissionData {
  TemplateName: string;
  Subject: string;
  BodyTemplate: string;
  CreatedBy?: number;
  ModifiedBy?: number;
}

interface NotificationModes {
  ByMail: number; // 1 or 0
  ByInApp: number; // 1 or 0
}

const stripHtmlTags = (html: string) => {
  const doc = new DOMParser().parseFromString(html, 'text/html');
  return doc.body.textContent || "";
};

const formatDate = (dateString: string | number | Date) => {
  const date = new Date(dateString);
  const day = String(date.getDate()).padStart(2, '0');
  const month = String(date.getMonth() + 1).padStart(2, '0'); // Months are 0-based
  const year = date.getFullYear();
  return `${day}/${month}/${year}`;
};

interface ExtendedCondition extends BaseCondition {
  sortBy: string;
  orderBy: string;
}

export default function NotificationsCenterPage() {
  const { user } = useContext(UserContext);
  const [keyword, setKeyword] = useState('');
  const [debouncedKeyword, setDebouncedKeyword] = useState('');
  const [items, setItems] = useState<Row[]>([]);
  const [loading, setLoading] = useState(false);
  const [totalCount, setTotalCount] = useState(0);
  const [openModal, setOpenModal] = useState(false);
  const [groupedItems, setGroupedItems] = useState<any[]>([]);
  const [selectedTemplate, setSelectedTemplate] = useState<Row | null>(null);
  const [editMode, setEditMode] = useState(false);
  const [templateData, setTemplateData] = useState<TemplateSubmissionData>({
    TemplateName: '',
    Subject: '',
    BodyTemplate: '',
    CreatedBy: Number(user?.employee?.employeeId),
    ModifiedBy: Number(user?.employee?.employeeId),
  });
  const [deleteConfirmationOpen, setDeleteConfirmationOpen] = useState(false);
  const [itemToDelete, setItemToDelete] = useState<string | null>(null);

  // Add state for notification mode modal
  const [notificationModeModal, setNotificationModeModal] = useState(false);
  const [notificationModes, setNotificationModes] = useState<NotificationModes>({
    ByMail: 0,
    ByInApp: 0,
  });
  const [currentTemplateId, setCurrentTemplateId] = useState<string | null>(null);

  const [condition, setCondition] = useState<ExtendedCondition>({
    paginationModel: { page: 1, pageSize: 10 },
    filters: [],
    sortModel: [] as unknown as SortModel,
    sortBy: 'EmailTemplateId',
    orderBy: 'desc',
  });

  const fetchItems = async (
    page: number,
    pageSize: number,
    keyword: string,
    sortBy: string,
    orderBy: string
  ) => {
    setLoading(true);
    try {
      // Remove this line - you're already passing page and pageSize as parameters
      // const { page, pageSize } = condition.paginationModel;

      const { data: fetchedItems, totalCount } = await getAllItems(
        page,        // Use the parameter directly
        pageSize,    // Use the parameter directly
        keyword,     // Use the parameter (was debouncedKeyword, but should be keyword parameter)
        sortBy,
        orderBy
      );

      const formattedItems: Row[] = fetchedItems.map(item => ({
        ...item,
        id: item.EmailTemplateId.toString(),
        CreatedDate: item.CreatedDate,
        ModifiedDate: item.ModifiedDate,
        ByMail: item.ByMail === true || item.ByMail === 1,
        ByInApp: item.ByInApp === true || item.ByInApp === 1,
      }));

      setItems(formattedItems);
      setGroupedItems(formattedItems);
      setTotalCount(totalCount);
    } catch (error) {
      console.error('Error fetching items:', error);
      snackbar.open({ message: `${error}`, variant: 'error' });
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchItems(
      condition.paginationModel.page,
      condition.paginationModel.pageSize,
      debouncedKeyword,
      condition.sortBy,
      condition.orderBy
    );
  }, [condition, debouncedKeyword]);

  const handleOpenModal = (template?: Row) => {
    if (template) {
      setSelectedTemplate(template);
      setTemplateData({
        TemplateName: template.TemplateName,
        Subject: template.Subject,
        BodyTemplate: template.BodyTemplate,
        ModifiedBy: Number(user?.employee?.employeeId),
      });
      setEditMode(true);
    } else {
      setSelectedTemplate(null);
      setTemplateData({
        TemplateName: '',
        Subject: '',
        BodyTemplate: '',
        CreatedBy: Number(user?.employee?.employeeId),
        ModifiedBy: Number(user?.employee?.employeeId),
      });
      setEditMode(false);
    }
    setOpenModal(true);
  };

  const handleCloseModal = () => {
    setOpenModal(false);
    setSelectedTemplate(null);
    setEditMode(false);
  };

  // Updated handlers for notification mode modal
  const handleOpenNotificationModeModal = (row: Row) => {
    setCurrentTemplateId(row.id);
    // Set the notification modes based on the row data
    setNotificationModes({
      ByMail: row.ByMail ? 1 : 0,
      ByInApp: row.ByInApp ? 1 : 0,
    });
    setNotificationModeModal(true);
  };

  const handleCloseNotificationModeModal = () => {
    setNotificationModeModal(false);
    setCurrentTemplateId(null);
  };

  const handleNotificationModeChange = (event: React.ChangeEvent<HTMLInputElement>) => {
    const { name, checked } = event.target;
    setNotificationModes(prev => ({
      ...prev,
      [name]: checked ? 1 : 0
    }));
  };

  const handleSaveNotificationModes = async () => {
    if (!currentTemplateId) return;

    try {
      // You'll need to implement this API function in your notifications.ts file
      await updateNotificationModes(currentTemplateId, notificationModes);
      snackbar.open({ message: 'Notification modes updated successfully', variant: 'success' });
      handleCloseNotificationModeModal();

      // Refresh the table data
      fetchItems(
        condition.paginationModel.page,
        condition.paginationModel.pageSize,
        debouncedKeyword,
        condition.sortBy,
        condition.orderBy
      );
    } catch (error) {
      console.error('Error updating notification modes:', error);
      let errorMessage = 'An error occurred while updating notification modes.';
      if (axios.isAxiosError(error) && error.response) {
        errorMessage = error.response.data.message || errorMessage;
      }
      snackbar.open({ message: errorMessage, variant: 'error' });
    }
  };

  const handleInputChange = (event: React.ChangeEvent<HTMLInputElement>) => {
    const { name, value } = event.target;
    setTemplateData((prev) => ({ ...prev, [name]: value }));
  };

  const handleBodyTemplateChange = (value: string) => {
    setTemplateData((prev) => ({ ...prev, BodyTemplate: value }));
  };

  const handleSubmit = async () => {
    try {
      if (editMode && selectedTemplate) {
        await updateItem(selectedTemplate.id, templateData);
        snackbar.open({ message: 'Template updated successfully', variant: 'success' });
      } else {
        await createItem(templateData);
        snackbar.open({ message: 'Template created successfully', variant: 'success' });
      }
      handleCloseModal();
      fetchItems(
        condition.paginationModel.page,
        condition.paginationModel.pageSize,
        debouncedKeyword,
        condition.sortBy,
        condition.orderBy
      );
    } catch (error) {
      console.error('Error submitting template:', error);
      let errorMessage = 'An error occurred while submitting the template.';
      if (axios.isAxiosError(error) && error.response) {
        errorMessage = error.response.data.message || errorMessage;
      }
      snackbar.open({ message: errorMessage, variant: 'error' });
    }
  };

  const handleDeleteClick = (id: string) => {
    setItemToDelete(id);
    setDeleteConfirmationOpen(true);
  };

  const handleDeleteConfirm = async () => {
    if (itemToDelete) {
      try {
        await deleteItem(parseInt(itemToDelete));
        snackbar.open({ message: 'Template deleted successfully', variant: 'success' });
        fetchItems(
          condition.paginationModel.page,
          condition.paginationModel.pageSize,
          debouncedKeyword,
          condition.sortBy,
          condition.orderBy
        );
      } catch (error) {
        console.error('Error deleting template:', error);
        let errorMessage = 'An error occurred while deleting the template.';
        if (axios.isAxiosError(error) && error.response) {
          errorMessage = error.response.data.message || errorMessage;
        }
        snackbar.open({ message: errorMessage, variant: 'error' });
      } finally {
        setDeleteConfirmationOpen(false);
        setItemToDelete(null);
      }
    }
  };

  const handleDeleteCancel = () => {
    setDeleteConfirmationOpen(false);
    setItemToDelete(null);
  };

  const handleConditionChange = (
    newCondition: any,
    changedProperties: string[]
  ) => {
    setCondition(newCondition);

    // Always fetch when pagination changes, not just when paginationModel changes
    if (changedProperties.includes('paginationModel') ||
      changedProperties.includes('sortModel')) {
      fetchItems(
        newCondition.paginationModel.page,
        newCondition.paginationModel.pageSize,
        debouncedKeyword,
        newCondition.sortBy || 'EmailTemplateId',
        newCondition.orderBy || 'desc'
      );
    }
  };

  const debouncedSearch = useCallback(
    debounce((value: string) => {
      setDebouncedKeyword(value);
    }, 1000), // 1000ms delay
    []
  );

  const handleSearchChange = (event: React.ChangeEvent<HTMLInputElement>) => {
    const value = event.target.value;
    setKeyword(value);
    debouncedSearch(value);
  };

  const { tableProps, resetCondition,exportData } = useClientTable<Row>({
    keyword,
    rows: groupedItems.map(item => ({ ...item })),
    columns: [
      {
        headerName: 'Template Name',
        id: 'TemplateName',
        width: 200,
        getFilterValue : row => row.TemplateName,
        getSortValue :row => row.TemplateName,
        getSearchValue: row => row.TemplateName,
      },
      {
        headerName: 'Subject',
        id: 'Subject',
        width: 180,
        getSearchValue: row => row.Subject,
        getFilterValue : row => row.Subject,
        getSortValue : row => row.Subject,
      },
      {
        headerName: 'Body Template',
        id: 'BodyTemplate',
        width: 350,
        renderCell: (row) => {
          const strippedContent = stripHtmlTags(row.BodyTemplate);
          return strippedContent.length > 100
            ? `${strippedContent.substring(0, 100)}...`
            : strippedContent;
        },
        getSearchValue: row => stripHtmlTags(row.BodyTemplate),
        getFilterValue : row => stripHtmlTags(row.BodyTemplate),
        getSortValue : row => stripHtmlTags(row.BodyTemplate),
      },
      {
        headerName: 'Created By',
        id: 'CreatedBy',
        width: 200,
        getFilterValue: row => row.CreatedBy ?? '',
        getSortValue: row => row.CreatedBy ?? '',
        getSearchValue: row => row.CreatedBy ?? '',
      },
      {
        headerName: 'Modified By',
        id: 'ModifiedBy',
        width: 200,
        getSearchValue: row => row.ModifiedBy??'',
        getFilterValue : row => row.ModifiedBy??'',
        getSortValue : row => row.ModifiedBy??'',
      },
      {
        headerName: 'Created Date',
        id: 'CreatedDate',
        width: 130,
        getFilterValue: row => row.CreatedDate?.toString() ?? '',
        getSortValue: row => row.CreatedDate?.toString() ?? '',
        getSearchValue: row => row.CreatedDate?.toString() ?? '',
      },
      {
        headerName: 'Modified Date',
        id: 'ModifiedDate',
        width: 130,
        getFilterValue: row => row.ModifiedDate?.toString() ?? '',
        getSortValue: row => row.ModifiedDate?.toString() ?? '',
        getSearchValue: row => row.ModifiedDate?.toString() ?? '',
      },
    ],
    tableProps: {},
    initialCondition:condition,
  });

  const smallIconStyle = { fontSize: '0.9rem' };
  const getActions = (row: Row) => [
    {
      icon: <FontAwesomeIcon icon={faPenToSquare} style={smallIconStyle} />,
      label: "Edit Template",
      onClick: () => { handleOpenModal(row) },
    },
    {
      icon: <FontAwesomeIcon icon={faBell} style={smallIconStyle} />,
      label: "Notification mode",
      onClick: () => { handleOpenNotificationModeModal(row) },
    },
    {
      icon: <SvgDeleteIcon width={16} height={16} />,
      label: "Delete",
      onClick: () => { handleDeleteClick(row.id) },
    },
  ];

  const handleDownloadCsv = () => {
    // Escape double quotes and commas for CSV format
    const escapeCsvValue = (value: any) => {
      if (value == null) return ''; // Handle null or undefined values
      let formattedValue = value.toString();

      // Escape double quotes by doubling them
      formattedValue = formattedValue.replace(/"/g, '""');

      // If value contains commas, newlines, or quotes, enclose in double quotes
      if (/[",\n]/.test(formattedValue)) {
        formattedValue = `"${formattedValue}"`;
      }

      return formattedValue;
    };

    const formatBodyTemplate = (html: any) => {
      let formattedText = html;
      formattedText = formattedText.replace(/<\/?(b|strong)>/g, '**');
      formattedText = formattedText.replace(/<\/?(i|em)>/g, '*');
      formattedText = formattedText.replace(/<ul>/g, '\n').replace(/<\/ul>/g, '');
      formattedText = formattedText.replace(/<li>/g, '• ').replace(/<\/li>/g, '\n');
      formattedText = formattedText.replace(/<br\s*\/?>/g, '\n');
      formattedText = formattedText.replace(/<\/?[^>]+(>|$)/g, ''); // Strip other HTML tags
      return formattedText.trim();
    };

    // Create the CSV headers
    const headers = ['S.No', 'Template Name', 'Subject', 'Body Template', 'Status', 'Created Date'];

    // Prepare the CSV data with serial numbers and escaped values
    const csvData = items.map((item, index) => [
      (index + 1).toString(), // Serial number starts from 1
      escapeCsvValue(item.TemplateName),
      escapeCsvValue(item.Subject),
      escapeCsvValue(formatBodyTemplate(item.BodyTemplate)),
      escapeCsvValue(item.Status),
      escapeCsvValue(item.CreatedDate),
    ]);

    // Combine headers with CSV data
    const csvContent = [headers, ...csvData]
      .map(row => row.join(','))  // Join each row by commas
      .join('\n');  // Join all rows by newlines

    // Function to trigger CSV download
    const downloadCsv = (content: any, filename: any) => {
      const blob = new Blob([content], { type: 'text/csv;charset=utf-8;' });
      const link = document.createElement('a');
      if (link.download !== undefined) {
        const url = URL.createObjectURL(blob);
        link.setAttribute('href', url);
        link.setAttribute('download', `${filename}.csv`);
        link.style.visibility = 'hidden';
        document.body.appendChild(link);
        link.click();
        document.body.removeChild(link);
      }
    };

    // Trigger the CSV download
    downloadCsv(csvContent, 'Notification Templates');
  };

  return (
    <Box>
      <Box
        sx={{
          display: { xs: 'none', sm: 'flex' },
          alignItems: 'center',
          mb: 1,
          justifyContent: 'end',
        }}
      >
        <Typography
          sx={{
            color: 'rgb(0, 131, 194)',
            marginRight: 'auto',
            marginBottom: 1,
            fontWeight: '600',
            fontSize: '0.875rem',
          }}
        >
          Notifications Center List
        </Typography>
        <Searchbar onChange={handleSearchChange} value={keyword} />
        <Tooltip title="Download CSV">
          <DownloadIcon
            onClick={handleDownloadCsv}
            sx={{ cursor: 'pointer', mx: 2 }}
          />
        </Tooltip>
        <Button onClick={() => handleOpenModal()}>
          <IconButton
            label="Add Template"
            sx={{ color: '#fff' }}
            icon={<FontAwesomeIcon icon={faPlus} />}
          />{' '}
          Add
        </Button>
      </Box>

      <Box
        sx={{
          display: { xs: 'flex', sm: 'none' },
          alignItems: 'center',
          mb: 1,
          justifyContent: 'start',
          flexDirection: 'column'
        }}
      >
        <Typography
          sx={{
            color: 'rgb(0, 131, 194)',
            marginRight: 'auto',
            marginBottom: 1,
            fontWeight: '600',
            fontSize: '0.875rem',
          }}
        >
          Notifications Center
        </Typography>

        <TextField label="Search" fullWidth onChange={handleSearchChange} value={keyword} />
        <Tooltip title="Download CSV">
          <Button onClick={handleDownloadCsv} fullWidth sx={{ mb: 1 }} color='secondary' variant='outlined'>
            <DownloadIcon
              onClick={()=>exportData('excel','Notification Center')}
              sx={{ cursor: 'pointer', mr: 1 }}
            /> Download CSV
          </Button>
        </Tooltip>

        <Button onClick={() => handleOpenModal()} fullWidth>
          <IconButton
            label="Add Template"
            sx={{ color: '#fff' }}
            icon={<FontAwesomeIcon icon={faPlus} />}
          />{' '}
          Add
        </Button>
      </Box>
      <Table
        {...tableProps}
        getActions={getActions}
        rowMinHeight={ROW_HEIGHT}
        minHeight={TABLE_MIN_HEIGHT}
        loading={loading}
        // rows={items}              // Add this - explicitly pass rows
        // rowCount={totalCount}     // Add this - pass total count for pagination
        // condition={condition}
        // onConditionChange={handleConditionChange}
      />

      <Dialog
        open={openModal}
        onClose={handleCloseModal}
        fullWidth
        maxWidth="md"
      >
        <DialogTitle>{editMode ? 'Edit Notification Template' : 'Add New Notification Template'}</DialogTitle>
        <DialogContent>
          <TextField
            autoFocus
            margin="dense"
            name="TemplateName"
            label="Template Name"
            type="text"
            fullWidth
            disabled={editMode}
            variant="outlined"
            value={templateData.TemplateName}
            onChange={handleInputChange}
          />
          <TextField
            margin="dense"
            name="Subject"
            label="Subject"
            type="text"
            fullWidth
            variant="outlined"
            value={templateData.Subject}
            onChange={handleInputChange}
          />
          <Typography
            sx={{
              color: 'rgba(0, 0, 0, 0.6)',
              fontSize: '0.875rem',
              marginTop: '16px',
              marginBottom: '8px',
            }}
          >
            Body Template
          </Typography>

          <QuillEditor
            value={templateData.BodyTemplate}
            onChange={handleBodyTemplateChange}
          />
        </DialogContent>
        <DialogActions>
          <Button variant='outlined' color='error' onClick={handleCloseModal}>Cancel</Button>
          <Button variant='contained' color='success' onClick={handleSubmit}>Submit</Button>
        </DialogActions>
      </Dialog>

      {/* Notification Mode Modal */}
      <Dialog
        open={notificationModeModal}
        onClose={handleCloseNotificationModeModal}
        fullWidth
        maxWidth="sm"
      >
        <DialogTitle>Notification Mode Settings</DialogTitle>
        <DialogContent>
          <Typography variant="subtitle1" gutterBottom>
            Configure how notifications are sent for this template
          </Typography>

          <FormGroup sx={{ mt: 2 }}>
            <FormControlLabel
              control={
                <Switch
                  checked={notificationModes.ByMail === 1}
                  onChange={handleNotificationModeChange}
                  name="ByMail"
                  color="primary"
                />
              }
              label="By Email"
            />
            <Typography variant="caption" color="textSecondary" sx={{ ml: 4, mt: -1 }}>
              Send notifications via email to recipients
            </Typography>

            <FormControlLabel
              control={
                <Switch
                  checked={notificationModes.ByInApp === 1}
                  onChange={handleNotificationModeChange}
                  name="ByInApp"
                  color="primary"
                />
              }
              label="By In-App Notification"
              sx={{ mt: 2 }}
            />
            <Typography variant="caption" color="textSecondary" sx={{ ml: 4, mt: -1 }}>
              Display notifications within the application
            </Typography>
          </FormGroup>
        </DialogContent>
        <DialogActions>
          <Button variant='outlined' color='error' onClick={handleCloseNotificationModeModal}>Cancel</Button>
          <Button variant='contained' color='success' onClick={handleSaveNotificationModes}>Save Settings</Button>
        </DialogActions>
      </Dialog>

      <DeleteConfirmationModal
        open={deleteConfirmationOpen}
        onClose={handleDeleteCancel}
        onConfirm={handleDeleteConfirm}
      />
    </Box>
  );
}