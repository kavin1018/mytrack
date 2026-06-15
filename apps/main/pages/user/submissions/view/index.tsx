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
import { faClose, faTrashAlt } from '@fortawesome/free-solid-svg-icons';
import { FontAwesomeIcon } from '@fortawesome/react-fontawesome';

import { NextApiRequest, NextApiResponse } from 'next';

import { DragEvent } from 'react';

import { jsPDF } from 'jspdf';
import html2canvas from 'html2canvas';

import {
  IndicatorStatusType,
  StatusIndicator,
} from '@mmhe/client/components/Indicator/index';
import { faAngleLeft, faCancel } from '@fortawesome/free-solid-svg-icons';
import CalendarTodayIcon from '@mui/icons-material/CalendarToday';
import {
  cancelDeleteItem,
  DraftSubmissionItem,
  getDraftSubmissions,
  deleteAttachment,
} from '@api/user/submissionUpadteView';
import PersonAddIcon from '@mui/icons-material/PersonAdd';
import { InputAdornment } from '@mui/material';
import { IconButton as MyIconButton } from '@mui/material';
import { FormControlLabel, Checkbox } from '@mui/material';
import { DateRangePicker } from '@mmhe/client';
import { useRouter } from 'next/router';
import useUserContext from '@hooks/useUserContext';
import { getUserRoleItems } from '@api/admin/userType';
import { CircularProgress } from '@mui/material';
import IconButton from '@mmhe/client/components/IconButtons/index';
import { EmployeeTooltipIcon } from '@mmhe/client';
import SearchIcon from '@mui/icons-material/Search';
import {
  faEdit,
  faFilePdf,
  faInfoCircle,
  faMagnifyingGlass,
  faMinus,
  faPlus,
  faSitemap,
} from '@fortawesome/free-solid-svg-icons';
import SvgDeleteIcon from '../../../assets/actionIcons/delete.svg';
import AttachFileIcon from '@mui/icons-material/AttachFile';
import ViewTable from '../view/ViewTable';
import { GetServerSideProps } from 'next';
import snackbar from '@modules/snackbar';
import ssrModule from '@modules/ssr';
import {
  submissonViewAttendanceData,
  AttendanceSubmissionPayload,
} from '@api/user/submissionUpadteView';
import { getFileInfo, FileInfoResponse } from '@api/user/submissionUpadteView';
import AddEmployeeModal from './AddEmployeeModal';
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
    PublicHoliday: 0, // Add this new field from your API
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
  });

  // Add this state variable near your other useState declarations
  const [draftData, setDraftData] = useState<any>([]);
  const [requestorEmployeeId, setRequestorEmployeeId] = useState<any>(null);
  const [draftAttachments, setDraftAttachments] = useState<{
    [rowId: string]: FileInfoResponse['data'];
  }>({});
  const [loadingDraftAttachments, setLoadingDraftAttachments] = useState<{
    [rowId: string]: boolean;
  }>({});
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

  const [includePublicHoliday, setIncludePublicHoliday] = useState(false);
  const [includePresent, setIncludePresent] = useState(true);

  const [shouldRefreshTable, setShouldRefreshTable] = useState(true);

  const [showAttendanceCard, setShowAttendanceCard] = useState(false);
  const [loading, setLoading] = useState(false);
  const [attendanceCollapsed, setAttendanceCollapsed] = useState(false);

  // Get first day of current month and current date for default values

  // Form data state with selected date range - initialized with first day of month to current date
  const [formData, setFormData] = useState<FormData>({
    selectedDateFromTo: [getFirstDayOfMonth(), new Date()],
  });
  const [TandAStatus, setTandAStatus] = useState<string | undefined>(undefined);

  //

  const userContext = useUserContext('required');
  const router = useRouter();
  const { user } = useContext(UserContext);
  const [referenceNo, setReferenceNo] = useState<any>('');
  const [isHR, setIsHR] = useState(false);
  const [userRole, setUserRole] = useState<string | null>(null);
  const [role, setRole] = useState(() => {
    return typeof window !== 'undefined'
      ? localStorage.getItem('currentRole') || 'user'
      : 'user';
  });

  const submissionId = router.query.SubmissionId as string;

  const formatDateToDDMMYYYY = (dateString: string): string => {
    const date = new Date(dateString);
    const day = String(date.getDate()).padStart(2, '0');
    const month = String(date.getMonth() + 1).padStart(2, '0'); // Month is 0-indexed
    const year = date.getFullYear();
    return `${day}/${month}/${year}`;
  };

  useEffect(() => {
    const fetchDraftData = async () => {
      if (submissionId && submissionId.trim()) {
        try {
          setLoading(true);

          const draftResponse = await getDraftSubmissions(submissionId);

          if (draftResponse.status === 'success' && draftResponse.data) {
            setDraftData(draftResponse.data);
            const firstRecord = draftResponse.data;

            const referenceNo = firstRecord.ReferenceNo;
            setReferenceNo(referenceNo);
            // Extract employee information with optional chaining
            const employeeId = firstRecord.EmployeeId;
            const employeeName = firstRecord?.Name;
            const OriginalDate = firstRecord?.Date;

            const TandAStatus =
              firstRecord?.['T&A Status'] || firstRecord?.TAStatus;

            // Validate required fields
            if (!employeeId || !employeeName) {
              console.warn(
                'Missing employee data in draft record:',
                firstRecord
              );
              snackbar.open('Incomplete employee data in draft', {
                variant: 'error',
              });
              return;
            }

            const formattedValue = `${employeeId} - ${employeeName}`;

            // Set the selected approver (which is actually the requester in this context)
            setSelectedApprover(formattedValue);
            setSelectedEmployeeId(employeeId);
            setTandAStatus(TandAStatus);

            if (OriginalDate) {
              const formattedDate = formatDateToDDMMYYYY(OriginalDate);
              setSelectedOriginalDate(formattedDate);
            }

            // **NEW CODE: Auto-set date range based on draft date**
            if (firstRecord.Date) {
              const [monthStart, monthEnd] = getMonthDateRange(
                firstRecord.Date
              );

              // Update form data
              setFormData({
                selectedDateFromTo: [monthStart, monthEnd],
              });

              // Update active filters
              setActiveFilters(prev => ({
                ...prev,
                dateRange: [monthStart, monthEnd],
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
            console.warn('No draft data found for referenceNo:', referenceNo);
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

    // Only fetch draft data if referenceNo exists and user role is determined
    if (submissionId && userRole !== null) {
      fetchDraftData();
    }
  }, [submissionId, userRole]);
  //

  // Function to format date to display string (e.g., "1-30 April 2025")
  const getDateRangeString = (
    startDate: Date,
    endDate: Date | null
  ): string => {
    if (!endDate) return '';

    const startDay = startDate.getDate();
    const endDay = endDate.getDate();
    const monthNames = [
      'January',
      'February',
      'March',
      'April',
      'May',
      'June',
      'July',
      'August',
      'September',
      'October',
      'November',
      'December',
    ];
    const month = monthNames[startDate.getMonth()];
    const year = startDate.getFullYear();

    return `${startDay}-${endDay} ${month} ${year}`;
  };

  // Handle changes to form fields
  const handleFormFieldChange = (fieldName: string, value: any) => {
    setFormData({
      ...formData,
      [fieldName]: value,
    });
  };

  const [attendanceSummaryLoading, setAttendanceSummaryLoading] =
    useState(false);

  // Update the handleDateRangeSearch function
  const handleDateRangeSearch = () => {
    setLoading(true);
    setAttendanceSummaryLoading(true); // Add this line

    // Set active filters when search is clicked
    setActiveFilters({
      dateRange: formData.selectedDateFromTo,
      includePublicHoliday: includePublicHoliday,
      includePresent: includePresent,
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
  const [rowAttachments, setRowAttachments] = useState<
    Record<string, Attachments[]> | any
  >({});
  const [refreshModal, setRefreshModal] = useState(0); // Force re-render
  const fileInputRef = useRef<HTMLInputElement>(null);

  // Function to handle file selection
  const handleFileSelect = async (
    event: React.ChangeEvent<HTMLInputElement>
  ) => {
    const files = event.target.files;

    if (!files || files.length === 0) {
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
      file: file,
    }));

    // Update state and force re-render
    setRowAttachments((prev: any) => {
      const updated = {
        ...prev,
        [selectedRowId]: [...(prev[selectedRowId] || []), ...newAttachments],
      };

      return updated;
    });

    // Force modal to re-render
    setRefreshModal(prev => prev + 1);

    // Show immediate feedback
    snackbar.open(`${newAttachments.length} file(s) selected`, {
      variant: 'success',
    });

    // Clear the input
    if (fileInputRef.current) {
      fileInputRef.current.value = '';
    }
  };

  // Function to remove attachment
  const removeAttachment = (rowId: string, attachmentIndex: number) => {
    setRowAttachments((prev: any) => ({
      ...prev,
      [rowId]:
        prev[rowId]?.filter(
          (_: any, index: any) => index !== attachmentIndex
        ) || [],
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

  // Function to load draft attachment
  const loadDraftAttachment = async (rowId: string, fileInfoId: string) => {
    try {
      setLoadingDraftAttachments(prev => ({ ...prev, [rowId]: true }));

      const fileInfo = await getFileInfo(fileInfoId);

      if (fileInfo.status === 'success') {
        setDraftAttachments(prev => ({
          ...prev,
          [rowId]: fileInfo.data,
        }));
      }
    } catch (error) {
      console.error('Error loading draft attachment:', error);
      snackbar.open('Error loading existing attachment', { variant: 'error' });
    } finally {
      setLoadingDraftAttachments(prev => ({ ...prev, [rowId]: false }));
    }
  };

  const smallIconStyle = { fontSize: '0.9rem' };
  const getActions = (row: any) => {
    const isAttachmentEnabledByAPI = row.Attachment !== 'Disable';
    const hasFileInfoId = !!row.FileInfoId || !!row.ApproverFileInfoId;

    return [
      {
        icon: (
          <AttachFileIcon
            sx={{
              transform: 'rotate(-125deg)',
              opacity: !isAttachmentEnabledByAPI && !hasFileInfoId ? 0.4 : 1,
              pointerEvents:
                !isAttachmentEnabledByAPI && !hasFileInfoId ? 'none' : 'auto',
            }}
          />
        ),
        label: 'Attachment',
        color: 'secondary',
        disabled: !isAttachmentEnabledByAPI && !hasFileInfoId,
        onClick: async () => {
          if (!isAttachmentEnabledByAPI && !hasFileInfoId) {
            snackbar.open('Attachment is disabled for this record', {
              variant: 'error',
            });
            return;
          }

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
          const approverFileInfoId = row.ApproverFileInfoId || row.approverFileInfoId || row.ApproverFileInfoID;
          if (approverFileInfoId) {
            try {
              // Convert to string and handle both string and number types
              const approverFileInfoIdStr = String(approverFileInfoId).trim();

              if (approverFileInfoIdStr !== '' && approverFileInfoIdStr !== 'null' && approverFileInfoIdStr !== 'undefined') {
                const approverFileIds = approverFileInfoIdStr.split(',').map((id: any) =>
                  String(id).trim()
                ).filter((id: any) => id !== '' && id !== 'null' && id !== 'undefined');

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
                      console.log('Storing approver files for rowId:', rowId, 'Files:', validFiles);
                      // Store array of approver files
                      setApproverFileInfoData((prev: any) => {
                        const updated = {
                          ...prev,
                          [rowId]: validFiles,
                        };
                        console.log('Updated approverFileInfoData:', updated);
                        return updated;
                      });
                    })
                  );
                } else {
                  console.log('No valid approver file IDs found after filtering');
                }
              } else {
                console.log('ApproverFileInfoId is empty or invalid:', approverFileInfoIdStr);
              }
            } catch (error) {
              console.error('Error fetching approver file info:', error);
            }
          } else {
            console.log('No ApproverFileInfoId found in row:', row);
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
      // ...(TandAStatus !== "Rejected"
      //   ? [
      //       {
      //         icon: <FontAwesomeIcon icon={faEdit} style={smallIconStyle} />,
      //         label: "Edit",
      //         disabled: row.Attachment === "Disable",
      //       },
      //     ]
      //   : []),
      // {
      //   icon: <SvgDeleteIcon width={16} height={16} />,
      //   label: 'Delete',
      // },
      // {
      //   icon: <FontAwesomeIcon icon={faSitemap} style={smallIconStyle} />,
      //   label: 'Workflow',
      //   color: 'secondary',
      //   onClick: () => {
      //     /* Implement workflow functionality */
      //   },
      // },
    ];
  };

  const [tableEditedData, setTableEditedData] = useState<any>({});
  const [tableAttendanceData, setTableAttendanceData] = useState<any[]>([]);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [allEditedData, setAllEditedData] = useState<Record<string, any>>({});
  const [allAttendanceData, setAllAttendanceData] = useState<any[]>([]);
  const [selectedRows, setSelectedRows] = useState<{ [key: string]: boolean }>(
    {}
  );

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
        editedDataByRowId[attendanceData[rowIndex].DailyTrackId] = edited;
      }
    });

    // Merge with existing edited data from other pages
    setAllEditedData(prev => ({
      ...prev,
      ...editedDataByRowId,
    }));

    // Store all attendance data with their page info
    setAllAttendanceData(prev => {
      const existingDataMap = new Map(
        prev.map(item => [item.DailyTrackId, item])
      );

      attendanceData.forEach(item => {
        existingDataMap.set(item.DailyTrackId, item);
      });

      return Array.from(existingDataMap.values());
    });

    // Merge the new selectedRows with existing ones
    // setSelectedRows(prev => ({
    //   ...prev,
    //   ...selectedRows,
    // }));
    setSelectedRows(selectedRows);
  };

  // Function to prepare submission data
  // const prepareSubmissionData = () => {
  //   const selectedRowIds = Object.keys(selectedRows).filter(
  //     id => selectedRows[id] === true
  //   );

  //   if (selectedRowIds.length === 0) {
  //     return [];
  //   }

  //   const submissionData = allAttendanceData
  //     .filter((row: any) => {
  //       if (!row.DailyTrackId) return false;
  //       return selectedRows[row.DailyTrackId.toString()] === true;
  //     })
  //     .map(row => {
  //       const edited = allEditedData[row.DailyTrackId];
  //       return {
  //         DailyTrackId: row.DailyTrackId,
  //         UpdateTimeIn: edited?.timeIn || row.TimeIn,
  //         UpdateTimeOut: edited?.timeOut || row.TimeOut,
  //         EmployeeId: selectedEmployeeId || user?.employee.employeeId,
  //         Date: row.Date,
  //         Reason: edited?.reason || 'Present',
  //         Justification: edited?.justification,
  //         OStatus: row.Status,
  //       };
  //     });

  //   return submissionData;
  // };
  const prepareSubmissionData = () => {
    // Only include rows where selectedRows[DailyTrackId] === true

    return allAttendanceData
      .filter(row => selectedRows[row.DailyTrackId] === true)
      .map(row => {
        const edited = allEditedData[row.DailyTrackId];
        const submissionData: any = {
          DailyTrackId: row.DailyTrackId,
          UpdateTimeIn: edited?.timeIn ?? row.TimeIn,
          UpdateTimeOut: edited?.timeOut ?? row.TimeOut,
          EmployeeId: selectedEmployeeId || user?.employee.employeeId,
          Date: row.Date,
          Reason: edited?.reason ?? row.TrackReason ?? row.Reason ?? 'Present',
          Justification:
            edited?.justification ??
            row.TrackJustification ??
            row.Justification ??
            '',
          OStatus: row.Status,
          existingAttachmentIds: row.FileInfoId,
        };

        // Add overnight-specific fields for all submissions
        const selectedReason = edited?.reason ?? row.TrackReason ?? row.Reason ?? 'Present';
        submissionData.IsReEntry = selectedReason === 'Overnight' && edited?.isReEntry ? 1 : 0;
        submissionData.IsOvernightRestDay = selectedReason === 'Overnight' && edited?.isOvernightRestDay ? 1 : 0;
        submissionData.OvernightTimeIn = selectedReason === 'Overnight' ? (edited?.nextDayTimeIn || '') : '';
        submissionData.OvernightTimeOut = selectedReason === 'Overnight' ? (edited?.nextDayTimeOut || '') : '';

        return submissionData;
      });
  };

  const handleSubmit = async (type: 'Draft' | 'Submitted') => {
    const selectedCount = Object.values(selectedRows).filter(Boolean).length;

    const submissionData = prepareSubmissionData();

    if (submissionData.length === 0) {
      snackbar.open(
        'Please make changes to at least one row before submitting',
        { variant: 'error' }
      );
      return;
    }

    setIsSubmitting(true);

    // Show loading message
    snackbar.open(`${type === 'Draft' ? 'Saving as draft' : 'Submitting'}...`, {
      variant: 'success',
    });

    // Create base payload
    const payload: AttendanceSubmissionPayload = {
      Data: JSON.stringify(submissionData),
      SubmissionStatus: type,
      IsBehalf: isHR ? '1' : '0',
      ReferenceNo: referenceNo || '',
    };

    // Only add BehalfEmployeeIds if user is HR AND has selected an employee
    if (isHR && selectedEmployeeId) {
      payload.BehalfEmployeeIds = selectedEmployeeId;
    }

    // Prepare all file attachments (both new and existing)
    const fileAttachments: {
      [rowId: string]: {
        files: File[];
        existingFileInfo?: FileInfoResponse['data'];
      };
    } = {};

    submissionData.forEach(row => {
      const rowId = row.DailyTrackId;
      const newAttachments = rowAttachments[rowId] || [];
      const existingAttachment = fileInfoData[rowId];

      if (newAttachments.length > 0 || existingAttachment) {
        fileAttachments[rowId] = {
          files: newAttachments.map((attachment: any) => attachment.file),
          existingFileInfo: existingAttachment,
        };
      }
    });

    try {
      const response = await submissonViewAttendanceData(
        payload,
        fileAttachments
      );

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
        error.message ||
        `An error occurred while ${type === 'Draft' ? 'saving as draft' : 'submitting'
        }`,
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

  const [selectedDepartment, setSelectedDepartment] = useState(
    () => user?.employee?.departmentCode || ''
  );
  const [selectedCostCenter, setSelectedCostCenter] = useState(
    () => user?.employee?.costCentreCode || ''
  );

  useEffect(() => {
    if (user?.employee) {
      // Only auto-populate if there's no referenceNo (new submission)
      if (!referenceNo) {
        setSelectedApprover(
          `${user.employee.employeeId} - ${user.employee.name}`
        );
        setSelectedDepartment(user.employee.departmentCode);
        setSelectedCostCenter(user.employee.costCentreCode);
        setSelectedEmployeeId(user.employee.employeeId);
        setShowAttendanceCard(true);
        setAttendanceSummaryLoading(true);

        // Set initial date range in activeFilters
        setActiveFilters(prev => ({
          ...prev,
          dateRange: [getFirstDayOfMonth(), new Date()],
        }));

        // Trigger initial data load for non-HR users
        if (!isHR) {
          setManualRefreshTrigger(prev => prev + 1);
        }
      }
    }
  }, [user, isHR, referenceNo]);

  const handleAttendanceClick = (type: string) => {
    let newFilters = { ...activeFilters };

    switch (type) {
      case 'Present':
        newFilters.includePresent = true;
        newFilters.includePublicHoliday = false;
        break;
      case 'PublicHoliday':
        newFilters.includePublicHoliday = true;
        newFilters.includePresent = false;
        break;
      case 'Absent':
        newFilters.includePresent = false;
        newFilters.includePublicHoliday = false;
        break;
      // Add more cases as needed for other status types
      default:
        newFilters.includePresent = true;
        newFilters.includePublicHoliday = false;
    }

    setActiveFilters(newFilters);
    setManualRefreshTrigger(prev => prev + 1);
  };

  const [selectedApprover, setSelectedApprover] = useState('');
  const [isAddApproverModalOpen, setIsAddApproverModalOpen] = useState(false);

  const handleOpenApproverModal = () => {
    setIsAddApproverModalOpen(true);
  };

  const handleCloseApproverModal = () => {
    setIsAddApproverModalOpen(false);
  };

  const [selectedEmployeeId, setSelectedEmployeeId] = useState<string>('');
  const [selectedOriginalDate, setSelectedOriginalDate] = useState<
    string | undefined
  >();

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
              setSelectedEmployeeId(userContext.user.employee.employeeId);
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

      snackbar.open(
        'Employee selected successfully. Click Generate to load data.',
        {
          variant: 'success',
        }
      );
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

  const handleBack = () => {
    router.push('/user/submissions');
  };

  const [cancelModalOpen, setCancelModalOpen] = useState(false);
  const [cancelComment, setCancelComment] = useState('');
  const [isRequesting, setIsRequesting] = useState(false);

  // Delete attachment confirmation dialog state
  const [deleteAttachmentDialog, setDeleteAttachmentDialog] = useState(false);
  const [attachmentToDelete, setAttachmentToDelete] = useState<{
    fileInfoId: string;
    fileName: string;
    rowId: string;
    index: number;
  } | null>(null);
  const [isDeletingAttachment, setIsDeletingAttachment] = useState(false);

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

  const mapStatusToIndicatorType = (status: string): IndicatorStatusType => {
    switch (status) {
      case 'Approved':
        return 'APPROVED';
      case 'Draft':
        return 'DRAFT';
      case 'Submitted':
        return 'SUBMITTED';
      case 'Pending':
        return 'PENDING';
      case 'Cancelled':
        return 'CANCELLED';
      case 'Verified':
        return 'VERIFIED';
      case 'Rejected':
        return 'REJECTED';
      default:
        return status as IndicatorStatusType;
    }
  };

  const handleCancelConfirm = async () => {
    setIsRequesting(true);
    try {
      const response = await cancelDeleteItem(referenceNo, {
        referenceNo: referenceNo,
      });

      const snackbarMessage = 'Deleted';

      snackbar.open({
        message: snackbarMessage,
        variant: 'error',
      });
      handleCancelModalClose();
      setTimeout(() => {
        router.push(`/user/submissions`);
      }, 1500);
    } catch (error) {
      console.error('Approval error:', error);
    } finally {
      setIsRequesting(false);
    }
  };

  // Handle delete attachment confirmation
  const handleDeleteAttachmentClick = (
    fileInfoId: string,
    fileName: string,
    rowId: string,
    index: number
  ) => {
    setAttachmentToDelete({
      fileInfoId,
      fileName,
      rowId,
      index,
    });
    setDeleteAttachmentDialog(true);
  };

  // Handle delete attachment confirmation
  const handleDeleteAttachmentConfirm = async () => {
    if (!attachmentToDelete) return;

    setIsDeletingAttachment(true);
    try {
      const response = await deleteAttachment(attachmentToDelete.fileInfoId);

      if (response.status === 'success') {
        // Remove the attachment from the frontend state
        setFileInfoData((prev: any) => {
          const current = Array.isArray(prev[attachmentToDelete.rowId])
            ? prev[attachmentToDelete.rowId]
            : [];
          const updated = current.filter(
            (_: any, i: number) => i !== attachmentToDelete.index
          );
          return { ...prev, [attachmentToDelete.rowId]: updated };
        });

        snackbar.open('Attachment deleted successfully', {
          variant: 'success',
        });
      } else {
        snackbar.open(response.message || 'Failed to delete attachment', {
          variant: 'error',
        });
      }
    } catch (error: any) {
      console.error('Error deleting attachment:', error);
      snackbar.open(
        error.response?.data?.message || 'Failed to delete attachment',
        { variant: 'error' }
      );
    } finally {
      setIsDeletingAttachment(false);
      setDeleteAttachmentDialog(false);
      setAttachmentToDelete(null);
    }
  };

  // Handle delete attachment cancel
  const handleDeleteAttachmentCancel = () => {
    setDeleteAttachmentDialog(false);
    setAttachmentToDelete(null);
  };

  // Add these state variables in your index.tsx component
  const [isDragging, setIsDragging] = useState(false);
  const [dragCounter, setDragCounter] = useState(0);

  // Add these drag and drop handler functions in your index.tsx component
  const handleDragEnter = (e: DragEvent<HTMLDivElement>) => {
    e.preventDefault();
    e.stopPropagation();
    setDragCounter(prev => prev + 1);
    if (e.dataTransfer.items && e.dataTransfer.items.length > 0) {
      setIsDragging(true);
    }
  };

  const handleDragLeave = (e: DragEvent<HTMLDivElement>) => {
    e.preventDefault();
    e.stopPropagation();
    setDragCounter(prev => prev - 1);
    if (dragCounter === 1) {
      setIsDragging(false);
    }
  };

  const handleDragOver = (e: DragEvent<HTMLDivElement>) => {
    e.preventDefault();
    e.stopPropagation();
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

  const handleDrop = (e: DragEvent<HTMLDivElement>) => {
    e.preventDefault();
    e.stopPropagation();
    setIsDragging(false);
    setDragCounter(0);

    const files = e.dataTransfer.files;
    if (files && files.length > 0 && selectedRowId) {
      // Process dropped files same as file selection
      const newAttachments: Attachments[] = Array.from(files).map(file => ({
        name: file.name,
        size: file.size,
        type: file.type,
        file: file,
      }));

      setRowAttachments((prev: any) => {
        const updated = {
          ...prev,
          [selectedRowId]: [...(prev[selectedRowId] || []), ...newAttachments],
        };
        return updated;
      });

      setRefreshModal(prev => prev + 1);
      snackbar.open(`${newAttachments.length} file(s) dropped and added`, {
        variant: 'success',
      });
    } else if (!selectedRowId) {
      snackbar.open(
        'Please select a row first by clicking the attachment icon',
        { variant: 'error' }
      );
    }
  };

  return (
    <Box
      onDragEnter={handleDragEnter}
      onDragLeave={handleDragLeave}
      onDragOver={handleDragOver}
      onDrop={handleDrop}
      sx={{
        position: 'relative',
        minHeight: '100vh',
      }}
    >
      {/* Drag overlay */}
      {isDragging && (
        <Box
          sx={{
            position: 'fixed',
            top: 0,
            left: 0,
            right: 0,
            bottom: 0,
            backgroundColor: 'rgba(0, 123, 255, 0.1)',
            border: '3px dashed #007bff',
            zIndex: 9999,
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            pointerEvents: 'none',
          }}
        >
          <Box
            sx={{
              backgroundColor: 'white',
              padding: 4,
              borderRadius: 2,
              boxShadow: '0 4px 20px rgba(0,0,0,0.3)',
              textAlign: 'center',
              border: '2px dashed #007bff',
            }}
          >
            <AttachFileIcon sx={{ fontSize: 60, color: '#007bff', mb: 2 }} />
            <Typography
              variant="h5"
              sx={{ color: '#007bff', fontWeight: 'bold', mb: 1 }}
            >
              Drop Files Here
            </Typography>
            <Typography variant="body1" sx={{ color: '#666' }}>
              {selectedRowId
                ? `Files will be attached to Row ${selectedRowId}`
                : 'Please select a row first by clicking the attachment icon'}
            </Typography>
          </Box>
        </Box>
      )}

      {/* Requester Card */}

      <Dialog
        open={attachmentDialog}
        onClose={() => {
          setAttachmentDialog(false);
          // Clear approver file data on close
          if (selectedRowId) {
            setApproverFileInfoData((prev: any) => {
              const updated = { ...prev };
              delete updated[selectedRowId];
              return updated;
            });
          }
          setSelectedRowId(null); // Clear selection on close
        }}
        maxWidth="md"
        fullWidth
      >
        <DialogTitle>
          <Box display="flex" alignItems="center" justifyContent="end">
            <IconButton
              label="close"
              icon={<FontAwesomeIcon icon={faClose} color="red" />}
              onClick={() => {
                setAttachmentDialog(false);
                // Clear approver file data on close
                if (selectedRowId) {
                  setApproverFileInfoData((prev: any) => {
                    const updated = { ...prev };
                    delete updated[selectedRowId];
                    return updated;
                  });
                }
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
                    <Typography
                      sx={{
                        mb: 2,
                        fontWeight: 600,
                        color: 'primary.main',
                        fontSize: '1.1rem',
                      }}
                    >
                      Existing Attachments ({fileInfoData[selectedRowId].length}
                      )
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
                            <Box display="flex" alignItems="center" gap={1}>
                              <Button
                                variant="contained"
                                size="small"
                                color="primary"
                                onClick={() =>
                                  window.open(file.SASUrl, '_blank')
                                }
                              >
                                View File
                              </Button>
                              <MyIconButton
                                size="small"
                                color="error"
                                onClick={() => {
                                  if (!selectedRowId) return;
                                  handleDeleteAttachmentClick(
                                    file.FileInfoId,
                                    file.Filename,
                                    selectedRowId,
                                    index
                                  );
                                }}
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
                            </Box>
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
                      sx={{
                        mb: 2,
                        fontWeight: 600,
                        color: 'success.main',
                        fontSize: '1.1rem',
                      }}
                    >
                      Approver Attachments (
                      {approverFileInfoData[selectedRowId].length})
                    </Typography>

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
                            <Button
                              variant="contained"
                              size="small"
                              color="success"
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

              {/* File Upload Section */}
              <Box
                sx={{
                  mb: 3,
                  border: isDragging ? '2px dashed #007bff' : '2px dashed #ddd',
                  borderRadius: 2,
                  p: 3,
                  textAlign: 'center',
                  backgroundColor: isDragging
                    ? 'rgba(0, 123, 255, 0.05)'
                    : 'transparent',
                  transition: 'all 0.2s ease',
                  position: 'relative',
                }}
              >
                <input
                  type="file"
                  multiple
                  ref={fileInputRef}
                  onChange={handleFileSelect}
                  style={{ display: 'none' }}
                  accept=".pdf,.doc,.docx,.jpg,.jpeg,.png,.txt"
                />

                <AttachFileIcon
                  sx={{
                    fontSize: 40,
                    color: isDragging ? '#007bff' : '#666',
                    mb: 1,
                  }}
                />
                <Typography
                  variant="h6"
                  sx={{
                    mb: 1,
                    color: isDragging ? '#007bff' : 'inherit',
                  }}
                >
                  {isDragging ? 'Drop files here' : 'Drag & Drop Files Here'}
                </Typography>

                <Typography
                  variant="body2"
                  color="text.secondary"
                  sx={{ mb: 2 }}
                >
                  or
                </Typography>

                <Button
                  variant="outlined"
                  startIcon={<AttachFileIcon />}
                  onClick={() => fileInputRef.current?.click()}
                  sx={{ mb: 2 }}
                >
                  Select Files
                </Button>
                <Typography variant="body2" color="text.secondary">
                  Supported formats: PDF, DOC, DOCX, JPG, JPEG, PNG, TXT (Max
                  10MB each)
                </Typography>
              </Box>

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
                !fileInfoData[selectedRowId] && (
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
            </>
          )}
        </DialogContent>

        <DialogActions>
          <Button
            onClick={() => {
              setAttachmentDialog(false);
              // Clear approver file data on close
              if (selectedRowId) {
                setApproverFileInfoData((prev: any) => {
                  const updated = { ...prev };
                  delete updated[selectedRowId];
                  return updated;
                });
              }
              setSelectedRowId(null);
            }}
            variant="outlined"
          >
            Close
          </Button>
          {selectedRowId && (
            <Button
              onClick={() => {
                setAttachmentDialog(false);

                // Calculate total attachments (new + existing)
                const newAttachmentCount = selectedRowId
                  ? rowAttachments[selectedRowId]?.length || 0
                  : 0;
                const existingAttachmentCount =
                  selectedRowId && Array.isArray(fileInfoData[selectedRowId])
                    ? fileInfoData[selectedRowId].length
                    : 0;
                const totalAttachmentCount =
                  newAttachmentCount + existingAttachmentCount;

                snackbar.open(
                  `${totalAttachmentCount} file(s) attached to row ${selectedRowId}`,
                  { variant: 'success' }
                );
                setSelectedRowId(null);
              }}
              variant="contained"
              color="primary"
            >
              Save Attachments (
              {(() => {
                const newAttachmentCount = selectedRowId
                  ? rowAttachments[selectedRowId]?.length || 0
                  : 0;
                const existingAttachmentCount =
                  selectedRowId && Array.isArray(fileInfoData[selectedRowId])
                    ? fileInfoData[selectedRowId].length
                    : 0;
                const totalAttachmentCount =
                  newAttachmentCount + existingAttachmentCount;
                return totalAttachmentCount;
              })()}
              )
            </Button>
          )}
        </DialogActions>
      </Dialog>

      <Box sx={{ display: 'flex', justifyContent: 'end' }}>
        <IconButton
          label=""
          icon={<FontAwesomeIcon icon={faAngleLeft} />}
          onClick={handleBack}
          sx={{
            position: 'relative',
            top: '-5px',
          }}
        />
        <Typography
          sx={{
            color: 'rgb(0, 131, 194)',
            fontSize: '0.875rem',
            marginRight: 'auto',
            fontWeight: '700',
            lineHeight: 1.5,
            mb: 1,
          }}
        >
          T&A Details
          <StatusIndicator
            sx={{ marginLeft: '15px', marginTop: '10px', marginBottom: '10px' }}
            type={mapStatusToIndicatorType(TandAStatus ?? 'defaultStatus')}
            label={TandAStatus}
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
          borderRadius: '0px !important',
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
            },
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

              <Box
                sx={{
                  display: 'flex',
                  alignItems: 'center',
                  minHeight: '40px',
                }}
              >
                {/* <CustomTooltip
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
                </CustomTooltip> */}
                <EmployeeTooltipIcon employeeId={String(selectedEmployeeId)} />

                {isHR ? (
                  <TextField
                    variant="outlined"
                    value={selectedApprover}
                    onChange={e => setSelectedApprover(e.target.value)}
                    placeholder="Enter Employee ID or name"
                    size="small"
                    inputProps={{
                      readOnly: true,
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
                    {user?.employee.employeeId} - {user?.employee.name}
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

            <Box
              sx={{
                display: 'flex',
                alignItems: 'center',
                gap: 1,
                minHeight: '40px',
                width: '220px',
              }}
            >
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

              {/* <DateRangePicker
                label=""
                disabled 

                value={formData.selectedDateFromTo}
                onChange={(newValue) => {
                  if (newValue && newValue[0]) {
                    const startDate = new Date(newValue[0]);
                    startDate.setHours(12, 0, 0, 0);
      
                    let endDate = null;
                    if (newValue[1]) {
                      endDate = new Date(newValue[1]);
                      endDate.setHours(12, 0, 0, 0);
                    }
      
                    const safeValue: DateRange = [startDate, endDate];
                    handleFormFieldChange('selectedDateFromTo', safeValue);
                  }
                }}
              /> */}
              {/* <Button
                color="primary"
                variant="contained"
                onClick={handleDateRangeSearch}
                size="small"
                sx={{ 
                  height: '40px',
                  minWidth: '80px',
                  whiteSpace: 'nowrap',
                }}
              >
                Search
              </Button> */}
            </Box>
          </Grid>

          {/* Checkboxes - Fixed to be in the same line */}
          {/* <Grid item xs={12} sm={6} md={4}>
            <Box sx={{ 
              display: 'flex', 
              flexDirection: 'row', // Changed from 'column' to 'row'
              alignItems: 'center', // Center align the checkboxes
              gap: 1, // Add some spacing between checkboxes
              flexWrap: 'wrap', // Allow wrapping on very small screens
            }}>
              <FormControlLabel
                control={
                  <Checkbox
                    checked={includePublicHoliday}
                    onChange={(e) => {
                      const isChecked = e.target.checked;
                      setIncludePublicHoliday(isChecked);
                      setActiveFilters(prev => ({
                        ...prev,
                        includePublicHoliday: isChecked
                      }));
                      setTimeout(() => {
                        setManualRefreshTrigger(prev => prev + 1);
                      }, 100);
                    }}
                    color="primary"
                    size="small"
                  />
                }
                label={
                  <Typography sx={{ fontSize: '0.75rem', lineHeight: 1.2 }}>
                    Exclude Public Holiday/Off Day/Rest Day
                  </Typography>
                }
                sx={{ margin: 0 }} // Remove default margin for tighter spacing
              />
              <FormControlLabel
                control={
                  <Checkbox
                    checked={includePresent}
                    onChange={(e) => {
                      const isChecked = e.target.checked;
                      setIncludePresent(isChecked);
                      setActiveFilters(prev => ({
                        ...prev,
                        includePresent: isChecked
                      }));
                      setTimeout(() => {
                        setManualRefreshTrigger(prev => prev + 1);
                      }, 100);
                    }}
                    color="primary"
                    size="small"
                  />
                }
                label={
                  <Typography sx={{ fontSize: '0.75rem', lineHeight: 1.2 }}>
                    Present
                  </Typography>
                }
                sx={{ margin: 0 }} // Remove default margin for tighter spacing
              />
            </Box>
          </Grid> */}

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
                <MyIconButton
                  size="small"
                  sx={{ color: '#093148' }}
                  onClick={handleDownloadPDF}
                >
                  <FontAwesomeIcon
                    icon={faFilePdf}
                    style={{ fontSize: '18px' }}
                  />
                </MyIconButton>
              </Tooltip> */}

              <Button
                color="primary"
                variant="outlined"
                onClick={() => handleSubmit('Draft')}
              >
                Save As Draft
              </Button>

              <Button
                color="success"
                variant="contained"
                onClick={() => handleSubmit('Submitted')}
                disabled={isSubmitting}
                size="small"
                sx={{ minWidth: '80px', height: '36px' }}
              >
                {isSubmitting ? (
                  <CircularProgress size={16} sx={{ mr: 1, color: 'white' }} />
                ) : null}
                Submit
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
          submissionId={submissionId} // Add this prop
          // onDataLoaded={count => {
          //   console.log(`Loaded ${count} attendance records`);
          // }}
          onEditedDataChange={handleEditedDataChange}
          onCountsLoaded={counts => {
            setAttendanceCounts(counts);
            setAttendanceSummaryLoading(false);
          }}
        />
      </Box>

      <Dialog
        open={cancelModalOpen}
        onClose={!isRequesting ? handleCancelModalClose : undefined}
        fullWidth
        maxWidth="md"
        PaperProps={{ sx: { overflow: 'visible' } }}
      >
        <Box>
          <MyIconButton
            color="error"
            sx={{ position: 'absolute', top: 15, right: 17 }}
            onClick={!isRequesting ? handleCancelModalClose : undefined}
          >
            <SvgIcon>
              <FontAwesomeIcon icon={faTimes} />
            </SvgIcon>
          </MyIconButton>
        </Box>

        <Image
          src={src}
          alt="Cancel request illustration image"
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
            <Grid
              container
              spacing={2}
              display={'flex'}
              justifyContent={'center'}
            >
              <Grid
                item
                xs={12}
                sm={6}
                display={'flex'}
                justifyContent={'center'}
                flexDirection={{ xs: 'column', sm: 'row' }}
              >
                <Typography
                  sx={{
                    fontSize: `1.125rem`,
                    fontWeight: 'bold',
                    color: t => t.palette.error.main,
                  }}
                >
                  {'Delete Request : '}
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
            Are you sure you want to delete this request?
          </Typography>
        </DialogTitle>

        <DialogActions sx={{ px: 4, pb: 5, gap: 4, justifyContent: 'center' }}>
          <Button
            fullWidth
            color="secondary"
            variant="outlined"
            sx={{ maxWidth: 95 }}
            disabled={isRequesting}
            onClick={handleCancelModalClose}
          >
            No
          </Button>

          <Button
            fullWidth
            color="error"
            variant="contained"
            sx={{ maxWidth: 95, color: '#FFFFFF' }}
            disabled={isRequesting}
            onClick={handleCancelConfirm}
          >
            Yes
          </Button>
        </DialogActions>
      </Dialog>

      {/* Delete Attachment Confirmation Dialog */}
      <Dialog
        open={deleteAttachmentDialog}
        onClose={
          !isDeletingAttachment ? handleDeleteAttachmentCancel : undefined
        }
        fullWidth
        maxWidth="sm"
        PaperProps={{ sx: { overflow: 'visible' } }}
      >
        <DialogTitle>
          <Box sx={{ display: 'flex', justifyContent: 'center', alignItems: 'center', gap: 1 }}>

            <Typography

              sx={{ color: '#f44336', fontWeight: 'bold' }}
            >
              Confirm Delete
            </Typography>
          </Box>
        </DialogTitle>

        <DialogContent>
          <Typography variant="body1" textAlign={'center'} sx={{ mb: 1 }}>
            Are you sure you want to delete this attachment?
          </Typography>
          {attachmentToDelete && (
            <Box
              sx={{
                p: 1,
                backgroundColor: '#f5f5f5',
                borderRadius: 1,
                border: '1px solid #ddd',
                textAlign: 'center',
              }}
            >
              <Typography variant="body2" sx={{ fontWeight: 'bold', mb: 1 }}>
                File: {attachmentToDelete.fileName}
              </Typography>
              <Typography variant="caption" color="text.secondary">
                This action cannot be undone.
              </Typography>
            </Box>
          )}
        </DialogContent>

        <DialogActions sx={{ px: 1, pb: 1, gap: 1 }}>
          <Button
            onClick={handleDeleteAttachmentCancel}
            variant="outlined"
            color="warning"
            disabled={isDeletingAttachment}
            sx={{ minWidth: '80px' }}
          >
            Cancel
          </Button>
          <Button
            onClick={handleDeleteAttachmentConfirm}
            color="error"
            variant="contained"
            disabled={isDeletingAttachment}
            sx={{ minWidth: '80px' }}
          >
            {isDeletingAttachment ? (
              <>
                <CircularProgress size={16} sx={{ mr: 1, color: 'white' }} />
                Deleting...
              </>
            ) : (
              'Delete'
            )}
          </Button>
        </DialogActions>
      </Dialog>
    </Box>
  );
}
