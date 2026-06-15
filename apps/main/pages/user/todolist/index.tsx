import React, { useCallback, useEffect, useMemo } from 'react';
import { useState } from 'react';
import { constants } from '@mmhe/core';
import Table from '@mmhe/client/components/Table';
import {
  Box,
  Button,
  debounce,
  Grid,
  MenuItem,
  Checkbox,
  Select,
  SelectChangeEvent,
  TextField,
  Theme,
  Typography,
  useMediaQuery,
  Dialog,
  DialogContent,
  DialogTitle,
  DialogActions,
  Card,
  CircularProgress,
} from '@mui/material';
import { useClientTable } from '@components/CustomTable/utils';
import {
  ApproveDialog,
  ConfirmDialog,
  RejectDialog,
  Searchbar,
} from '@mmhe/client';
import IconButton from '@mmhe/client/components/IconButtons';
import { FontAwesomeIcon } from '@fortawesome/react-fontawesome';
import {
  faCheck,
  faCircleInfo,
  faClose,
  faEye,
  faFile,
  faFilePdf,
  faNetworkWired,
  faSitemap,
  faXmark,
} from '@fortawesome/free-solid-svg-icons';
import { wrap } from 'module';
import DownloadIcon from '@mui/icons-material/Download';
import {
  IndicatorStatusType,
  StatusIndicator,
} from '@mmhe/client/components/Indicator/index';
import CancelIcon from '@mui/icons-material/Cancel';
import ssrModule from '@modules/ssr';
import TaskAltIcon from '@mui/icons-material/TaskAlt';

import { SortModel, Condition } from '@mmhe/client/components/Table/types';
import AttachFileIcon from '@mui/icons-material/AttachFile';
import { GetServerSideProps } from 'next';
import {
  getStatusCounts,
  getTodosList,
  TodoList,
  updateStatus,
  UserInfo,
  workflowItem,
  bulkUpdateStatus,
} from '@api/user/todos';
import { useRouter } from 'next/router';
import snackbar from '@modules/snackbar';

import axios from 'axios';
import CustomApproveModal from '@components/CustomTravelApprove';
import CustomRejectModal from '@components/CustomTravelReject';
import TooltipContent from '@components/TooltipContent/index';
import WorkflowModal from './workflow';
import { FileInfoResponse, getFileInfo } from '@api/user/todoUpdateView';

export const getServerSideProps: GetServerSideProps =
  ssrModule.getServerSideProps(async (context, user) => {
    return {
      props: {
        user,
      },
    };
  });

type SubmissionStatusType = keyof typeof constants.SubmissionStatus;

interface Attachments {
  name: string;
  size: number;
  type: string;
  file: File;
}

const TABLEHEIGHT = 450;
const ROWHEIGHT = 35;

const mapStatusToIndicatorType = (status: string): IndicatorStatusType => {
  switch (status) {
    case 'Approved':
      return 'APPROVED';
    case 'Pending':
      return 'PENDING';
    case 'Rejected':
      return 'REJECTED';
    default:
      return status as IndicatorStatusType;
  }
};

const capitalizedStatus = (str: string | undefined) => {
  if (str === '') return 'Pending';
  if (!str) return ''; // Return an empty string if str is undefined or null
  return str.charAt(0).toUpperCase() + str.slice(1).toLowerCase();
};


const Index = () => {
  const router = useRouter();
  const { tab } = router.query;

  const [items, setItems] = useState<TodoList[]>([]);
  const [totalCount, setTotalCount] = useState(0);
  const [loading, setLoading] = useState(false);
  const [keyword, setKeyword] = useState('');
  const [filteredStatus, setFilteredStatus] = useState<string | null>(null);
  const [isApprove, setIsApprove] = useState(false);
  const [isReject, setIsReject] = useState(false);

  const isMobile = useMediaQuery((theme: Theme) =>
    theme.breakpoints.down('sm')
  );
  const [ApprovalStatus, setApprovalStatus] = useState<string | any>(
    router.query.tab || 'Pending'
  );
  const [debouncedKeyword, setDebouncedKeyword] = useState<string>('');

  const [selectedItem, setSelectedItem] = useState<any>(null);
  const [isRequesting, setIsRequesting] = useState(false);
  const [selectedRequests, setSelectedRequests] = useState<string[]>([]);

  const [customRejectOpen, setCustomRejectOpen] = useState(false);
  const [rejectReason, setRejectReason] = useState('');
  const [confirmDialogOpen, setConfirmDialogOpen] = useState(false);
  const [pendingAction, setPendingAction] = useState<'approve' | 'reject' | null>(null);
  const [condition, setCondition] = useState<Condition>({
    paginationModel: { page: 1, pageSize: 10 },
    filters: [],
    sortModel: {
      sortBy: 'ModifiedDateFormat', // Set default sort field
      orderBy: 'desc' as any, // Set default sort direction
    } as SortModel,
  });

  const [attachmentDialog, setAttachmentDialog] = useState(false);
  const [selectedRowId, setSelectedRowId] = useState<string | null>(null);
  const [rowAttachments, setRowAttachments] = useState<
    Record<string, Attachments[]> | any
  >({});
  const [fileInfoData, setFileInfoData] = useState<
    | {
      [rowId: string]: FileInfoResponse['data'] | any;
    }
    | any
  >({});
  const [loadingDraftAttachments, setLoadingDraftAttachments] = useState<{
    [rowId: string]: boolean;
  }>({});

  const [isDialogOpen, setIsDialogOpen] = useState(false);

  const [workflowOpen, setWorkflowOpen] = useState(false);
  const [workflowData, setWorkflowData] = useState<any>(null);
  const [workflowLoading, setWorkflowLoading] = useState(false);

  const [statusCounts, setStatusCounts] = useState({
    Pending: 0,
    Approved: 0,
    Rejected: 0,
    All: 0,
  });

  const fetchStatusCounts = useCallback(async () => {
    try {
      const response = await getStatusCounts();
      // Handle both possible response formats
      const newStatusCounts = {
        Pending: response.Pending ?? response.pendingTotalCount ?? 0,
        Approved: response.Approved ?? response.approvedTotalCount ?? 0,
        Rejected: response.Rejected ?? response.rejectedTotalCount ?? 0,
        All: response.All ?? response.allTotalCount ?? 0,
      };

      setStatusCounts(newStatusCounts);
    } catch (error) {
      console.error('Error fetching status counts:', error);
      // Set default values on error
      setStatusCounts({
        Pending: 0,
        Approved: 0,
        Rejected: 0,
        All: 0,
      });
    }
  }, []);

  useEffect(() => {
    fetchStatusCounts();
  }, []);

  const fetchData = async (
    // page?: number,
    // pageSize?: number,
    ApprovalStatus: string | undefined,
    keyword: string,
    sortBy?: string,
    orderBy?: string
  ) => {
    setLoading(true);
    try {
      const { data, totalCount } = await getTodosList(
        // page,
        // pageSize,
        ApprovalStatus,
        debouncedKeyword, // status filter if needed
        // sortBy || condition.sortModel?.sortBy || 'ReferenceNo',
        // orderBy || condition.sortModel?.orderBy?.toLowerCase() || 'desc'
      );
      setItems(data);
      setTotalCount(totalCount);
    } catch (error) {
      console.error('Error fetching data:', error);
      // You might want to add error handling/notification here
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchData(
      // condition.paginationModel.page,
      // condition.paginationModel.pageSize,
      ApprovalStatus,
      debouncedKeyword
    );
  }, [ApprovalStatus, debouncedKeyword]);

  const handleStatusTabClick = (status: string) => {
    resetCondition();
    const newApprovalStatus = status === 'All' ? undefined : status;
    setApprovalStatus(newApprovalStatus);

    // Update the URL with the new tab
    router.push(
      {
        pathname: router.pathname,
        query: { ...router.query, tab: status },
      },
      undefined,
      { shallow: true }
    );

    setCondition(prev => ({
      ...prev,
      paginationModel: { ...prev.paginationModel, page: 1 },
    }));
    // Filter items with the new status
    fetchStatusCounts();
  };

  const statusTabs = [
    { label: 'Pending', status: 'Pending', color: 'rgb(0, 131, 194)' },
    { label: 'Approved', status: 'Approved', color: 'rgb(0, 131, 194)' },
    { label: 'Rejected', status: 'Rejected', color: 'rgb(0, 131, 194)' },
    { label: 'All', status: 'All', color: 'rgb(0, 131, 194)' },
  ];

  type TabStatus =
    | 'Draft'
    | 'Submitted'
    | 'Approved'
    | 'Cancelled'
    | 'Verified'
    | 'Rejected'
    | 'All';

  // Update the useEffect for tab handling
  useEffect(() => {
    const handleTabChange = () => {
      // Get the tab from router query
      const currentTab = router.query.tab as TabStatus;

      // If there's a valid tab in the URL, update the status
      if (currentTab) {
        setApprovalStatus(currentTab === 'All' ? undefined : currentTab);

        // Reset pagination when changing tabs
        setCondition(prev => ({
          ...prev,
          paginationModel: { ...prev.paginationModel, page: 1 },
        }));
      }
    };

    handleTabChange();
  }, [router.query.tab]); // Only depend on the tab query parameter

  const handleStatusChange = (event: SelectChangeEvent<string>) => {
    const status = event.target.value;
    handleStatusTabClick(status);
  };
  const ROW_HEIGHT = 35; // Adjusted row height for better visibility

  const renderStatusTabs = () => {
    return (
      <>
        {isMobile ? (
          <Select
            value={ApprovalStatus || 'All'}
            onChange={handleStatusChange}
            sx={{ minWidth: 120 }}
          >
            {statusTabs.map(tab => (
              <MenuItem key={tab.status} value={tab.status}>
                {tab.label} (
                {statusCounts[tab.status as keyof typeof statusCounts]})
              </MenuItem>
            ))}
          </Select>
        ) : (
          statusTabs.map((tab, index) => (
            <React.Fragment key={tab.status}>
              <Typography
                style={{
                  color:
                    ApprovalStatus === tab.status ||
                      (tab.status === 'All' && ApprovalStatus === undefined)
                      ? tab.color
                      : 'rgb(145, 164, 182)',
                  marginBottom: 1,
                  fontWeight:
                    ApprovalStatus === tab.status ||
                      (tab.status === 'All' && ApprovalStatus === undefined)
                      ? '600'
                      : '400',
                  fontSize: '0.875rem',
                  cursor: 'pointer',
                }}
                onClick={() => handleStatusTabClick(tab.status)}
              >
                {tab.label} (
                {statusCounts[tab.status as keyof typeof statusCounts]})
              </Typography>
              {index < statusTabs.length - 1 && (
                <Typography sx={{ marginX: 1 }}>|</Typography>
              )}
            </React.Fragment>
          ))
        )}
      </>
    );
  };

  const debouncedSearch = useCallback(
    debounce((value: string) => {
      setDebouncedKeyword(value);
    }, 1200), // 1200ms (1.2 seconds) delay
    []
  );

  // const handleViewTodos = (item?: any) => {
  //   const referenceNo = item.referenceNo;
  //   router.push(`/user/todolist/view?referenceNo=${referenceNo}`);
  // };

  const handleSearchChange = (event: React.ChangeEvent<HTMLInputElement>) => {
    const value = event.target.value || '';
    setKeyword(value);
    // debouncedSearch(value);
  };

  const handleCloseDialog = () => {
    setIsDialogOpen(false);
    setSelectedItem(null);
  };

  const handleApproveSuccess = () => {
    router.push({
      pathname: '/user/todolist',
      query: { tab: 'Approved' },
    });
    fetchStatusCounts();
    // fetchData(condition.paginationModel.page,
    //   condition.paginationModel.pageSize, 'Approved', debouncedKeyword);
  };
  const handleRejectSuccess = () => {
    // fetchData(condition.paginationModel.page,
    //   condition.paginationModel.pageSize, ApprovalStatus, debouncedKeyword);
    router.push({
      pathname: '/user/todolist',
      query: { tab: 'Rejected' },
    });
    fetchStatusCounts();
  };

  const handleViewSubmissions = (row: TodoList) => {
    const { referenceNo, todoId } = row;
    localStorage.setItem('selectedTodoId', todoId.toString());

    router.push(`/user/todolist/view?TodoId=${todoId}`);
  };

  const handleCloseRejectDialog = () => {
    setCustomRejectOpen(false);
    setSelectedItem(null);
  };

  const handleBulkAction = async (action: 'approve' | 'reject') => {
    try {
      if (action === 'reject' && !rejectReason) {
        snackbar.open({
          message: 'Reason is required',
          variant: 'error',
        });
        return false;
      }

      // Implement your bulk approval/rejection API call here
      const bulkApprovalPayload = {
        TodoIds: selectedRequests.join(',') + '',
        ApprovalStatus: action === 'approve' ? 'Approved' : 'Rejected',
      };

      const response = await bulkUpdateStatus(bulkApprovalPayload);

      const appMsg = action === 'approve' ? 'Approved' : 'Rejected';
      const appVar = action === 'approve' ? 'success' : 'error';
      snackbar.open({
        message: `Selected Request(s) ${appMsg} Successfully`,
        variant: `${appVar}`,
      });
      setSelectedRequests([]);

      // Navigate to the respective tab and refresh table + counts
      if (action === 'approve') {
        handleStatusTabClick('Approved');
      } else {
        handleStatusTabClick('Rejected');
      }
      return true;
    } catch (error) {
      let errorMessage = 'Unexpected Error';
      if (axios.isAxiosError(error) && error.response) {
        errorMessage = error.response.data.message || errorMessage;
      }
      snackbar.open({ message: errorMessage, variant: 'error' });
      return false;
    }
  };



  // Selection handlers for bulk actions
  const handleSelectAll = useCallback(
    (event: React.ChangeEvent<HTMLInputElement>) => {
      // Use local condition for pagination to avoid circular dependency
      const paginationModel = condition.paginationModel;

      // Calculate current page items with sorting to match table display
      const currentPageItems = [...items]
        .sort((a, b) => {
          // Handle null/undefined values safely
          if (!a.ModifiedDate) return 1;
          if (!b.ModifiedDate) return -1;

          // Convert "DD/MM/YYYY" string to Date for comparison
          const [dayA, monthA, yearA] = a.ModifiedDate.split('/');
          const [dayB, monthB, yearB] = b.ModifiedDate.split('/');

          const dateA = new Date(Number(yearA), Number(monthA) - 1, Number(dayA)).getTime();
          const dateB = new Date(Number(yearB), Number(monthB) - 1, Number(dayB)).getTime();

          // Sort descending (newest first)
          return dateB - dateA;
        })
        .slice(
          (paginationModel.page - 1) * paginationModel.pageSize,
          paginationModel.page * paginationModel.pageSize
        );

      if (event.target.checked) {
        const newSelected = [
          ...selectedRequests,
          ...currentPageItems.map(item => String(item.todoId)),
        ];
        setSelectedRequests(Array.from(new Set(newSelected)));
      } else {
        const currentPageIds = currentPageItems.map(item => String(item.todoId));
        setSelectedRequests((prev: string[]) =>
          prev.filter((id: string) => !currentPageIds.includes(id))
        );
      }
    },
    [items, condition.paginationModel, selectedRequests]
  );

  const handleSelectOne = useCallback(
    (requestId: string) => {
      setSelectedRequests((prev: string[]) => {
        if (prev.includes(requestId)) {
          return prev.filter((id) => id !== requestId);
        } else {
          return [...prev, requestId];
        }
      });
    },
    []
  );

  const handleViewAttachment = async (row: any) => {
    const rowId =
      row.DailyTrackId ||
      row.employeeId ||
      String(row.employeeId) ||
      `row_${Math.random().toString(36).substr(2, 9)}`;

    if (!rowId) {
      console.error('No valid ID found in row:', row);
      snackbar.open('Error: Unable to identify row', {
        variant: 'error',
      });
      return;
    }

    setSelectedRowId(String(rowId));

    // If FileInfoId exists, fetch the file info and show in modal
    if (row.FileInfoId) {
      try {
        const fileIds = row.FileInfoId.split(',').map((id: any) => id.trim());

        // // Fetch all files concurrently
        const filePromises = fileIds.map((id: any) => getFileInfo(id));
        // const filePromises = getFileInfo(row.FileInfoId);
        const fileResponses = await Promise.all(filePromises);

        // Filter successful responses and store as array
        const validFiles = fileResponses
          .filter(response => response.status === 'success')
          .map(response => response.data);

        // // Store array of files instead of single file
        setFileInfoData((prev: any) => ({
          ...prev,
          [rowId]: validFiles,
        }));

        setAttachmentDialog(true);
      } catch (error) {
        console.error('Error fetching file info:', error);
        snackbar.open('Error loading attachment info', {
          variant: 'error',
        });
      } finally {
        setLoadingDraftAttachments(prev => ({ ...prev, [rowId]: false }));
      }
    } else {
      // No FileInfoId, open the attachment dialog for new attachments
      setAttachmentDialog(true);
    }
  };

  const isPageSelectAll = useMemo(() => {
    // Use local condition for pagination to avoid circular dependency
    const paginationModel = condition.paginationModel;

    // Calculate current page items with sorting to match table display
    const currentPageItems = [...items]
      .sort((a, b) => {
        // Handle null/undefined values safely
        if (!a.ModifiedDate) return 1;
        if (!b.ModifiedDate) return -1;

        // Convert "DD/MM/YYYY" string to Date for comparison
        const [dayA, monthA, yearA] = a.ModifiedDate.split('/');
        const [dayB, monthB, yearB] = b.ModifiedDate.split('/');

        const dateA = new Date(Number(yearA), Number(monthA) - 1, Number(dayA)).getTime();
        const dateB = new Date(Number(yearB), Number(monthB) - 1, Number(dayB)).getTime();

        // Sort descending (newest first)
        return dateB - dateA;
      })
      .slice(
        (paginationModel.page - 1) * paginationModel.pageSize,
        paginationModel.page * paginationModel.pageSize
      );

    if (currentPageItems.length === 0) return false;

    return currentPageItems.every(item =>
      selectedRequests.includes(String(item.todoId))
    );
  }, [items, condition.paginationModel, selectedRequests]);

  const isIndeterminate = useMemo(() => {
    // Use local condition for pagination to avoid circular dependency
    const paginationModel = condition.paginationModel;

    const currentPageItems = items.slice(
      (paginationModel.page - 1) * paginationModel.pageSize,
      paginationModel.page * paginationModel.pageSize
    );
    const selectedCount = currentPageItems.filter(item =>
      selectedRequests.includes(String(item.todoId))
    ).length;
    return selectedCount > 0 && selectedCount < currentPageItems.length;
  }, [items, condition.paginationModel, selectedRequests]);

  const columns = useMemo(
    () => [
      {
        headerName: '',
        id: 'selection',
        width: 50,
        renderHeader: () => (
          <Checkbox
            checked={isPageSelectAll}
            onChange={handleSelectAll}
            indeterminate={isIndeterminate}
          />
        ),
        renderCell: (row: any) => {
          const isChecked = selectedRequests.includes(String(row.todoId));
          return (
            <Checkbox
              checked={isChecked}
              onChange={() => handleSelectOne(String(row.todoId))}
              onClick={(event) => event.stopPropagation()}
            />
          );
        },
      },
      {
        headerName: 'Reference No',
        id: 'referenceNo',
        width: 160,
        getFilterValue: (row: any) => row.referenceNo ?? '',
        getSortValue: (row: any) => row.referenceNo ?? '',
        getSearchValue: (row: any) => row.referenceNo ?? '',
        renderCell: (row: any) => (
          <Box sx={{ display: 'flex', alignItems: 'center', gap: 1 }}>
            {row.referenceNo?.toString() ?? ''}
            {row.IsAttachment && (
              <AttachFileIcon
                onClick={(e: any) => {
                  e.stopPropagation();
                  e.preventDefault();
                  handleViewAttachment(row);
                }}
                sx={{ cursor: 'pointer' }}
              />
            )}
          </Box>
        ),
      },
      {
        headerName: 'Requester Name',
        id: 'RequestorName',
        width: 240,
        getFilterValue: (row: any) => row.RequestorName ?? '',
        getSortValue: (row: any) => row.RequestorName ?? '',
        getSearchValue: (row: any) => row.RequestorName ?? '',
      },
      {
        headerName: 'Date',
        id: 'Date',
        width: 110,
        getFilterValue: (row: any) => row.Date,
        getSortValue: (row: any) => row.FormattedDate,
        getSearchValue: (row: any) => row.Date ?? '',
      },
      {
        headerName: 'Day',
        id: 'Day',
        width: 110,
        getFilterValue: (row: any) => row.Day ?? '',
        getSortValue: (row: any) => row.Day ?? '',
        getSearchValue: (row: any) => row.Day ?? '',
      },
      {
        headerName: 'Updated Time In',
        id: 'TimeIn',
        width: 150,
        getFilterValue: (row: any) => row.TimeIn ?? '',
        getSortValue: (row: any) => row.TimeIn ?? '',
        getSearchValue: (row: any) => row.TimeIn ?? '',
      },
      {
        headerName: 'Updated Time Out',
        id: 'TimeOut',
        width: 180,
        getFilterValue: (row: any) => row.TimeOut ?? '',
        getSortValue: (row: any) => row.TimeOut ?? '',
        getSearchValue: (row: any) => row.TimeOut ?? '',
      },
      {
        headerName: 'Reason',
        id: 'Reason',
        width: 120,
        getFilterValue: (row: any) => row.Reason ?? '',
        getSortValue: (row: any) => row.Reason ?? '',
        getSearchValue: (row: any) => row.Reason ?? '',
      },
      {
        headerName: 'Justification',
        id: 'Justification',
        width: 150,
        getFilterValue: (row: any) => row.Justification ?? '',
        getSortValue: (row: any) => row.Justification ?? '',
        getSearchValue: (row: any) => row.Justification ?? '',
      },

      {
        headerName: 'Ageing',
        id: 'Ageing',
        width: 120,
        getFilterValue: (row: any) => row.Ageing ?? '',
        getSortValue: (row: any) => row.Ageing ?? '',
        getSearchValue: (row: any) => row.Ageing.toString() || '',
      },
      {
        headerName: 'Status',
        id: 'ApprovalStatus',
        width: 100,

        renderCell: (row: any) => {
          const status = row.ApprovalStatus as SubmissionStatusType;
          return (
            <StatusIndicator
              sx={{ textTransform: 'capitalize' }}
              type={mapStatusToIndicatorType(row.ApprovalStatus)}
              label={capitalizedStatus(row.ApprovalStatus)}
            />
          );
        },
        getSearchValue: (row: any) => row.ApprovalStatus ?? '',
        getSortValue: (row: any) => row.ApprovalStatus ?? '',
        getFilterValue: (row: any) => row.ApprovalStatus ?? '',
      },
      {
        headerName: 'Submitted by',
        id: 'SubmittedBy',
        width: 130,
        getSortValue: (row: any) => row.SubmittedBy?.toString() ?? '',
        getSearchValue: (row: any) => row.SubmittedBy?.toString() ?? '',
        getFilterValue: (row: any) => row.SubmittedBy?.toString() ?? '',
      },
      {
        headerName: 'Submitted Date',
        id: 'ModifiedDateFormat',
        width: 150,
        getSortValue: (row: any) => row.ModifiedDateFormat?.toString() ?? '',
        getSearchValue: (row: any) => row.ModifiedDate?.toString() ?? '',
        getFilterValue: (row: any) => row.ModifiedDate?.toString() ?? '',
        renderCell: (row: any) => {
          return row.ModifiedDate;
        },
      },
    ],
    [selectedRequests, isPageSelectAll, isIndeterminate, handleSelectAll, handleSelectOne]
  )

  const { tableProps, resetCondition, exportData } = useClientTable({
    keyword,
    rows: items.map((item: any) => ({ id: item.referenceNo, ...item })),
    dependencies: [selectedRequests.length],
    columns,
    tableProps: {},
    initialCondition: condition,
  });

  const handleConditionChange = (newCondition: Condition) => {
    // Prevent default condition update if only pagination changed to avoid fetch loop if not needed
    // But here we need to sync state
    if (tableProps?.onConditionChange) {
      tableProps.onConditionChange(newCondition);
    }
    setCondition(newCondition);
  };

  // const handleConditionChange = (
  //   newCondition: Condition,
  //   changedProperties: string[]
  // ) => {
  //   setCondition(newCondition);
  //   // Check if sort model has changed
  //   if (changedProperties.includes('sortModel')) {
  //     // Update condition and fetch items with new sort parameters
  //     const sortBy = newCondition.sortModel?.sortBy || 'ReferenceNo';
  //     const orderBy = newCondition.sortModel?.orderBy?.toLowerCase() || 'desc';

  //     // Fetch data with new sort parameters
  //     fetchData(
  //       newCondition.paginationModel.page,
  //       newCondition.paginationModel.pageSize,
  //       ApprovalStatus,
  //       debouncedKeyword,
  //       sortBy,
  //       orderBy
  //     );
  //   } else if (changedProperties.includes('paginationModel')) {
  //     fetchData(
  //       newCondition.paginationModel.page,
  //       newCondition.paginationModel.pageSize,
  //       ApprovalStatus,
  //       debouncedKeyword,
  //       undefined,
  //       undefined
  //     );
  //   }
  // };

  const handleApproveClick = (item: any) => {
    setSelectedItem(item);
    setIsDialogOpen(true);
  };

  const handleRejectClick = (item: any) => {
    setSelectedItem(item);
    setCustomRejectOpen(true);
  };

  const getTooltipDetails = async (row: TodoList) => {
    return {
      items: [
        { label: 'ReferenceNo', value: row.referenceNo },
        { label: 'Requestor Name', value: row.RequestorName },
        { label: 'Last Updated On', value: row.ModifiedDate },
        { label: 'Submitted By', value: row.SubmittedBy },
        // { label: 'Department', value: row.department },
        // { label: 'Program Name', value: row.programName },
        // { label: 'Program Date', value: row.programDate },
        // { label: 'Approval Status', value: row.ApprovalStatus },
      ],
      infoUrl: ``,
    };
  };

  const handleWorkflowOpen = async (
    ReferenceNo: string
    // DeclarationTypeId: number
  ) => {
    setWorkflowLoading(true);
    try {
      const data = await workflowItem(ReferenceNo);
      setWorkflowData(data);
      setWorkflowOpen(true);
    } catch (error) {
      console.error('Error fetching workflow data:', error);
      snackbar.open('Failed to fetch workflow data');
    } finally {
      setWorkflowLoading(false);
    }
  };



  const smallIconStyle = { fontSize: '0.9rem' };
  const getActions = (row: any) => [
    {
      icon: <FontAwesomeIcon icon={faCircleInfo} style={smallIconStyle} />,
      label: 'Info',
      color: 'secondary',
      renderTooltipContent: () => (
        <TooltipContent
          getTooltipDetails={() => getTooltipDetails(row)}
          showLink={true}
        />
      ),
    },
    // {
    //   icon: <FontAwesomeIcon icon={faEye} style={smallIconStyle} />,
    //   label: 'View',
    //   color:'secondary',
    //   onClick : () => handleViewTodos(row),
    // },
    {
      icon: <FontAwesomeIcon icon={faCheck} style={smallIconStyle} />,
      label: 'Approve',
      color: 'secondary',
      onClick: () => {
        handleApproveClick(row);
      },
      disabled: row.ApprovalStatus !== '' && row.ApprovalStatus !== 'Pending',
    },
    {
      icon: (
        <FontAwesomeIcon color="red" icon={faXmark} style={smallIconStyle} />
      ),
      label: 'Reject',
      color: 'secondary',
      onClick: () => handleRejectClick(row),
      disabled: row.ApprovalStatus !== '' && row.ApprovalStatus !== 'Pending',
      // onClick: () => handleOpenRejectDialog(row.referenceNo),
    },
    {
      icon: <FontAwesomeIcon icon={faSitemap} style={smallIconStyle} />,
      label: 'Workflow',
      color: 'secondary',
      onClick: () => handleWorkflowOpen(row.referenceNo),
    },
    // {
    //   icon: <FontAwesomeIcon icon={faFilePdf} style={smallIconStyle} />,
    //   label: 'Download PDF',
    //   color: 'secondary',
    //   onClick: () => {
    //     /* Implement edit functionality */
    //     exportData('pdf', 'To_Do_List');
    //   },
    // },
  ];

  return (
    <Box>
      <CustomApproveModal
        open={isDialogOpen}
        onClose={handleCloseDialog}
        item={selectedItem}
        onApproveSuccess={handleApproveSuccess}
      />

      <CustomRejectModal
        open={customRejectOpen}
        onClose={handleCloseRejectDialog}
        item={selectedItem}
        onRejectSuccess={handleRejectSuccess}
      />

      <WorkflowModal
        open={workflowOpen}
        onClose={() => setWorkflowOpen(false)}
        workflowData={workflowData}
        loading={workflowLoading}
      />

      <Box
        sx={{
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'space-between',
          marginRight: 'auto',
          flexWrap: 'nowrap',
        }}
      >
        <Box sx={{ display: 'flex', marginRight: 'auto', flexWrap: 'wrap' }}>
          {renderStatusTabs()}
        </Box>

        <Box sx={{ display: 'flex', alignItems: 'center' }}>
          <Searchbar onChange={handleSearchChange} value={keyword} />

          <IconButton
            label="Download"
            icon={<DownloadIcon />}
            onClick={() => exportData('excel', 'To_Do_List')}
          />
        </Box>
        {items.length > 0 && (
          <Box sx={{ display: 'flex', alignItems: 'center', gap: 1, ml: 2 }}>
            <Typography
              sx={{
                fontSize: '0.875rem',
                fontWeight: 600,
                color: '#002e48',
              }}
            >
              Selected Requests: {selectedRequests.length} selected
            </Typography>
            <Button
              onClick={() => {
                setPendingAction('reject');
                setConfirmDialogOpen(true);
              }}
              color="error"
              variant="contained"
              size="small"
              disabled={selectedRequests.length === 0}
            >
              Reject
            </Button>
            <Button
              onClick={() => {
                setPendingAction('approve');
                setConfirmDialogOpen(true);
              }}
              color="success"
              variant="contained"
              size="small"
              disabled={selectedRequests.length === 0}
            >
              Approve
            </Button>
          </Box>
        )}
      </Box>
      <Box>
        <Table
          {...tableProps}
          loading={loading}
          minHeight={TABLEHEIGHT}
          rowMinHeight={ROWHEIGHT}
          getActions={getActions}
          onRowClick={handleViewSubmissions}
          onConditionChange={handleConditionChange}
        />
      </Box>

      <Dialog
        open={attachmentDialog}
        onClose={() => {
          setAttachmentDialog(false);
          setSelectedRowId(null); // Clear selection on close
        }}
        maxWidth="md"
        fullWidth
      >
        <DialogTitle>
          <Box display="flex" alignItems="center" justifyContent="end">
            <Typography
              sx={{
                fontWeight: 600,
                color: 'primary.main',
                fontSize: '1.1rem',
                mr: 'auto',
              }}
            >
              Attachments
            </Typography>

            <IconButton
              label="close"
              icon={<FontAwesomeIcon icon={faClose} color="red" size="xl" />}
              onClick={() => {
                setAttachmentDialog(false);
                setSelectedRowId(null); // Clear selection on close
              }}
            />
          </Box>
        </DialogTitle>

        <DialogContent>
          {!selectedRowId ? (
            <Box sx={{ textAlign: 'center', py: 4, color: 'error.main' }}>
              <Typography variant="h6">Error: No Row Selected</Typography>
              <Typography variant="body2">
                Please close this dialog and try again.
              </Typography>
            </Box>
          ) : (
            <>
              {/* Existing Attachment Section */}
              {Array.isArray(fileInfoData[selectedRowId]) &&
                fileInfoData[selectedRowId]?.length > 0 && (
                  <Box sx={{ mb: 3 }}>
                    {/* Loop through each file */}
                    {fileInfoData[selectedRowId].map(
                      (file: any, index: any) => (
                        <Card
                          key={index}
                          sx={{
                            mb: 1,
                            p: 1,
                            border: '1px solid rgba(0,0,0,.3)',
                            boxShadow: 'none',
                          }}
                        >
                          <Box
                            display="flex"
                            alignItems="center"
                            justifyContent="space-between"
                          >
                            <Box display="flex" alignItems="center">
                              <AttachFileIcon
                                sx={{ mr: 1, color: 'primary.main' }}
                              />
                              <Box>
                                <Typography variant="body2" fontWeight={500}>
                                  {file.Filename}
                                </Typography>
                                <Typography
                                  variant="caption"
                                  color="text.secondary"
                                >
                                  {file.FileSize} • {file.FileType} • Uploaded:{' '}
                                  {new Date(
                                    file.CreatedDate
                                  ).toLocaleDateString()}
                                </Typography>
                              </Box>
                            </Box>
                            <Button
                              variant="contained"
                              size="small"
                              color="primary"
                              onClick={() => window.open(file.SASUrl, '_blank')}
                            >
                              View File
                            </Button>
                          </Box>
                        </Card>
                      )
                    )}
                  </Box>
                )}

              {/* Loading state for draft attachments */}
              {selectedRowId && loadingDraftAttachments[selectedRowId] && (
                <Box sx={{ mb: 3, textAlign: 'center' }}>
                  <CircularProgress size={24} />
                  <Typography variant="body2" sx={{ mt: 1 }}>
                    Loading attachment...
                  </Typography>
                </Box>
              )}
            </>
          )}
        </DialogContent>
      </Dialog>

      {/* Confirmation Dialog for Bulk Actions */}
      <Dialog
        open={confirmDialogOpen}
        onClose={() => setConfirmDialogOpen(false)}
      >
        <DialogTitle>Confirm Action</DialogTitle>
        <DialogContent>
          <Typography>
            Are you sure you want to{' '}
            {pendingAction === 'approve' ? 'approve' : 'reject'} the selected
            request(s)?
          </Typography>
          {pendingAction === 'reject' && (
            <TextField
              label="Reason"
              value={rejectReason}
              onChange={e => setRejectReason(e.target.value)}
              fullWidth
              multiline
              rows={2}
              required
              sx={{ mt: 2 }}
            />
          )}
        </DialogContent>
        <DialogActions>
          <Button
            variant="outlined"
            onClick={() => setConfirmDialogOpen(false)}
            color="error"
          >
            No
          </Button>
          <Button
            variant="contained"
            color={'success'}
            onClick={async () => {
              if (pendingAction) {
                const result = await handleBulkAction(pendingAction);
                if (result) {
                  setConfirmDialogOpen(false);
                }
              }
            }}
          >
            Yes
          </Button>
        </DialogActions>
      </Dialog>
    </Box>
  );
};
export default Index;
