import {
  ReactNode,
  useState,
  useMemo,
  useEffect,
  useContext,
  useCallback,
} from 'react';
import { constants } from '@mmhe/core';
import Table from '@mmhe/client/components/Table';
import snackbar from '@modules/snackbar';
import WorkflowModal from './workflow';
import { getUserRoleItems } from '@api/admin/userType';
import useUserContext from '@hooks/useUserContext';
import CustomCancelModal from '@components/CustomCancelModal';
import AddIcon from '@mui/icons-material/Add';
import {
  Dialog,
  DialogContent,
  DialogTitle,
  DialogActions,
} from '@mui/material';
import CustomCancelDeleteModal from '@components/customDeleteCancelModal';
import axios from 'axios';
import {
  IndicatorStatusType,
  StatusIndicator,
} from '@mmhe/client/components/Indicator/index';
import {
  Box,
  CircularProgress,
  Stack,
  Tooltip,
  Typography,
} from '@mui/material';
import {
  faCancel,
  faRefresh,
  faTrashCan,
} from '@fortawesome/free-solid-svg-icons';
import { useClientTable } from '@components/CustomTable/utils';
import { useMediaQuery, Select } from '@mui/material';
import { Theme } from '@mui/material/styles';
import { FontAwesomeIcon } from '@fortawesome/react-fontawesome';
import Searchbar from '@mmhe/client/components/Searchbar/index';
import Link from 'next/link';
import { downloadCsv } from '@mmhe/client/components/Table/csv';
import jsPDF from 'jspdf';
import autoTable from 'jspdf-autotable';
import Button from '@mmhe/client/components/Button';
import {
  faCheck,
  faClose,
  faEye,
  faFileCsv,
  faFilePdf,
  faHouseCircleCheck,
  faInfoCircle,
  faMailBulk,
  faPlus,
  faSitemap,
  faUserCheck,
  faUsersBetweenLines,
} from '@fortawesome/free-solid-svg-icons';
import IconButton from '@mmhe/client/components/IconButtons/index';
import DownloadIcon from '@mui/icons-material/Download';
import { SortModel, Condition } from '@mmhe/client/components/Table/types';
import router from 'next/router';
import { useRouter } from 'next/router';
import {
  getItem,
  UserInfo,
  deleteItem,
  workflowItem,
  WorkflowData,
  StatusCount,
  getAllItemsForCsv,
} from '@api/user/submissionList'; // Import the API function and UserInfo interface
import { UserContext } from '@contexts/user/context';
import ssrModule from '@modules/ssr';
import debounce from 'lodash/debounce';
import React from 'react';
import TooltipContent from '@components/TooltipContent/index';
import { SelectChangeEvent } from '@mui/material/Select';
import Menu from '@mui/material/Menu';
import MenuItem from '@mui/material/MenuItem';
import AttachFileIcon from '@mui/icons-material/AttachFile';
import ArrowDropDownIcon from '@mui/icons-material/ArrowDropDown';
import { Console } from 'console';

import { GetServerSideProps } from 'next';
import { icon } from '@fortawesome/fontawesome-svg-core';
import { draftItem } from '@api/user/submissionUpadteView';

export const getServerSideProps: GetServerSideProps =
  ssrModule.getServerSideProps(async (context, user) => {
    return {
      props: {
        user,
      },
    };
  });
const ROW_HEIGHT = 30;
const TABLE_MIN_HEIGHT = 520;

type SubmissionStatusType = keyof typeof constants.SubmissionStatus;

type Item = UserInfo;

type ApproverItem = Item;

export default function TablePage() {
  const [items, setItems] = useState<UserInfo[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [keyword, setKeyword] = useState('');
  const [selectedStatus, setSelectedStatus] = useState<string>('ALL');
  const { user } = useContext(UserContext);
  const userContext = useUserContext('required');
  const currentYear = new Date().getFullYear(); // Gets the current year (2025 in your case)
  const [selectedYear, setSelectedYear] = useState<number>(currentYear);

  const yearOptions = [2025, 2026, 2027];

  // Update the handleYearChange function
  const handleYearChange = (event: SelectChangeEvent<number>) => {
    const year = Number(event.target.value);
    setSelectedYear(year);

    // Reset pagination when changing year
    setCondition(prev => ({
      ...prev,
      paginationModel: { ...prev.paginationModel, page: 1 },
    }));
  };
  //

  const [isHR, setIsHR] = useState(false);
  const [userRole, setUserRole] = useState<string | null>(null);
  const [role, setRole] = useState(() => {
    return typeof window !== 'undefined'
      ? localStorage.getItem('currentRole') || 'user'
      : 'user';
  });

  useEffect(() => {
    const fetchUserRole = async () => {
      if (userContext.user?.employee?.employeeId) {
        try {
          const userData = await getUserRoleItems(
            userContext.user.employee.employeeId
          );
          if (userData && userData.Role) {
            setUserRole(userData.Role);
            const isHRUser = userData.Role === 'HR';
            setIsHR(isHRUser);

            if (isHRUser) {
              const storedRole = localStorage.getItem('currentRole');
              setRole(storedRole === 'admin' ? 'admin' : 'user');
            } else {
              setRole('user');
              localStorage.setItem('currentRole', 'user');
            }
          } else {
            console.warn('User role data is not in the expected format');
          }
        } catch (error) {
          console.error('Error fetching user role:', error);
        }
      }
    };

    fetchUserRole();
  }, []);

  const [debouncedKeyword, setDebouncedKeyword] = useState<string>('');
  const isMobile = useMediaQuery((theme: Theme) =>
    theme.breakpoints.down('sm')
  );

  const [workflowOpen, setWorkflowOpen] = useState(false);
  const [workflowModalOpen, setWorkflowModalOpen] = useState(false);
  const [workflowData, setWorkflowData] = useState<WorkflowData | any>(null);
  const [workflowLoading, setWorkflowLoading] = useState(false);
  const [selectedReferenceNo, setSelectedReferenceNo] = useState<string | null>(
    null
  );
  const [confirmationDraftDialogOpen, setConfirmationDraftDialogOpen] =
    useState(false);

  const [nomineeModalOpen, setNomineeModalOpen] = useState(false);
  const [selectedNomineeData, setSelectedNomineeData] = useState<
    | {
      requestorId: number;
      programId: number;
    }
    | any
  >(null);

  const router = useRouter();

  const [customApproveOpen, setCustomApproveOpen] = useState(false);
  const [selectedItem, setSelectedItem] = useState<UserInfo | null>(null);
  const [customRejectOpen, setCustomRejectOpen] = useState(false);
  // Update the initial approval status
  const [ApprovalStatus, setApprovalStatus] = useState<string | any>(
    router.query.tab || 'Draft'
  );

  // First, let's add proper type for the tab parameter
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

  // Update the handleStatusTabClick function
  const handleStatusTabClick = (status: string) => {
    resetCondition();
    const newStatus = status === 'All' ? undefined : status;
    setApprovalStatus(newStatus);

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

    // Update status counts
    fetchStatusCounts();
  };

  const [filteredItems, setFilteredItems] = useState<UserInfo[]>([]);
  const [statusCounts, setStatusCounts] = useState({
    Submitted: 0,
    Verified: 0,
    Approved: 0,
    Draft: 0,
    Rejected: 0,
    All: 0,
  });
  const [totalCount, setTotalCount] = useState(0);

  const [condition, setCondition] = useState<Condition>({
    paginationModel: { page: 1, pageSize: 10 },
    filters: [],
    sortModel: {
      sortBy: 'ModifiedDate', // Set default sort field
      orderBy: 'DESC', // Set default sort direction
    } as SortModel,
  });
  const capitalizedStatus = (str: string | undefined) => {
    if (!str) return ''; // Return an empty string if str is undefined or null
    return str.charAt(0).toUpperCase() + str.slice(1);
  };

  const fetchStatusCounts = useCallback(async () => {
    try {
      const response = await StatusCount();

      // Directly use the response data without checking for 'success' status
      const newStatusCounts = {
        Submitted: response.submittedTotalCount,
        Approved: response.approvedTotalCount,
        Cancelled: response.cancelledTotalCount,
        Verified: response.verifiedTotalCount,
        Draft: response.draftTotalCount,
        Rejected: response.rejectedTotalCount,
        All: response.allTotalCount,
      };

      setStatusCounts(newStatusCounts);
    } catch (error) {
      console.error('Error fetching status counts:', error);
    }
  }, []);

  useEffect(() => {
    fetchStatusCounts();
  }, []);

  const fetchData = async (ApprovalStatus: string | undefined) => {
    try {
      setLoading(true);
      const employeeId = user?.employee.employeeId;
      const { data: fetchedItems, totalCount } = await getItem(ApprovalStatus);

      const filteredItems = fetchedItems.map((item: any) => ({
        ...item,
        Date: item.Date,
        ModifiedDate: item.ModifiedDateFormat,
      }));
      setItems(filteredItems);
      setTotalCount(totalCount);
    } catch (err) {
      setError('Failed to fetch data');
    } finally {
      setLoading(false);
    }
  };
  useEffect(() => {
    fetchData(ApprovalStatus);
  }, [ApprovalStatus]);

  const handleConditionChange = (newCondition: Condition) => {
    setCondition(newCondition);
  };

  const debouncedSearch = useCallback(
    debounce((value: string) => {
      setDebouncedKeyword(value);
    }, 1200), // 1200ms (1.2 seconds) delay
    []
  );

  const [isExporting, setIsExporting] = useState(false);

  const fetchAllRecordsForCsv = async (
    page: number,
    pageSize: number,
    ApprovalStatus: string | undefined,
    keyword: string
  ) => {
    try {
      setIsExporting(true);
      const employeeId = user?.employee.employeeId;

      const { data: fetchedItems, totalCount } = await getItem(
        ApprovalStatus // We're not filtering by status in the API call anymore
      );

      // Filter the records based on current ApprovalStatus
      let filteredRecords = fetchedItems;

      if (ApprovalStatus === 'Submitted') {
        filteredRecords = fetchedItems.filter(
          item =>
            item.SubmissionStatus === 'Submitted' &&
            item.ApprovalStatus !== 'Approved' &&
            item.ApprovalStatus !== 'Verified' &&
            item.SubmissionStatus !== 'Cancelled' &&
            item.ApprovalStatus !== 'Rejected'
        );
      } else if (ApprovalStatus === 'Verified') {
        filteredRecords = fetchedItems.filter(
          item =>
            item.ApprovalStatus === 'Verified' &&
            item.ApprovalStatus !== 'Verified'
        );
      } else if (ApprovalStatus === 'Approved') {
        filteredRecords = fetchedItems.filter(
          item => item.ApprovalStatus === 'Approved'
        );
      } else if (ApprovalStatus === 'Cancelled') {
        filteredRecords = fetchedItems.filter(
          item => item.SubmissionStatus === 'Cancelled'
        );
      } else if (ApprovalStatus === 'Draft') {
        filteredRecords = fetchedItems.filter(
          item => item.SubmissionStatus === 'Draft'
        );
      } else if (ApprovalStatus === 'Rejected') {
        filteredRecords = fetchedItems.filter(
          item => item.ApprovalStatus === 'Rejected'
        );
      }
      // If no status is selected or 'All' is selected, use all records

      return filteredRecords;
    } catch (error) {
      console.error('Error fetching records:', error);
      throw error;
    } finally {
      setIsExporting(false);
    }
  };

  // const handleDownloadCsv = async () => {
  //   if (isExporting) return;

  //   try {
  //     const filteredRecords = await fetchAllRecordsForCsv();

  //     const headers = [
  //       'S.No',
  //       'Reference No',
  //       'EmployeeId - Name',
  //       'Type',
  //       'Status',
  //       'Last Updated On',
  //       'Submitted By',
  //     ];

  //     const csvRows = [headers.join(',')];

  //     filteredRecords.forEach((item, index) => {
  //       const row = [
  //         index + 1,
  //         item.ReferenceNo.toString(),
  //         `${item.EmployeeId} - ${item.EmployeeName}`,
  //         item.DeclarationType,
  //         item.ApprovalStatus || item.SubmissionStatus,
  //         item.ModifiedDate,
  //         item.CreatedBy,
  //       ].map(field => `"${field || ''}"`);
  //       csvRows.push(row.join(','));
  //     });

  //     const csvString = csvRows.join('\n');
  //     const blob = new Blob([csvString], { type: 'text/csv;charset=utf-8;' });
  //     const url = URL.createObjectURL(blob);

  //     // Create filename based on current status
  //     const statusText = ApprovalStatus || 'All';
  //     const filename = `Submission_List_${statusText}.csv`;

  //     const newTab = window.open('about:blank', '_blank');
  //     if (newTab) {
  //       newTab.location.href = url;

  //       setTimeout(() => {
  //         URL.revokeObjectURL(url);
  //       }, 1000);
  //     } else {
  //       const link = document.createElement('a');
  //       link.href = url;
  //       link.download = filename;
  //       document.body.appendChild(link);
  //       link.click();
  //       document.body.removeChild(link);

  //       setTimeout(() => {
  //         URL.revokeObjectURL(url);
  //       }, 1000);
  //     }
  //   } catch (error) {
  //     console.error('Error downloading CSV:', error);
  //     snackbar.open('Failed to download CSV');
  //   }
  // };

  const handleDownloadCsv = async () => {
    const EmpId = user?.employee.employeeId;
    if (isExporting) return;

    try {
      setLoading(true);
      const response = await getAllItemsForCsv(EmpId);
      const allItems: Item[] = Array.isArray(response) ? response : [response];
      if (allItems.length === 0) {
        snackbar.open({ message: 'No records found', variant: 'error' });
        return;
      }
      // Prepare CSV content with headers and serial numbers
      const headers = [
        'S.No',
        'Reference No',
        'EmployeeId - Name',
        'Type',
        'Status',
        'Last Updated On',
        'Submitted By',
      ];
      const csvRows = [headers.join(',')];
      allItems.forEach((item: Item, index: number) => {
        const row = [
          index + 1,
          item.ReferenceNo.toString(),
          `${item.EmployeeId} - ${item.EmployeeName}`,
          item.ApprovalStatus || item.SubmissionStatus,
          item.SubmittedDate,
          item.CreatedBy,
        ].map(field => `"${field}"`);
        csvRows.push(row.join(','));
      });
      const csvString = csvRows.join('\n');
      // Create a Blob and open in new tab
      const blob = new Blob([csvString], { type: 'text/csv;charset=utf-8;' });
      const url = URL.createObjectURL(blob);
      window.open(url, '_blank');
    } catch (error) {
      console.error('Error opening CSV:', error);
      snackbar.open({ message: 'Error opening CSV', variant: 'error' });
    } finally {
      setLoading(false);
    }
  };

  const handleSearchChange = (event: React.ChangeEvent<HTMLInputElement>) => {
    const value = event.target.value || '';
    setKeyword(value);
    debouncedSearch(value);
  };

  const statusTabs = [
    { label: 'Draft', status: 'Draft', color: 'rgb(0, 131, 194)' },
    { label: 'Submitted', status: 'Submitted', color: 'rgb(0, 131, 194)' },
    { label: 'Verified', status: 'Verified', color: 'rgb(0, 131, 194)' },
    { label: 'Approved', status: 'Approved', color: 'rgb(0, 131, 194)' },
    { label: 'Rejected', status: 'Rejected', color: 'rgb(0, 131, 194)' },
    { label: 'Cancelled', status: 'Cancelled', color: 'rgb(0, 131, 194)' },
    { label: 'All', status: 'All', color: 'rgb(0, 131, 194)' },
  ];

  // year filter
  // const renderYearDropdown = () => (
  //   <Select
  //     value={selectedYear}
  //     onChange={handleYearChange}
  //     sx={{ minWidth: 80, marginLeft: 2 }}
  //     size="small"
  //   >
  //     {yearOptions.map(year => (
  //       <MenuItem key={year} value={year}>
  //         {year}
  //       </MenuItem>
  //     ))}
  //   </Select>
  // );

  const handleStatusChange = (event: SelectChangeEvent<string>) => {
    const status = event.target.value;
    handleStatusTabClick(status);
  };

  const handleApproveClick = (item: UserInfo) => {
    setSelectedItem(item);
    setCustomApproveOpen(true);
  };

  const handleCustomApproveClose = () => {
    setCustomApproveOpen(false);
    setSelectedItem(null);
  };

  const handleApproveSuccess = () => {
    fetchStatusCounts();

    router.replace({
      pathname: router.pathname,
      query: { ...router.query, tab: ApprovalStatus },
    });
    // fetchData(ApprovalStatus);
  };

  const handleCustomRejectClick = (item: UserInfo) => {
    setSelectedItem(item);
    setCustomRejectOpen(true);
  };

  const handleCustomRejectClose = () => {
    setCustomRejectOpen(false);
    setSelectedItem(null);
  };

  const handleRejectSuccess = () => {
    fetchData(ApprovalStatus);
    fetchStatusCounts();
  };

  const handleWorkflowOpen = async (
    itemId: any
    // DeclarationTypeId: number
  ) => {
    setWorkflowLoading(true);
    try {
      const data = await workflowItem(itemId);
      setWorkflowData(data);
      setWorkflowOpen(true);
    } catch (error) {
      console.error('Error fetching workflow data:', error);
      snackbar.open('Failed to fetch workflow data');
    } finally {
      setWorkflowLoading(false);
    }
  };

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
      case 'Approved':
        return 'COMPLETED';
      case 'Cancelled':
        return 'CANCELLED';
      case 'Inprogress':
        return 'PENDING';
      case 'Rejected':
        return 'REJECTED';
      case 'Verified':
        return 'VERIFIED';
      case 'Draft':
        return 'DRAFT';
      default:
        return status as IndicatorStatusType;
    }
  };

  const handleViewPage = (row: UserInfo) => {
    const submissionId = row.SubmissionId;
    if (row.ApprovalStatus === 'Draft') {
      router.push(`/user/submissions/view?SubmissionId=${submissionId}`);
    } else {
      router.push(`/user/submissions/SubmitView?SubmissionId=${submissionId}`);
    }
  };

  const isActionDisabled = (status: string, typeOfRequest: string): boolean => {
    const upperStatus = status.toUpperCase();
    return (
      upperStatus === 'APPROVED' ||
      upperStatus === 'REJECTED' ||
      typeOfRequest === 'Nominee Approval'
    );
  };

  const columns = [
    {
      headerName: 'Reference No',
      id: 'ReferenceNo',
      renderCell: (row: any) => (
        <Box sx={{ display: 'flex', alignItems: 'center', gap: 1 }}>
          {row.ReferenceNo?.toString() ?? ''}
          {row.IsAttachment && <AttachFileIcon />}
        </Box>
      ),
      width: 160,
      getFilterValue: (row: UserInfo) => row.ReferenceNo?.toString() ?? '',
      getSortValue: (row: UserInfo) => row.ReferenceNo ?? '',
      getSearchValue: (row: UserInfo) => row.ReferenceNo?.toString() ?? '',
    },
    {
      headerName: 'Requester Name',
      id: 'RequestorName',
      width: 250,
      getFilterValue: (row: UserInfo) => row.RequestorName?.toString() ?? '',
      getSortValue: (row: UserInfo) => row.RequestorName?.toString() ?? '',
      getSearchValue: (row: UserInfo) => row.RequestorName?.toString() ?? '',
    },
    {
      headerName: 'Date',
      id: 'FormattedDate',
      width: 100,
      getFilterValue: (row: UserInfo) => row.Date?.toString() ?? '',
      getSortValue: (row: any) => row.FormattedDate?.toString() ?? '',
      getSearchValue: (row: UserInfo) => row.Date?.toString() ?? '',
      renderCell: (row: UserInfo) => row.Date?.toString() ?? '',
    },
    {
      headerName: 'Day',
      id: 'Day',
      width: 100,
      getFilterValue: (row: UserInfo) => row.Day?.toString() ?? '',
      getSortValue: (row: UserInfo) => row.Day?.toString() ?? '',
      getSearchValue: (row: UserInfo) => row.Day?.toString() ?? '',
    },
    {
      headerName: 'Time In',
      id: 'TimeIn',
      width: 100,
      getFilterValue: (row: UserInfo) => row.TimeIn?.toString() ?? '',
      getSortValue: (row: UserInfo) => row.TimeIn?.toString() ?? '',
      getSearchValue: (row: UserInfo) => row.TimeIn?.toString() ?? '',
    },
    {
      headerName: 'Time Out',
      id: 'TimeOut',
      width: 100,
      getFilterValue: (row: UserInfo) => row.TimeOut?.toString() ?? '',
      getSortValue: (row: UserInfo) => row.TimeOut?.toString() ?? '',
      getSearchValue: (row: UserInfo) => row.TimeOut?.toString() ?? '',
    },
    {
      headerName: 'Reason',
      id: 'Reason',
      width: 180,
      getFilterValue: (row: UserInfo) => row.Reason?.toString() ?? '',
      getSortValue: (row: UserInfo) => row.Reason?.toString() ?? '',
      getSearchValue: (row: UserInfo) => row.Reason?.toString() ?? '',
    },
    {
      headerName: 'Justification',
      id: 'Justification',
      width: 180,
      getFilterValue: (row: UserInfo) => row.Justification?.toString() ?? '',
      getSortValue: (row: UserInfo) => row.Justification?.trim().toLowerCase() ?? '',
      getSearchValue: (row: UserInfo) => row.Justification?.toString() ?? '',
    },

    {
      headerName: 'Ageing',
      id: 'Ageing',
      width: 120,
      getFilterValue: (row: UserInfo) => row.Ageing?.toString() ?? '',
      getSortValue: (row: UserInfo) => Number(row.Ageing) || 0,
      getSearchValue: (row: UserInfo) => row.Ageing?.toString() ?? '',
    },

    {
      headerName: 'Submission Status',
      id: 'ApprovalStatus',
      width: 180,
      renderCell: (row: UserInfo) => {
        // Check if we're in the All tab or not in a specific filtered tab
        if (ApprovalStatus === undefined || ApprovalStatus === 'All') {
          // Scenario 1: VerifierStatus is "Verified" and ApprovalStatus is undefined
          if (row.VerifierStatus === 'Verified' && !row.ApprovalStatus) {
            return (
              <StatusIndicator
                sx={{ textTransform: 'capitalize' }}
                type={mapStatusToIndicatorType('Verified')}
                label="Verified"
              />
            );
          }

          // Scenario 2: VerifierStatus is "Verified" and ApprovalStatus is "Approved"
          if (
            row.VerifierStatus === 'Verified' &&
            row.ApprovalStatus === 'Approved'
          ) {
            return (
              <StatusIndicator
                sx={{ textTransform: 'capitalize' }}
                type={mapStatusToIndicatorType('Approved')}
                label="Approved"
              />
            );
          }
        }

        // Check if we're in the Rejected tab
        if (ApprovalStatus === 'Rejected') {
          const isRejected =
            row.ApprovalStatus === 'Rejected' ||
            row.VerifierStatus === 'Rejected';
          if (isRejected) {
            return (
              <StatusIndicator
                sx={{ textTransform: 'capitalize' }}
                type={mapStatusToIndicatorType('Rejected')}
                label="Rejected"
              />
            );
          }
        }

        // For Verified tab
        if (ApprovalStatus === 'Verified') {
          if (row.VerifierStatus) {
            return (
              <StatusIndicator
                sx={{ textTransform: 'capitalize' }}
                type={mapStatusToIndicatorType(row.VerifierStatus)}
                label={capitalizedStatus(row.VerifierStatus)}
              />
            );
          }
        }

        // Default rendering for other tabs
        return (
          <StatusIndicator
            sx={{ textTransform: 'capitalize' }}
            type={mapStatusToIndicatorType(
              row.ApprovalStatus || row.SubmissionStatus
            )}
            label={
              row.ApprovalStatus
                ? capitalizedStatus(row.ApprovalStatus)
                : row.SubmissionStatus
            }
          />
        );
      },
      getFilterValue: (row: UserInfo) => row.ApprovalStatus ?? '',
      getSortValue: (row: UserInfo) => row.ApprovalStatus ?? '',
      getSearchValue: (row: UserInfo) => row.ApprovalStatus ?? '',
    },
    {
      headerName: 'Submitted By',
      id: 'SubmittedBy',
      width: 250,
      getFilterValue: (row: UserInfo) => row.SubmittedBy ?? '',
      getSortValue: (row: UserInfo) => row.SubmittedBy ?? '',
      getSearchValue: (row: UserInfo) => row.SubmittedBy ?? '',
    },
    {
      headerName: 'Submitted Date',
      id: 'ModifiedDate',
      width: 150,
      getFilterValue: (row: UserInfo) => row.SubmittedDate ?? '',
      getSortValue: (row: any) => row.ModifiedDate ?? '',
      getSearchValue: (row: UserInfo) => row.SubmittedDate ?? '',
      renderCell: (row: any) => row.SubmittedDate ?? '',
    },
  ];

  const { tableProps, resetCondition, exportData } = useClientTable({
    keyword: keyword || '',
    rows: items.map(item => ({
      id: item.ReferenceNo?.toString() || '',
      ...item,
    })),
    columns,
    tableProps: {},
    initialCondition: condition,
  });

  const handleViewSubmissions = (row: UserInfo) => {
    // const referenceNo = row.ReferenceNo;
    const submissionId = row.SubmissionId;
    if (row.ApprovalStatus === 'Draft' || row.ApprovalStatus === 'Rejected') {
      router.push(`/user/submissions/view?SubmissionId=${submissionId}`);
    } else {
      router.push(`/user/submissions/SubmitView?SubmissionId=${submissionId}`);
    }
  };

  const handleNomineePage = () => {
    router.push('/user/lbvf/nomination');
  };
  const formatDate = (dateString: string) => {
    const date = new Date(dateString);
    const day = date.getDate().toString().padStart(2, '0');
    const month = (date.getMonth() + 1).toString().padStart(2, '0'); // getMonth() returns 0-11
    const year = date.getFullYear();
    return `${day}/${month}/${year}`;
  };

  const handleDownloadPdf = async () => {
    try {
      // Create a new jsPDF instance
      const doc = new jsPDF();

      // Define the columns for the table
      const columns = [
        'S.No',
        'Reference No',
        'EmployeeId - Name',
        'Type',
        'Status',
        'Last Updated On',
        'Submitted By',
      ];

      // Filter the records based on current ApprovalStatus
      let filteredRecords = items;
      if (ApprovalStatus === 'Submitted') {
        filteredRecords = items.filter(
          item =>
            item.SubmissionStatus === 'Submitted' &&
            item.ApprovalStatus !== 'Approved' &&
            item.ApprovalStatus !== 'Verified' &&
            item.SubmissionStatus !== 'Cancelled' &&
            item.ApprovalStatus !== 'Rejected'
        );
      } else if (ApprovalStatus === 'Verified') {
        filteredRecords = items.filter(
          item => item.ApprovalStatus === 'Verified'
        );
      } else if (ApprovalStatus === 'Approved') {
        filteredRecords = items.filter(
          item => item.ApprovalStatus === 'Approved'
        );
      } else if (ApprovalStatus === 'Cancelled') {
        filteredRecords = items.filter(
          item => item.SubmissionStatus === 'Cancelled'
        );
      } else if (ApprovalStatus === 'Draft') {
        filteredRecords = items.filter(
          item => item.SubmissionStatus === 'Draft'
        );
      } else if (ApprovalStatus === 'Rejected') {
        filteredRecords = items.filter(
          item => item.ApprovalStatus === 'Rejected'
        );
      }

      // Prepare the data for the table
      const data = filteredRecords.map((item, index) => [
        index + 1,
        item.ReferenceNo.toString(),
        `${item.EmployeeId} - ${item.EmployeeName}`,
        item.ApprovalStatus || item.SubmissionStatus,
        item.CreatedBy,
      ]);

      // Add a title to the PDF
      doc.setFontSize(18);
      doc.text('Submissions List', 14, 22);

      // Add the table to the PDF
      autoTable(doc, {
        head: [columns],
        body: data,
        startY: 30,
        styles: { fontSize: 8 },
        headStyles: { fillColor: [0, 131, 194] },
      });

      // Generate PDF as blob
      const pdfBlob = doc.output('blob');
      const pdfUrl = URL.createObjectURL(pdfBlob);

      // Create filename based on current status
      const statusText = ApprovalStatus || 'All';
      const filename = `Submission_List_${statusText}.pdf`;

      // Open in new tab
      const newTab = window.open('about:blank', '_blank');
      if (newTab) {
        newTab.location.href = pdfUrl;

        // Clean up the URL after a delay
        setTimeout(() => {
          URL.revokeObjectURL(pdfUrl);
        }, 1000);
      } else {
        // Fallback if popup is blocked
        const link = document.createElement('a');
        link.href = pdfUrl;
        link.download = filename;
        link.target = '_blank';
        document.body.appendChild(link);
        link.click();
        document.body.removeChild(link);

        // Clean up the URL after a delay
        setTimeout(() => {
          URL.revokeObjectURL(pdfUrl);
        }, 1000);
      }
    } catch (error) {
      console.error('Error generating PDF:', error);
      snackbar.open('Failed to generate PDF');
    }
  };

  const handleDeleteClick = async (item: UserInfo) => {
    setSelectedItem(item);
    setCustomApproveOpen(true);
  };

  // hare

  const [customCancelDeleteOpen, setCancelDeleteOpen] = useState(false);
  const [selectedCancelDeleteItem, setSelectedCancelDeleteItem] =
    useState<UserInfo | null>(null);

  const handleCancelDeleteClick = async (item: UserInfo) => {
    setSelectedCancelDeleteItem(item);
    setCancelDeleteOpen(true);
  };

  const handleCancelDeleteSuccess = () => {
    fetchData(ApprovalStatus);
    fetchStatusCounts();
  };

  // Hovering icons
  const smallIconStyle = { fontSize: '0.9rem' };
  const smallBanIconStyle = { fontSize: '0.9rem', color: 'red' };
  const getActions = (row: UserInfo) => {
    const submissionStatus = row.SubmissionStatus;
    const ApprovalStatus1 = row.ApprovalStatus;
    const VerifierStatus = row.VerifierStatus;

    // Define a type for our actions to make TypeScript happy
    type ActionType = {
      icon: React.ReactElement;
      label: string;
      onClick: () => void;
      renderTooltipContent?: () => React.ReactElement;
      disabled?: boolean;
    };

    const actions: ActionType[] = [
      // {
      //   icon: <FontAwesomeIcon icon={faInfoCircle} style={smallIconStyle} />,
      //   label: "Info",
      //   onClick: () => { },
      //   renderTooltipContent: () => (
      //     <TooltipContent getTooltipDetails={() => getTooltipDetails(row)} showLink={true} />
      //   ),
      // },
    ];

    // Only add Cancel button if the submission is neither in Draft nor Cancelled status
    if (
      ApprovalStatus !== 'Draft' &&
      ApprovalStatus !== 'Cancelled' &&
      ApprovalStatus !== 'Approved'
    ) {
      actions.push({
        icon: <FontAwesomeIcon icon={faCancel} style={smallBanIconStyle} />,
        label: 'Cancel',
        onClick: () => handleDeleteClick(row),
      });
    }
    if (ApprovalStatus === 'Draft' || row.SubmissionStatus === 'Draft') {
      actions.push({
        icon: (
          <FontAwesomeIcon
            icon={faTrashCan}
            color="red"
            style={smallIconStyle}
          />
        ),
        label: 'Delete',
        onClick: () => handleCancelDeleteClick(row),
      });
    }

    // Add Delete and Workflow buttons
    if (ApprovalStatus !== 'Draft') {
      actions.push({
        icon: <FontAwesomeIcon icon={faSitemap} style={smallIconStyle} />,
        label: 'Workflow',
        disabled: row.SubmissionStatus === 'Draft',
        onClick: () => handleWorkflowOpen(row.SubmissionId),
      });
    }
    if (ApprovalStatus === 'Cancelled' || ApprovalStatus === 'Approved') {
      actions.push({
        icon: <FontAwesomeIcon icon={faRefresh} style={smallIconStyle} />,
        label: 'Reset to Draft',
        onClick: () => {
          handleResetToDraft(row);
        },
      });
    }

    return actions;
  };

  const handleCreatePage = () => {
    router.push('/user/update');
  };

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

  const handleResetToDraft = async (item: any) => {
    if (!item.SubmissionId) {
      snackbar.open('SubmissionId not found', { variant: 'error' });
      return;
    }
    setSelectedItem(item);
    setConfirmationDraftDialogOpen(true);
  };
  const handleConfirmDraft = async () => {
    try {
      const draftPayload = {
        submissionId: Number(selectedItem?.SubmissionId),
        referenceNo: String(selectedItem?.ReferenceNo),
      };
      await draftItem(draftPayload);
      snackbar.open({
        message: 'Saved as Draft successfully',
        variant: 'success',
      });

      setConfirmationDraftDialogOpen(false);
      fetchStatusCounts();
      router.replace({
        pathname: '/user/submissions',
        query: { tab: 'Draft' },
      });
    } catch (error) {
      let errorMessage = 'Unexpected Error';
      if (axios.isAxiosError(error) && error.response) {
        errorMessage = error.response.data.message || errorMessage;
        snackbar.open({ message: errorMessage, variant: 'error' });
      }
      setSelectedItem(null);
    } finally {
      setSelectedItem(null);
    }
  };
  return (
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
          {renderStatusTabs()}
        </Box>
        {/* {renderYearDropdown()} */}
        <Box display={'flex'} alignItems={'center'}>
          <Searchbar onChange={handleSearchChange} value={keyword} />
          <IconButton
            label="Download"
            icon={<DownloadIcon />}
            onClick={() => exportData('excel', 'Submission List')}
            disabled={isExporting}
            sx={{ mx: 1 }}
          />
        </Box>

        <Box sx={{ position: 'relative' }}>
          <Button
            variant="contained"
            color="success"
            onClick={handleCreatePage}
          >
            Update
          </Button>
        </Box>
      </Box>

      <Box>
        <Table
          {...tableProps}
          // rowCount={totalCount}
          // condition={condition}
          loading={loading}
          // onConditionChange={handleConditionChange}
          // rows={items.map(item => ({
          //   ...item,
          //   id: item.ReferenceNo ? item.ReferenceNo.toString() : 'No Reference',
          // }))}
          getActions={getActions}
          rowMinHeight={ROW_HEIGHT}
          minHeight={TABLE_MIN_HEIGHT}
          noDataImageSource={'submission'}
          onRowClick={handleViewSubmissions}
        />
      </Box>

      <CustomCancelModal
        open={customApproveOpen}
        onClose={() => setCustomApproveOpen(false)}
        item={selectedItem}
        onApproveSuccess={handleApproveSuccess}
      />
      <CustomCancelDeleteModal
        open={customCancelDeleteOpen}
        onClose={() => setCancelDeleteOpen(false)}
        item={selectedCancelDeleteItem}
        onApproveSuccess={handleCancelDeleteSuccess}
      />
      <WorkflowModal
        open={workflowOpen}
        onClose={() => setWorkflowOpen(false)}
        workflowData={workflowData}
        loading={workflowLoading}
      />

      {/* Draft Dialog */}
      <Dialog
        open={confirmationDraftDialogOpen}
        onClose={() => setConfirmationDraftDialogOpen(false)}
      >
        <DialogTitle>Confirm to Save as Draft</DialogTitle>
        <DialogContent>
          Are you sure you want to back to Save as Draft?
        </DialogContent>
        <DialogActions>
          <Button
            onClick={() => setConfirmationDraftDialogOpen(false)}
            color="error"
            variant="outlined"
          >
            No
          </Button>
          <Button
            onClick={handleConfirmDraft}
            color="success"
            variant="contained"
          >
            Yes
          </Button>
        </DialogActions>
      </Dialog>
    </Box>
  );
}
