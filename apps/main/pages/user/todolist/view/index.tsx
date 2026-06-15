import React, { useEffect, useState, useContext, useRef } from 'react';
import {
  Box,
  Button,
  Card,
  Grid,
  TextField,
  Typography,
  Tooltip,
  styled,
  TooltipProps,

} from '@mui/material';
import { faAngleLeft, faCancel, faClose, faTrashAlt } from '@fortawesome/free-solid-svg-icons';

import { cancelDeleteItem, Item } from '@api/user/submissionUpadteView';
import { DraftSubmissionItem, getDraftSubmissions } from '@api/user/todoUpdateView';
import {
  IndicatorStatusType,
  StatusIndicator,
} from '@mmhe/client/components/Indicator/index';

// import {
//   getDraftSubmissions,
//   Item,
//   getFileInfo,
//   getMultipleFileInfo,
// } from '@api/user/submissionSubmitView';

import { IconButton as TestIcon } from '@mui/material';
import PersonAddIcon from '@mui/icons-material/PersonAdd';
import { InputAdornment } from '@mui/material';
import { IconButton as MyIconButton } from '@mui/material';
import { FormControlLabel, Checkbox } from '@mui/material';
import {
  DateRangePicker,
} from '@mmhe/client';
import { useRouter } from 'next/router';
import useUserContext from '@hooks/useUserContext';
import { getUserRoleItems } from '@api/admin/userType';
import { CircularProgress } from '@mui/material';
import IconButton from '@mmhe/client/components/IconButtons/index';
import { EmployeeTooltipIcon } from '@mmhe/client';
import SearchIcon from '@mui/icons-material/Search';
import { FontAwesomeIcon } from '@fortawesome/react-fontawesome';
import {
  faEdit,
  faFilePdf,
  faInfoCircle,
  faMagnifyingGlass,
  faMinus,
  faPlus,
  faSitemap,
} from '@fortawesome/free-solid-svg-icons';
import CalendarTodayIcon from '@mui/icons-material/CalendarToday';

import SvgDeleteIcon from '../../../assets/actionIcons/delete.svg';
import AttachFileIcon from '@mui/icons-material/AttachFile';
import ViewTable from '../view/ViewTable';
import { GetServerSideProps } from 'next';
import snackbar from '@modules/snackbar';
import ssrModule from '@modules/ssr';
import { submissonViewAttendanceData, AttendanceSubmissionPayload } from '@api/user/todoUpdateView';
import { getFileInfo, FileInfoResponse } from '@api/user/todoUpdateView';
import AddEmployeeModal from './AddEmployeeModal';
import approveImg from '@mmhe/client/assets/images/img_approve.png';
import rejectImg from '@mmhe/client/assets/images/img_reject.png';
import {
  Dialog,
  DialogContent,
  DialogTitle,
  DialogActions,
  Container,
  SvgIcon,
} from '@mui/material';
import { faTimes } from '@fortawesome/free-solid-svg-icons';
import Image from 'next/image';
import src from '@mmhe/client/assets/images/img_reject.png';
import { updateItem } from '@api/user/submissionSubmitView';

import UserContext from '@contexts/user/context';
import { deleteTodoFile, updateStatus, workflowItem, uploadTodoFiles } from '@api/user/todos';
import html2canvas from 'html2canvas';
import jsPDF from 'jspdf';
import WorkflowModal from '../workflow';
import { WorkflowData } from '@api/user/submissionList';
import axios from 'axios';

export const getServerSideProps: GetServerSideProps =
  ssrModule.getServerSideProps(async (context, user) => {
    return {
      props: {
        user,
      },
    };
  });


interface Attachments {
  name: string;
  size: number;
  type: string;
  file: File;
}

// Define a type for the row parameter
interface AttendanceRow {
  id?: string;
  Id?: string;
  ID?: string;
  employeeId?: string | number;
  [key: string]: any; // Allow other properties
}

// Define the DateRange type to match what DateRangePicker expects
type DateRange = [Date, Date | null];

// Define the form data interface with correct type
interface FormData {
  selectedDateFromTo: DateRange;
}


const InfoRow = styled(Box)(({ theme }) => ({
  display: 'flex',
  justifyContent: 'start',
  marginBottom: theme.spacing(0.5), // Adds spacing between rows
}));

const InfoLabel = styled(Typography)(({ theme }) => ({
  color: 'white',
  width: 180,
  marginBottom: theme.spacing(0.5),
}));

const InfoValue = styled(Typography)(({ theme }) => ({
  marginBottom: theme.spacing(0.5),
  width: 180,
  color: 'white',
}));

const CustomTooltip = styled(({ className, ...props }: TooltipProps) => (
  <Tooltip {...props} classes={{ popper: className }} />
))(({ theme }) => ({
  '& .MuiTooltip-tooltip': {
    backgroundColor: 'transparent',
    padding: 0,
    maxWidth: 400,
  },
}));

const TooltipContent = styled(Card)(({ theme }) => ({
  backgroundColor: '#002E48',
  color: 'white',
  padding: theme.spacing(1.5),
  borderRadius: 0,
  width: 380,
  maxWidth: 400,
}));

export default function UpdateAttendance() {
  const [todoId, setTodoId] = useState<number>(0);

  useEffect(() => {
    const storedTodoId = localStorage.getItem('selectedTodoId');
    if (storedTodoId) {
      const parsedTodoId = parseInt(storedTodoId, 10);
      if (!isNaN(parsedTodoId)) {
        setTodoId(parsedTodoId);
      }
    }
  }, []);




  const [approveModalOpen, setApproveModalOpen] = useState(false);
  const [rejectModalOpen, setRejectModalOpen] = useState(false);
  const [approveComment, setApproveComment] = useState('');
  const [rejectComment, setRejectComment] = useState('');

  const handleButtonToApprove = async () => {
    setApproveModalOpen(true);
  };

  const handleButtonToReject = async () => {
    setRejectModalOpen(true);
  };


  // Approve Modal Handlers
  const handleApproveModalClose = () => {
    if (!isRequesting) {
      setApproveModalOpen(false);
      setApproveComment('');
    }
  };

  const handleApproveConfirm = async () => {
    if (!todoDataId) return;

    setIsRequesting(true);
    try {
      const payload = {
        ApprovalStatus: 'Approved',
        ApprovalStatusReason: approveComment,
      };

      // You'll need to import and use your updateStatus function here
      const response = await updateStatus(todoId, 'Approved', approveComment, payload);

      snackbar.open('Approved', { variant: 'success' });

      setTimeout(() => {
        router.push({
          pathname: '/user/todolist',
          query: { tab: 'Approved' }
        });
      }, 1500);
      handleApproveModalClose();
    } catch (error:any) {
      console.error('Approval error:', error);
      let errorMessage = 'Unexpected Error';
      if (axios.isAxiosError(error) && error.response) {
        errorMessage = error.response.data.message || errorMessage;
      }
      snackbar.open({ message: errorMessage, variant: 'error' });

    } finally {
      setIsRequesting(false);
    }
  };

  // Reject Modal Handlers
  const handleRejectModalClose = () => {
    if (!isRequesting) {
      setRejectModalOpen(false);
      setRejectComment('');
    }
  };

  const handleRejectConfirm = async () => {
    if (!todoDataId) return;

    setIsRequesting(true);
    try {
      const payload = {
        ApprovalStatus: 'Rejected',
        ApprovalStatusReason: rejectComment,
      };

      // You'll need to import and use your updateStatus function here
      const response = await updateStatus(todoId, 'Rejected', rejectComment, payload);

      snackbar.open('Rejected', { variant: 'error' });

      setTimeout(() => {
        router.push({
          pathname: '/user/todolist',
          query: { tab: 'Rejected' }
        });
      }, 1500);
      handleRejectModalClose();
    } catch (error) {
      console.error('Rejection error:', error);
      snackbar.open('Failed to reject request', { variant: 'error' });
    } finally {
      setIsRequesting(false);
    }
  };

  const [itemValue, setItemValue] = useState<Item | null>(null);

  const [attendanceCounts, setAttendanceCounts] = useState({
    Present: 0,
    ApprovedLeave: 0,
    ApprovedTravel: 0,
    PendingLeave: 0,
    PendingTravel: 0, // Add this if it exists in your data
    Absent: 0,
    EarlyLeaver: 0,
    SingleSwipe: 0,
    LateComer: 0,
    InsufficientHours: 0,
    PublicHoliday: 0 // Add this new field from your API
  });

  const getFirstDayOfMonth = () => {
    const today = new Date();
    return new Date(today.getFullYear(), today.getMonth(), 1);
  };


  const getMonthDateRange = (dateString: string): [Date, Date] => {
    const date = new Date(dateString);

    // Get first day of the month
    const firstDay = new Date(date.getFullYear(), date.getMonth(), 1);
    firstDay.setHours(12, 0, 0, 0); // Set to noon to avoid timezone issues

    // Get last day of the month
    const lastDay = new Date(date.getFullYear(), date.getMonth() + 1, 0);
    lastDay.setHours(12, 0, 0, 0); // Set to noon to avoid timezone issues

    return [firstDay, lastDay];
  };



  const [activeFilters, setActiveFilters] = useState({
    dateRange: [getFirstDayOfMonth(), new Date()] as [Date, Date | null], // Set initial value here
    includePublicHoliday: false,
    includePresent: true,
  })

  // Add this state variable near your other useState declarations
  const [draftData, setDraftData] = useState<DraftSubmissionItem[]>([]);
  const [draftAttachments, setDraftAttachments] = useState<{ [rowId: string]: FileInfoResponse['data'] }>({});
  const [loadingDraftAttachments, setLoadingDraftAttachments] = useState<{ [rowId: string]: boolean }>({});

  const [includePublicHoliday, setIncludePublicHoliday] = useState(false);
  const [includePresent, setIncludePresent] = useState(true);

  const [shouldRefreshTable, setShouldRefreshTable] = useState(true);

  const [showAttendanceCard, setShowAttendanceCard] = useState(false);
  const [loading, setLoading] = useState(false);
  const [attendanceCollapsed, setAttendanceCollapsed] = useState(false);

  // Get first day of current month and current date for default values


  // Form data state with selected date range - initialized with first day of month to current date
  const [formData, setFormData] = useState<FormData>({
    selectedDateFromTo: [getFirstDayOfMonth(), new Date()]
  });


  //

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
  const referenceNo = router.query.ReferenceNo as string;
const todoDataId = router.query.TodoId as string;

  const [selectedOriginalDate, setSelectedOriginalDate] = useState<string | undefined>();


  const formatDateToDDMMYYYY = (dateString: string): string => {
    const date = new Date(dateString);
    const day = String(date.getDate()).padStart(2, '0');
    const month = String(date.getMonth() + 1).padStart(2, '0'); // Month is 0-indexed
    const year = date.getFullYear();
    return `${day}/${month}/${year}`;
  };

  useEffect(() => {
    const fetchDraftData = async () => {
      if (todoDataId && todoDataId.trim()) {
        try {

          setLoading(true);

          const draftResponse = await getDraftSubmissions(todoDataId);

          if (draftResponse.status === 'success' && draftResponse.data) {
       
             const draftArray = Array.isArray(draftResponse.data)
    ? draftResponse.data
    : [draftResponse.data];
  setDraftData(draftArray);
            const firstRecord = draftArray[0];

            // Extract employee information with optional chaining
            const employeeId = firstRecord?.EmployeeId;
            const employeeName = firstRecord?.Name;
            const OriginalDate = firstRecord?.Date;
            const TandAStatus = firstRecord?.TAStatus;

           setTandAStatus(TandAStatus);

            // Validate required fields
            if (!employeeId || !employeeName) {
              console.warn('Missing employee data in draft record:', firstRecord);
              snackbar.open('Incomplete employee data in draft', { variant: 'error' });
              return;
            }

            const formattedValue = `${employeeId} - ${employeeName}`;

 

            // Set the selected approver (which is actually the requester in this context)
            setSelectedApprover(formattedValue);
            setSelectedEmployeeId(employeeId);
   
            if (OriginalDate) {
              const formattedDate = formatDateToDDMMYYYY(OriginalDate);
              setSelectedOriginalDate(formattedDate);
            }
            // **NEW CODE: Auto-set date range based on draft date**
            if (firstRecord.Date) {
              const [monthStart, monthEnd] = getMonthDateRange(firstRecord.Date);

              // Update form data
              setFormData({
                selectedDateFromTo: [monthStart, monthEnd]
              });

              // Update active filters
              setActiveFilters(prev => ({
                ...prev,
                dateRange: [monthStart, monthEnd]
              }));

            }

            // Show success message
            snackbar.open(`Draft data loaded for ${employeeName}`, {
              variant: 'success',
            });

            // Set flags to show attendance card
            setShowAttendanceCard(true);
            setAttendanceSummaryLoading(true);

            // Trigger data load
            setTimeout(() => {
              setManualRefreshTrigger(prev => prev + 1);
            }, 100);

          } else {
            console.warn('No draft data found for todoDataId:', todoDataId);
            snackbar.open('No draft data found for this reference number', {
              variant: 'error',
            });
          }
        } catch (error) {
          console.error('Error fetching draft data:', error);
          snackbar.open('Error loading draft data', {
            variant: 'error',
          });
        } finally {
          setLoading(false);
        }
      }
    };

    // Only fetch draft data if todoDataId exists and user role is determined
    if (todoDataId && userRole !== null) {
      fetchDraftData();
    }
  }, [todoDataId, userRole]);
  //

  // Function to format date to display string (e.g., "1-30 April 2025")
  const getDateRangeString = (startDate: Date, endDate: Date | null): string => {
    if (!endDate) return '';

    const startDay = startDate.getDate();
    const endDay = endDate.getDate();
    const monthNames = ['January', 'February', 'March', 'April', 'May', 'June',
      'July', 'August', 'September', 'October', 'November', 'December'];
    const month = monthNames[startDate.getMonth()];
    const year = startDate.getFullYear();

    return `${startDay}-${endDay} ${month} ${year}`;
  };

  // Handle changes to form fields
  const handleFormFieldChange = (fieldName: string, value: any) => {
    setFormData({
      ...formData,
      [fieldName]: value
    });
  };

  const [attendanceSummaryLoading, setAttendanceSummaryLoading] = useState(false);

  // Update the handleDateRangeSearch function
  const handleDateRangeSearch = () => {
    setLoading(true);
    setAttendanceSummaryLoading(true); // Add this line

    // Set active filters when search is clicked
    setActiveFilters({
      dateRange: formData.selectedDateFromTo,
      includePublicHoliday: includePublicHoliday,
      includePresent: includePresent
    });

    // Trigger the table refresh with new filters
    setManualRefreshTrigger(prev => prev + 1);

    setTimeout(() => {
      setShowAttendanceCard(true);
      setLoading(false);
      setAttendanceSummaryLoading(false); // Add this line
    }, 1500);
  };

  // Handle collapse toggle for attendance data
  const handleCollapseToggle = () => {
    setAttendanceCollapsed(!attendanceCollapsed);
  };
  const [attachmentDialog, setAttachmentDialog] = useState(false);
  const [selectedRowId, setSelectedRowId] = useState<string | null>(null);
  const [selectedRowData, setSelectedRowData] = useState<AttendanceRow | null>(null);
  const [rowAttachments, setRowAttachments] = useState<Record<string, Attachments[]>|any>({});
  const [refreshModal, setRefreshModal] = useState(0); // Force re-render
  const fileInputRef = useRef<HTMLInputElement>(null);
  const [uploadingFiles, setUploadingFiles] = useState(false);

  // Function to handle file selection
  const handleFileSelect = async (event: React.ChangeEvent<HTMLInputElement>) => {
    const files = event.target.files;

    if (!files || files.length === 0) {

      snackbar.open('No files selected', { variant: 'error' });
      return;
    }

    if (!selectedRowId) {

      snackbar.open('Error: No row selected', { variant: 'error' });
      return;
    }

    const newAttachments: Attachments[] = Array.from(files).map(file => ({
      name: file.name,
      size: file.size,
      type: file.type,
      file: file
    }));


    // Update state and force re-render
    setRowAttachments((prev:any) => {
      const updated = {
        ...prev,
        [selectedRowId]: [...(prev[selectedRowId] || []), ...newAttachments]
      };

      return updated;
    });

    // Force modal to re-render
    setRefreshModal(prev => prev + 1);

    // Show immediate feedback
    snackbar.open(`${newAttachments.length} file(s) selected`, { variant: 'success' });

    // Clear the input
    if (fileInputRef.current) {
      fileInputRef.current.value = '';
    }
  };

  // Function to remove attachment
  const removeAttachment = (rowId: string, attachmentIndex: number) => {
    setRowAttachments((prev:any) => ({
      ...prev,
      [rowId]: prev[rowId]?.filter((_:any, index:any) => index !== attachmentIndex) || []
    }));

    // Force modal to re-render
    setRefreshModal(prev => prev + 1);

    snackbar.open('File removed', { variant: 'error' });
  };

  // Function to format file size
  const formatFileSize = (bytes: number): string => {
    if (bytes === 0) return '0 Bytes';
    const k = 1024;
    const sizes = ['Bytes', 'KB', 'MB', 'GB'];
    const i = Math.floor(Math.log(bytes) / Math.log(k));
    return parseFloat((bytes / Math.pow(k, i)).toFixed(2)) + ' ' + sizes[i];
  };

  // Function to handle file upload
  const handleUploadFiles = async () => {
    if (!selectedRowId || !todoId) {
      snackbar.open('Error: No row or todo selected', { variant: 'error' });
      return;
    }

    const filesToUpload = rowAttachments[selectedRowId] || [];
    if (filesToUpload.length === 0) {
      snackbar.open('Please select files to upload', { variant: 'error' });
      return;
    }

    setUploadingFiles(true);
    try {
      const fileArray = filesToUpload.map((att: Attachments) => att.file);
      const response = await uploadTodoFiles(todoId, fileArray);

      if (response.status === 'success') {
        snackbar.open('Files uploaded successfully', { variant: 'success' });
        
        // Clear the uploaded files from rowAttachments
        setRowAttachments((prev: any) => ({
          ...prev,
          [selectedRowId]: []
        }));

        // Refetch draft data to get updated FileInfoId and ApproverFileInfoId
        if (todoDataId && todoDataId.trim()) {
          try {
            const draftResponse = await getDraftSubmissions(todoDataId);
            if (draftResponse.status === 'success' && draftResponse.data) {
              const draftArray = Array.isArray(draftResponse.data)
                ? draftResponse.data
                : [draftResponse.data];
              setDraftData(draftArray);

              // Find the current row in the updated draft data
              // Match by Id format (e.g., "21032025262506") or DailyTrackId
              const currentRowData = draftArray.find((item: any) => {
                const itemId = item.Id || '';
                const itemIdStr = String(itemId);
                const rowIdStr = String(selectedRowId);
                
                // Try to match by Id (which might be in format like "21032025262506")
                // or by extracting numeric part
                const itemIdNumeric = itemIdStr.replace(/\D/g, '');
                const rowIdNumeric = rowIdStr.replace(/\D/g, '');
                
                return itemIdStr === rowIdStr || 
                       itemIdNumeric === rowIdNumeric ||
                       item.DailyTrackId === selectedRowId ||
                       String(item.DailyTrackId) === rowIdStr;
              });

              // Refetch file info for both FileInfoId and ApproverFileInfoId
              const fetchPromises: Promise<any>[] = [];

              // Refetch requestor files
              if (currentRowData?.FileInfoId && currentRowData.FileInfoId.trim() !== '') {
                const fileIds = currentRowData.FileInfoId.split(',').map((id: any) => id.trim()).filter((id: any) => id !== '');
                if (fileIds.length > 0) {
                  const filePromises = fileIds.map((id: any) => getFileInfo(id));
                  fetchPromises.push(
                    Promise.all(filePromises).then((fileResponses: FileInfoResponse[]) => {
                      const validFiles = fileResponses
                        .filter((response: FileInfoResponse) => response.status === 'success')
                        .map((response: FileInfoResponse) => response.data);
                      setFileInfoData((prev: any) => ({
                        ...prev,
                        [selectedRowId]: validFiles,
                      }));
                    })
                  );
                }
              }

              // Refetch approver files
              if (currentRowData?.ApproverFileInfoId && currentRowData.ApproverFileInfoId.trim() !== '') {
                const approverFileIds = currentRowData.ApproverFileInfoId.split(',').map((id: any) => id.trim()).filter((id: any) => id !== '');
                if (approverFileIds.length > 0) {
                  const approverFilePromises = approverFileIds.map((id: any) => getFileInfo(id));
                  fetchPromises.push(
                    Promise.all(approverFilePromises).then((fileResponses: FileInfoResponse[]) => {
                      const validFiles = fileResponses
                        .filter((response: FileInfoResponse) => response.status === 'success')
                        .map((response: FileInfoResponse) => response.data);
                      setApproverFileInfoData((prev: any) => ({
                        ...prev,
                        [selectedRowId]: validFiles,
                      }));
                    })
                  );
                }
              }

              // Wait for all file fetches to complete
              if (fetchPromises.length > 0) {
                await Promise.all(fetchPromises);
              }
            }
          } catch (error) {
            console.error('Error refetching draft data:', error);
          }
        }

        // Refresh the table to show updated data
        setManualRefreshTrigger(prev => prev + 1);
        setRefreshModal(prev => prev + 1);
      } else {
        throw new Error(response.message || 'Upload failed');
      }
    } catch (error: any) {
      console.error('Error uploading files:', error);
      snackbar.open(
        error.response?.data?.message || error.message || 'Failed to upload files',
        { variant: 'error' }
      );
    } finally {
      setUploadingFiles(false);
    }
  };

  const handleDeleteApproverAttachment = async (
    fileInfoId: number | string,
    rowId: string | null
  ) => {
    if (!fileInfoId || !rowId) {
      snackbar.open('Unable to delete attachment', { variant: 'error' });
      return;
    }

    const fileKey = String(fileInfoId);
    setDeletingApproverFiles(prev => ({ ...prev, [fileKey]: true }));

    try {
      const response = await deleteTodoFile(fileInfoId);

      if (response.status !== 'success') {
        throw new Error(response.message || 'Failed to delete attachment');
      }

      snackbar.open('Attachment deleted successfully', { variant: 'success' });

      setApproverFileInfoData((prev: any) => {
        const updated = { ...prev };
        const rowFiles = Array.isArray(updated[rowId]) ? [...updated[rowId]] : [];
        updated[rowId] = rowFiles.filter(
          (file: any) => String(file.FileInfoId) !== fileKey
        );

        if (updated[rowId].length === 0) {
          delete updated[rowId];
        }

        return updated;
      });
    } catch (error: any) {
      console.error('Error deleting attachment:', error);
      snackbar.open(
        error.response?.data?.message ||
          error.message ||
          'Failed to delete attachment',
        { variant: 'error' }
      );
    } finally {
      setDeletingApproverFiles(prev => {
        const updated = { ...prev };
        delete updated[fileKey];
        return updated;
      });
    }
  };



  // Function to load draft attachment
  const loadDraftAttachment = async (rowId: string, fileInfoId: string) => {
    try {
      setLoadingDraftAttachments(prev => ({ ...prev, [rowId]: true }));

      const fileInfo = await getFileInfo(fileInfoId);

      if (fileInfo.status === 'success') {
        setDraftAttachments(prev => ({
          ...prev,
          [rowId]: fileInfo.data
        }));
      }
    } catch (error) {
      console.error('Error loading draft attachment:', error);
      snackbar.open('Error loading existing attachment', { variant: 'error' });
    } finally {
      setLoadingDraftAttachments(prev => ({ ...prev, [rowId]: false }));
    }
  };


  const handleButtonToCancel = async () => {
    setCancelModalOpen(true);
  };

  const [workflowOpen, setWorkflowOpen] = useState(false);

  const [workflowLoading, setWorkflowLoading] = useState(false);
  const [workflowData, setWorkflowData] = useState<WorkflowData | any>(null);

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

  const [fileInfoData, setFileInfoData] = useState<
  | {
      [rowId: string]: FileInfoResponse['data'] | any;
    }
  | any
>({});

  const [approverFileInfoData, setApproverFileInfoData] = useState<
  | {
      [rowId: string]: FileInfoResponse['data'] | any;
    }
  | any
>({});

const [deletingApproverFiles, setDeletingApproverFiles] = useState<Record<string, boolean>>({});

  const smallIconStyle = { fontSize: '0.9rem' };
  const getActions = (row: AttendanceRow) => [
    {
      icon: <AttachFileIcon
        sx={{
          transform: 'rotate(-125deg)',
          opacity: row.Attachment === 'Disable' ? 0.4 : 1,
          pointerEvents: row.Attachment === 'Disable' ? 'none' : 'auto',
        }}

      />,
      label: 'Attachment',
      color: 'secondary',
      disabled: row.Attachment === 'Disable',
      onClick: async () => {
        // if (!isAttachmentEnabledByAPI && !hasFileInfoId) {
        //   snackbar.open('Attachment is disabled for this record', {
        //     variant: 'error',
        //   });
        //   return;
        // }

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
        setSelectedRowData(row); // Store row data for later use

        // Debug: Log row data to check ApproverFileInfoId
        console.log('Row data for attachments:', {
          rowId,
          FileInfoId: row.FileInfoId,
          ApproverFileInfoId: row.ApproverFileInfoId,
          fullRow: row
        });

        // Fetch files for both FileInfoId and ApproverFileInfoId
        const fetchPromises: Promise<any>[] = [];

        // If FileInfoId exists, fetch the file info
        if (row.FileInfoId && row.FileInfoId.trim() !== '') {
          try {
            const fileIds = row.FileInfoId.split(',').map((id: any) =>
              id.trim()
            ).filter((id: any) => id !== '');

            if (fileIds.length > 0) {
            // Fetch all files concurrently
            const filePromises = fileIds.map((id: any) => getFileInfo(id));
            fetchPromises.push(
              Promise.all(filePromises).then((fileResponses: FileInfoResponse[]) => {
                // Filter successful responses and store as array
                const validFiles = fileResponses
                  .filter((response: FileInfoResponse) => response.status === 'success')
                  .map((response: FileInfoResponse) => response.data);

                // Store array of files instead of single file
                setFileInfoData((prev: any) => ({
                  ...prev,
                  [rowId]: validFiles,
                }));
              })
            );
            }
          } catch (error) {
            console.error('Error fetching file info:', error);
          }
        }

        // If ApproverFileInfoId exists, fetch the approver file info
        if (row.ApproverFileInfoId && row.ApproverFileInfoId.trim() !== '') {
          try {
            const approverFileIds = row.ApproverFileInfoId.split(',').map((id: any) =>
              id.trim()
            ).filter((id: any) => id !== '');

            if (approverFileIds.length > 0) {
              console.log('Fetching approver files for IDs:', approverFileIds);
              // Fetch all approver files concurrently
              const approverFilePromises = approverFileIds.map((id: any) => getFileInfo(id));
              fetchPromises.push(
                Promise.all(approverFilePromises).then((fileResponses: FileInfoResponse[]) => {
                  // Filter successful responses and store as array
                  const validFiles = fileResponses
                    .filter((response: FileInfoResponse) => response.status === 'success')
                    .map((response: FileInfoResponse) => response.data);

                  console.log('Approver files fetched:', validFiles);
                  // Store array of approver files
                  setApproverFileInfoData((prev: any) => ({
                    ...prev,
                    [rowId]: validFiles,
                  }));
                })
              );
            }
          } catch (error) {
            console.error('Error fetching approver file info:', error);
          }
        }

        // Wait for all file fetches to complete, then open dialog
        if (fetchPromises.length > 0) {
          try {
            await Promise.all(fetchPromises);
            setAttachmentDialog(true);
          } catch (error) {
            console.error('Error fetching file info:', error);
            snackbar.open('Error loading attachment info', {
              variant: 'error',
            });
            setAttachmentDialog(true); // Still open dialog even if some fetches failed
          } finally {
            setLoadingDraftAttachments(prev => ({ ...prev, [rowId]: false }));
          }
        } else {
          // No FileInfoId or ApproverFileInfoId, open the attachment dialog for new attachments
          setAttachmentDialog(true);
        }
      },
    },
    // {
    //   icon: <FontAwesomeIcon icon={faEdit} style={smallIconStyle} />,
    //   label: "Edit",
    //   disabled: row.Attachment === 'Disable',

    // },
    // {
    //   icon: <SvgDeleteIcon width={16} height={16} />,
    //   label: "Delete",
    // },
    {
      icon: <FontAwesomeIcon icon={faSitemap} style={smallIconStyle} />,
      label: 'Workflow',
      color: 'secondary',
      onClick: () => handleWorkflowOpen(row.referenceNo),
    },
  ];






  const [tableEditedData, setTableEditedData] = useState<any>({});
  const [tableAttendanceData, setTableAttendanceData] = useState<any[]>([]);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [allEditedData, setAllEditedData] = useState<Record<string, any>>({});
  const [allAttendanceData, setAllAttendanceData] = useState<any[]>([]);
  const [selectedRows, setSelectedRows] = useState<{ [key: string]: boolean }>({});

  // Function to receive edited data from ViewTable
  const handleEditedDataChange = (
    editedData: any,
    attendanceData: any[],
    selectedRows: { [key: string]: boolean }
  ) => {
    setTableEditedData(editedData);
    setTableAttendanceData(attendanceData);

    // Store edited data by row ID instead of index
    const editedDataByRowId: Record<string, any> = {};
    Object.entries(editedData).forEach(([index, edited]) => {
      const rowIndex = parseInt(index);
      if (attendanceData[rowIndex]) {
        editedDataByRowId[attendanceData[rowIndex].Id] = edited;
      }
    });

    // Merge with existing edited data from other pages
    setAllEditedData(prev => ({
      ...prev,
      ...editedDataByRowId
    }));

    // Store all attendance data with their page info
    setAllAttendanceData(prev => {
      const existingDataMap = new Map(prev.map(item => [item.Id, item]));

      attendanceData.forEach(item => {
        existingDataMap.set(item.Id, item);
      });

      return Array.from(existingDataMap.values());
    });

    // Merge the new selectedRows with existing ones
    setSelectedRows(prev => ({
      ...prev,
      ...selectedRows
    }));
  };


  // Function to prepare submission data
  const prepareSubmissionData = () => {
    const selectedRowIds = Object.keys(selectedRows).filter(id => selectedRows[id] === true);

    if (selectedRowIds.length === 0) {
      return [];
    }

    // Filter and prepare submission data using allEditedData
    const submissionData = allAttendanceData
      .filter((row) => {
        const isSelected = selectedRows[row.DailyTrackId.toString()] === true;
        const hasEdits = allEditedData[row.DailyTrackId]; // Use allEditedData instead
        return isSelected && hasEdits;
      })
      .map((row) => {
        const edited = allEditedData[row.DailyTrackId]; // Use allEditedData instead

        return {
          DailyTrackId: row.DailyTrackId,
          UpdateTimeIn: edited?.timeIn || row.TimeIn,
          UpdateTimeOut: edited?.timeOut || row.TimeOut,
          Reason: edited?.reason || 'Present',
          Justification: edited?.justification,
        };
      });


    return submissionData;
  };

  const handleSubmit = async (type: 'Draft' | 'Submitted') => {
    const selectedCount = Object.values(selectedRows).filter(Boolean).length;


    const submissionData = prepareSubmissionData();

    if (submissionData.length === 0) {
      snackbar.open('Please make changes to at least one row before submitting', { variant: 'error' });
      return;
    }

    setIsSubmitting(true);

    // Show loading message
    snackbar.open(`${type === 'Draft' ? 'Saving as draft' : 'Submitting'}...`, {
      variant: 'success'
    });

    // Create base payload
    const payload: AttendanceSubmissionPayload = {
      Data: JSON.stringify(submissionData),
      SubmissionStatus: type,
      IsBehalf: isHR ? "1" : "0",
      ReferenceNo: referenceNo || '',
    };

    // Only add IsBehalfEmployeeId if user is HR AND has selected an employee
    if (isHR && selectedEmployeeId) {
      payload.IsBehalfEmployeeId = selectedEmployeeId;
    }

    // Handle file attachments
    const fileAttachments: { [rowId: string]: File[] } = {};
    submissionData.forEach((row) => {
      const attachments = rowAttachments[row.DailyTrackId] || [];
      if (attachments.length > 0) {
        fileAttachments[row.DailyTrackId] = attachments.map((attachment:any) => attachment.file);
      }
    });

    try {
      const response = await submissonViewAttendanceData(payload, fileAttachments);

      if (response.success) {
        snackbar.open(
          `Successfully ${type === 'Draft' ? 'saved as draft' : 'submitted'}`,
          { variant: 'success' }
        );

        // Navigate immediately after successful response
        router.push({
          pathname: '/user/submissions',
          query: { tab: type === 'Draft' ? 'Draft' : 'Submitted' },
        });
      } else {
        throw new Error(response.message || 'Submission failed');
      }
    } catch (error: any) {
      console.error('Error Submission form:', error);

      snackbar.open(
        error.message || `An error occurred while ${type === 'Draft' ? 'saving as draft' : 'submitting'}`,
        { variant: 'error' }
      );
    } finally {
      setIsSubmitting(false);
    }
  };
  const [isTooltipOpen, setIsTooltipOpen] = useState(false);

  const requestorInfo = {
    name: user?.employee.name,
    id: user?.employee.employeeId,
    email: user?.employee.email,
    costCenter: user?.employee.costCentreCode,
    division: user?.employee.divisionCode,
    employmentTypeGrade: user?.employee.grade,
    department: user?.employee.departmentCode,
    section: user?.employee.type,
    nricPassport: '817272727272/NA',
  };

  const tooltipContent = (
    <TooltipContent>
      <InfoRow>
        <InfoLabel>Employee Mail</InfoLabel>
        <InfoValue>{requestorInfo.email}</InfoValue>
      </InfoRow>
      <InfoRow>
        <InfoLabel>Cost Center</InfoLabel>
        <InfoValue>{requestorInfo.costCenter}</InfoValue>
      </InfoRow>
      <InfoRow>
        <InfoLabel>Division</InfoLabel>
        <InfoValue>{requestorInfo.division}</InfoValue>
      </InfoRow>
      <InfoRow>
        <InfoLabel>Employment Type Grade</InfoLabel>
        <InfoValue>{requestorInfo.employmentTypeGrade}</InfoValue>
      </InfoRow>
      <InfoRow>
        <InfoLabel>Department</InfoLabel>
        <InfoValue>{requestorInfo.department}</InfoValue>
      </InfoRow>
      <InfoRow>
        <InfoLabel>Section</InfoLabel>
        <InfoValue>{requestorInfo.section}</InfoValue>
      </InfoRow>
    </TooltipContent>
  );



  const [selectedDepartment, setSelectedDepartment] = useState(() =>
    user?.employee?.departmentCode || ''
  );
  const [selectedCostCenter, setSelectedCostCenter] = useState(() =>
    user?.employee?.costCentreCode || ''
  );


  useEffect(() => {
    if (user?.employee) {
      // Only auto-populate if there's no todoDataId (new submission)
      if (!referenceNo) {
        setSelectedApprover(`${user.employee.employeeId} - ${user.employee.name}`);
        setSelectedDepartment(user.employee.departmentCode);
        setSelectedCostCenter(user.employee.costCentreCode);
        setSelectedEmployeeId(user.employee.employeeId);
        setShowAttendanceCard(true);
        setAttendanceSummaryLoading(true);

        // Set initial date range in activeFilters
        setActiveFilters(prev => ({
          ...prev,
          dateRange: [getFirstDayOfMonth(), new Date()]
        }));

        // Trigger initial data load for non-HR users
        if (!isHR) {
          setManualRefreshTrigger(prev => prev + 1);
        }
      }
    }
  }, [user, isHR, todoDataId]);



  const [selectedApprover, setSelectedApprover] = useState('');
  const [isAddApproverModalOpen, setIsAddApproverModalOpen] = useState(false);

  const handleOpenApproverModal = () => {
    setIsAddApproverModalOpen(true);
  };

  const handleCloseApproverModal = () => {
    setIsAddApproverModalOpen(false);
  };



  const [selectedEmployeeId, setSelectedEmployeeId] = useState<string | null>(null);
  const [TandAStatus, setTandAStatus] = useState<string | undefined>(undefined);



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
              // For non-HR users, set their own employeeId and trigger initial load
              setSelectedEmployeeId(userContext.user.employee.employeeId);
              // Trigger initial data load after a small delay to ensure state is set
              setTimeout(() => {
                setManualRefreshTrigger(prev => prev + 1);
              }, 100);
            }

            if (!isHRUser && router.pathname.startsWith('/admin')) {
              router.push('/user/todos');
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
  }, [userContext.user?.employee?.employeeId, router]);


  const [manualRefreshTrigger, setManualRefreshTrigger] = useState(0);


  const handleApproverSelect = async (
    formattedValue: string,
    additionalDetails?: { department: string; costCentreCode: string }
  ) => {
    setSelectedApprover(formattedValue);

    // Fix: Extract employeeId more robustly
    const [employeeId] = formattedValue.split('-'); // Changed from '-' to ' - '
    if (employeeId) {
      const trimmedEmployeeId = employeeId.trim();
      setSelectedEmployeeId(trimmedEmployeeId);

      snackbar.open('Employee selected successfully. Click Generate to load data.', {
        variant: 'success',
      });
    } else {
      console.error('Invalid employee format:', formattedValue);
      snackbar.open('Invalid employee selection format', { variant: 'error' });
    }

    if (additionalDetails) {
      setSelectedDepartment(additionalDetails.department);
      setSelectedCostCenter(additionalDetails.costCentreCode);
    }

    handleCloseApproverModal();
  };



  // 4. Make sure isHR is properly initialized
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
            setIsHR(isHRUser); // This sets the isHR state


            if (isHRUser) {
              const storedRole = localStorage.getItem('currentRole');
              setRole(storedRole === 'admin' ? 'admin' : 'user');
            } else {
              setRole('user');
              localStorage.setItem('currentRole', 'user');
              // For non-HR users, set their own employeeId
              setSelectedEmployeeId(userContext.user.employee.employeeId);
            }

            if (!isHRUser && router.pathname.startsWith('/admin')) {
              router.push('/user/todos');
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
  }, [userContext.user?.employee?.employeeId, router]);

  const handleBack = () => {

    const tabStatus = TandAStatus || 'Pending';

    router.push({
      pathname: '/user/todolist',
      query: { tab: tabStatus } 
    });
  };



  const [cancelModalOpen, setCancelModalOpen] = useState(false);
  const [cancelComment, setCancelComment] = useState('');
  const [isRequesting, setIsRequesting] = useState(false);

  const handleButtonToDelete = async () => {
    setCancelModalOpen(true);
  };

  // 5. Add these handler functions
  const handleCancelModalClose = () => {
    if (!isRequesting) {
      setCancelModalOpen(false);
      setCancelComment('');
    }
  };

  const handleCancelConfirm = async () => {
    if (!todoDataId) return;

    setIsRequesting(true);
    try {
      const response = await updateItem(itemValue?.SubmissionID, 'Cancelled', cancelComment);

      snackbar.open('Cancelled', { variant: 'error' });
      setTimeout(() => {
        router.push({
          pathname: '/user/submissions',
          query: { tab: 'Cancelled' }
        });
      }, 1500);
      handleCancelModalClose();
    } catch (error) {
      console.error('Cancellation error:', error);
      snackbar.open('Failed to cancel request', { variant: 'error' });
    } finally {
      setIsRequesting(false);
    }
  };


  const mapStatusToIndicatorType = (status: string): IndicatorStatusType => {
    switch (status) {
      case 'Approved':
        return 'APPROVED';
        case 'Pending':
        return 'PENDING';
      case 'Verified':
        return 'VERIFIED';
      case 'Rejected':
        return 'REJECTED';
      default:
        return status as IndicatorStatusType;
    }
  };

 const handleDownloadPDF = async () => {
    try {
      // Create a temporary container for all elements we want to include in the PDF
      const container = document.createElement('div');
      container.style.position = 'absolute';
      container.style.left = '-9999px';
      container.style.width = '1000px'; // Fixed width for consistent PDF layout
      container.style.padding = '20px'; // Add overall container padding
      document.body.appendChild(container);

      // Clone the elements we want to include
      const tableElement = document
        .querySelector('.pdf-export-table')
        ?.cloneNode(true) as HTMLElement;

      if (!tableElement) {
        snackbar.open('Could not find content to export', {
          variant: 'success',
        });
        return;
      }

      // Add the cloned elements to our container
      container.appendChild(tableElement);

      // Fix table layout issues
      tableElement.style.width = '100%';
      tableElement.style.tableLayout = 'fixed';
      tableElement.style.wordWrap = 'break-word';

      // Ensure TimeIn/TimeOut columns have enough space
      const timeColumns = tableElement.querySelectorAll(
        'td:nth-child(4), td:nth-child(5), th:nth-child(4), th:nth-child(5)'
      );
      timeColumns.forEach(col => {
        (col as HTMLElement).style.minWidth = '100px';
        (col as HTMLElement).style.padding = '8px';
      });

      // Add custom styling for PDF
      const styles = document.createElement('style');
      styles.textContent = `
          body {
            font-family: Arial, sans-serif;
            padding: 20px;
          }
          table {
            width: 100%;
            border-collapse: collapse;
            margin-top: 15px;
          }
          th, td {
            border: 1px solid #ddd;
            padding: 12px; /* Increased padding */
            text-align: left;
            font-size: 14px;
          }
          th {
            background-color: #f2f2f2;
            font-weight: bold;
          }
          .attendance-count {
            display: inline-block;
            margin-right: 15px;
            margin-bottom: 10px;
          }
          .status-box {
            display: inline-block;
            padding: 5px 10px;
            border-radius: 4px;
            font-weight: bold;
            margin-left: 5px;
          }
          /* Ensure time cells have enough space */
          .time-cell {
            white-space: nowrap;
            min-width: 100px;
          }
        `;
      container.appendChild(styles);

      snackbar.open('Generating PDF...', { variant: 'success' });

      // Use html2canvas to capture the container as an image
      const canvas = await html2canvas(container, {
        scale: 2, // Higher quality
        useCORS: true,
        allowTaint: true,
        scrollY: -window.scrollY,
        logging: true,
        windowWidth: 1000,
      });

      // Remove the temporary container
      document.body.removeChild(container);

      // Create PDF
      const imgData = canvas.toDataURL('image/png');
      const pdf = new jsPDF('p', 'mm', 'a4');
      const imgWidth = 190; // Slightly less than A4 width to account for margins
      const pageHeight = 277; // Slightly less than A4 height for margins
      const imgHeight = (canvas.height * imgWidth) / canvas.width;
      let heightLeft = imgHeight;
      let position = 10; // Start 10mm from top for margin

      // Add first page with margins
      pdf.addImage(imgData, 'PNG', 10, position, imgWidth, imgHeight);
      heightLeft -= pageHeight;

      // Add additional pages if needed
      while (heightLeft >= 0) {
        position = heightLeft - imgHeight;
        pdf.addPage();
        pdf.addImage(imgData, 'PNG', 10, position, imgWidth, imgHeight);
        heightLeft -= pageHeight;
      }

      // Open PDF in new tab
      const pdfBlob = pdf.output('blob');
      const pdfUrl = URL.createObjectURL(pdfBlob);
      window.open(pdfUrl, '_blank');

      // Clean up
      setTimeout(() => {
        URL.revokeObjectURL(pdfUrl);
      }, 100);

      snackbar.open('PDF generated successfully', { variant: 'success' });
    } catch (error) {
      console.error('Error generating PDF:', error);
      snackbar.open('Failed to generate PDF', { variant: 'error' });
    }
  };

  return (
    <Box>
      {/* Requester Card */}

      <Dialog
        open={attachmentDialog}
        onClose={() => {
          setAttachmentDialog(false);
          setSelectedRowId(null); // Clear selection on close
          setSelectedRowData(null); // Clear row data on close
          // Clear approver file data on close
          if (selectedRowId) {
            setApproverFileInfoData((prev: any) => {
              const updated = { ...prev };
              delete updated[selectedRowId];
              return updated;
            });
          }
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
                mr:'auto'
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
                setSelectedRowData(null); // Clear row data on close
                // Clear approver file data on close
                if (selectedRowId) {
                  setApproverFileInfoData((prev: any) => {
                    const updated = { ...prev };
                    delete updated[selectedRowId];
                    return updated;
                  });
                }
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
              {/* Requestor Attachment Section */}
              {Array.isArray(fileInfoData[selectedRowId]) &&
                fileInfoData[selectedRowId]?.length > 0 && (
                  <Box sx={{ mb: 3 }}>
                    <Typography
                      sx={{ mb: 2, fontWeight: 600, fontSize: '1rem', color: 'primary.main' }}
                    >
                      Requestor Attachments
                    </Typography>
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

              {/* Approver Attachment Section */}
              {Array.isArray(approverFileInfoData[selectedRowId]) &&
                approverFileInfoData[selectedRowId]?.length > 0 && (
                  <Box sx={{ mb: 3 }}>
                    <Typography
                      sx={{ mb: 2, fontWeight: 600, fontSize: '1rem', color: 'success.main' }}
                    >
                      Approver Attachments
                    </Typography>
                    {/* Loop through each approver file */}
                    {approverFileInfoData[selectedRowId].map(
                      (file: any, index: any) => (
                        <Card
                          key={`approver-${index}`}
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
                                sx={{ mr: 1, color: 'success.main' }}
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
                          <Box display="flex" alignItems="center" gap={1}>
                            <Button
                              variant="contained"
                              size="small"
                              color="success"
                              onClick={() => window.open(file.SASUrl, '_blank')}
                              disabled={!!deletingApproverFiles[String(file.FileInfoId)]}
                            >
                              View File
                            </Button>
                            <MyIconButton
                              onClick={() =>
                                handleDeleteApproverAttachment(
                                  file.FileInfoId,
                                  selectedRowId ? String(selectedRowId) : null
                                )
                              }
                              size="small"
                              color="error"
                              disabled={!!deletingApproverFiles[String(file.FileInfoId)]}
                              sx={{
                                '&:hover': {
                                  backgroundColor: 'rgba(244, 67, 54, 0.08)',
                                },
                              }}
                            >
                              {deletingApproverFiles[String(file.FileInfoId)] ? (
                                <CircularProgress size={14} />
                              ) : (
                                <FontAwesomeIcon
                                  icon={faTrashAlt}
                                  style={{ fontSize: '14px' }}
                                />
                              )}
                            </MyIconButton>
                          </Box>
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

              {/* New Attachments List */}
              {rowAttachments[selectedRowId]?.length > 0 ? (
                <Box>
                  <Typography
                    sx={{ mb: 2, fontWeight: 600, fontSize: '1.1rem' }}
                  >
                    New Files to Upload (
                    {(rowAttachments[selectedRowId || ''] || []).length})
                  </Typography>
                  {(rowAttachments[selectedRowId || ''] || []).map(
                    (attachment: any, index: any) => (
                      <Card
                        key={index}
                        sx={{
                          mb: 1,
                          p: 1,
                          display: 'flex',
                          alignItems: 'center',
                          justifyContent: 'space-between',
                          border: '1px solid rgba(0,0,0,.3)',
                          '&:hover': {
                            backgroundColor: '#fafafa',
                          },
                          boxShadow: 'none',
                        }}
                      >
                        <Box display="flex" alignItems="center">
                          <AttachFileIcon
                            sx={{ mr: 1, color: 'text.secondary' }}
                          />
                          <Box>
                            <Typography variant="body2" fontWeight={500}>
                              {attachment.name}
                            </Typography>
                            <Typography
                              variant="caption"
                              color="text.secondary"
                            >
                              {formatFileSize(attachment.size)} •{' '}
                              {attachment.type}
                            </Typography>
                          </Box>
                        </Box>
                        <MyIconButton
                          onClick={() => removeAttachment(selectedRowId, index)}
                          size="small"
                          color="error"
                          sx={{
                            '&:hover': {
                              backgroundColor: 'rgba(244, 67, 54, 0.08)',
                            },
                          }}
                        >
                          <FontAwesomeIcon
                            icon={faTrashAlt}
                            style={{ fontSize: '14px' }}
                          />
                        </MyIconButton>
                      </Card>
                    )
                  )}
                </Box>
              ) : (
                !fileInfoData[selectedRowId] && !approverFileInfoData[selectedRowId] && (
                  <Box
                    sx={{
                      textAlign: 'center',
                      py: 4,
                      color: 'text.secondary',
                    }}
                  >
                    <AttachFileIcon
                      sx={{ fontSize: 48, mb: 1, opacity: 0.3 }}
                    />
                    <Typography variant="body2">
                      No files selected yet. Drag & drop files or click Select
                      Files.
                    </Typography>
                  </Box>
                )
              )}

              {/* File Upload Section */}
              <Box sx={{ mt: 3, pt: 2, borderTop: '1px solid rgba(0,0,0,0.1)' }}>
                <input
                  ref={fileInputRef}
                  type="file"
                  multiple
                  style={{ display: 'none' }}
                  onChange={handleFileSelect}
                />
                <Box sx={{ display: 'flex', gap: 2, alignItems: 'center' }}>
                  <Button
                    variant="outlined"
                    color="primary"
                    onClick={() => fileInputRef.current?.click()}
                    disabled={uploadingFiles}
                  >
                    Select Files
                  </Button>
                  {rowAttachments[selectedRowId]?.length > 0 && (
                    <Button
                      variant="contained"
                      color="primary"
                      onClick={handleUploadFiles}
                      disabled={uploadingFiles || !todoId}
                    >
                      {uploadingFiles ? (
                        <>
                          <CircularProgress size={16} sx={{ mr: 1 }} />
                          Uploading...
                        </>
                      ) : (
                        `Upload ${rowAttachments[selectedRowId]?.length || 0} File(s)`
                      )}
                    </Button>
                  )}
                </Box>
              </Box>
            </>
          )}
        </DialogContent>
      </Dialog>

      <Box sx={{ display: 'flex', aligntItems:'center',gap:1, justifyContent: 'end' }}>
        <IconButton label="" icon={<FontAwesomeIcon icon={faAngleLeft} />} onClick={handleBack} />
        <Typography
          sx={{
            color: 'rgb(0, 131, 194)',
            fontSize: '0.875rem',
            marginRight: 'auto',
            fontWeight: '700',
            lineHeight: 1.5,
          }}
        >
          To Do List Details
          <StatusIndicator
            sx={{ marginLeft: '15px', marginTop: '10px', marginBottom: '10px' }}
            type={mapStatusToIndicatorType(
              TandAStatus ?? 'defaultStatus'
            )}
            label={
              TandAStatus
            }
          />

        </Typography>
        {/* main submitt button  */}





        {/*  */}



      </Box>


      <Card
        sx={{
          display: 'flex',
          alignItems: 'center',
          mb: 1,
          position: 'sticky',
          top: 0,
          zIndex: 1000,
          backgroundColor: 'white',
          borderBottom: '1px solid rgba(0, 0, 0, 0.1)',
          width: '100%',
          boxShadow: '0 2px 4px rgba(0,0,0,0.1)',
          borderRadius: "0px !important",
          padding: '16px', // Add consistent padding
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
            }
          }}
        >
          {/* Requester Field */}
          <Grid item xs={12} sm={6} md={3}>
            <Box>
              {isHR && (
                <Typography
                  sx={{
                    color: 'rgb(0, 131, 194)',
                    fontWeight: '600',
                    fontSize: '0.875rem',
                    mb: '4px',
                    lineHeight: 1.2,
                  }}
                >
                  Requester
                </Typography>
              )}

              <Box sx={{ display: 'flex', alignItems: 'center', minHeight: '40px' }}>
                <CustomTooltip
                  title={tooltipContent}
                  open={isTooltipOpen}
                  onClose={() => setIsTooltipOpen(false)}
                  onOpen={() => setIsTooltipOpen(true)}
                  arrow
                >
                  <FontAwesomeIcon
                    icon={faInfoCircle}
                    style={{
                      color: '#002E48',
                      cursor: 'pointer',
                      marginRight: '8px',
                      fontSize: '14px',
                    }}
                    onMouseEnter={() => setIsTooltipOpen(true)}
                    onMouseLeave={() => setIsTooltipOpen(false)}
                  />
                </CustomTooltip>

                {isHR ? (
                  <TextField
                    variant="outlined"
                    value={selectedApprover}
                    onChange={(e) => setSelectedApprover(e.target.value)}
                    placeholder="Enter Employee ID or name"
                    size="small"
                    InputProps={{
                      endAdornment: (
                        <InputAdornment position="end">
                          <Button
                            variant="contained"
                            size="small"
                            disabled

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
                            <FontAwesomeIcon icon={faMagnifyingGlass} style={{ fontSize: '12px' }} />
                          </Button>
                        </InputAdornment>
                      ),
                     readOnly: true
                    }}
                    sx={{
                      flex: 1,
                      maxWidth: '300px',
                      '& .MuiOutlinedInput-root': {
                        height: '40px',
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
                ) : (
                  <Typography
                    variant="body2"
                    sx={{
                      fontSize: '0.875rem',
                      color: 'text.secondary',
                      lineHeight: 1.2,
                    }}
                  >
                    {selectedApprover}
                    {/* {user?.employee.employeeId} - {user?.employee.name} */}
                  </Typography>
                )}
              </Box>

              {isHR && (
                <AddEmployeeModal
                  open={isAddApproverModalOpen}
                  handleClose={handleCloseApproverModal}
                  LBVFProgramId={null}
                  ProgramId={null}
                  onApproverSelect={handleApproverSelect}
                />
              )}
            </Box>
          </Grid>

          {/* Date Range Picker */}
          <Grid item xs={12} sm={6} md={3}>
            {isHR && (

              <Typography
                sx={{
                  color: 'rgb(0, 131, 194)',
                  fontWeight: '600',
                  fontSize: '0.875rem',
                  lineHeight: 1.2,
                }}
              >
                Selected Date Range
              </Typography>
            )}


            <Box sx={{ display: 'flex', alignItems: 'center', gap: 1, minHeight: '40px', width: '220px', }}>


              <TextField
                fullWidth
                placeholder="Select date"
                variant="outlined"
                disabled
                value={selectedOriginalDate}
                size="small"
                InputProps={{
                  endAdornment: (
                    <InputAdornment position="end">
                      <MyIconButton>
                        <CalendarTodayIcon fontSize="small" />
                      </MyIconButton>
                    </InputAdornment>
                  ),
                }}
              />

            </Box>
          </Grid>

          {/* Checkboxes - Fixed to be in the same line */}


          {/* Actions */}
          <Grid item xs={12} sm={6} md={6}>
            <Box
              sx={{
                display: 'flex',
                justifyContent: 'flex-end',
                alignItems: 'center',
                gap: 1,
              }}
            >
              {/* <Tooltip title="Download PDF">
                <MyIconButton size="small" sx={{ color: '#002e48' }} onClick={handleDownloadPDF}>
                  <FontAwesomeIcon icon={faFilePdf} style={{ fontSize: '18px' }} />
                </MyIconButton>
              </Tooltip> */}

              <Button
                color="success"
                variant="contained"
                onClick={handleButtonToApprove}
                disabled={TandAStatus === 'Verified' || TandAStatus === 'Approved' || TandAStatus === 'Rejected' || !TandAStatus}
                sx={{ marginRight: '10px' }}
              >
                Approve
              </Button>

              <Button
                color="error"
                variant="contained"
                onClick={handleButtonToReject}
                disabled={TandAStatus === 'Verified'|| TandAStatus === 'Approved' || TandAStatus === 'Rejected' || !TandAStatus}
                sx={{ marginRight: '10px' }}
              >
                Reject
              </Button>



            </Box>
          </Grid>
        </Grid>
      </Card>

      <Box>

        <ViewTable
          getActions={getActions}
          shouldRefresh={shouldRefreshTable}
          manualRefreshTrigger={manualRefreshTrigger}
          selectedEmployeeId={selectedEmployeeId}
          isHR={isHR}
          dateRange={activeFilters.dateRange}
          includePublicHoliday={activeFilters.includePublicHoliday}
          includePresent={activeFilters.includePresent}
          todoId={todoDataId} // Add this prop
          // onDataLoaded={(count) => {
          //   console.log(`Loaded ${count} attendance records`);
          // }}
          onEditedDataChange={handleEditedDataChange}
          onCountsLoaded={(counts) => {
            setAttendanceCounts(counts);
            setAttendanceSummaryLoading(false);
          }}
        />
      </Box>

      <WorkflowModal
        open={workflowOpen}
        onClose={() => setWorkflowOpen(false)}
        workflowData={workflowData}
        loading={workflowLoading}
      />


      {/* Approve Modal */}
      <Dialog
        open={approveModalOpen}
        onClose={!isRequesting ? handleApproveModalClose : undefined}
        fullWidth
        maxWidth="md"
        PaperProps={{ sx: { overflow: 'visible' } }}
      >
        <Box>
          <MyIconButton
            color="error"
            sx={{ position: 'absolute', top: 15, right: 17 }}
            onClick={!isRequesting ? handleApproveModalClose : undefined}
          >
            <SvgIcon>
              <FontAwesomeIcon icon={faTimes} />
            </SvgIcon>
          </MyIconButton>
        </Box>

        {/* Replace with your approve image */}
        <Image
          src={src} // You'll need to import the approve image
          alt="Approve request illustration image"
          style={{
            width: 130,
            height: 130,
            left: '50%',
            position: 'absolute',
            transform: 'translate(-50%, -50%)',
          }}
        />

        <DialogTitle sx={{ mt: 8 }}>
          <Box sx={{ gap: 1, display: 'flex', justifyContent: 'center' }}>
            <Grid container spacing={2} display={'flex'} justifyContent={'center'}>
              <Grid item xs={12} sm={6} display={'flex'} justifyContent={'center'} flexDirection={{ xs: 'column', sm: 'row' }}>
                <Typography
                  sx={{
                    fontSize: `1.125rem`,
                    fontWeight: 'bold',
                    color: t => t.palette.success.main,
                  }}
                >
                  Approve Request:
                </Typography>
                <Typography
                  sx={{
                    fontSize: `1.125rem`,
                    fontWeight: 'bold',
                    color: t => t.palette.primary.main,
                    ml: 1,
                  }}
                >
                  {referenceNo}
                </Typography>
              </Grid>
            </Grid>
          </Box>
          <Typography
            sx={{
              fontSize: `1.125rem`,
              fontWeight: 400,
              color: t => t.palette.secondary.main,
              mt: 2,
            }}
          >
            Are you sure you want to approve this request?
          </Typography>
        </DialogTitle>

        <DialogContent sx={{ paddingTop: `5px !important` }}>
          <Container
            sx={{
              gap: 2,
              display: 'flex',
              flexDirection: 'column',
            }}
          >
            <TextField
              fullWidth
              label="Comment"
              value={approveComment}
              onChange={e => setApproveComment(e.target.value)}
              disabled={isRequesting}
              multiline
              rows={3}
            />
          </Container>
        </DialogContent>

        <DialogActions sx={{ px: 4, pb: 5, gap: 4, justifyContent: 'center' }}>
          <Button
            fullWidth
            color="error"
            variant="outlined"
            sx={{ maxWidth: 95 }}
            disabled={isRequesting}
            onClick={handleApproveModalClose}
          >
            No
          </Button>

          <Button
            fullWidth
            color="success"
            variant="contained"
            sx={{ maxWidth: 95, color: '#FFFFFF' }}
            disabled={isRequesting}
            onClick={handleApproveConfirm}
          >
            Yes
          </Button>
        </DialogActions>
      </Dialog>

      {/* Reject Modal */}
      <Dialog
        open={rejectModalOpen}
        onClose={!isRequesting ? handleRejectModalClose : undefined}
        fullWidth
        maxWidth="md"
        PaperProps={{ sx: { overflow: 'visible' } }}
      >
        <Box>
          <MyIconButton
            color="error"
            sx={{ position: 'absolute', top: 15, right: 17 }}
            onClick={!isRequesting ? handleRejectModalClose : undefined}
          >
            <SvgIcon>
              <FontAwesomeIcon icon={faTimes} />
            </SvgIcon>
          </MyIconButton>
        </Box>

        {/* Replace with your reject image */}
        <Image
          src={src} // You'll need to import the reject image
          alt="Reject request illustration image"
          style={{
            width: 130,
            height: 130,
            left: '50%',
            position: 'absolute',
            transform: 'translate(-50%, -50%)',
          }}
        />

        <DialogTitle sx={{ mt: 8 }}>
          <Box sx={{ gap: 1, display: 'flex', justifyContent: 'center' }}>
            <Grid container spacing={2} display={'flex'} justifyContent={'center'}>
              <Grid item xs={12} sm={6} display={'flex'} justifyContent={'center'} flexDirection={{ xs: 'column', sm: 'row' }}>
                <Typography
                  sx={{
                    fontSize: `1.125rem`,
                    fontWeight: 'bold',
                    color: t => t.palette.error.main,
                  }}
                >
                  Reject Request:
                </Typography>
                <Typography
                  sx={{
                    fontSize: `1.125rem`,
                    fontWeight: 'bold',
                    color: t => t.palette.primary.main,
                    ml: 1,
                  }}
                >
                  {referenceNo}
                </Typography>
              </Grid>
            </Grid>
          </Box>
          <Typography
            sx={{
              fontSize: `1.125rem`,
              fontWeight: 400,
              color: t => t.palette.secondary.main,
              mt: 2,
            }}
          >
            Are you sure you want to reject this request?
          </Typography>
        </DialogTitle>

        <DialogContent sx={{ paddingTop: `5px !important` }}>
          <Container
            sx={{
              gap: 2,
              display: 'flex',
              flexDirection: 'column',
            }}
          >
            <TextField
              fullWidth
              label="Rejection Reason"
              value={rejectComment}
              onChange={e => setRejectComment(e.target.value)}
              disabled={isRequesting}
              multiline
              rows={3}
            />
          </Container>
        </DialogContent>

        <DialogActions sx={{ px: 4, pb: 5, gap: 4, justifyContent: 'center' }}>
          <Button
            fullWidth
            color="error"
            variant="outlined"
            sx={{ maxWidth: 95 }}
            disabled={isRequesting}
            onClick={handleRejectModalClose}
          >
            No
          </Button>

          <Button
            fullWidth
            color="error"
            variant="contained"
            sx={{ maxWidth: 95, color: '#FFFFFF' }}
            disabled={isRequesting}
            onClick={handleRejectConfirm}
          >
            Yes
          </Button>
        </DialogActions>
      </Dialog>
    </Box>
  );
}