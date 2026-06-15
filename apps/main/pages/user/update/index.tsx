import React, {
  useEffect,
  useState,
  useContext,
  useRef,
  useCallback,
} from 'react';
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
import { DragEvent } from 'react';
import axios from 'axios';
import { getApprovers, getEmployeeById } from '@api/user/update';
import { IconButton as TestIcon } from '@mui/material';
import PersonAddIcon from '@mui/icons-material/PersonAdd';
import ChevronLeftIcon from '@mui/icons-material/ChevronLeft';
import ChevronRightIcon from '@mui/icons-material/ChevronRight';
import { InputAdornment } from '@mui/material';
import { IconButton as MyIconButton } from '@mui/material';
import { FormControlLabel, Checkbox } from '@mui/material';
import {
  Dialog,
  DialogTitle,
  DialogContent,
  DialogActions,
} from '@mui/material';
import { workflowItem, WorkflowData } from '@api/user/submissionList';
import { DateRangePicker } from '@mmhe/client';
import { useRouter } from 'next/router';
import useUserContext from '@hooks/useUserContext';
import { getUserRoleItems } from '@api/admin/userType';
import { CircularProgress } from '@mui/material';
import IconButton from '@mmhe/client/components/IconButtons/index';
import { EmployeeTooltipIcon } from '@mmhe/client';
import SearchIcon from '@mui/icons-material/Search';
import { FontAwesomeIcon } from '@fortawesome/react-fontawesome';
import {
  faCancel,
  faClose,
  faEdit,
  faFilePdf,
  faInfoCircle,
  faMagnifyingGlass,
  faMinus,
  faPlus,
  faSitemap,
} from '@fortawesome/free-solid-svg-icons';
import SvgDeleteIcon from '../../assets/actionIcons/delete.svg';
import AttachFileIcon from '@mui/icons-material/AttachFile';
import Table1 from '../attendancedetails';
import { GetServerSideProps } from 'next';
import snackbar from '@modules/snackbar';
import ssrModule from '@modules/ssr';
import {
  submitAttendanceData,
  AttendanceSubmissionPayload,
} from '@api/user/update';
import AddEmployeeModal from './AddEmployeeModal';
import { jsPDF } from 'jspdf';
import html2canvas from 'html2canvas';

import UserContext from '@contexts/user/context';
import WorkflowModal from './workflow';
import { getDayStatusData } from '@api/user/timeandattendanceReport';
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
  Status: string;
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
  const [allEditedData, setAllEditedData] = useState<Record<string, any>>({});
  const [allAttendanceData, setAllAttendanceData] = useState<any[]>([]);
  const [selectedRows, setSelectedRows] = useState<{ [key: string]: boolean }>(
    {}
  );
  const [selectedEmployeeDetails, setSelectedEmployeeDetails] =
    useState<any>(null);
  const [confirmDialogOpen, setConfirmDialogOpen] = useState(false);
  const [pendingSubmitType, setPendingSubmitType] = useState<
    'Draft' | 'Submitted' | null
  >(null);
  const [dayStatusTabs, setDayStatusTabs] = useState<any>([]);
  const [attendanceCounts, setAttendanceCounts] = useState({
    Present: 0,
    Absent: 0,
    Leave: 0,
    Travel: 0,
    EarlyLeaver: 0,
    SingleSwipe: 0,
    LateComer: 0,
    InsufficientHours: 0,
    PublicHoliday: 0,
    OffDay: 0,
    RestDay: 0,
  });

  const getFirstDayOfMonth = () => {
    const today = new Date();
    return new Date(today.getFullYear(), today.getMonth(), 1);
  };

  const [activeFilters, setActiveFilters] = useState({
    dateRange: [getFirstDayOfMonth(), new Date()] as [Date, Date | null],
    includePublicHoliday: true,
    includePresent: false,
    type: undefined as string | undefined, // Add this new field
  });

  const [includePublicHoliday, setIncludePublicHoliday] = useState(true);
  const [includePresent, setIncludePresent] = useState(false);
  const [type] = useState('');

  const [shouldRefreshTable, setShouldRefreshTable] = useState(true);

  const [showAttendanceCard, setShowAttendanceCard] = useState(false);
  const [loading, setLoading] = useState(false);
  const [attendanceCollapsed, setAttendanceCollapsed] = useState(false);
  const [canScrollLeft, setCanScrollLeft] = useState(false);
  const [canScrollRight, setCanScrollRight] = useState(false);
  const scrollContainerRef = useRef<HTMLDivElement | null>(null);

  // Get first day of current month and current date for default values

  // Form data state with selected date range - initialized with first day of month to current date
  const [formData, setFormData] = useState<FormData>({
    selectedDateFromTo: [getFirstDayOfMonth(), new Date()],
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

  const getDayStatusTabs = async () => {
    try {
      const response = await getDayStatusData();
      setDayStatusTabs(response);
    } catch (error) {
      console.error('Error fetching day status tabs:', error);
    }
  };

  useEffect(() => {
    getDayStatusTabs();
  }, []);

  const getStatusBoxColor = (value: number) => {
    // Values 1-5 (Present, Approved statuses) get green
    if (value >= 1 && value <= 5) {
      return {
        default: '#a8e6a2',
        active: '#4CAF50',
        border: '#2E7D32',
      };
    }
    // Values 6-9 (Pending, Warning statuses) get yellow
    else if (value >= 6 && value <= 9) {
      return {
        default: '#f7e764',
        active: '#f7e764',
        border: '#f7e764',
      };
    }
    // Values 10+ (Negative statuses) get red
    else {
      return {
        default: '#f7a8a8',
        active: '#f7a8a8',
        border: '#f7a8a8',
      };
    }
  };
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

    if (startDate.getMonth() === endDate.getMonth()) {
      // Same month: "1-31 July 2025"
      return `${startDay} - ${endDay} ${month} ${year}`;
    } else {
      // Different months: "1 July 2025 - 31 August 2025"
      const endMonth = monthNames[endDate.getMonth()];
      return `${startDay} ${month} ${year} - ${endDay} ${endMonth} ${year}`;
    }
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

  const handleDownloadPDF = async () => {
    try {
      snackbar.open('Generating PDF...', { variant: 'success' });

      // Create PDF in landscape mode for better column fitting
      const pdf = new jsPDF('l', 'mm', 'a4');
      const pageWidth = pdf.internal.pageSize.getWidth();
      const pageHeight = pdf.internal.pageSize.getHeight();
      const margin = 10;
      let yPosition = margin;

      // Helper function to add text with font styling
      const addText = (
        text: string,
        x: number,
        y: number,
        options: any = {}
      ) => {
        pdf.setFontSize(options.fontSize || 10);
        pdf.setTextColor(options.color || '#000000');
        pdf.setFont('helvetica', options.fontStyle || 'normal');
        if (options.align === 'center') {
          pdf.text(text, x, y, { align: 'center' });
        } else {
          pdf.text(text, x, y);
        }
      };

      // Helper function to draw cell with border
      const drawCell = (
        x: number,
        y: number,
        width: number,
        height: number,
        text: string,
        options: any = {}
      ) => {
        // Draw cell background if specified
        if (options.fillColor) {
          pdf.setFillColor(options.fillColor);
          pdf.rect(x, y - height + 2, width, height, 'F');
        }

        // Draw borders
        pdf.setDrawColor(0);
        pdf.rect(x, y - height + 2, width, height);

        // Add text with wrapping
        pdf.setFontSize(options.fontSize || 8);
        pdf.setTextColor(options.textColor || '#000000');
        pdf.setFont('helvetica', options.fontStyle || 'normal');

        // Split text into lines if it's too long
        const textWidth = pdf.getTextWidth(text);
        const maxWidth = width - 4; // Leave 2px padding on each side

        if (textWidth > maxWidth) {
          // Split text into words
          const words = text.split(' ');
          let line = '';
          const lines = [];
          let currentLineWidth = 0;

          for (let i = 0; i < words.length; i++) {
            const word = words[i];
            const wordWidth = pdf.getTextWidth(word + ' ');

            if (currentLineWidth + wordWidth <= maxWidth) {
              line += word + ' ';
              currentLineWidth += wordWidth;
            } else {
              lines.push(line.trim());
              line = word + ' ';
              currentLineWidth = wordWidth;
            }
          }
          if (line) {
            lines.push(line.trim());
          }

          // Calculate vertical position for multi-line text
          const lineHeight = height / (lines.length + 1);
          lines.forEach((line, index) => {
            const lineWidth = pdf.getTextWidth(line);
            const textX =
              options.align === 'center' ? x + (width - lineWidth) / 2 : x + 2;
            const textY = y - height + 2 + lineHeight * (index + 1);
            pdf.text(line, textX, textY);
          });
        } else {
          // Single line text - center it vertically and horizontally if specified
          const textX =
            options.align === 'center' ? x + (width - textWidth) / 2 : x + 2;
          const textY = y - height / 2 + 2;
          pdf.text(text, textX, textY);
        }
      };

      // Company Header
      addText(
        'MALAYSIA MARINE AND HEAVY ENGINEERING SDN BHD',
        pageWidth / 2,
        yPosition,
        {
          fontSize: 14,
          fontStyle: 'bold',
          align: 'center',
        }
      );
      yPosition += 7;

      addText('ATTENDANCE REPORT', pageWidth / 2, yPosition, {
        fontSize: 12,
        align: 'center',
      });
      yPosition += 7;

      // Employee Information
      const employeeInfo = selectedEmployeeDetails;
      if (employeeInfo) {
        addText(
          `Staff : ${employeeInfo?.EmployeeId} - ${employeeInfo?.Name}`,
          margin,
          yPosition,
          {
            fontSize: 10,
            fontStyle: 'bold',
          }
        );
        yPosition += 5;

        addText(
          `Cost Centre: ${employeeInfo.CostCentreCode}`,
          margin,
          yPosition,
          {
            fontSize: 10,
          }
        );
        yPosition += 5;

        addText(`Group: ${employeeInfo.eGroup}`, margin, yPosition, {
          fontSize: 10,
        });
        yPosition += 10;
      }

      // Table Configuration
      const columns = [
        { header: 'Date', width: 20 },
        { header: 'Day', width: 20 },
        { header: 'Time In', width: 20 },
        { header: 'Time Out', width: 20 },
        { header: 'Total Hours', width: 25 },
        { header: 'Total Working Hours', width: 30 },
        { header: 'Extra Working Hours', width: 30 },
        { header: 'Estimate OT Hours', width: 30 },
        { header: 'Group', width: 20 },
        { header: 'Status', width: 25 },
        { header: 'Day Status', width: 25 },
      ];

      // Draw Table Headers
      let currentX = margin;
      const headerHeight = 8;
      const rowHeight = 7;

      // Draw header row with background
      columns.forEach(column => {
        drawCell(
          currentX,
          yPosition,
          column.width,
          headerHeight,
          column.header,
          {
            fontSize: 8,
            fontStyle: 'bold',
            fillColor: '#E8E8E8',
            align: 'center',
            textColor: '#000000',
          }
        );
        currentX += column.width;
      });

      yPosition += headerHeight;

      // Draw Table Data
      const tableData = [...(allAttendanceData || [])].sort((a, b) => {
        // Parse dates in DD/MM/YYYY format
        const [dayA, monthA, yearA] = a.Date.split('/').map(Number);
        const [dayB, monthB, yearB] = b.Date.split('/').map(Number);

        // Compare years first
        if (yearA !== yearB) return yearA - yearB;
        // Then months
        if (monthA !== monthB) return monthA - monthB;
        // Then days
        return dayA - dayB;
      });
      tableData.forEach((row: any) => {
        // Check if we need a new page
        if (yPosition > pageHeight - 20) {
          pdf.addPage();
          yPosition = margin;

          // Redraw headers on new page
          currentX = margin;
          columns.forEach(column => {
            drawCell(
              currentX,
              yPosition,
              column.width,
              headerHeight,
              column.header,
              {
                fontSize: 8,
                fontStyle: 'bold',
                fillColor: '#E8E8E8',
                align: 'center',
                textColor: '#000000',
              }
            );
            currentX += column.width;
          });
          yPosition += headerHeight;
        }

        currentX = margin;
        const rowData = [
          row.Date || '',
          row.Day || '',
          row.TimeIn || '00:00',
          row.TimeOut || '00:00',
          calculateTotalHours(row.TimeIn, row.TimeOut),
          calculateWorkingHours(calculateTotalHours(row.TimeIn, row.TimeOut)),
          calculateExtraHours(
            calculateWorkingHours(calculateTotalHours(row.TimeIn, row.TimeOut))
          ),
          '0.00',
          row.Group || 'GROUP H',
          row.Status || '',
          getDayStatusForPDF(row.Status),
        ];

        rowData.forEach((cellData, index) => {
          const textColor =
            index === 9 ? getStatusColorForPDF(cellData) : '#000000';
          drawCell(
            currentX,
            yPosition,
            columns[index]?.width || 0,
            rowHeight,
            cellData.toString(),
            {
              fontSize: 7,
              align: 'center',
              textColor,
            }
          );
          currentX += columns[index]?.width || 0;
        });

        yPosition += rowHeight;
      });

      // Add footer
      yPosition = pageHeight - 10;
      addText(
        `Generated on: ${new Date().toLocaleDateString()}`,
        margin,
        yPosition,
        {
          fontSize: 8,
          color: '#666666',
        }
      );

      addText('STRICTLY CONFIDENTIAL', pageWidth / 2, yPosition, {
        fontSize: 8,
        color: '#666666',
        align: 'center',
        fontStyle: 'bold',
      });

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
  // Helper functions for calculations
  const calculateTotalHours = (timeIn: string, timeOut: string): string => {
    if (!timeIn || !timeOut || timeIn === '00:00' || timeOut === '00:00') {
      return '0.00';
    }

    const [inHour, inMin] = timeIn.split(':').map(Number);
    const [outHour, outMin] = timeOut.split(':').map(Number);

    // Add null checks and default values
    if (
      inHour === undefined ||
      inMin === undefined ||
      outHour === undefined ||
      outMin === undefined
    ) {
      return '0.00';
    }

    const totalMinutes = outHour * 60 + outMin - (inHour * 60 + inMin);
    const hours = Math.floor(totalMinutes / 60);
    const minutes = totalMinutes % 60;

    return `${hours}:${minutes.toString().padStart(2, '0')}`;
  };

  const calculateWorkingHours = (totalHours: string): string => {
    if (totalHours === '0.00') return '0.00';

    const [hours, minutes] = totalHours.split(':').map(Number);

    // Add null checks and default values
    if (hours === undefined || minutes === undefined) {
      return '0.00';
    }

    const totalMinutes = hours * 60 + minutes;
    const workingMinutes = Math.max(0, totalMinutes - 60); // Subtract 1 hour break
    const workingHours = Math.floor(workingMinutes / 60);
    const remainingMinutes = workingMinutes % 60;

    return `${workingHours}.${Math.floor(remainingMinutes / 6)}`; // Convert to decimal
  };
  const calculateExtraHours = (workingHours: string): string => {
    if (workingHours === '0.00') return '0.00';

    const hours = parseFloat(workingHours);
    const extra = Math.max(0, hours - 8); // Assuming 8 hours is standard

    return extra.toFixed(2);
  };

  const getStatusColorForPDF = (status: string): string => {
    if (status?.includes('Present')) return '#4CAF50';
    if (status?.includes('Absent')) return '#F44336';
    if (status?.includes('Public Holiday')) return '#4CAF50';
    if (status?.includes('Off Day')) return '#4CAF50';
    if (status?.includes('Rest Day')) return '#4CAF50';
    if (status?.includes('Leave')) return '#4CAF50';
    return '#000000';
  };

  const getDayStatusForPDF = (status: string): string => {
    if (status?.includes('Public Holiday')) return 'Public Holiday';
    if (status.toLocaleLowerCase().includes('off day')) return 'Off Day';
    if (
      status.toLocaleLowerCase().includes('rest day') ||
      status.toLocaleLowerCase().includes('rest')
    )
      return 'Rest Day';
    if (status?.includes('Leave')) return 'Working Day';
    return 'Working Day';
  };

  // Update the handleDateRangeSearch function
  const handleDateRangeSearch = () => {
    setLoading(true);
    setAttendanceSummaryLoading(true); // Add this line

    // Set active filters when search is clicked
    setActiveFilters({
      dateRange: formData.selectedDateFromTo,
      includePublicHoliday: includePublicHoliday,
      includePresent: includePresent,
      type: type,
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

  // file attachment functionality

  const [attachmentDialog, setAttachmentDialog] = useState(false);
  const [selectedRowId, setSelectedRowId] = useState<string | null>(null);
  const [selectedRow, setSelectedRow] = useState<any>(null);
  const [rowAttachments, setRowAttachments] = useState<
    Record<string, Attachments[]>
  >({});
  const [refreshModal, setRefreshModal] = useState(0); // Force re-render
  const fileInputRef = useRef<HTMLInputElement>(null);

  // Function to handle file selection
  const handleFileSelect = async (
    event: React.ChangeEvent<HTMLInputElement>
  ) => {
    const files = event.target.files;

    if (!files || !selectedRowId) return;

    // Get current attachments for the selected row
    const currentAttachments = rowAttachments[selectedRowId] || [];

    // Check for duplicate file names
    for (let i = 0; i < files.length; i++) {
      const file: any = files[i];
      const isDuplicate = currentAttachments.some(
        (att: any) => att.name === file.name
      );
      if (isDuplicate) {
        snackbar.open({ message: 'File already exists', variant: 'error' });
        return;
      }
    }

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
    setRowAttachments(prev => {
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
    setRowAttachments(prev => ({
      ...prev,
      [rowId]:
        prev[rowId]?.filter((_, index) => index !== attachmentIndex) || [],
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
    } catch (error: any) {
      console.error('Error fetching workflow data:', error);

      // Extract error message from API response
      let errorMessage = 'Failed to fetch workflow data';

      if (error?.response?.data?.message) {
        errorMessage = error.response.data.message;
      } else if (error?.message) {
        errorMessage = error.message;
      }

      snackbar.open({
        message: errorMessage,
        variant: 'error',
      });
    } finally {
      setWorkflowLoading(false);
    }
  };

  const smallIconStyle = { fontSize: '0.9rem' };
  const getActions = (
    row: AttendanceRow,
    isAttachmentEnabledByAPI: boolean = false
  ) => [
      {
        icon: (
          <AttachFileIcon
            sx={{
              transform: 'rotate(-125deg)',
              opacity:
                (row.Attachment === 'Disable' && !shouldEnableAttachmentForHalfday(row)) || !isAttachmentEnabledByAPI
                  ? 0.4
                  : 1,
              pointerEvents:
                (row.Attachment === 'Disable' && !shouldEnableAttachmentForHalfday(row)) || !isAttachmentEnabledByAPI
                  ? 'none'
                  : 'auto',
            }}
          />
        ),
        label: 'Attachment',
        color: 'secondary',
        disabled:
          (row.Attachment === 'Disable' && !shouldEnableAttachmentForHalfday(row)) ||
          !isAttachmentEnabledByAPI ||
          (!shouldEnableAttachmentForHalfday(row) && row.TAStatus === 'Submitted') ||
          (!shouldEnableAttachmentForHalfday(row) && row.TAStatus === 'Approved'),
        onClick: () => {
          if (
            (row.Attachment === 'Disable' && !shouldEnableAttachmentForHalfday(row)) ||
            !isAttachmentEnabledByAPI ||
            (!shouldEnableAttachmentForHalfday(row) && row.TAStatus === 'Submitted') ||
            (!shouldEnableAttachmentForHalfday(row) && row.TAStatus === 'Approved')
          ) {
            snackbar.open('Attachment is disabled for this record', {
              variant: 'error',
            });
            return;
          }

          setSelectedRow(row);

          const rowId =
            row.DailyTrackId ||
            row.DailyTrackId ||
            row.employeeId ||
            String(row.employeeId) ||
            `row_${Math.random().toString(36).substr(2, 9)}`;

          if (!rowId) {
            console.error('No valid ID found in row:', row);
            snackbar.open('Error: Unable to identify row', { variant: 'error' });
            return;
          }

          setSelectedRowId(String(rowId));
          setAttachmentDialog(true);
        },
      },
      // Conditionally show Workflow action only for specific submission statuses
      ...((['Submitted', 'Verified', 'Approved'] as string[]).includes(
        row.TAStatus
      )
        ? [
          {
            icon: <FontAwesomeIcon icon={faSitemap} style={smallIconStyle} />,
            label: 'Workflow',
            color: 'secondary',
            onClick: () => handleWorkflowOpen(row.SubmissionId),
          },
        ]
        : []),
    ];

  const [tableEditedData, setTableEditedData] = useState<any>({});
  const [tableAttendanceData, setTableAttendanceData] = useState<any[]>([]);
  const [isSubmitting, setIsSubmitting] = useState(false);

  // Function to receive edited data from Table1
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

  // Helper function to check if status contains "Halfday"
  const isHalfdayStatus = (status: string): boolean => {
    if (!status) return false;
    const statusLower = status.toLowerCase();
    const hasHalfday = statusLower.includes('halfday') || statusLower.includes('half day') || statusLower.includes('half-day');
    // Debug logging
    if (hasHalfday) {
      console.log('Halfday status detected in update/index.tsx:', status);
    }
    return hasHalfday;
  };

  // Detect Halfday from LeaveTrack labels as well
  const hasHalfdayFromLeaveTrack = (row: AttendanceRow): boolean => {
    try {
      if (!row?.LeaveTrack || !Array.isArray(row.LeaveTrack) || row.LeaveTrack.length === 0) return false;
      return row.LeaveTrack.some((lt: any) => {
        const start = (lt?.StartCategoryLabel || '').toString().toLowerCase();
        const end = (lt?.EndCategoryLabel || '').toString().toLowerCase();
        return (
          start.includes('halfday') ||
          start.includes('half day') ||
          start.includes('half-day') ||
          end.includes('halfday') ||
          end.includes('half day') ||
          end.includes('half-day')
        );
      });
    } catch (e) {
      return false;
    }
  };

  // Helper function to check if row should enable Attachment for Halfday
  const shouldEnableAttachmentForHalfday = (row: AttendanceRow): boolean => {
    return isHalfdayStatus(row.Status) || hasHalfdayFromLeaveTrack(row);
  };

  const isLeaveStatusRegex = (status: string) => {
    if (!status) return false;

    // If status contains "Halfday", don't treat it as a regular leave status
    if (isHalfdayStatus(status)) {
      return false;
    }

    // Pattern: [Any leave type] - ELdddd-dddddd (Status)
    // Example: "Medical Leave - EL2505-000444 (Submitted)"
    const leavePattern =
      /^[a-z\s]+leave\s*-\s*el\d{4}-\d{6}\s*\((approved|submitted|pending|rejected|verified)\)$/i;

    return leavePattern.test(status);
  };

  // Function to check if a row can be submitted/drafted
  const canRowBeSubmitted = (row: any) => {
    // Prevent submission for Present status
    if (row.Status === 'Present') {
      return false;
    }

    // Allow submission for Halfday status
    if (isHalfdayStatus(row.Status)) {
      return true;
    }

    // Prevent submission for leave statuses
    if (isLeaveStatusRegex(row.Status)) {
      return false;
    }

    // Add other conditions as needed
    // For example, you might want to prevent submission for certain other statuses
    const nonSubmittableStatuses = [
      'Approved Leave',
      'Approved Travel',
      'Pending Leave',
      'Pending Travel',
    ];

    if (nonSubmittableStatuses.includes(row.Status)) {
      return false;
    }

    return true;
  };

  const getSubmittableRows = (
    attendanceData: any[],
    selectedRows: { [key: string]: boolean },
    allEditedData: Record<string, any>
  ) => {
    return attendanceData.filter(row => {
      const isSelected = selectedRows[row.DailyTrackId.toString()] === true;
      const hasEdits = allEditedData[row.DailyTrackId];
      const canSubmit = canRowBeSubmitted(row);

      return isSelected && hasEdits && canSubmit;
    });
  };

  // const prepareSubmissionData = () => {
  //   const selectedRowIds = Object.keys(selectedRows).filter(
  //     id => selectedRows[id] === true
  //   );

  //   if (selectedRowIds.length === 0) {
  //     return [];
  //   }

  //   // Get only submittable rows
  //   const submittableRows = getSubmittableRows(
  //     allAttendanceData,
  //     selectedRows,
  //     allEditedData
  //   );

  //   if (submittableRows.length === 0) {
  //     return [];
  //   }

  //   return submittableRows.map(row => {
  //   const edited = allEditedData[row.DailyTrackId];
  //   return {
  //     DailyTrackId: row.DailyTrackId,
  //     UpdateTimeIn: edited?.timeIn ?? row.TimeIn,
  //     UpdateTimeOut: edited?.timeOut ?? row.TimeOut,
  //     EmployeeId: selectedEmployeeId || user?.employee.employeeId,
  //     Date: row.Date,
  //     Reason: edited?.reason ?? row.TrackReason ?? row.Reason ?? 'Present',
  //     Justification: edited?.justification ?? row.TrackJustification ?? row.Justification ?? '',
  //     OStatus: row.Status,
  //   };
  // });
  // };

  const prepareSubmissionData = () => {
    // Only include rows where selectedRows[DailyTrackId] === true
    const selectedRowsData = allAttendanceData.filter(
      row => selectedRows[row.DailyTrackId] === true
    );

    // Map selected rows directly to submission data using the row's EmployeeId
    const allSubmissionData = selectedRowsData.map(row => {
      const edited = allEditedData[row.DailyTrackId];
      const submissionData: any = {
        DailyTrackId: row.DailyTrackId,
        UpdateTimeIn: edited?.timeIn ?? row.TimeIn,
        UpdateTimeOut: edited?.timeOut ?? row.TimeOut,
        EmployeeId: row.EmployeeId || row.employeeId || user?.employee.employeeId, // Use row's EmployeeId
        Date: row.Date,
        Reason: edited?.reason ?? row.TrackReason ?? row.Reason ?? 'Present',
        Justification:
          edited?.justification ??
          row.TrackJustification ??
          row.Justification ??
          '',
        OStatus: row.Status,
        existingAttachmentIds: row.FileInfoId || '',
      };

      // Add overnight-specific fields for all submissions
      const selectedReason = edited?.reason ?? row.TrackReason ?? row.Reason ?? 'Present';
      submissionData.IsReEntry = selectedReason === 'Overnight' && edited?.isReEntry ? 1 : 0;
      submissionData.IsOvernightRestDay = selectedReason === 'Overnight' && edited?.isOvernightRestDay ? 1 : 0;
      submissionData.OvernightTimeIn = selectedReason === 'Overnight' ? (edited?.nextDayTimeIn || '') : '';
      submissionData.OvernightTimeOut = selectedReason === 'Overnight' ? (edited?.nextDayTimeOut || '') : '';

      return submissionData;
    });

    return allSubmissionData;
  };

  // Updated handleSubmit function with optimized redirect
  const handleSubmit = async (type: 'Draft' | 'Submitted') => {
    console.log('currentApprovers', currentApprovers.length);
    if (currentApprovers.length === 0) {
      snackbar.open({ message: 'Please select an approver', variant: 'error' });
      return;
    }

    const selectedCount = Object.values(selectedRows).filter(Boolean).length;

    // Check for attachment requirements based on selected Reason details
    const selectedRowsForValidation = allAttendanceData.filter(
      row => selectedRows[row.DailyTrackId] === true
    );

    const rowsMissingRequiredAttachments = selectedRowsForValidation.filter(
      row => {
        const edited = allEditedData[row.DailyTrackId];
        const requiresAttachment = edited?.isAttachmentRequired === true;
        const attachedFiles = rowAttachments[row.DailyTrackId] || [];
        const hasFiles =
          Array.isArray(attachedFiles) && attachedFiles.length > 0;
        return requiresAttachment && !hasFiles;
      }
    );

    if (rowsMissingRequiredAttachments.length > 0) {
      if (rowsMissingRequiredAttachments.length === 1) {
        const row = rowsMissingRequiredAttachments[0];
        const edited = allEditedData[row.DailyTrackId];
        const reason = edited?.reason ?? row.TrackReason ?? row.Reason ?? '';
        snackbar.open(
          `Attachment is required for [Date: ${row.Date} | Reason: ${reason}]`,
          { variant: 'error' }
        );
      } else {
        const attachmentMessages = rowsMissingRequiredAttachments
          .map(row => {
            const edited = allEditedData[row.DailyTrackId];
            const reason =
              edited?.reason ?? row.TrackReason ?? row.Reason ?? '';
            return `[Date: ${row.Date} | Reason: ${reason}]`;
          })
          .join('\n');
        snackbar.open(`Attachment is required for:\n${attachmentMessages}`, {
          variant: 'error',
        });
      }
      return;
    }

    // Check for non-submittable rows that are selected
    const selectedRowIds = Object.keys(selectedRows).filter(
      id => selectedRows[id] === true
    );
    const nonSubmittableSelectedRows = allAttendanceData.filter(row => {
      const isSelected = selectedRows[row.DailyTrackId.toString()] === true;
      const canSubmit = canRowBeSubmitted(row);
      return isSelected && !canSubmit;
    });

    const submissionData = prepareSubmissionData();

    if (submissionData.length === 0) {
      if (nonSubmittableSelectedRows.length > 0) {
        snackbar.open(
          'No valid rows to submit. Selected rows have non-submittable statuses.',
          { variant: 'error' }
        );
      } else {
        snackbar.open(
          'Please make changes to at least one row before submitting',
          { variant: 'error' }
        );
      }
      return;
    }

    setIsSubmitting(true);

    // Show loading message
    snackbar.open(`${type === 'Draft' ? 'Saving as draft' : 'Submitting'}...`, {
      variant: 'success',
      autoHideDuration: 2000, // Show for 2 seconds
    });

    // Create base payload
    const payload: AttendanceSubmissionPayload = {
      Data: JSON.stringify(submissionData),
      SubmissionStatus: type,
      IsBehalf: isHR ? '1' : '0',
      ReferenceNo: '',
    };

    // Add BehalfEmployeeIds when submitting on behalf (for HR users)
    if (isHR && selectedEmployeeId) {
      payload.BehalfEmployeeIds = selectedEmployeeId; // Comma-separated employee IDs
    }

    // Handle file attachments
    const fileAttachments: { [rowId: string]: File[] } = {};
    submissionData.forEach(row => {
      const attachments = rowAttachments[row.DailyTrackId] || [];
      if (attachments.length > 0) {
        fileAttachments[row.DailyTrackId] = attachments.map(
          attachment => attachment.file
        );
      }
    });

    try {
      const response = await submitAttendanceData(payload, fileAttachments);

      if (response.success) {
        // Show success message
        snackbar.open(
          `Successfully ${type === 'Draft' ? 'saved as draft' : 'Submitted'} ${submissionData.length
          } row(s)`,
          { variant: 'success' }
        );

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
        <InfoValue>
          {selectedEmployeeDetails?.Email || requestorInfo.email}
        </InfoValue>
      </InfoRow>
      <InfoRow>
        <InfoLabel>Cost Center</InfoLabel>
        <InfoValue>
          {selectedEmployeeDetails?.CostCentreCode || requestorInfo.costCenter}
        </InfoValue>
      </InfoRow>
      <InfoRow>
        <InfoLabel>Division</InfoLabel>
        <InfoValue>
          {selectedEmployeeDetails?.Division || requestorInfo.division}
        </InfoValue>
      </InfoRow>
      <InfoRow>
        <InfoLabel>Employment Type Grade</InfoLabel>
        <InfoValue>
          {selectedEmployeeDetails?.Grade || requestorInfo.employmentTypeGrade}
        </InfoValue>
      </InfoRow>
      <InfoRow>
        <InfoLabel>Department</InfoLabel>
        <InfoValue>
          {selectedEmployeeDetails?.Department || requestorInfo.department}
        </InfoValue>
      </InfoRow>
      {/* <InfoRow>
        <InfoLabel>Section</InfoLabel>
        <InfoValue>{selectedEmployeeDetails?.type || requestorInfo.section}</InfoValue>
      </InfoRow> */}
    </TooltipContent>
  );

  const [selectedDepartment, setSelectedDepartment] = useState(
    () => user?.employee?.departmentCode || ''
  );
  const [selectedCostCenter, setSelectedCostCenter] = useState(
    () => user?.employee?.costCentreCode || ''
  );

  useEffect(() => {
    const fetchInitialData = async () => {
      try {
        setShowAttendanceCard(true);
        setAttendanceSummaryLoading(true);
        if (user?.employee) {
          setSelectedApprover(
            `${user.employee.employeeId} - ${user.employee.name}`
          );
          setSelectedDepartment(user.employee.departmentCode);
          setSelectedCostCenter(user.employee.costCentreCode);
          setSelectedEmployeeId(user.employee.employeeId);

          // Fix: Only set active filters once, not in a callback
          setActiveFilters({
            dateRange: [getFirstDayOfMonth(), new Date()],
            includePublicHoliday: true,
            includePresent: false,
            type: undefined,
          });

          // Fix: Only trigger refresh once for non-HR users
          if (!isHR) {
            // Use setTimeout to prevent immediate re-render
            const timer = setTimeout(() => {
              setManualRefreshTrigger(prev => prev + 1);
            }, 100);

            return () => clearTimeout(timer); // Cleanup
          }
        }
      } catch (error) {
        console.error('Error fetching initial data:', error);
      } finally {
        setShowAttendanceCard(false);
        setAttendanceSummaryLoading(false);
      }
    };
    fetchInitialData();
  }, [isHR, user?.employee]);

  // Initialize scroll state when dayStatusTabs changes or when card becomes visible
  useEffect(() => {
    if (!showAttendanceCard) return; // Don't check if card is not visible

    const checkScroll = () => {
      if (scrollContainerRef.current) {
        const { scrollLeft, scrollWidth, clientWidth } =
          scrollContainerRef.current;
        // Use a 5px threshold to account for rounding errors and sub-pixel rendering
        const canScrollLeftNow = scrollLeft > 5;
        const canScrollRightNow = scrollLeft < scrollWidth - clientWidth - 5;
        setCanScrollLeft(canScrollLeftNow);
        setCanScrollRight(canScrollRightNow);
      }
    };

    // Use requestAnimationFrame for more accurate timing
    const rafId = requestAnimationFrame(() => {
      checkScroll();
    });

    // Check after delays to ensure DOM is ready and content is rendered
    const timer1 = setTimeout(checkScroll, 50);
    const timer2 = setTimeout(checkScroll, 100);
    const timer3 = setTimeout(checkScroll, 200);
    const timer4 = setTimeout(checkScroll, 300);
    const timer5 = setTimeout(checkScroll, 500);
    const timer6 = setTimeout(checkScroll, 800);

    return () => {
      cancelAnimationFrame(rafId);
      clearTimeout(timer1);
      clearTimeout(timer2);
      clearTimeout(timer3);
      clearTimeout(timer4);
      clearTimeout(timer5);
      clearTimeout(timer6);
    };
  }, [dayStatusTabs, showAttendanceCard]);

  // Also check when the card visibility changes and use ResizeObserver
  useEffect(() => {
    if (!showAttendanceCard || !scrollContainerRef.current) return;

    const checkScroll = () => {
      if (scrollContainerRef.current) {
        const { scrollLeft, scrollWidth, clientWidth } =
          scrollContainerRef.current;
        const canScrollLeftNow = scrollLeft > 5;
        const canScrollRightNow = scrollLeft < scrollWidth - clientWidth - 5;
        setCanScrollLeft(canScrollLeftNow);
        setCanScrollRight(canScrollRightNow);
      }
    };

    // Use ResizeObserver to detect when container size changes
    const resizeObserver = new ResizeObserver(() => {
      checkScroll();
    });

    if (scrollContainerRef.current) {
      resizeObserver.observe(scrollContainerRef.current);
    }

    // Check when card becomes visible
    const timer1 = setTimeout(checkScroll, 100);
    const timer2 = setTimeout(checkScroll, 300);
    const timer3 = setTimeout(checkScroll, 500);
    const timer4 = setTimeout(checkScroll, 1000);

    return () => {
      resizeObserver.disconnect();
      clearTimeout(timer1);
      clearTimeout(timer2);
      clearTimeout(timer3);
      clearTimeout(timer4);
    };
  }, [showAttendanceCard]);

  const [currentApprovers, setCurrentApprovers] = useState<any[]>([]);

  const fetchCurrentApprovers = useCallback(async (employeeId: string) => {
    try {
      const response = await getApprovers(employeeId);
      setCurrentApprovers(response.data);
    } catch (error: any) {
      console.error('Error fetching approvers:', error);
      setCurrentApprovers([]);
      let errorMessage = 'Unexpected Error';
      if (axios.isAxiosError(error) && error.response) {
        errorMessage = error.response.data.message || errorMessage;
      }
      snackbar.open({ message: errorMessage, variant: 'error' });
    }
  }, []);

  useEffect(() => {
    fetchCurrentApprovers(user?.employee?.employeeId);
  }, [fetchCurrentApprovers, user?.employee?.employeeId]);

  const handleAttendanceClick = (type: any) => {
    let newFilters = { ...activeFilters };

    // Check if clicking the same type that's already active - if so, reset to default state
    if (activeFilters.type === type) {
      newFilters.type = undefined;
    } else {
      // Apply new filter directly without switch case
      newFilters.type = type;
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

  const [selectedEmployeeId, setSelectedEmployeeId] = useState<string | null>(
    null
  );

  const handleSubmitClick = (type: 'Draft' | 'Submitted') => {
    if (currentApprovers.length === 0) {
      snackbar.open({
        message: 'Approver not found. Please contact HR',
        variant: 'error',
      });
      return;
    }

    // Check for attachment requirements based on selected Reason details
    const selectedRowsForValidation = allAttendanceData.filter(
      row => selectedRows[row.DailyTrackId] === true
    );

    const rowsMissingRequiredAttachments = selectedRowsForValidation.filter(
      row => {
        const edited = allEditedData[row.DailyTrackId];
        const requiresAttachment = edited?.isAttachmentRequired === true;
        const attachedFiles = rowAttachments[row.DailyTrackId] || [];
        const hasFiles =
          Array.isArray(attachedFiles) && attachedFiles.length > 0;
        return requiresAttachment && !hasFiles;
      }
    );

    if (rowsMissingRequiredAttachments.length > 0) {
      if (rowsMissingRequiredAttachments.length === 1) {
        const row = rowsMissingRequiredAttachments[0];
        const edited = allEditedData[row.DailyTrackId];
        const reason = edited?.reason ?? row.TrackReason ?? row.Reason ?? '';
        snackbar.open(
          `Attachment is required for [Date: ${row.Date} | Reason: ${reason}]`,
          { variant: 'error' }
        );
      } else {
        const attachmentMessages = rowsMissingRequiredAttachments
          .map(row => {
            const edited = allEditedData[row.DailyTrackId];
            const reason =
              edited?.reason ?? row.TrackReason ?? row.Reason ?? '';
            return `[Date: ${row.Date} | Reason: ${reason}]`;
          })
          .join('\n');
        snackbar.open(`Attachment is required for:\n${attachmentMessages}`, {
          variant: 'error',
        });
      }
      return;
    }

    const nonSubmittableSelectedRows = allAttendanceData.filter(row => {
      const isSelected = selectedRows[row.DailyTrackId.toString()] === true;
      const canSubmit = canRowBeSubmitted(row);
      return isSelected && !canSubmit;
    });

    const submissionData = prepareSubmissionData();

    if (submissionData.length === 0) {
      if (nonSubmittableSelectedRows.length > 0) {
        snackbar.open(
          'No valid rows to submit. Selected rows have non-submittable statuses.',
          { variant: 'error' }
        );
      } else {
        snackbar.open(
          'Please make changes to at least one row before submitting',
          { variant: 'error' }
        );
      }
      return;
    }

    setPendingSubmitType(type);
    setConfirmDialogOpen(true);
  };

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

  const fetchSelectedEmployeeDetails = useCallback(
    async (employeeId: string) => {
      try {
        const EmployeeId = parseInt(employeeId)
          ? parseInt(employeeId)
          : userContext.user?.employee?.employeeId;
        const response = await getEmployeeById(EmployeeId);
        setSelectedEmployeeDetails(response);
      } catch (error) {
        console.error('Error fetching selected employee details:', error);
      }
    },
    [userContext.user?.employee?.employeeId]
  );

  useEffect(() => {
    if (userContext.user?.employee?.employeeId) {
      fetchSelectedEmployeeDetails(userContext.user?.employee?.employeeId);
    }
  }, [userContext.user?.employee?.employeeId, fetchSelectedEmployeeDetails]);

  const handleApproverSelect = async (
    formattedValue: string,
    additionalDetails?: { department: string; costCentreCode: string; displayValue?: string }
  ) => {
    if (additionalDetails?.displayValue) {
      setSelectedApprover(additionalDetails.displayValue);
    } else {
      setSelectedApprover(formattedValue);
    }

    // Handle comma-separated employee IDs (multi-select)
    // formattedValue can be either "123" or "123,456,789"
    const employeeIds = formattedValue.trim();

    if (employeeIds && employeeIds.length > 0) {
      // Store all employee IDs (comma-separated)
      setSelectedEmployeeId(employeeIds);

      // For fetching approvers and details, use only the first employee ID
      const firstEmployeeId = employeeIds.split(',')[0]?.trim() || '';

      if (firstEmployeeId) {
        await fetchCurrentApprovers(firstEmployeeId);
        await fetchSelectedEmployeeDetails(firstEmployeeId);

        // Count how many employees were selected
        const employeeCount = employeeIds.split(',').length;
        const message = employeeCount > 1
          ? `${employeeCount} employees selected successfully. Click Generate to load data.`
          : 'Employee selected successfully. Click Generate to load data.';

        snackbar.open(message, {
          variant: 'success',
        });
      }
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

      setRowAttachments(prev => {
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
          setSelectedRowId(null); // Clear selection on close
          setSelectedRow(null);
        }}
        maxWidth="md"
        fullWidth
      >
        <DialogTitle>
          <Box
            display="flex"
            alignItems="center"
            justifyContent="space-between"
          >
            <Typography
              sx={{
                fontSize: '1.1rem',
                color: '#002e48',
                fontWeight: 600,
              }}
            >
              {selectedRowId && selectedRow?.Status ? (
                <>
                  Attachments for Row :{' '}
                  <span
                    style={{
                      color:
                        selectedRow.Status === 'Absent' ? 'red' : '#0083C2',
                    }}
                  >
                    {selectedRow.Status}
                  </span>
                </>
              ) : (
                'Attachments'
              )}
            </Typography>
            <IconButton
              label=""
              icon={<FontAwesomeIcon color="red" size="lg" icon={faClose} />}
              onClick={() => {
                setAttachmentDialog(false);
                setSelectedRowId(null);
                setSelectedRow(null);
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

              {/* Debug Info */}
              <Box sx={{ mb: 2, p: 1, bgcolor: '#f5f5f5', fontSize: '12px' }}>
                <div>
                  Selected Row:{' '}
                  <span style={{ fontWeight: 600 }}>{selectedRow.Status}</span>
                </div>
                <div>
                  Total Attachments:{' '}
                  {selectedRowId
                    ? rowAttachments[selectedRowId]?.length || 0
                    : 0}
                </div>
                <div>
                  All Row Attachments:{' '}
                  {JSON.stringify(Object.keys(rowAttachments))}
                </div>
              </Box>

              {/* Attachments List */}

              {/* Attachments List */}
              {(() => {
                const attachments = selectedRowId
                  ? rowAttachments[selectedRowId]
                  : undefined;
                return attachments && attachments.length > 0 ? (
                  <Box>
                    <Typography
                      variant="subtitle1"
                      sx={{ mb: 2, fontWeight: 600 }}
                    >
                      Uploaded Files ({attachments.length})
                    </Typography>
                    {attachments.map((attachment, index) => (
                      <Card
                        key={index}
                        sx={{
                          mb: 1,
                          p: 2,
                          display: 'flex',
                          alignItems: 'center',
                          justifyContent: 'space-between',
                          border: '1px solid #e0e0e0',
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
                          onClick={() =>
                            selectedRowId &&
                            removeAttachment(selectedRowId, index)
                          }
                          size="small"
                          color="error"
                        >
                          <FontAwesomeIcon icon={faMinus} />
                        </MyIconButton>
                      </Card>
                    ))}
                  </Box>
                ) : (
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
                      No files uploaded yet. Click Select Files to add
                      attachments.
                    </Typography>
                  </Box>
                );
              })()}
            </>
          )}
        </DialogContent>

        <DialogActions>
          <Button
            onClick={() => {
              setAttachmentDialog(false);
              setSelectedRowId(null); // Clear selection on close
              setSelectedRow(null);
            }}
            variant="outlined"
          >
            Close
          </Button>
          {selectedRowId && (
            <Button
              onClick={() => {
                setAttachmentDialog(false);
                const attachmentCount = selectedRowId
                  ? rowAttachments[selectedRowId]?.length || 0
                  : 0;
                snackbar.open(
                  `${attachmentCount} file(s) attached to row ${selectedRowId}`,
                  { variant: 'success' }
                );
                setSelectedRowId(null); // Clear selection after save
                setSelectedRow(null);
              }}
              variant="contained"
              color="primary"
            >
              Save Attachments (
              {selectedRowId ? rowAttachments[selectedRowId]?.length || 0 : 0})
            </Button>
          )}
        </DialogActions>
      </Dialog>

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
          spacing={1}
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
          {/* <Grid item xs={12}>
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
            </Box>
          </Grid> */}

          <Grid item xs={12} sm={4} md={3}>
            <Box sx={{ display: 'flex', alignItems: 'center', mt: '10px' }}>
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
                  onClick={handleOpenApproverModal}
                  onChange={e => setSelectedApprover(e.target.value)}
                  placeholder="Enter Employee ID or name"
                  size="small"
                  InputProps={{
                    readOnly: true,
                    endAdornment: (
                      <InputAdornment position="end">
                        <Button
                          variant="contained"
                          size="small"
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
                          <FontAwesomeIcon
                            icon={faMagnifyingGlass}
                            style={{ fontSize: '12px' }}
                          />
                        </Button>
                      </InputAdornment>
                    ),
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
                    // lineHeight: 1.2,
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
          </Grid>

          {/* Date Range Picker */}
          <Grid item xs={12} sm={8} md={3}>
            <Box sx={{ display: 'flex', alignItems: 'center', gap: 1 }}>
              <DateRangePicker
                disableConfirm={true}
                label=""
                value={formData.selectedDateFromTo}
                onChange={newValue => {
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
              />
              <Button
                variant="contained"
                size="small"
                sx={{
                  width: 32,
                  height: 32,
                  marginTop: '10px',
                  minWidth: 32,
                  borderRadius: '50%',
                  p: 0,
                  backgroundColor: '#0083C2',
                  '&:hover': {
                    backgroundColor: '#006B9F',
                  },
                }}
                onClick={handleDateRangeSearch}
              >
                <FontAwesomeIcon
                  icon={faMagnifyingGlass}
                  style={{ fontSize: '12px' }}
                />
              </Button>
              {/* <Button
                color="primary"
                variant="contained"
                onClick={handleDateRangeSearch}
                size="small"
                sx={{
                  height: '40px',
                  minWidth: '120px',
                  whiteSpace: 'nowrap',
                  mt: '10px'
                }}
              >
                Search
              </Button> */}
            </Box>
          </Grid>

          {/* Checkboxes - Fixed to be in the same line */}
          <Grid item xs={12} sm={7} md={7} lg={4}>
            <Box
              sx={{
                display: 'flex',
                flexDirection: 'row', // Changed from 'column' to 'row'
                alignItems: 'center', // Center align the checkboxes
                gap: 1, // Add some spacing between checkboxes
                flexWrap: 'wrap', // Allow wrapping on very small screens
                mt: '10px',
              }}
            >
              <FormControlLabel
                control={
                  <Checkbox
                    checked={includePublicHoliday}
                    onChange={e => {
                      const isChecked = e.target.checked;
                      setIncludePublicHoliday(isChecked);
                      setActiveFilters(prev => ({
                        ...prev,
                        includePublicHoliday: isChecked,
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
              {/* <FormControlLabel
                control={
                  <Checkbox
                    checked={includePresent}
                    onChange={e => {
                      const isChecked = e.target.checked;
                      setIncludePresent(isChecked);
                      setActiveFilters(prev => ({
                        ...prev,
                        includePresent: isChecked,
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
              /> */}
            </Box>
          </Grid>

          {/* Actions */}
          <Grid item xs={12} sm={5} md={5} lg={2}>
            <Box
              sx={{
                display: 'flex',
                justifyContent: 'flex-end',
                alignItems: 'center',
                gap: 0.5,
                minHeight: '40px',
              }}
            >
              <Tooltip title="Download PDF">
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
              </Tooltip>

              <Button
                color="primary"
                variant="outlined"
                onClick={() => handleSubmitClick('Draft')}
                disabled={isSubmitting}
                size="small"
                sx={{ minWidth: { xs: '100px', md: '120px' }, height: '36px' }}
              >
                {isSubmitting ? (
                  <CircularProgress size={16} sx={{ mr: 1 }} />
                ) : null}
                Save as Draft
              </Button>

              <Button
                color="success"
                variant="contained"
                onClick={() => handleSubmitClick('Submitted')}
                disabled={isSubmitting}
                size="small"
                sx={{ minWidth: { xs: '100px', md: '120px' }, height: '36px' }}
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

      {/* Loading Indicator */}
      {loading && (
        <Box
          sx={{
            display: 'flex',
            justifyContent: 'center',
            alignItems: 'center',
            mt: 4,
            mb: 4,
            flexDirection: 'column',
            height: '180px',
          }}
        >
          <CircularProgress
            size={60}
            thickness={4}
            sx={{ color: 'rgb(0, 131, 194)' }}
          />
          <Typography variant="body1" sx={{ mt: 2, color: 'rgb(0, 131, 194)' }}>
            Loading attendance data
          </Typography>
        </Box>
      )}

      {/* Attendance Summary Card */}
      {!loading && showAttendanceCard && (
        <Card
          sx={{ mt: 2, mb: 2, borderRadius: '0px !important', padding: '12px' }}
          className="attendance-summary-card"
        >
          {/* Header with collapse icon at right */}
          <Box
            sx={{
              display: 'flex',
              justifyContent: 'space-between',
              alignItems: 'center',
              mb: 2,
              borderBottom: '1px solid #f0f0f0',
              pb: 1,
            }}
          >
            <Typography
              sx={{
                fontWeight: '700',
                fontSize: '0.875rem',
                color: '#0083C2',
              }}
            >
              Attendance Summary{' '}
              {formData.selectedDateFromTo[1] && (
                <span style={{ fontWeight: 'normal', fontSize: '0.8rem' }}>
                  (
                  {getDateRangeString(
                    formData.selectedDateFromTo[0],
                    formData.selectedDateFromTo[1]
                  )}
                  )
                </span>
              )}
            </Typography>
            <IconButton
              label=""
              onClick={handleCollapseToggle}
              icon={
                <FontAwesomeIcon
                  icon={attendanceCollapsed ? faPlus : faMinus}
                  style={{ color: 'rgb(0, 131, 194)' }}
                />
              }
            />
          </Box>

          {/* Attendance Data - Collapsible with Loading */}
          {!attendanceCollapsed && (
            <>
              {attendanceSummaryLoading ? (
                <Box
                  sx={{
                    display: 'flex',
                    justifyContent: 'center',
                    alignItems: 'center',
                    height: '120px',
                    flexDirection: 'column',
                  }}
                >
                  <CircularProgress
                    size={30}
                    sx={{ color: 'rgb(0, 131, 194)' }}
                  />
                  <Typography
                    variant="body2"
                    sx={{ mt: 1, color: 'rgb(0, 131, 194)' }}
                  >
                    Loading summary...
                  </Typography>
                </Box>
              ) : (
                <>
                  <Box
                    sx={{
                      position: 'relative',
                      display: 'flex',
                      alignItems: 'center',
                      mb: 2,
                      pt: 0.5, // Add top padding to accommodate hover animation
                      overflow: 'visible', // Allow boxes to move up without being clipped
                    }}
                  >
                    {/* Left Arrow */}
                    <TestIcon
                      onClick={() => {
                        if (scrollContainerRef.current) {
                          const container = scrollContainerRef.current;
                          const { scrollLeft } = container;
                          // Scroll by 80% of visible width, but don't exceed current scroll position
                          const scrollAmount = Math.min(
                            container.clientWidth * 0.8,
                            scrollLeft
                          );

                          container.scrollBy({
                            left: -scrollAmount,
                            behavior: 'smooth',
                          });

                          // Update state immediately
                          const updateScrollState = () => {
                            if (scrollContainerRef.current) {
                              const { scrollLeft: newScrollLeft, scrollWidth: newScrollWidth, clientWidth: newClientWidth } = scrollContainerRef.current;
                              const canScrollLeftNow = newScrollLeft > 5;
                              const canScrollRightNow = newScrollLeft < newScrollWidth - newClientWidth - 5;
                              setCanScrollLeft(canScrollLeftNow);
                              setCanScrollRight(canScrollRightNow);
                            }
                          };

                          // Check during scroll animation
                          const checkInterval = setInterval(() => {
                            if (scrollContainerRef.current) {
                              updateScrollState();
                            }
                          }, 50);

                          // Final check after animation completes
                          setTimeout(() => {
                            clearInterval(checkInterval);
                            updateScrollState();
                          }, 500);
                        }
                      }}
                      disabled={!canScrollLeft}
                      sx={{
                        position: 'absolute',
                        left: -10,
                        zIndex: 2,
                        backgroundColor: 'white',
                        boxShadow: '0 2px 8px rgba(0,0,0,0.15)',
                        '&:hover': {
                          backgroundColor: '#f5f5f5',
                        },
                        '&.Mui-disabled': {
                          opacity: 0.3,
                        },
                        width: { xs: 32, sm: 36, md: 40 },
                        height: { xs: 32, sm: 36, md: 40 },
                      }}
                    >
                      <ChevronLeftIcon sx={{ fontSize: { xs: 20, sm: 24, md: 28 } }} />
                    </TestIcon>

                    {/* Scrollable Container */}
                    <Box
                      ref={scrollContainerRef}
                      onScroll={() => {
                        if (scrollContainerRef.current) {
                          const { scrollLeft, scrollWidth, clientWidth } =
                            scrollContainerRef.current;
                          // Use a 5px threshold to account for rounding errors and sub-pixel rendering
                          const canScrollLeftNow = scrollLeft > 5;
                          const canScrollRightNow = scrollLeft < scrollWidth - clientWidth - 5;
                          setCanScrollLeft(canScrollLeftNow);
                          setCanScrollRight(canScrollRightNow);
                        }
                      }}
                      sx={{
                        display: 'flex',
                        flexWrap: 'nowrap',
                        gap: {
                          xs: 0.75,
                          sm: 1,
                          md: 1.25,
                          lg: 1.5,
                        },
                        alignItems: 'center',
                        justifyContent: 'flex-start',
                        overflowX: 'auto',
                        overflowY: 'visible', // Allow boxes to move up on hover
                        scrollBehavior: 'smooth',
                        scrollbarWidth: 'none', // Firefox - hide scrollbar
                        msOverflowStyle: 'none', // IE and Edge - hide scrollbar
                        '&::-webkit-scrollbar': {
                          display: 'none', // Chrome, Safari, Opera - hide scrollbar
                        },
                        width: '100%',
                        px: { xs: 4, sm: 5, md: 6 },
                        py: 0.5, // Add vertical padding to accommodate hover animation
                      }}
                    >
                      {dayStatusTabs.map((tab: any, index: number) => {
                        const colors = getStatusBoxColor(tab.value);

                        return (
                          <Tooltip
                            title={tab.label}
                            arrow
                            placement="top"
                          >
                            <Box
                              key={index}
                              sx={{
                                display: 'flex',
                                alignItems: 'center',
                                gap: {
                                  xs: 0.5,
                                  sm: 0.75,
                                  md: 1,
                                },
                                cursor: 'pointer',
                                transition: 'all 0.3s ease',
                                padding: {
                                  xs: '6px 8px',
                                  sm: '8px 10px',
                                  md: '10px 12px',
                                  lg: '10px 14px',
                                },
                                borderRadius: '8px',
                                backgroundColor:
                                  activeFilters.type === tab.value
                                    ? '#f5f5f5'
                                    : 'transparent',
                                transform:
                                  activeFilters.type === tab.value
                                    ? 'translateY(-2px)'
                                    : 'none',
                                boxShadow:
                                  activeFilters.type === tab.value
                                    ? '0 4px 12px rgba(0,0,0,0.15)'
                                    : 'none',
                                border:
                                  activeFilters.type === tab.value
                                    ? '2px solid #0083C2'
                                    : '1px solid #e0e0e0',
                                '&:hover': {
                                  backgroundColor: '#f5f5f5',
                                  transform: 'translateY(-2px)',
                                  boxShadow: '0 4px 12px rgba(0,0,0,0.15)',
                                  borderColor: '#0083C2',
                                },
                                height: {
                                  xs: '42px',
                                  sm: '44px',
                                  md: '46px',
                                  lg: '48px',
                                },
                                flex: '0 0 auto',
                                minWidth: {
                                  xs: 'fit-content',
                                  sm: 'fit-content',
                                  md: 'fit-content',
                                },
                                maxWidth: {
                                  xs: '120px',
                                  sm: '140px',
                                  md: '160px',
                                  lg: '180px',
                                },
                              }}
                              onClick={() => handleAttendanceClick(tab.value)}
                            >
                              <Typography
                                variant="body2"
                                sx={{
                                  color: '#002E48',
                                  fontSize: {
                                    xs: '0.65rem',
                                    sm: '0.7rem',
                                    md: '0.75rem',
                                    lg: '0.8rem',
                                  },
                                  whiteSpace: 'nowrap',
                                  overflow: 'hidden',
                                  textOverflow: 'ellipsis',
                                  fontWeight: 500,
                                  flexShrink: 0,
                                  maxWidth: '100%',
                                }}
                              >
                                {tab.label}
                              </Typography>
                              <Box
                                sx={{
                                  bgcolor:
                                    activeFilters.type === tab.label
                                      ? colors.active
                                      : colors.default,
                                  minWidth: {
                                    xs: '45px',
                                    sm: '50px',
                                    md: '55px',
                                    lg: '60px',
                                  },
                                  height: {
                                    xs: 26,
                                    sm: 28,
                                    md: 30,
                                    lg: 32,
                                  },
                                  display: 'flex',
                                  alignItems: 'center',
                                  justifyContent: 'center',
                                  border:
                                    activeFilters.type === tab.label
                                      ? `2px solid ${colors.border}`
                                      : 'none',
                                  transition: 'all 0.2s ease',
                                  borderRadius: '4px',
                                  flexShrink: 0,
                                  px: {
                                    xs: 0.5,
                                    sm: 0.75,
                                    md: 1,
                                  },
                                }}
                              >
                                <Typography
                                  variant="body1"
                                  fontWeight="bold"
                                  sx={{
                                    fontSize: {
                                      xs: '0.8rem',
                                      sm: '0.875rem',
                                      md: '0.9rem',
                                      lg: '1rem',
                                    },
                                  }}
                                >
                                  {(() => {
                                    // Get the count based on the tab label
                                    const getCount = (label: string) => {
                                      switch (label) {
                                        case 'Present':
                                          return attendanceCounts.Present;
                                        case 'Absent':
                                          return attendanceCounts.Absent;
                                        case 'Leave':
                                          return attendanceCounts.Leave;
                                        case 'Travel':
                                          return attendanceCounts.Travel;
                                        case 'Late Comer':
                                          return attendanceCounts.LateComer;
                                        case 'Early Leaver':
                                          return attendanceCounts.EarlyLeaver;
                                        case 'Single Swipe':
                                          return attendanceCounts.SingleSwipe;
                                        case 'Off Day':
                                          return attendanceCounts.OffDay;
                                        case 'Rest Day':
                                          return attendanceCounts.RestDay;
                                        case 'Public Holiday':
                                          return attendanceCounts.PublicHoliday;
                                        case 'Insufficient Working Hours':
                                          return attendanceCounts.InsufficientHours;
                                        default:
                                          return 0;
                                      }
                                    };

                                    return getCount(tab.label);
                                  })()}
                                </Typography>
                              </Box>
                            </Box>
                          </Tooltip>
                        );
                      })}
                    </Box>

                    {/* Right Arrow */}
                    <TestIcon
                      onClick={() => {
                        if (scrollContainerRef.current) {
                          const container = scrollContainerRef.current;
                          const { scrollLeft, scrollWidth, clientWidth } = container;
                          // Calculate how much we can scroll
                          const maxScroll = scrollWidth - clientWidth;
                          const remainingScroll = maxScroll - scrollLeft;
                          // Scroll by 80% of visible width, but don't exceed remaining scroll
                          const scrollAmount = Math.min(
                            container.clientWidth * 0.8,
                            remainingScroll
                          );

                          container.scrollBy({
                            left: scrollAmount,
                            behavior: 'smooth',
                          });

                          // Update state immediately
                          const updateScrollState = () => {
                            if (scrollContainerRef.current) {
                              const { scrollLeft: newScrollLeft, scrollWidth: newScrollWidth, clientWidth: newClientWidth } = scrollContainerRef.current;
                              const canScrollLeftNow = newScrollLeft > 5;
                              const canScrollRightNow = newScrollLeft < newScrollWidth - newClientWidth - 5;
                              setCanScrollLeft(canScrollLeftNow);
                              setCanScrollRight(canScrollRightNow);
                            }
                          };

                          // Check during scroll animation
                          const checkInterval = setInterval(() => {
                            if (scrollContainerRef.current) {
                              updateScrollState();
                            }
                          }, 50);

                          // Final check after animation completes
                          setTimeout(() => {
                            clearInterval(checkInterval);
                            updateScrollState();
                          }, 500);
                        }
                      }}
                      disabled={!canScrollRight}
                      sx={{
                        position: 'absolute',
                        right: -10,
                        zIndex: 2,
                        backgroundColor: 'white',
                        boxShadow: '0 2px 8px rgba(0,0,0,0.15)',
                        '&:hover': {
                          backgroundColor: '#f5f5f5',
                        },
                        '&.Mui-disabled': {
                          opacity: 0.3,
                        },
                        width: { xs: 32, sm: 36, md: 40 },
                        height: { xs: 32, sm: 36, md: 40 },
                      }}
                    >
                      <ChevronRightIcon sx={{ fontSize: { xs: 20, sm: 24, md: 28 } }} />
                    </TestIcon>
                  </Box>
                </>
              )}
            </>
          )}
        </Card>
      )}
      <Box>
        <Table1
          getActions={getActions}
          shouldRefresh={shouldRefreshTable}
          manualRefreshTrigger={manualRefreshTrigger}
          selectedEmployeeId={selectedEmployeeId}
          isHR={isHR}
          dateRange={activeFilters.dateRange}
          includePublicHoliday={activeFilters.includePublicHoliday}
          type={activeFilters.type}
          includePresent={activeFilters.includePresent} // Add this prop
          // onDataLoaded={count => {
          //   console.log(`Loaded ${count} attendance records`);
          // }}
          onEditedDataChange={handleEditedDataChange}
          onCountsLoaded={counts => {
            setAttendanceCounts(counts);
            setAttendanceSummaryLoading(false);
          }}
        />

        <Dialog
          open={confirmDialogOpen}
          onClose={() => setConfirmDialogOpen(false)}
        >
          <DialogTitle>Confirm Submission</DialogTitle>
          <DialogContent>
            <Typography>
              Are you sure you want to{' '}
              {pendingSubmitType === 'Draft' ? 'save as draft' : 'submit'}?
            </Typography>
          </DialogContent>
          <DialogActions>
            <Button
              onClick={() => setConfirmDialogOpen(false)}
              color="error"
              variant="outlined"
            >
              No
            </Button>
            <Button
              onClick={() => {
                setConfirmDialogOpen(false);
                if (pendingSubmitType) handleSubmit(pendingSubmitType);
              }}
              color="success"
              variant="contained"
            >
              Yes
            </Button>
          </DialogActions>
        </Dialog>

        <WorkflowModal
          open={workflowOpen}
          onClose={() => setWorkflowOpen(false)}
          workflowData={workflowData}
          loading={workflowLoading}
        />
      </Box>
    </Box>
  );
}
