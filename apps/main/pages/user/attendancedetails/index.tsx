import React, { useState, useRef, useEffect } from 'react';
import {
  Box,
  MenuItem,
  Select,
  Table,
  TableBody,
  TableCell,
  TableContainer,
  TableHead,
  TableRow,
  TextField,
  Typography,
  Tooltip,
  useMediaQuery,
  useTheme,
  CircularProgress,
  Pagination,
  FormControl,
  InputLabel,
} from '@mui/material';
import {
  IndicatorStatusType,
  StatusIndicator,
} from '@mmhe/client/components/Indicator/index';
import { Popover, FormControlLabel, IconButton } from '@mui/material';
import SettingsIcon from '@mui/icons-material/Settings';

import { Button } from '@mui/material';
import { IconButton as CustomIconButton } from '@mui/material';
import { getAllItems } from '@api/user/update'; // Adjust path as needed

import {
  submitAttendanceData,
  AttendanceSubmissionPayload,
} from '@api/user/update';
import { faUnderline } from '@fortawesome/free-solid-svg-icons';
import { Checkbox } from '@mui/material';
import { getDayStatusDetails, DayStatusResponse } from '@api/user/update';
import { getDayStatusData, getReasonsData } from '@api/admin/attendenceReport';
import { ResponseCookies } from 'next/dist/compiled/@edge-runtime/cookies';

interface CheckboxState {
  [rowId: string]: boolean;
}

interface ColumnVisibility {
  sno: boolean;
  dateDay: boolean;
  timeInOut: boolean;
  updateAttendance: boolean;
}

// Define an interface for the edited data
interface EditedRowData {
  timeIn?: string;
  timeOut?: string;
  reason?: string;
  justification?: string | null;
  isAttachmentRequired?: boolean;
  isReEntry?: boolean;
  isOvernightRestDay?: boolean;
  nextDayTimeIn?: string;
  nextDayTimeOut?: string;
  IncompleteStatusReason?: string;
}

// Define an interface for the edited data object
interface EditedDataState {
  [key: number]: EditedRowData;
}

// Define the action item type
export type ActionItem = {
  icon: React.ReactNode;
  label: string;
  color?: string;
  disabled?: boolean;
  onClick?: () => void;
};

// Define the API response interface
interface AttendanceRecord {
  DailyTrackId: number;
  Date: string;
  Day: string;
  Shift: string;
  Group: string;
  TimeIn: string;
  TimeOut: string;
  Status: string;
  ScheduleTimeIn: string;
  ScheduleTimeOut: string;
  Reason: string; // Add this
  Justification: string; // Add this
  Attachment: string; // Add this
  TAStatus?: string;
  TrackReason?: string;
  TrackJustification?: string;
  DeductionStatus?: any;
  IncompleteStatusReason?: string;
  LeaveTrack?: Array<{
    LeaveTrackId: number;
    DailyTrackId: number;
    LeaveId: number;
    ApprovalStatus: string;
    Status: number;
    ReferenceNo: string;
    LeaveTypeId: number;
    LeaveTypeName: string;
    Date: string;
    EmployeeId: number;
    StartCategory?: number;
    EndCategory?: number;
    StartCategoryLabel?: string;
    EndCategoryLabel?: string;
  }>;
  TravelTrack?: Array<{
    // Add similar fields for travel track if needed
    TravelTypeName: string;
    ReferenceNo: string;
    ApprovalStatus: string;
  }>;
}

// Define the props interface for AttendanceTable
interface AttendanceTableProps {
  getActions: (row: any, isAttachmentEnabled?: boolean) => ActionItem[];
  maxHeight?: string | number;
  shouldRefresh?: boolean;
  manualRefreshTrigger?: number;
  onDataLoaded?: (count: number) => void;
  onEditedDataChange?: (
    editedData: EditedDataState,
    attendanceData: AttendanceRecord[],
    selectedRows: CheckboxState
  ) => void;
  selectedEmployeeId?: string | null;
  isHR?: boolean;
  onCountsLoaded?: (counts: any) => void;
  dateRange?: [Date, Date | null] | null;
  includePublicHoliday?: boolean;
  includePresent?: boolean;
  type?: string;
}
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
    case 'Deducted':
      return 'INACTIVE';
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

const AttendanceTable: React.FC<AttendanceTableProps> = ({
  getActions,
  maxHeight = '500px',
  dateRange,
  includePublicHoliday = false,
  type,
  includePresent = true,
  shouldRefresh = false,
  manualRefreshTrigger = 0,
  onDataLoaded,
  onEditedDataChange,
  selectedEmployeeId,
  isHR = false,
  onCountsLoaded,
}) => {
  const theme = useTheme();
  const isMobile = useMediaQuery(theme.breakpoints.down('sm'));
  const isTablet = useMediaQuery(theme.breakpoints.between('sm', 'md'));

  // handle checkboxes for Table
  const [selectedRows, setSelectedRows] = useState<CheckboxState>({});
  const [selectAll, setSelectAll] = useState(false);

  const handleRowCheckboxChange = (rowId: string, checked: boolean) => {
    setSelectedRows(prev => {
      const newState = { ...prev };
      if (checked) {
        newState[rowId] = true;
      } else {
        // Remove the key entirely when unchecked
        delete newState[rowId];
      }

      // Update selectAll state based on current page after this change
      const currentPageRowIds = attendanceData.map(row =>
        row.DailyTrackId.toString()
      );
      const allCurrentPageSelected =
        currentPageRowIds.length > 0 &&
        currentPageRowIds.every(id => newState[id] === true);
      setSelectAll(allCurrentPageSelected);

      return newState;
    });
  };

  // Add this function to handle select all checkbox
  const handleSelectAllChange = (checked: boolean) => {
    const currentPageRowIds = attendanceData.map(row =>
      row.DailyTrackId.toString()
    );

    setSelectedRows(prev => {
      const newState = { ...prev };
      currentPageRowIds.forEach(id => {
        if (checked) {
          newState[id] = true;
        } else {
          // Only remove from state if unchecking
          delete newState[id];
        }
      });
      return newState;
    });

    setSelectAll(checked);
  };

  const [columnVisibility, setColumnVisibility] = useState<ColumnVisibility>({
    sno: true,
    dateDay: true,
    timeInOut: true,
    updateAttendance: true,
  });

  const [settingsAnchorEl, setSettingsAnchorEl] =
    useState<HTMLButtonElement | null>(null);

  // Add these handler functions
  const handleSettingsClick = (event: React.MouseEvent<HTMLButtonElement>) => {
    setSettingsAnchorEl(event.currentTarget);
  };

  const handleSettingsClose = () => {
    setSettingsAnchorEl(null);
  };

  const handleColumnVisibilityChange = (column: keyof ColumnVisibility) => {
    setColumnVisibility(prev => ({
      ...prev,
      [column]: !prev[column],
    }));
  };

  const isSettingsOpen = Boolean(settingsAnchorEl);

  // State for attendance data
  const [attendanceData, setAttendanceData] = useState<AttendanceRecord[]>([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [totalCount, setTotalCount] = useState(0);

  // State for tracking edited values
  const [editedData, setEditedData] = useState<EditedDataState>({});

  // State to track which row is being hovered
  const [hoveredRow, setHoveredRow] = useState<number | null>(null);

  // Pagination state
  const [page, setPage] = useState(1);
  const [pageSize, setPageSize] = useState(10);

  // Available page size options
  const pageSizeOptions = [10, 25, 50, 100];

  const fetchAttendanceData = async () => {
    try {
      setLoading(true);
      setError(null);
      if (isHR && !selectedEmployeeId) {
        setAttendanceData([]);
        setTotalCount(0);
        setLoading(false);
        return;
      }

      const employeeIdToUse = isHR ? selectedEmployeeId : undefined;

      const response = await getAllItems(
        page,
        pageSize,
        employeeIdToUse || undefined,
        isHR,
        dateRange,
        includePublicHoliday,
        includePresent,
        type // Make sure this is being passed
      );

      setAttendanceData(response.data);
      setTotalCount(response.totalCount);

      if (onDataLoaded) {
        onDataLoaded(response.data.length);
      }

      if (onCountsLoaded && response.counts) {
        onCountsLoaded(response.counts);
      }
    } catch (err) {
      console.error('Error fetching attendance data:', err);
      setError('No Data Found');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    if (attendanceData.length > 0) {
      const currentPageRowIds = attendanceData.map(row =>
        row.DailyTrackId.toString()
      );
      // Check if ALL rows on current page are selected
      const allCurrentPageSelected =
        currentPageRowIds.length > 0 &&
        currentPageRowIds.every(id => selectedRows[id] === true);
      setSelectAll(allCurrentPageSelected);
    } else {
      setSelectAll(false);
    }
  }, [attendanceData, selectedRows]);

  // Update useEffect to include includePresent dependency
  useEffect(() => {
    if (manualRefreshTrigger > 0 || (!isHR && selectedEmployeeId)) {
      fetchAttendanceData();
    }
  }, [
    page,
    pageSize,
    selectedEmployeeId,
    manualRefreshTrigger,
    isHR,
    dateRange,
    includePublicHoliday,
    type,
  ]);

  // Call onEditedDataChange when editedData changes
  // Replace the existing useEffect that calls onEditedDataChange
  useEffect(() => {
    if (onEditedDataChange) {
      // Create a more persistent way to track edited data
      const editedDataWithIds: Record<string, any> = {};

      Object.entries(editedData).forEach(([index, edited]) => {
        const rowIndex = parseInt(index);
        const row = attendanceData[rowIndex]; // Store the row in a variable
        if (row) {
          // Check the variable instead
          editedDataWithIds[row.DailyTrackId] = edited; // Now TypeScript knows row is defined
        }
      });

      onEditedDataChange(editedData, attendanceData, selectedRows);
    }
  }, [editedData, attendanceData, selectedRows]);

  const STORAGE_KEY = 'attendance_table_autosave';
  const EXPIRY_DAYS = 30; // Data will persist for 30 days

  // Function to generate a unique key for each row
  const generateRowKey = (row: AttendanceRecord) => {
    return `attendance_${row.DailyTrackId}_${row.Date}_${selectedEmployeeId || 'default'
      }`;
  };

  // Function to check if data has expired
  const isDataExpired = (
    timestamp: string,
    expiryDays: number = EXPIRY_DAYS
  ): boolean => {
    const now = new Date().getTime();
    const dataTime = new Date(timestamp).getTime();
    const diffInDays = (now - dataTime) / (1000 * 60 * 60 * 24);
    return diffInDays > expiryDays;
  };

  // Function to clean expired data
  const cleanExpiredData = () => {
    try {
      const keys = Object.keys(localStorage);
      keys.forEach(key => {
        if (key.startsWith('attendance_')) {
          const stored = localStorage.getItem(key);
          if (stored) {
            try {
              const data = JSON.parse(stored);
              if (
                data.timestamp &&
                Date.now() - data.timestamp > data.expiresIn
              ) {
                localStorage.removeItem(key);
              }
            } catch (e) {
              localStorage.removeItem(key);
            }
          }
        }
      });
    } catch (error) {
      console.warn('Failed to clean expired data:', error);
    }
  };

  // Function to save row data to localStorage with expiration
  const saveRowToStorage = (rowKey: string, data: EditedRowData) => {
    try {
      const storageData = {
        ...data,
        timestamp: Date.now(),
        expiresIn: 24 * 60 * 60 * 1000, // 24 hours
      };
      localStorage.setItem(rowKey, JSON.stringify(storageData));
    } catch (error) {
      console.warn('Failed to save to localStorage:', error);
    }
  };

  // Function to load row data from localStorage (with expiry check)
  const loadRowFromStorage = (rowKey: string): EditedRowData | null => {
    try {
      const stored = localStorage.getItem(rowKey);
      if (!stored) return null;

      const data = JSON.parse(stored);

      // Check if data has expired
      if (data.timestamp && Date.now() - data.timestamp > data.expiresIn) {
        localStorage.removeItem(rowKey);
        return null;
      }

      return {
        timeIn: data.timeIn,
        timeOut: data.timeOut,
        reason: data.reason,
        justification: data.justification,
        isReEntry: data.isReEntry,
        isOvernightRestDay: data.isOvernightRestDay,
        nextDayTimeIn: data.nextDayTimeIn,
        nextDayTimeOut: data.nextDayTimeOut,
      };
    } catch (error) {
      console.warn('Failed to load from localStorage:', error);
      return null;
    }
  };

  const getFormattedStatus = (row: AttendanceRecord): string => {
    // Check if LeaveTrack has data
    if (row.LeaveTrack && row.LeaveTrack.length > 0) {
      // Map over all leave records and join them with a separator (e.g., comma or line break)
      return row.LeaveTrack.map(
        leaveData =>
          `${leaveData?.LeaveTypeName} Leave - ${leaveData?.ReferenceNo} (${leaveData?.ApprovalStatus})`
      ).join(', '); // Use '\n' for new lines if displaying in a multi-line cell
    }

    // Check if TravelTrack has data (assuming similar structure)
    if (row.TravelTrack && row.TravelTrack.length > 0) {
      return row.TravelTrack.map(
        travelData =>
          `${travelData?.TravelTypeName} Travel - ${travelData?.ReferenceNo} (${travelData?.ApprovalStatus})`
      ).join(', ');
    }

    // If no leave or travel data, return original status
    return row.Status;
  };

  // Transform specific backend-combined status strings for display only
  const transformStatusForDisplay = (text: string): string => {
    if (!text) return text;
    const normalized = text.trim().toLowerCase();

    // Only transform specific cases, but preserve cancelled/rejected/draft statuses
    if (normalized === 'medical leave - el2509-000039 (cancelled)') {
      // Don't transform cancelled statuses - show them as is
      return text;
    }

    // Add other specific transformations here if needed, but avoid transforming cancelled/rejected/draft statuses
    return text;
  };

  const getFormattedStatusLines = (row: AttendanceRecord): string[] => {
    // Allowed statuses
    const allowedStatuses = ['Submitted', 'Verified', 'Approved'];

    // Statuses that should show main Status instead of LeaveTrack/TravelTrack
    const statusesToShowMain = ['Cancelled', 'Rejected', 'Draft'];

    // Filter LeaveTrack by allowed statuses
    if (row.LeaveTrack && row.LeaveTrack.length > 0) {
      // Check if any LeaveTrack has statuses that should show main Status
      const hasStatusToShowMain = row.LeaveTrack.some(
        leaveData =>
          leaveData &&
          statusesToShowMain.includes(
            (leaveData.ApprovalStatus || '').toString().trim()
          )
      );

      if (hasStatusToShowMain) {
        // Show main Status when LeaveTrack has Cancelled, Rejected, or Draft
        return [transformStatusForDisplay(row.Status)];
      }

      // Filter LeaveTrack by allowed statuses
      const filteredLeaves = row.LeaveTrack.filter(
        leaveData =>
          leaveData &&
          allowedStatuses.includes(
            (leaveData.ApprovalStatus || '').toString().trim()
          )
      );
      if (filteredLeaves.length > 0) {
        return filteredLeaves
          .map(leaveData => {
            // Type assertion to access additional properties
            const extendedLeaveData = leaveData as any;

            // Check if StartCategoryLabel or EndCategoryLabel contains "(Halfday)"
            const hasHalfday =
              (extendedLeaveData?.StartCategoryLabel &&
                extendedLeaveData.StartCategoryLabel.includes('(Halfday)')) ||
              (extendedLeaveData?.EndCategoryLabel &&
                extendedLeaveData.EndCategoryLabel.includes('(Halfday)'));

            if (hasHalfday) {
              // Show halfday information
              const halfdayInfo =
                extendedLeaveData?.StartCategoryLabel?.includes('(Halfday)')
                  ? extendedLeaveData.StartCategoryLabel
                  : extendedLeaveData?.EndCategoryLabel;
              return `${leaveData?.LeaveTypeName} Leave [${halfdayInfo}] - ${leaveData?.ReferenceNo} (${leaveData?.ApprovalStatus})`;
            } else {
              // Show normal structure
              return `${leaveData?.LeaveTypeName} Leave - ${leaveData?.ReferenceNo} (${leaveData?.ApprovalStatus})`;
            }
          })
          .map(transformStatusForDisplay);
      }
    }

    // Filter TravelTrack by allowed statuses
    if (row.TravelTrack && row.TravelTrack.length > 0) {
      // Check if any TravelTrack has statuses that should show main Status
      const hasStatusToShowMain = row.TravelTrack.some(
        travelData =>
          travelData &&
          statusesToShowMain.includes(
            (travelData.ApprovalStatus || '').toString().trim()
          )
      );

      if (hasStatusToShowMain) {
        // Show main Status when TravelTrack has Cancelled, Rejected, or Draft
        return [transformStatusForDisplay(row.Status)];
      }

      // Filter TravelTrack by allowed statuses
      const filteredTravels = row.TravelTrack.filter(
        travelData =>
          travelData &&
          allowedStatuses.includes(
            (travelData.ApprovalStatus || '').toString().trim()
          )
      );

      if (filteredTravels.length > 0) {
        return filteredTravels
          .map(
            travelData =>
              `${travelData?.TravelTypeName} Travel - ${travelData?.ReferenceNo} (${travelData?.ApprovalStatus})`
          )
          .map(transformStatusForDisplay);
      }
    }

    // Fallback to row.Status
    return [transformStatusForDisplay(row.Status)];
  };

  // Function to get autosave statistics
  const getAutosaveStats = () => {
    try {
      const existingData = JSON.parse(
        localStorage.getItem(STORAGE_KEY) || '{}'
      );
      const totalRows = Object.keys(existingData).length;
      let expiredRows = 0;
      let validRows = 0;

      Object.values(existingData).forEach((rowData: any) => {
        if (rowData.timestamp && isDataExpired(rowData.timestamp)) {
          expiredRows++;
        } else {
          validRows++;
        }
      });

      return {
        totalRows,
        validRows,
        expiredRows,
        expiryDays: EXPIRY_DAYS,
      };
    } catch (error) {
      console.error('Error getting autosave stats:', error);
      return {
        totalRows: 0,
        validRows: 0,
        expiredRows: 0,
        expiryDays: EXPIRY_DAYS,
      };
    }
  };

  const [autosaveStatus, setAutosaveStatus] = useState<{
    [key: string]: 'saving' | 'saved' | 'error';
  }>({});

  const [isSubmitting, setIsSubmitting] = useState(false);
  const [submitType, setSubmitType] = useState<'Draft' | 'Submit' | null>(null);

  // Add these state variables in your AttendanceTable component
  const [loadingReasonDetails, setLoadingReasonDetails] = useState<{
    [key: string]: boolean;
  }>({});

  const [dayStatusData, setDayStatusData] = useState<{
    [key: string]: DayStatusResponse | undefined;
  }>({});

  // 3. Fix the fetchDayStatusDetails function
  const fetchDayStatusDetails = async (
    reason: string,
    dayStatus: string,
    rowIndex: number
  ) => {
    const cacheKey = `${reason}_${dayStatus}_${rowIndex}`;

    // Don't fetch if already loading or if reason is empty
    if (loadingReasonDetails[cacheKey] || !reason.trim()) {
      return;
    }

    setLoadingReasonDetails(prev => ({ ...prev, [cacheKey]: true }));

    try {
      const response = await getDayStatusDetails(reason, dayStatus);

      if (response.success && response.data.length > 0) {
        const statusData = response.data[0];

        // Now this works because state allows undefined
        setDayStatusData(prev => ({
          ...prev,
          [cacheKey]: statusData,
        }));

        // Update editedData with fetched justification if available
        if (statusData?.Justification) {
          setEditedData(prev => ({
            ...prev,
            [rowIndex]: {
              ...prev[rowIndex],
              justification: statusData.Justification,
            },
          }));
        }

        // Capture attachment requirement from API (1 => required)
        setEditedData(prev => ({
          ...prev,
          [rowIndex]: {
            ...prev[rowIndex],
            isAttachmentRequired: statusData?.IsAttachment === 1,
          },
        }));
      }
    } catch (error) {
      console.error('Error fetching day status details:', error);
    } finally {
      setLoadingReasonDetails(prev => ({ ...prev, [cacheKey]: false }));
    }
  };

  // 2. Fix isAttachmentEnabled function in Table1.tsx
  const isAttachmentEnabled = (
    rowIndex: number,
    reason: string,
    dayStatus: string
  ): boolean => {
    const row = attendanceData[rowIndex];

    // NEW: If row is disabled, disable the attachment icon
    if (!row || shouldDisableRow(row)) return false;

    const cacheKey = `${reason}_${dayStatus}_${rowIndex}`;
    const statusData = dayStatusData[cacheKey];

    if (row?.TAStatus === 'Submitted' || row?.TAStatus === 'Approved') return false;
    // Enable for Halfday rows (by Status or LeaveTrack)
    if (row && shouldEnableForHalfday(row)) {
      return true;
    }

    // Otherwise, follow API flag when available; default to enabled if unknown
    // return statusData ? statusData?.IsAttachment === 1 : true;
    return true;
  };

  function extractDayStatus(status: string | any): string {
    if (!status) return ''; // null/empty safety
    return status.split(' - ')[0].trim();
  }
  // Update the handleInputChange function for reason field
  const handleReasonChange = (
    rowIndex: number,
    value: string,
    row: AttendanceRecord
  ) => {
    // Update the reason field
    setEditedData(prev => ({
      ...prev,
      [rowIndex]: {
        ...prev[rowIndex],
        reason: value,
        // Reset overnight-specific fields when changing reason
        isReEntry: value === 'Overnight' ? prev[rowIndex]?.isReEntry : false,
        isOvernightRestDay:
          value === 'Overnight' ? prev[rowIndex]?.isOvernightRestDay : false,
        nextDayTimeIn:
          value === 'Overnight' ? prev[rowIndex]?.nextDayTimeIn : '',
        nextDayTimeOut:
          value === 'Overnight' ? prev[rowIndex]?.nextDayTimeOut : '',
        // Don't clear justification immediately - let the fetch handle it
      },
    }));

    // Fetch day status details when reason is selected
    if (value && value.trim()) {
      fetchDayStatusDetails(value, extractDayStatus(row.Status), rowIndex);
    }
  };

  // Helper function to check if status contains "Halfday"
  const isHalfdayStatus = (status: string): boolean => {
    if (!status) return false;
    const statusLower = status.toLowerCase();
    const hasHalfday =
      statusLower.includes('halfday') ||
      statusLower.includes('half day') ||
      statusLower.includes('half-day');
    // Debug logging - only log when Halfday is detected
    if (hasHalfday) {
      console.log('✅ Halfday detected! Status:', status);
    }
    return hasHalfday;
  };

  // Detect Halfday from LeaveTrack labels as well
  const hasHalfdayFromLeaveTrack = (row: AttendanceRecord): boolean => {
    try {
      if (!row?.LeaveTrack || row.LeaveTrack.length === 0) return false;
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

  // Helper function to check if row should be enabled (overrides all disable conditions for Halfday)
  const shouldEnableForHalfday = (row: AttendanceRecord): boolean => {
    if (row.TAStatus === 'Submitted' || row.TAStatus === 'Approved' || row.Status === 'Late Comer' || row.Status === 'Early Leaver') return false;
    const isHalfday = isHalfdayStatus(row.Status) || hasHalfdayFromLeaveTrack(row);
    if (isHalfday) {
      console.log('✅ shouldEnableForHalfday: ENABLING all fields for Halfday (by Status/LeaveTrack):', {
        status: row.Status,
        leaveTrack: row.LeaveTrack,
      });
    }
    return isHalfday;
  };

  const shouldEnableForHalfdayReason = (row: AttendanceRecord): boolean => {
    if (row.Status === 'Late Comer' || row.Status === 'Early Leaver') return false;
    const isHalfday = isHalfdayStatus(row.Status) || hasHalfdayFromLeaveTrack(row);
    if (isHalfday) {
      console.log('✅ shouldEnableForHalfday: ENABLING all fields for Halfday (by Status/LeaveTrack):', {
        status: row.Status,
        leaveTrack: row.LeaveTrack,
      });
    }
    return isHalfday;
  };

  // Helper function to check if justification field should be disabled
  const isJustificationDisabled = (
    row: AttendanceRecord,
    rowIndex: number
  ): boolean => {
    // If status contains "Halfday", enable justification
    if (isHalfdayStatus(row.Status)) {
      console.log('Halfday detected in isJustificationDisabled - enabling justification for:', row.Status);
      return false;
    }

    // If original field is disabled, keep it disabled
    if (row.Justification === 'Disable') {
      return true;
    }
    if (isLeaveStatusRegex(row.Status)) {
      return true;
    }

    const selectedReason = editedData[rowIndex]?.reason;
    if (selectedReason) {
      const cacheKey = `${selectedReason}_${row.Status}_${rowIndex}`;
      const statusData = dayStatusData[cacheKey];
      // You can add logic here based on statusData if needed
      return false;
    }

    return false;
  };

  const shouldDisableRow = (row: AttendanceRecord): boolean => {
    if (row.TAStatus === 'Submitted') return true;
    // If status contains "Halfday", allow editing even if submitted/verified/approved
    if (isHalfdayStatus(row.Status) && row.TAStatus?.toLowerCase() !== 'Submitted'.toLowerCase() && row.TAStatus?.toLowerCase() !== 'Verified'.toLowerCase() && row.TAStatus?.toLowerCase() !== 'Approved'.toLowerCase()) {
      console.log('✅ shouldDisableRow: Halfday detected - ALLOWING editing for:', row.Status, 'TAStatus:', row.TAStatus);
      // Only disable if Status is Present, not for submission status
      const result = row.Status === 'Present';
      console.log('shouldDisableRow result for Halfday:', result);
      return result;
    }

    // NEW: Check for approved FULL-DAY leave (not halfday)
    if (row.LeaveTrack && row.LeaveTrack.length > 0) {
      const hasApprovedFullDayLeave = row.LeaveTrack.some((lt: any) => {
        // Check if leave is approved
        const isApproved = [
          // 'Submitted', 
          // 'Verified', 
          'Approved'].includes(
            (lt?.ApprovalStatus || '').toString().trim()
          );

        if (!isApproved) return false;

        // Check if it's NOT a halfday (i.e., it's a full-day leave)
        const start = (lt?.StartCategoryLabel || '').toString().toLowerCase();
        const end = (lt?.EndCategoryLabel || '').toString().toLowerCase();
        const isHalfday =
          start.includes('halfday') ||
          start.includes('half day') ||
          start.includes('half-day') ||
          end.includes('halfday') ||
          end.includes('half day') ||
          end.includes('half-day');

        // Return true if it's approved AND NOT halfday (i.e., full-day)
        return isApproved && !isHalfday;
      });

      if (hasApprovedFullDayLeave) {
        console.log('🔒 shouldDisableRow: Full-day leave detected - DISABLING row for:', row.Status);
        return true;
      }
    }

    // NEW: Check for approved travel
    if (row.TravelTrack && row.TravelTrack.length > 0) {
      const hasApprovedTravel = row.TravelTrack.some((tt: any) =>
        tt && [
          // 'Submitted', 
          // 'Verified', 
          'Approved'].includes(
            (tt?.ApprovalStatus || '').toString().trim()
          )
      );

      if (hasApprovedTravel) {
        console.log('🔒 shouldDisableRow: Approved travel detected - DISABLING row for:', row.Status);
        return true;
      }
    }

    // Existing logic for submission status and Present status
    const result = (
      row.TAStatus === 'Submitted' ||
      row.TAStatus === 'Verified' ||
      row.TAStatus === 'Approved' ||
      row.Status === 'Present'
    );

    if (result) {
      console.log('shouldDisableRow: DISABLING row. Status:', row.Status, 'TAStatus:', row.TAStatus);
    }

    return result;
  };

  const shouldDisableField = (row: any, rowIndex?: number): boolean => {
    // If status contains "Halfday", enable fields (return false means NOT disabled)
    if (isHalfdayStatus(row.Status)) {
      console.log('✅ shouldDisableField: Halfday detected - ENABLING Time In/Out for:', row.Status);
      return false; // false = NOT disabled = ENABLED
    }

    // If reason is "Overnight", enable time fields
    if (
      rowIndex !== undefined &&
      editedData[rowIndex]?.reason === 'Overnight'
    ) {
      return false;
    }

    const shouldDisable = (
      // row.Reason === 'Disable' ||
      row.Status === 'Late Comer' ||
      row.Status === 'Insufficient Working Hours' ||
      row.Justification === 'Disable' ||
      row.Status === 'Early Leaver' ||
      isLeaveStatusRegex(row.Status) // <-- Include the leave pattern check
    );

    return shouldDisable;
  };

  const shouldDisableReasonField = (row: AttendanceRecord) => {
    // If status contains "Halfday", enable reason field (similar to Absent)
    if (isHalfdayStatus(row.Status)) {
      console.log('Halfday detected in shouldDisableReasonField - enabling reason for:', row.Status);
      return false;
    }

    const shouldDisable = (
      row.Status === 'Late Comer' ||
      row.Status === 'Early Leaver' ||
      // row.Reason === 'Disable' ||
      isLeaveStatusRegex(row.Status) ||
      (shouldDisableField(row) && row.Status !== 'Insufficient Working Hours')
    );

    return shouldDisable;
  };

  // Function to get default value for reason field
  // Function to get default value for reason field
  const getDefaultReasonValue = (row: AttendanceRecord, index: number) => {
    // PRIORITY: Check for Late Comer and Early Leaver first (even with halfday leave)
    if (row.Status === 'Late Comer') {
      return 'Late Comer';
    }

    if (row.Status === 'Early Leaver') {
      return 'Early Leaver';
    }

    // NEW: For Halfday rows (by Status or LeaveTrack), use first reason from API or 'Absent'
    if (shouldEnableForHalfday(row)) {
      if (row.Status === 'Late Comer') {
        return 'Late Comer';
      }
      if (row.Status === 'Early Leaver') {
        return 'Early Leaver';
      }
      // Get reasons from API where IncompleteStatus is "Absent"
      const absentReasons = reasonDropdownOptions['absent'] || [];
      if (absentReasons.length > 0) {
        // Use the first reason from API, or 'Absent' if available
        const firstReason = absentReasons[0];
        console.log('✅ Halfday row - default reason from API:', firstReason);
        return firstReason;
      }
      // Fallback to 'Absent' if API data not loaded yet
      return 'Absent';
    }

    if (row.TAStatus === 'Submitted' && row.Status === 'Absent') {
      return row.TrackReason;
    }

    // NEW: Default for Absent status
    if (row.Status === 'Absent') {
      return row.IncompleteStatusReason;
    }

    // Check for static conditions first
    if (row.Status === 'Late Comer') {
      return 'Late Comer';
    }

    if (row.Status === 'Early Leaver') {
      return 'Early Leaver';
    }

    // Handle REST status - show "Rest" as default
    if (row.Status === 'REST' && row.Reason && row.Reason !== 'Disable') {
      const reasonOptions = row.Reason.split(',').map(reason => reason.trim());

      const restReason = reasonOptions.find(
        reason => reason.toLowerCase() === 'rest'
      );
      if (restReason === 'rest') {
        return restReason;
      }
    }

    // Handle OFF DAY status - show "Off Day" as default
    if (row.Status === 'OFF DAY' && row.Reason && row.Reason !== 'Disable') {
      const reasonOptions = row.Reason.split(',').map(reason => reason.trim());
      const offDayReason = reasonOptions.find(
        reason => reason.toLowerCase() === 'off day'
      );
      if (offDayReason) {
        return offDayReason;
      }
    }

    if (
      row.Status.startsWith('Public Holiday') &&
      row.Reason &&
      row.Reason !== 'Disable'
    ) {
      const reasonOptions = row.Reason.split(',').map(reason => reason.trim());
      const offDayReason = reasonOptions.find(
        reason => reason.toLowerCase() === 'public holiday'
      );
      if (offDayReason) {
        return offDayReason;
      }
    }

    if (
      row.Status === 'Insufficient Working Hours' &&
      row.Reason &&
      row.Reason !== 'Disable'
    ) {
      const reasonOptions = row.Reason.split(',').map(reason => reason.trim());
      const offDayReason = reasonOptions.find(
        reason => reason.toLowerCase() === 'insufficient working hours'
      );
      if (offDayReason) {
        return offDayReason;
      }
    }

    // Dynamic condition for leave-related statuses
    if (isLeaveStatusRegex(row.Status)) {
      return 'Leave';
    }

    // For rows where Reason is 'Disable', return empty
    if (row.Reason === 'Disable') {
      return '';
    }

    // Default fallback
    return '';
  };

  // Alternative more specific regex approach
  const isLeaveStatusRegex = (status: string) => {
    if (!status) return false;

    // If status contains "Halfday", don't treat it as a regular leave status
    if (isHalfdayStatus(status)) {
      return false;
    }

    // Pattern: [Any leave type] - ELdddd-dddddd (Status)
    // Example: "Medical Leave - EL2505-000444 (Submitted)"
    const leavePattern =
      /^[a-z\s]+leave\s*-\s*el\d{4}-\d{6}\s*\((approved|submitted|pending)\)$/i;

    return leavePattern.test(status);
  };

  const isLeaveStatusCancelledRegex = (status: string) => {
    if (!status) return false;

    // Pattern: [Any leave type] - ELdddd-dddddd (Status)
    // Example: "Medical Leave - EL2505-000444 (Submitted)"
    const leavePattern =
      /^[a-z\s]+leave\s*-\s*el\d{4}-\d{6}\s*\((cancelled)\)$/i;

    return leavePattern.test(status);
  };

  const isLeaveStatusRejectedRegex = (status: string) => {
    if (!status) return false;

    // Pattern: [Any text] - [Code] (Rejected)
    // Example: "Domestic Travel - TR2507-0000524 (Rejected)"
    const leavePattern = /^.+-\s*[A-Z]{2}\d{4}-\d{7}\s*\(Rejected\)$/i;

    return leavePattern.test(status);
  };

  const [reasonDropdownOptions, setReasonDropdownOptions] = useState<
    Record<string, string[]>
  >({});

  useEffect(() => {
    const fetchReasons = async () => {
      try {
        const response = await getReasonsData();
        const byStatus = response.reduce(
          (acc: Record<string, string[]>, item: any) => {
            if (item.Status === 1 && item.Reason) {
              const key = String(item.IncompleteStatus).trim().toLowerCase();
              if (!key) return acc;
              const list = acc[key] ?? (acc[key] = []);
              const reason = String(item.Reason || '').trim();
              if (reason) list.push(reason);
            }
            return acc;
          },
          {} as Record<string, string[]>
        );

        setReasonDropdownOptions(byStatus);
      } catch (error: any) {
        console.log('Error Occuring while fetching reasons', error.message);
      }
    };
    fetchReasons();
  }, []);
  // Helper: base reason options always available

  const normalizeStatus = (status: string, otherStatus?: any) => {
    if (!status) return '';
    const s = status.trim().toLowerCase();
    const oS = otherStatus.trim().toLowerCase();
    // Normalize common patterns to match DayStatus values from API
    if (s.startsWith('public holiday')) return 'public holiday';
    if (s.includes('off day')) return 'off day';
    if (s === 'rest') return 'rest day';
    if (oS === 'leave') return 'leave';
    if (oS === 'travel') return 'travel';

    // Treat all leave patterns as 'leave'
    if (
      isLeaveStatusRegex(status) ||
      isLeaveStatusCancelledRegex(status) ||
      isLeaveStatusRejectedRegex(status)
    ) {
      return 'leave';
    }

    // For exact matches like 'late comer', 'early leaver', 'insufficient working hours', etc.
    return s;
  };
  // Usage example with your Select component
  const getReasonOptions = (row: AttendanceRecord) => {
    console.log('row', row);
    // Allowed statuses for reasons from API (unchanged logic before)
    const hasValidLeave =
      row.LeaveTrack &&
      row.LeaveTrack.length > 0 &&
      row.LeaveTrack.some(lt => lt && ['Submitted', 'Verified', 'Approved'].includes((lt as any)?.ApprovalStatus?.toString().trim()));

    const hasValidTravel =
      row.TravelTrack &&
      row.TravelTrack.length > 0 &&
      row.TravelTrack.some(tt => tt && ['Submitted', 'Verified', 'Approved'].includes((tt as any)?.ApprovalStatus?.toString().trim()));

    let type = '';
    if (hasValidLeave) {
      type = 'leave';
    } else if (hasValidTravel) {
      type = 'travel';
    } else {
      type = row.Status;
    }

    // get API reasons for this row's status
    const statusKey = normalizeStatus(row.Status, type);
    const apiOptions = reasonDropdownOptions[statusKey] || [];

    // merge with any row-specific reasons from data (CSV in row.Reason) while keeping unique values
    const set = new Set<string>(apiOptions);

    if (row.Reason && row.Reason !== 'Disable') {
      if (row.Reason.includes(',')) {
        row.Reason.split(',').forEach((reason: any) => set.add(reason.trim()));
      }
    }

    // ensure 'Leave' shows for leave-like statuses
    if (
      isLeaveStatusRegex(row.Status) ||
      isLeaveStatusCancelledRegex(row.Status) ||
      isLeaveStatusRejectedRegex(row.Status)
    ) {
      set.add('Leave');
    }

    // PRIORITY: Ensure Late Comer and Early Leaver are always in options when status matches
    if (row.Status === 'Late Comer') {
      set.add('Late Comer');
    }
    if (row.Status === 'Early Leaver') {
      set.add('Early Leaver');
    }



    // NEW: For Halfday rows, use reasons from incomplete-status API where IncompleteStatus === "Absent"
    if (shouldEnableForHalfdayReason(row)) {
      // Get all reasons from API where IncompleteStatus is "Absent"
      const absentReasons = reasonDropdownOptions['absent'] || [];
      console.log('absentReasons', absentReasons);
      // If we have reasons from API, use those; otherwise fallback to existing logic
      if (absentReasons.length > 0) {
        // Remove duplicates and return unique reasons from API
        const uniqueReasons = Array.from(new Set(absentReasons));
        console.log('✅ Halfday row - using Absent reasons from API:', uniqueReasons);
        return uniqueReasons;
      } else {
        // Fallback: ensure 'Absent' is available if API data not loaded yet
        const options = Array.from(set);
        if (!options.includes('Absent')) {
          options.unshift('Absent');
        } else {
          // move 'Absent' to the front
          const idx = options.indexOf('Absent');
          if (idx > 0) {
            options.splice(idx, 1);
            options.unshift('Absent');
          }
        }
        return options;
      }
    }

    if (row.Status === 'Absent') {
      set.add(row.IncompleteStatusReason ?? '');
    }
    return Array.from(set);
  };

  // Ensure the Select value is always one of the available options
  const getValidReasonValue = (row: AttendanceRecord, index: number) => {
    const options = getReasonOptions(row);
    console.log('options', options);
    console.log('editedData', editedData);
    console.log('editedData[index]?.reason', index, editedData[index]?.reason);
    // FIXED: Use 'reason' property which is set by handleReasonChange, not 'IncompleteStatusReason'
    const proposed =
      editedData[index]?.reason || getDefaultReasonValue(row, index);
    console.log('proposed', proposed)
    return proposed && options.includes(proposed) ? proposed : '';
  };

  // 2. Update the useEffect to populate fields when status is "Absent"
  useEffect(() => {
    // Clean expired data on component mount
    cleanExpiredData();

    const newEditedData: EditedDataState = {};

    attendanceData.forEach((row, index) => {
      const rowKey = generateRowKey(row);

      // Try to load from localStorage first
      const savedData = loadRowFromStorage(rowKey);

      if (savedData) {
        // Use saved data if available and not expired
        const options = getReasonOptions(row);
        const safeReason =
          savedData.reason && options.includes(savedData.reason)
            ? savedData.reason
            : getDefaultReasonValue(row, index);
        newEditedData[index] = {
          timeIn: savedData.timeIn || '',
          timeOut: savedData.timeOut || '',
          reason: safeReason,
          justification: savedData.justification || '',
          isReEntry: savedData.isReEntry || false,
          isOvernightRestDay: savedData.isOvernightRestDay || false,
          nextDayTimeIn: savedData.nextDayTimeIn || savedData.timeIn || '',
          nextDayTimeOut: savedData.nextDayTimeOut || savedData.timeOut || '',
          // IncompleteStatusReason: savedData.IncompleteStatusReason || '',
        };
      } else {
        // Default values
        let timeIn = row.ScheduleTimeIn;
        let timeOut = row.ScheduleTimeOut;

        if (row.Status === 'Present') {
          timeIn = row.TimeIn;
          timeOut = row.TimeOut;
        }
        if (row.Status === 'Absent') {
          timeIn = row.ScheduleTimeIn;
          timeOut = row.ScheduleTimeOut;
        }
        if (row.Status === 'OFF DAY') {
          timeIn = row.TimeIn;
          timeOut = row.TimeOut;
        }
        if (row.Status === 'REST') {
          timeIn = row.TimeIn;
          timeOut = row.TimeOut;
        }
        if (row.Status === 'Insufficient Working Hours') {
          timeIn = row.TimeIn;
          timeOut = row.TimeOut;
        }
        if (row.Status === 'Late Comer') {
          timeIn = row.TimeIn;
          timeOut = row.TimeOut;
        }
        if (row.Status === 'Early Leaver') {
          timeIn = row.TimeIn;
          timeOut = row.TimeOut;
        }
        if (isLeaveStatusRegex(row.Status)) {
          timeIn = row.TimeIn;
          timeOut = row.TimeOut;
        }
        if (isLeaveStatusCancelledRegex(row.Status)) {
          timeIn = row.TimeIn;
          timeOut = row.TimeOut;
        }
        if (isLeaveStatusRejectedRegex(row.Status)) {
          timeIn = row.TimeIn;
          timeOut = row.TimeOut;
        }
        if (row.Status.startsWith('Public Holiday')) {
          timeIn = row.TimeIn;
          timeOut = row.TimeOut;
        }
        newEditedData[index] = {
          timeIn,
          timeOut,
          reason: getDefaultReasonValue(row, index),
          justification: '',
          isReEntry: false,
          isOvernightRestDay: false,
          nextDayTimeIn: timeIn, // Set default to same as timeIn
          nextDayTimeOut: timeOut, // Set default to same as timeOut
          // IncompleteStatusReason: '',
        };
      }
      const defaultReason = getDefaultReasonValue(row, index);
      if (defaultReason && defaultReason.trim()) {
        // Use setTimeout to ensure state is set before fetching
        setTimeout(() => {
          fetchDayStatusDetails(defaultReason, row.Status, index);
        }, 0);
      }
    });

    setEditedData(newEditedData);
  }, [attendanceData]);

  const debouncedAutosave = useRef<{ [key: string]: NodeJS.Timeout }>({});

  const autosaveRow = (
    rowIndex: number,
    field: keyof EditedRowData,
    value: string
  ) => {
    const row = attendanceData[rowIndex];
    if (!row) return;

    const rowKey = generateRowKey(row);

    // Clear existing timeout for this row
    if (debouncedAutosave.current[rowKey]) {
      clearTimeout(debouncedAutosave.current[rowKey]);
    }

    // Set new timeout
    debouncedAutosave.current[rowKey] = setTimeout(() => {
      const currentData = editedData[rowIndex] || {};
      const updatedData = { ...currentData, [field]: value };

      // Save to localStorage
      saveRowToStorage(rowKey, updatedData);
    }, 1000); // 1 second delay
  };

  // Handle page change
  const handlePageChange = (
    event: React.ChangeEvent<unknown>,
    newPage: number
  ) => {
    setPage(newPage);
  };

  // Handle page size change
  const handlePageSizeChange = (event: any) => {
    const newPageSize = parseInt(event.target.value, 10);
    setPageSize(newPageSize);
    setPage(1); // Reset to first page when changing page size
  };

  // Calculate pagination info
  const totalPages = Math.ceil(totalCount / pageSize);
  const startItem = (page - 1) * pageSize + 1;
  const endItem = Math.min(page * pageSize, totalCount);

  // Time validation function for HH:MM format
  const validateTimeInput = (value: string): string => {
    // Remove any non-digit characters except colon
    let cleaned = value.replace(/[^\d:]/g, '');

    // If user is typing and hasn't added colon yet, add it automatically
    if (cleaned.length === 2 && !cleaned.includes(':')) {
      cleaned = cleaned + ':';
    }

    // Limit to HH:MM format (5 characters max)
    if (cleaned.length > 5) {
      cleaned = cleaned.substring(0, 5);
    }

    // Validate the format
    const timeRegex = /^([0-1]?[0-9]|2[0-3]):[0-5][0-9]$/;
    if (cleaned.length === 5 && !timeRegex.test(cleaned)) {
      // If invalid format, return previous valid value or empty
      return '';
    }

    return cleaned;
  };

  // Handle change for text fields
  const handleInputChange = (
    rowIndex: number,
    field: keyof EditedRowData,
    value: string
  ) => {
    // Apply time validation for time fields
    let processedValue = value;
    if (field === 'nextDayTimeIn' || field === 'nextDayTimeOut') {
      processedValue = validateTimeInput(value);
    }

    // Update local state immediately
    setEditedData({
      ...editedData,
      [rowIndex]: {
        ...editedData[rowIndex],
        [field]: processedValue,
      },
    });

    // Trigger autosave
    autosaveRow(rowIndex, field, processedValue);
  };

  // Handle overnight checkbox changes with mutual exclusivity
  const handleOvernightCheckboxChange = (
    rowIndex: number,
    field: 'isReEntry' | 'isOvernightRestDay',
    checked: boolean
  ) => {
    setEditedData(prev => ({
      ...prev,
      [rowIndex]: {
        ...prev[rowIndex],
        // If checking one, uncheck the other (mutual exclusivity)
        isReEntry: field === 'isReEntry' ? checked : false,
        isOvernightRestDay: field === 'isOvernightRestDay' ? checked : false,
        // Set default values when Re-Entry is checked, clear when unchecked
        nextDayTimeIn:
          field === 'isReEntry' && checked
            ? prev[rowIndex]?.nextDayTimeIn || prev[rowIndex]?.timeIn || ''
            : field === 'isReEntry' && !checked
              ? ''
              : prev[rowIndex]?.nextDayTimeIn,
        nextDayTimeOut:
          field === 'isReEntry' && checked
            ? prev[rowIndex]?.nextDayTimeOut || prev[rowIndex]?.timeOut || ''
            : field === 'isReEntry' && !checked
              ? ''
              : prev[rowIndex]?.nextDayTimeOut,
      },
    }));
  };

  // 6. Add this cleanup function to clear timeouts (add this useEffect)
  useEffect(() => {
    return () => {
      // Clear all timeouts on unmount
      Object.values(debouncedAutosave.current).forEach(timeout => {
        clearTimeout(timeout);
      });
    };
  }, []);

  // 7. Add these utility functions that you can call from parent components or buttons
  const exportAutosaveData = () => {
    try {
      const data = localStorage.getItem(STORAGE_KEY);
      if (data) {
        const parsedData = JSON.parse(data);
        const stats = getAutosaveStats();

        const exportData = {
          data: parsedData,
          exportDate: new Date().toISOString(),
          statistics: stats,
        };

        const blob = new Blob([JSON.stringify(exportData, null, 2)], {
          type: 'application/json',
        });
        const url = URL.createObjectURL(blob);
        const a = document.createElement('a');
        a.href = url;
        a.download = `attendance_autosave_${new Date().toISOString().split('T')[0]
          }.json`;
        a.click();
        URL.revokeObjectURL(url);
      }
    } catch (error) {
      console.error('Error exporting autosave data:', error);
    }
  };

  // Function to manually clean expired data (can be called from UI)
  const manualCleanExpiredData = () => {
    const statsBefore = getAutosaveStats();
    cleanExpiredData();
    const statsAfter = getAutosaveStats();

    const removedCount = statsBefore.totalRows - statsAfter.totalRows;

    return {
      before: statsBefore,
      after: statsAfter,
      removed: removedCount,
    };
  };

  // Function to set custom expiry for specific rows (optional feature)
  const setCustomExpiry = (rowKey: string, days: number) => {
    try {
      const existingData = JSON.parse(
        localStorage.getItem(STORAGE_KEY) || '{}'
      );
      if (existingData[rowKey]) {
        existingData[rowKey].expiryDate = new Date(
          Date.now() + days * 24 * 60 * 60 * 1000
        ).toISOString();
        existingData[rowKey].customExpiry = days;
        localStorage.setItem(STORAGE_KEY, JSON.stringify(existingData));
      }
    } catch (error) {
      console.error('Error setting custom expiry:', error);
    }
  };

  // Function to get data age for a specific row
  const getDataAge = (
    rowKey: string
  ): { days: number; hours: number; minutes: number } | null => {
    try {
      const existingData = JSON.parse(
        localStorage.getItem(STORAGE_KEY) || '{}'
      );
      const rowData = existingData[rowKey];

      if (!rowData || !rowData.timestamp) return null;

      const now = new Date().getTime();
      const dataTime = new Date(rowData.timestamp).getTime();
      const diffInMs = now - dataTime;

      const days = Math.floor(diffInMs / (1000 * 60 * 60 * 24));
      const hours = Math.floor(
        (diffInMs % (1000 * 60 * 60 * 24)) / (1000 * 60 * 60)
      );
      const minutes = Math.floor((diffInMs % (1000 * 60 * 60)) / (1000 * 60));

      return { days, hours, minutes };
    } catch (error) {
      console.error('Error getting data age:', error);
      return null;
    }
  };



  // Refs for the table container
  const tableContainerRef = useRef<HTMLDivElement>(null);

  // Calculate a reasonable height based on the number of rows and available space
  useEffect(() => {
    const calculateHeight = () => {
      // Use window height for dynamic sizing
      const windowHeight = window.innerHeight;
      // Set a reasonable max height - adjust percentage as needed
      const calculatedHeight = Math.min(windowHeight * 0.7, 500);

      if (tableContainerRef.current) {
        tableContainerRef.current.style.maxHeight = `${calculatedHeight}px`;
      }
    };

    calculateHeight();
    window.addEventListener('resize', calculateHeight);

    return () => {
      window.removeEventListener('resize', calculateHeight);
    };
  }, []);

  // Define responsive column widths
  const getColumnWidths = () => {
    if (isMobile) {
      return {
        sno: '8%',
        dateDay: '22%',
        timeInOut: '30%',
        updateAttendance: '40%',
      };
    } else if (isTablet) {
      return {
        sno: '5%',
        dateDay: '20%',
        timeInOut: '30%',
        updateAttendance: '45%',
      };
    } else {
      return {
        sno: '3%',
        dateDay: '17%',
        timeInOut: '30%',
        updateAttendance: '50%',
      };
    }
  };

  const columnWidths = getColumnWidths();

  // Text field sizing based on screen size
  const getInputSizes = () => {
    if (isMobile) {
      return {
        timeField: '90px',
        spacing: '10px',
        labelWidth: '50px',
        justLabelWidth: '80px',
      };
    } else if (isTablet) {
      return {
        timeField: '100px',
        spacing: '20px',
        labelWidth: '55px',
        justLabelWidth: '80px',
      };
    } else {
      return {
        timeField: '120px',
        spacing: '40px',
        labelWidth: '80px',
        justLabelWidth: '80px',
      };
    }
  };

  const inputSizes = getInputSizes();

  // Common styles for header cells
  const headerCellStyle = {
    padding: isMobile ? '4px 6px' : '6px 10px',
    color: 'rgb(0, 46, 72)',
    fontWeight: 'bold',
    borderRight: '1px solid #ddd',
    borderBottom: '1px solid #ddd',
    bgcolor: '#e7f7f7',
    textAlign: 'center',
    fontSize: isMobile ? '0.75rem' : '0.85rem',
  };

  // Status text color based on status value
  const getStatusColor = (status: string) => {
    if (status.includes('Present')) return 'green';
    if (status.includes('Absent')) return 'red';
    return '#0072c6';
  };

  // Show loading state
  if (loading) {
    return (
      <Box
        sx={{
          display: 'flex',
          justifyContent: 'center',
          alignItems: 'center',
          height: '200px',
          flexDirection: 'column',
        }}
      >
        <CircularProgress size={40} sx={{ color: 'rgb(0, 131, 194)' }} />
        <Typography variant="body2" sx={{ mt: 2, color: 'rgb(0, 131, 194)' }}>
          Loading attendance data...
        </Typography>
      </Box>
    );
  }

  // Show error state
  if (error) {
    return (
      <Box
        sx={{
          display: 'flex',
          justifyContent: 'center',
          alignItems: 'center',
          height: '200px',
          flexDirection: 'column',
        }}
      >
        <Typography variant="body1" color="error">
          {error}
        </Typography>
      </Box>
    );
  }

  // Show empty state
  if (attendanceData.length === 0 && !loading) {
    return (
      <Box
        sx={{
          display: 'flex',
          justifyContent: 'center',
          alignItems: 'center',
          height: '200px',
          flexDirection: 'column',
        }}
      >
        <Typography variant="body1" color="text.secondary">
          No attendance data found
        </Typography>
      </Box>
    );
  }

  return (
    <Box
      sx={{
        position: 'relative',
        width: '100%',
        display: 'flex',
        flexDirection: 'column',
      }}
    >
      <Box
        sx={{
          border: '1px solid #ddd',
          borderRadius: '4px',
          boxShadow: '0 1px 3px rgba(0,0,0,0.1)',
          flex: 1,
          display: 'flex',
          flexDirection: 'column',
        }}
      >
        {/* Table Container */}
        <TableContainer
          ref={tableContainerRef}
          className="pdf-export-table"
          sx={{
            flex: 1,
            overflow: 'auto',
            '&::-webkit-scrollbar': {
              width: '6px',
              height: '6px',
            },
            '&::-webkit-scrollbar-track': {
              backgroundColor: '#f1f1f1',
            },
            '&::-webkit-scrollbar-thumb': {
              backgroundColor: '#888',
              borderRadius: '4px',
            },
            '&::-webkit-scrollbar-thumb:hover': {
              backgroundColor: '#555',
            },
          }}
        >
          <Table
            size="small"
            sx={{
              borderCollapse: 'separate',
              borderSpacing: 0,
              minWidth: isMobile ? 600 : 850,
            }}
            stickyHeader
          >
            <TableHead>
              <TableRow>
                {/* Settings Header - Replace S.No header */}
                {columnVisibility.sno && (
                  <TableCell
                    sx={{ ...headerCellStyle, width: columnWidths.sno }}
                  >
                    <IconButton
                      size="small"
                      onClick={handleSettingsClick}
                      sx={{
                        color: '#0083C2',
                        padding: '2px',
                        fontSize: '1rem',
                      }}
                    >
                      <SettingsIcon
                        fontSize="small"
                        sx={{
                          fontSize: '1rem !important',
                        }}
                      />
                    </IconButton>

                    {/* Settings Popover */}
                    <Popover
                      open={isSettingsOpen}
                      anchorEl={settingsAnchorEl}
                      onClose={handleSettingsClose}
                      anchorOrigin={{
                        vertical: 'bottom',
                        horizontal: 'left',
                      }}
                      transformOrigin={{
                        vertical: 'top',
                        horizontal: 'left',
                      }}
                      sx={{
                        '& .MuiPopover-paper': {
                          padding: 1,
                          minWidth: 150,
                          boxShadow: '0 4px 12px rgba(0,0,0,0.15)',
                          borderRadius: '0px !important',
                        },
                      }}
                    >
                      <Box
                        sx={{
                          display: 'flex',
                          flexDirection: 'column',
                          gap: 0.5,
                        }}
                      >
                        <FormControlLabel
                          control={
                            <Checkbox
                              checked={columnVisibility.sno}
                              onChange={() =>
                                handleColumnVisibilityChange('sno')
                              }
                              size="small"
                              sx={{ color: 'rgb(0, 131, 194)' }}
                            />
                          }
                          label={<Typography variant="body2">S.No</Typography>}
                        />
                        <FormControlLabel
                          control={
                            <Checkbox
                              checked={columnVisibility.dateDay}
                              onChange={() =>
                                handleColumnVisibilityChange('dateDay')
                              }
                              size="small"
                              sx={{ color: 'rgb(0, 131, 194)' }}
                            />
                          }
                          label={
                            <Typography variant="body2">Date/Day</Typography>
                          }
                        />
                        <FormControlLabel
                          control={
                            <Checkbox
                              checked={columnVisibility.timeInOut}
                              onChange={() =>
                                handleColumnVisibilityChange('timeInOut')
                              }
                              size="small"
                              sx={{ color: 'rgb(0, 131, 194)' }}
                            />
                          }
                          label={
                            <Typography variant="body2">Time In/Out</Typography>
                          }
                        />
                        <FormControlLabel
                          control={
                            <Checkbox
                              checked={columnVisibility.updateAttendance}
                              onChange={() =>
                                handleColumnVisibilityChange('updateAttendance')
                              }
                              size="small"
                              sx={{ color: 'rgb(0, 131, 194)' }}
                            />
                          }
                          label={
                            <Typography variant="body2">
                              Update Attendance
                            </Typography>
                          }
                        />
                      </Box>

                      <Box sx={{ mt: 2, pt: 1, borderTop: '1px solid #eee' }}>
                        <Button
                          size="small"
                          onClick={() => {
                            setColumnVisibility({
                              sno: true,
                              dateDay: true,
                              timeInOut: true,
                              updateAttendance: true,
                            });
                          }}
                          sx={{
                            fontSize: '0.75rem',
                            color: 'rgb(0, 131, 194)',
                            textTransform: 'none',
                          }}
                        >
                          Show All
                        </Button>
                      </Box>
                    </Popover>
                  </TableCell>
                )}

                <TableCell
                  sx={{
                    ...headerCellStyle,
                    width: '50px',
                    textAlign: 'center',
                  }}
                >
                  <Checkbox
                    checked={selectAll}
                    indeterminate={
                      // Show indeterminate when some (but not all) current page rows are selected
                      (() => {
                        const currentPageRowIds = attendanceData.map(row =>
                          row.DailyTrackId.toString()
                        );
                        const selectedOnCurrentPage = currentPageRowIds.filter(
                          id => selectedRows[id]
                        ).length;
                        return (
                          selectedOnCurrentPage > 0 &&
                          selectedOnCurrentPage < currentPageRowIds.length
                        );
                      })()
                    }
                    onChange={e => handleSelectAllChange(e.target.checked)}
                    size="small"
                    sx={{
                      color: 'rgb(0, 131, 194)',
                      '&.Mui-checked': {
                        color: 'rgb(0, 131, 194)',
                      },
                      '&.MuiCheckbox-indeterminate': {
                        color: 'rgb(0, 131, 194)',
                      },
                    }}
                  />
                </TableCell>

                {/* Date/Day Header */}
                {columnVisibility.dateDay && (
                  <TableCell
                    sx={{ ...headerCellStyle, width: columnWidths.dateDay }}
                  >
                    Date/Day
                  </TableCell>
                )}

                {/* Time In/Out Header */}
                {columnVisibility.timeInOut && (
                  <TableCell
                    sx={{ ...headerCellStyle, width: columnWidths.timeInOut }}
                  >
                    Time In / Out
                  </TableCell>
                )}

                {/* Update Attendance Header */}
                {columnVisibility.updateAttendance && (
                  <TableCell
                    sx={{
                      ...headerCellStyle,
                      width: columnWidths.updateAttendance,
                      bgcolor: '#fce4d6',
                    }}
                  >
                    Update Attendance
                  </TableCell>
                )}
              </TableRow>
            </TableHead>

            <TableBody sx={{ minHeight: '400px' }}>
              {attendanceData.map((row, index) => (
                <TableRow
                  key={row.DailyTrackId}
                  onMouseEnter={() => setHoveredRow(index)}
                  onMouseLeave={() => setHoveredRow(null)}
                  sx={{
                    '&:not(:last-child)': { borderBottom: '1px solid #ddd' },
                    bgcolor: '#ffffff',
                    position: 'relative',
                    '&:hover': {
                      bgcolor: '#f0f7fb',
                    },
                  }}
                >
                  {/* Serial Number column */}
                  {columnVisibility.sno && (
                    <TableCell
                      sx={{
                        borderRight: '1px solid #ddd',
                        padding: isMobile ? '4px 6px' : '6px 10px',
                        borderBottom: '1px solid #ddd',
                        textAlign: 'center',
                        verticalAlign: 'middle',
                      }}
                    >
                      <Typography
                        variant="body2"
                        sx={{
                          color: '#0072c6',
                          fontWeight: 'bold',
                          fontSize: isMobile ? '0.75rem' : '0.85rem',
                        }}
                      >
                        {startItem + index}
                      </Typography>
                    </TableCell>
                  )}

                  <TableCell
                    sx={{
                      borderRight: '1px solid #ddd',
                      padding: '6px 10px',
                      borderBottom: '1px solid #ddd',
                      textAlign: 'center',
                      width: '50px',
                    }}
                  >
                    <Checkbox
                      checked={
                        selectedRows[row.DailyTrackId.toString()] === true
                      } // Explicitly check for true
                      onChange={e =>
                        handleRowCheckboxChange(
                          row.DailyTrackId.toString(),
                          e.target.checked
                        )
                      }
                      size="small"
                      sx={{
                        color: 'rgb(0, 131, 194)',
                        '&.Mui-checked': {
                          color: 'rgb(0, 131, 194)',
                        },
                      }}
                      disabled={!shouldEnableForHalfday(row) && shouldDisableRow(row)}
                    />
                  </TableCell>

                  {/* Date/Day column */}
                  {columnVisibility.dateDay && (
                    <TableCell
                      sx={{
                        borderRight: '1px solid #ddd',
                        padding: isMobile ? '4px 6px' : '6px 10px',
                        borderBottom: '1px solid #ddd',
                      }}
                    >
                      <Box
                        sx={{
                          display: 'flex',
                          flexDirection: 'column',
                          gap: 0.5,
                        }}
                      >
                        <Box
                          sx={{
                            display: 'flex',
                            alignItems: 'center',
                            justifyContent: 'space-between',
                          }}
                        >
                          <Typography
                            variant="body2"
                            sx={{
                              color: '#666',
                              fontSize: isMobile ? '0.7rem' : '0.8rem',
                            }}
                          >
                            Date
                          </Typography>
                          <Typography
                            variant="body2"
                            sx={{
                              color: '#0072c6',
                              fontWeight: 'medium',
                              fontSize: isMobile ? '0.7rem' : '0.8rem',
                            }}
                          >
                            {row.Date}
                          </Typography>
                          <Typography
                            variant="body2"
                            sx={{
                              color: '#666',
                              fontSize: isMobile ? '0.7rem' : '0.8rem',
                              marginLeft: isMobile ? 1 : 2,
                            }}
                          >
                            Day
                          </Typography>
                          <Typography
                            variant="body2"
                            sx={{
                              color: '#0072c6',
                              fontWeight: 'medium',
                              fontSize: isMobile ? '0.7rem' : '0.8rem',
                            }}
                          >
                            {row.Day}
                          </Typography>
                        </Box>

                        <Box
                          sx={{
                            display: 'flex',
                            alignItems: 'center',
                            justifyContent: 'space-between',
                          }}
                        >
                          <Typography
                            variant="body2"
                            sx={{
                              color: '#666',
                              fontSize: isMobile ? '0.7rem' : '0.8rem',
                            }}
                          >
                            Shift
                          </Typography>
                          <Typography
                            variant="body2"
                            sx={{
                              color: '#0072c6',
                              fontWeight: 'medium',
                              fontSize: isMobile ? '0.7rem' : '0.8rem',
                            }}
                          >
                            {row.Shift}
                          </Typography>
                          <Typography
                            variant="body2"
                            sx={{
                              color: '#666',
                              fontSize: isMobile ? '0.7rem' : '0.8rem',
                              marginLeft: isMobile ? 1 : 2,
                            }}
                          >
                            Group
                          </Typography>
                          <Typography
                            variant="body2"
                            sx={{
                              color: '#0072c6',
                              fontWeight: 'medium',
                              fontSize: isMobile ? '0.7rem' : '0.8rem',
                            }}
                          >
                            {row.Group}
                          </Typography>
                        </Box>
                      </Box>
                    </TableCell>
                  )}

                  {/* Time In/Out column */}
                  <TableCell
                    sx={{
                      borderRight: '1px solid #ddd',
                      padding: isMobile ? '4px 6px' : '6px 10px',
                      borderBottom: '1px solid #ddd',
                    }}
                  >
                    <Box
                      sx={{
                        display: 'flex',
                        flexDirection: 'column',
                        gap: 0.5,
                      }}
                    >
                      <Box
                        sx={{
                          display: 'flex',
                          alignItems: 'center',
                          justifyContent: 'space-between',
                        }}
                      >
                        <Typography
                          variant="body2"
                          sx={{
                            color: '#666',
                            fontSize: isMobile ? '0.7rem' : '0.8rem',
                          }}
                        >
                          Time-In
                        </Typography>
                        <Typography
                          variant="body2"
                          sx={{
                            color: '#0072c6',
                            fontWeight: 'medium',
                            fontSize: isMobile ? '0.7rem' : '0.8rem',
                          }}
                        >
                          {row.TimeIn}
                        </Typography>
                        <Typography
                          variant="body2"
                          sx={{
                            color: '#666',
                            fontSize: isMobile ? '0.7rem' : '0.8rem',
                            marginLeft: isMobile ? 1 : 2,
                          }}
                        >
                          Time-Out
                        </Typography>
                        <Typography
                          variant="body2"
                          sx={{
                            color: '#0072c6',
                            fontWeight: 'medium',
                            fontSize: isMobile ? '0.7rem' : '0.8rem',
                          }}
                        >
                          {row.TimeOut}
                        </Typography>
                      </Box>

                      <Box sx={{ display: 'flex', flexDirection: 'column', gap: 0.5, mt: 1 }}>
                        {/* 1. Day Status */}
                        <Box sx={{ display: 'flex', alignItems: 'center' }}>
                          <Typography
                            variant="body2"
                            sx={{
                              color: '#666',
                              fontSize: isMobile ? '0.7rem' : '0.8rem',
                              width: '120px',
                              minWidth: '120px',
                            }}
                          >
                            Day Status
                          </Typography>
                          <Typography
                            variant="body2"
                            sx={{
                              color: getStatusColor(row.Status),
                              fontWeight: 'medium',
                              fontSize: isMobile ? '0.7rem' : '0.8rem',
                            }}
                          >
                            {row.Status}
                          </Typography>
                        </Box>

                        {/* 2. Other Status */}
                        {((row.LeaveTrack && row.LeaveTrack.length > 0) ||
                          (row.TravelTrack && row.TravelTrack.length > 0)) && (
                            <Box
                              sx={{ display: 'flex', alignItems: 'flex-start' }}
                            >
                              <Typography
                                variant="body2"
                                sx={{
                                  color: '#666',
                                  fontSize: isMobile ? '0.7rem' : '0.8rem',
                                  width: '120px',
                                  minWidth: '120px',
                                }}
                              >
                                Other Status
                              </Typography>
                              <Box sx={{ flex: 1 }}>
                                {[
                                  ...(row.LeaveTrack || [])
                                    .filter(lt => lt)
                                    .map(lt => {
                                      const extendedLeaveData = lt as any;
                                      const halfdayInfo = extendedLeaveData?.StartCategoryLabel?.includes(
                                        '(Halfday)'
                                      )
                                        ? extendedLeaveData.StartCategoryLabel
                                        : extendedLeaveData?.EndCategoryLabel?.includes(
                                          '(Halfday)'
                                        )
                                          ? extendedLeaveData.EndCategoryLabel
                                          : '';
                                      const halfDayStr = halfdayInfo
                                        ? ` [${halfdayInfo}]`
                                        : '';
                                      return `${lt.LeaveTypeName}${halfDayStr} - ${lt.ReferenceNo} (${lt.ApprovalStatus})`;
                                    }),
                                  ...(row.TravelTrack || [])
                                    .filter(tt => tt)
                                    .map(
                                      tt =>
                                        `${tt.TravelTypeName} Travel - ${tt.ReferenceNo} (${tt.ApprovalStatus})`
                                    ),
                                ].map((status, idx) => (
                                  <Typography
                                    key={idx}
                                    variant="body2"
                                    sx={{
                                      color: '#0072c6',
                                      fontWeight: 'medium',
                                      fontSize: isMobile ? '0.7rem' : '0.8rem',
                                      display: 'block',
                                    }}
                                  >
                                    {status}
                                  </Typography>
                                ))}
                              </Box>
                            </Box>
                          )}

                        {/* 3. T & A Status */}
                        {(row as any).ReferenceNo && (
                          <Box sx={{ display: 'flex', alignItems: 'center' }}>
                            <Typography
                              variant="body2"
                              sx={{
                                color: '#666',
                                fontSize: isMobile ? '0.7rem' : '0.8rem',
                                width: '120px',
                                minWidth: '120px',
                              }}
                            >
                              T & A Status
                            </Typography>
                            <Typography
                              variant="body2"
                              sx={{
                                color: '#0072c6',
                                fontWeight: 'medium',
                                fontSize: isMobile ? '0.7rem' : '0.8rem',
                              }}
                            >
                              {`${row.Status} - ${(row as any).ReferenceNo}${row.TAStatus
                                ? ' - ' + row.TAStatus
                                : ''
                                }`}
                            </Typography>
                          </Box>
                        )}

                        {/* 4. Submission Status */}
                        {row.TAStatus && (
                          <Box sx={{ display: 'flex', alignItems: 'center' }}>
                            <Typography
                              variant="body2"
                              sx={{
                                color: '#666',
                                fontSize: isMobile ? '0.7rem' : '0.8rem',
                                width: '120px',
                                minWidth: '120px',
                              }}
                            >
                              Submission Status
                            </Typography>
                            <StatusIndicator
                              sx={{ textTransform: 'capitalize' }}
                              type={mapStatusToIndicatorType(
                                row.TAStatus
                              )}
                              label={row.TAStatus}
                            />
                          </Box>
                        )}
                      </Box>
                      {row.DeductionStatus === 'Deducted' && (
                        <>
                          <Box
                            sx={{
                              display: 'flex',
                              gap: 1,
                              alignItems: 'center',
                            }}
                          >
                            <Typography
                              variant="body2"
                              sx={{
                                color: '#666',
                                fontSize: isMobile ? '0.7rem' : '0.8rem',
                              }}
                            >
                              Deduction Status {' : '}
                            </Typography>

                            <StatusIndicator
                              sx={{ textTransform: 'capitalize' }}
                              type={mapStatusToIndicatorType(
                                row.DeductionStatus
                              )}
                              label={row.DeductionStatus}
                            />
                          </Box>
                        </>
                      )}
                    </Box>
                  </TableCell>

                  {/* Update Attendance column */}
                  {columnVisibility.timeInOut && (
                    <TableCell
                      sx={{
                        bgcolor: '#fce4d6',
                        borderRight: '1px solid #ddd',
                        borderBottom: '1px solid #ddd',
                        padding: isMobile ? '4px 6px' : '6px 10px',
                        verticalAlign: 'top',
                        position: 'relative',
                      }}
                    >
                      <Box
                        sx={{
                          display: 'flex',
                          flexDirection: 'column',
                          gap: 1,
                        }}
                      >
                        {/* First row: Time-In and Reason */}
                        <Box
                          sx={{
                            display: 'flex',
                            alignItems: 'center',
                            flexWrap: isMobile ? 'wrap' : 'nowrap',
                            gap: isMobile ? 1 : 0,
                          }}
                        >
                          <Typography
                            variant="body2"
                            sx={{
                              fontWeight: 'medium',
                              fontSize: isMobile ? '0.7rem' : '0.8rem',
                              width: inputSizes.labelWidth,
                              minWidth: inputSizes.labelWidth,
                            }}
                          >
                            Time In
                          </Typography>
                          <TextField
                            variant="outlined"
                            size="small"
                            placeholder="Time-In"
                            disabled={
                              !shouldEnableForHalfday(row) && (
                                shouldDisableRow(row) ||
                                shouldDisableField(row, index)
                              )
                            }
                            value={editedData[index]?.timeIn || ''}
                            onChange={e =>
                              handleInputChange(index, 'timeIn', e.target.value)
                            }
                            sx={{
                              backgroundColor: '#fff',
                              width: inputSizes.timeField,
                              '& .MuiOutlinedInput-root': {
                                fontSize: isMobile ? '0.7rem' : '0.75rem',
                                borderRadius: '4px',
                              },
                            }}
                            inputProps={{
                              style: {
                                padding: isMobile ? '4px 6px' : '6px 8px',
                                height: isMobile ? '8px' : '10px',
                                textAlign: 'center',
                              },
                              maxLength: 5,
                              pattern: '[0-2][0-9]:[0-5][0-9]',
                              inputMode: 'numeric',
                            }}
                          />

                          <Typography
                            variant="body2"
                            sx={{
                              fontWeight: 'medium',
                              fontSize: isMobile ? '0.7rem' : '0.8rem',
                              marginLeft: inputSizes.spacing,
                              width: inputSizes.justLabelWidth,
                              minWidth: inputSizes.justLabelWidth,
                            }}
                          >
                            Reason
                          </Typography>
                          <Select
                            displayEmpty
                            size="small"
                            variant="outlined"
                            value={
                              row.Status === 'Absent'
                                ? getValidReasonValue(row, index)
                                : getValidReasonValue(row, index) ||
                                row.TrackReason
                            }
                            onChange={e =>
                              handleReasonChange(index, e.target.value, row)
                            }
                            disabled={
                              !shouldEnableForHalfday(row) && (
                                shouldDisableRow(row) ||
                                shouldDisableReasonField(row)
                              )
                            }
                            renderValue={selected => {
                              if (!selected) {
                                return (
                                  <span
                                    style={{
                                      fontSize: isMobile ? '0.7rem' : '0.75rem',
                                    }}
                                  >
                                    {row.Status === 'Absent'
                                      ? 'Please select the Reason'
                                      : 'Select Reason'}
                                  </span>
                                );
                              }
                              return selected;
                            }}
                            sx={{
                              backgroundColor:
                                shouldDisableRow(row) ||
                                  shouldDisableReasonField(row)
                                  ? '#f5f5f5'
                                  : '#fff',
                              flex: 1,
                              '& .MuiSelect-select': {
                                fontSize: isMobile ? '0.7rem' : '0.75rem',
                                padding: isMobile ? '4px 6px' : '6px 8px',
                                height: isMobile ? '8px' : '10px',
                              },
                            }}
                          >
                            <MenuItem disabled value="">
                              Select Reason
                            </MenuItem>
                            {getReasonOptions(row).map(option => (
                              <MenuItem
                                key={option}
                                value={option}
                                sx={{
                                  fontSize: isMobile ? '0.7rem' : '0.75rem',
                                }}
                              >
                                {option}
                              </MenuItem>
                            ))}
                          </Select>
                        </Box>

                        {/* Second row: Time-Out and Justification */}
                        <Box
                          sx={{
                            display: 'flex',
                            alignItems: 'center',
                            flexWrap: isMobile ? 'wrap' : 'nowrap',
                            gap: isMobile ? 1 : 0,
                          }}
                        >
                          <Typography
                            variant="body2"
                            sx={{
                              fontWeight: 'medium',
                              fontSize: isMobile ? '0.7rem' : '0.8rem',
                              width: inputSizes.labelWidth,
                              minWidth: inputSizes.labelWidth,
                            }}
                          >
                            Time Out
                          </Typography>
                          <TextField
                            variant="outlined"
                            size="small"
                            placeholder="Time-Out"
                            disabled={
                              !shouldEnableForHalfday(row) && (
                                shouldDisableRow(row) ||
                                shouldDisableField(row, index)
                              )
                            }
                            value={editedData[index]?.timeOut || ''}
                            onChange={e =>
                              handleInputChange(
                                index,
                                'timeOut',
                                e.target.value
                              )
                            }
                            sx={{
                              backgroundColor: '#fff',
                              width: inputSizes.timeField,
                              '& .MuiOutlinedInput-root': {
                                fontSize: isMobile ? '0.7rem' : '0.75rem',
                                borderRadius: '4px',
                              },
                            }}
                            inputProps={{
                              style: {
                                padding: isMobile ? '4px 6px' : '6px 8px',
                                height: isMobile ? '8px' : '10px',
                                textAlign: 'center',
                              },
                              maxLength: 5,
                              pattern: '[0-2][0-9]:[0-5][0-9]',
                              inputMode: 'numeric',
                            }}
                          />

                          <Typography
                            variant="body2"
                            sx={{
                              fontWeight: 'medium',
                              fontSize: isMobile ? '0.7rem' : '0.8rem',
                              marginLeft: inputSizes.spacing,
                              width: inputSizes.justLabelWidth,
                              minWidth: inputSizes.justLabelWidth,
                            }}
                          >
                            Justfication
                          </Typography>
                          <TextField
                            variant="outlined"
                            size="small"
                            placeholder="Justification"
                            value={
                              editedData[index]?.justification ||
                              row.TrackJustification
                            }
                            onChange={e =>
                              handleInputChange(
                                index,
                                'justification',
                                e.target.value
                              )
                            }
                            disabled={
                              !shouldEnableForHalfday(row) && (
                                shouldDisableRow(row) ||
                                isJustificationDisabled(row, index)
                              )
                            }
                            sx={{
                              backgroundColor: isJustificationDisabled(
                                row,
                                index
                              )
                                ? '#f5f5f5'
                                : '#fff',
                              flex: 1,
                              '& .MuiOutlinedInput-root': {
                                fontSize: isMobile ? '0.7rem' : '0.75rem',
                                borderRadius: '4px',
                                overflow: 'visible',
                                '& .MuiInputBase-input': {
                                  overflow: 'visible',
                                  textOverflow: 'visible',
                                  whiteSpace: 'normal',
                                  wordBreak: 'break-word',
                                },
                              },
                            }}
                            inputProps={{
                              style: {
                                padding: isMobile ? '4px 6px' : '6px 8px',
                                height: isMobile ? '10px' : '15px',
                                overflow: 'visible',
                              },
                            }}
                          />
                        </Box>

                        {/* Overnight-specific fields */}
                        {editedData[index]?.reason === 'Overnight' && (
                          <Box
                            sx={{
                              display: 'flex',
                              flexDirection: 'column',
                              gap: 1,
                              mt: 1,
                              p: 1,
                              border: '1px solid #ddd',
                              borderRadius: '4px',
                              boxShadow: '0 2px 5px rgba(0,0,0,0.1)',
                              // backgroundColor: '#f9f9f9',
                            }}
                          >
                            <Typography
                              variant="body2"
                              sx={{
                                fontWeight: 'bold',
                                fontSize: isMobile ? '0.7rem' : '0.8rem',
                                color: '#0072c6',
                                mb: 0.5,
                              }}
                            >
                              Overnight Options
                            </Typography>

                            {/* Two-column layout: Checkboxes on left, Next Day Times on right */}
                            <Box
                              sx={{
                                display: 'flex',
                                gap: 2,
                                alignItems: 'flex-start',
                              }}
                            >
                              {/* Left column - Checkboxes */}
                              <Box
                                sx={{
                                  display: 'flex',
                                  flexDirection: 'column',
                                  gap: 0.5,
                                  flex: 1,
                                }}
                              >
                                <FormControlLabel
                                  control={
                                    <Checkbox
                                      checked={
                                        editedData[index]?.isReEntry || false
                                      }
                                      onChange={e =>
                                        handleOvernightCheckboxChange(
                                          index,
                                          'isReEntry',
                                          e.target.checked
                                        )
                                      }
                                      size="small"
                                      sx={{ color: 'rgb(0, 131, 194)' }}
                                    />
                                  }
                                  label={
                                    <Typography
                                      variant="body2"
                                      sx={{
                                        fontSize: isMobile
                                          ? '0.7rem'
                                          : '0.75rem',
                                      }}
                                    >
                                      Re-Entry
                                    </Typography>
                                  }
                                />

                                <FormControlLabel
                                  control={
                                    <Checkbox
                                      checked={
                                        editedData[index]?.isOvernightRestDay ||
                                        false
                                      }
                                      onChange={e =>
                                        handleOvernightCheckboxChange(
                                          index,
                                          'isOvernightRestDay',
                                          e.target.checked
                                        )
                                      }
                                      size="small"
                                      sx={{ color: 'rgb(0, 131, 194)' }}
                                    />
                                  }
                                  label={
                                    <Typography
                                      variant="body2"
                                      sx={{
                                        fontSize: isMobile
                                          ? '0.7rem'
                                          : '0.75rem',
                                      }}
                                    >
                                      Overnight Rest Day
                                    </Typography>
                                  }
                                />
                              </Box>

                              {/* Right column - Next Day Time Fields - Only show if Re-Entry is checked */}
                              {editedData[index]?.isReEntry && (
                                <Box
                                  sx={{
                                    display: 'flex',
                                    flexDirection: 'column',
                                    gap: 1,
                                    flex: 1,
                                  }}
                                >

                                  {/* Next Day Time In */}
                                  <Box
                                    sx={{
                                      display: 'flex',
                                      alignItems: 'center',
                                      gap: 1,
                                    }}
                                  >
                                    <Typography
                                      variant="body2"
                                      sx={{
                                        fontWeight: 'medium',
                                        fontSize: isMobile
                                          ? '0.7rem'
                                          : '0.8rem',
                                        width: 140,
                                        minWidth: 140,
                                      }}
                                    >
                                      Time In <strong>(Next Day)</strong>
                                    </Typography>
                                    <TextField
                                      variant="outlined"
                                      size="small"
                                      placeholder="HH:MM"
                                      value={
                                        editedData[index]?.nextDayTimeIn || ''
                                      }
                                      onChange={e =>
                                        handleInputChange(
                                          index,
                                          'nextDayTimeIn',
                                          e.target.value
                                        )
                                      }
                                      sx={{
                                        backgroundColor: '#fff',
                                        width: inputSizes.timeField,
                                        '& .MuiOutlinedInput-root': {
                                          fontSize: isMobile
                                            ? '0.7rem'
                                            : '0.75rem',
                                          borderRadius: '4px',
                                        },
                                      }}
                                      inputProps={{
                                        style: {
                                          padding: isMobile
                                            ? '4px 6px'
                                            : '6px 8px',
                                          height: isMobile ? '8px' : '10px',
                                          textAlign: 'center',
                                        },
                                        maxLength: 5,
                                        pattern: '[0-2][0-9]:[0-5][0-9]',
                                        inputMode: 'numeric',
                                      }}
                                    />
                                  </Box>

                                  {/* Next Day Time Out */}
                                  <Box
                                    sx={{
                                      display: 'flex',
                                      alignItems: 'center',
                                      gap: 1,
                                    }}
                                  >
                                    <Typography
                                      variant="body2"
                                      sx={{
                                        fontWeight: 'medium',
                                        fontSize: isMobile
                                          ? '0.7rem'
                                          : '0.8rem',
                                        width: 140,
                                        minWidth: 140,
                                      }}
                                    >
                                      Time Out <strong>(Next Day)</strong>
                                    </Typography>
                                    <TextField
                                      variant="outlined"
                                      size="small"
                                      placeholder="HH:MM"
                                      value={
                                        editedData[index]?.nextDayTimeOut || ''
                                      }
                                      onChange={e =>
                                        handleInputChange(
                                          index,
                                          'nextDayTimeOut',
                                          e.target.value
                                        )
                                      }
                                      sx={{
                                        backgroundColor: '#fff',
                                        width: inputSizes.timeField,
                                        '& .MuiOutlinedInput-root': {
                                          fontSize: isMobile
                                            ? '0.7rem'
                                            : '0.75rem',
                                          borderRadius: '4px',
                                        },
                                      }}
                                      inputProps={{
                                        style: {
                                          padding: isMobile
                                            ? '4px 6px'
                                            : '6px 8px',
                                          height: isMobile ? '8px' : '10px',
                                          textAlign: 'center',
                                        },
                                        maxLength: 5,
                                        pattern: '[0-2][0-9]:[0-5][0-9]',
                                        inputMode: 'numeric',
                                      }}
                                    />
                                  </Box>
                                </Box>
                              )}
                            </Box>
                          </Box>
                        )}
                      </Box>

                      {/* Action icons that appear on hover */}
                      {hoveredRow === index && (
                        <Box
                          sx={{
                            position: 'absolute',
                            top: '5px',
                            right: '5px',
                            display: 'flex',
                            gap: 0.5,
                            backgroundColor: 'rgba(255, 255, 255, 0.9)',
                            padding: '4px',
                            borderRadius: '4px',
                            boxShadow: '0 2px 5px rgba(0,0,0,0.1)',
                            zIndex: 10,
                          }}
                        >
                          {getActions(
                            row,
                            isAttachmentEnabled(
                              index,
                              editedData[index]?.reason || '',
                              row.Status
                            )
                          ).map((action, actionIndex) => (
                            <Tooltip
                              key={actionIndex}
                              title={action.label}
                              placement="top"
                            >
                              <CustomIconButton
                                size="small"
                                color={(action.color as any) || 'default'}
                                onClick={action.onClick}
                                disabled={action.disabled}
                                sx={{
                                  padding: '4px',
                                  fontSize: '1rem',
                                  opacity: action.disabled ? 0.4 : 1,
                                  pointerEvents: action.disabled
                                    ? 'none'
                                    : 'auto',
                                  '&:hover': {
                                    backgroundColor: action.disabled
                                      ? 'transparent'
                                      : 'rgba(0, 0, 0, 0.08)',
                                  },
                                }}
                              >
                                {action.icon}
                              </CustomIconButton>
                            </Tooltip>
                          ))}
                        </Box>
                      )}

                      {(() => {
                        const rowKey = generateRowKey(row);
                        const status = autosaveStatus[rowKey];
                        const dataAge = getDataAge(rowKey);

                        // Common responsive styles
                        // Updated baseStatusStyle with larger dimensions
                        const baseStatusStyle = {
                          position: 'absolute',
                          top: isMobile ? 1 : 2,
                          left: isMobile ? 1 : 2,
                          display: 'flex',
                          alignItems: 'center',
                          gap: isMobile ? 0.75 : 1,
                          padding: isMobile ? '3px 6px' : '4px 8px',
                          borderRadius: '8px',
                          fontSize: isMobile ? '0.75rem' : '0.8rem',
                          fontWeight: '500',
                          boxShadow:
                            '0 1px 3px rgba(0,0,0,0.12), 0 1px 2px rgba(0,0,0,0.24)',
                          backdropFilter: 'blur(8px)',
                          zIndex: 100,
                          maxWidth: isMobile ? '100px' : '140px',
                          minWidth: isMobile ? '70px' : '90px',
                          transition: 'all 0.2s ease-in-out',
                          '&:hover': {
                            transform: 'translateY(-1px)',
                            boxShadow:
                              '0 2px 6px rgba(0,0,0,0.15), 0 2px 4px rgba(0,0,0,0.3)',
                          },
                        };

                        if (status === 'saving') {
                          return (
                            <Box
                              sx={{
                                ...baseStatusStyle,
                                background:
                                  'linear-gradient(135deg, rgba(33, 150, 243, 0.95) 0%, rgba(30, 136, 229, 0.95) 100%)',
                                color: '#ffffff',
                                border: '1px solid rgba(33, 150, 243, 0.3)',
                              }}
                            >
                              <CircularProgress
                                size={isMobile ? 8 : 10}
                                sx={{
                                  color: '#ffffff',
                                  '& .MuiCircularProgress-circle': {
                                    strokeLinecap: 'round',
                                  },
                                }}
                              />
                              <span
                                style={{
                                  whiteSpace: 'nowrap',
                                  overflow: 'hidden',
                                  textOverflow: 'ellipsis',
                                  textShadow: '0 1px 2px rgba(0,0,0,0.2)',
                                }}
                              >
                                {isMobile ? 'Saving...' : 'Saving...'}
                              </span>
                            </Box>
                          );
                        }

                        if (status === 'saved') {
                          return (
                            <Box
                              sx={{
                                ...baseStatusStyle,
                                background:
                                  'linear-gradient(135deg, rgba(76, 175, 80, 0.95) 0%, rgba(67, 160, 71, 0.95) 100%)',
                                color: '#ffffff',
                                border: '1px solid rgba(76, 175, 80, 0.3)',
                                animation: 'pulse 0.5s ease-in-out',
                                '@keyframes pulse': {
                                  '0%': { transform: 'scale(1)' },
                                  '50%': { transform: 'scale(1.05)' },
                                  '100%': { transform: 'scale(1)' },
                                },
                              }}
                            >
                              <Box
                                sx={{
                                  fontSize: isMobile ? '0.7rem' : '0.8rem',
                                  filter:
                                    'drop-shadow(0 1px 1px rgba(0,0,0,0.3))',
                                }}
                              >
                                ✓
                              </Box>
                              <span
                                style={{
                                  whiteSpace: 'nowrap',
                                  overflow: 'hidden',
                                  textOverflow: 'ellipsis',
                                  textShadow: '0 1px 2px rgba(0,0,0,0.2)',
                                }}
                              >
                                {isMobile ? 'Saved' : 'Saved'}
                              </span>
                            </Box>
                          );
                        }

                        if (status === 'error') {
                          return (
                            <Box
                              sx={{
                                ...baseStatusStyle,
                                background:
                                  'linear-gradient(135deg, rgba(244, 67, 54, 0.95) 0%, rgba(229, 57, 53, 0.95) 100%)',
                                color: '#ffffff',
                                border: '1px solid rgba(244, 67, 54, 0.3)',
                                animation: 'shake 0.5s ease-in-out',
                                '@keyframes shake': {
                                  '0%, 100%': { transform: 'translateX(0)' },
                                  '10%, 30%, 50%, 70%, 90%': {
                                    transform: 'translateX(-2px)',
                                  },
                                  '20%, 40%, 60%, 80%': {
                                    transform: 'translateX(2px)',
                                  },
                                },
                              }}
                            >
                              <Box
                                sx={{
                                  fontSize: isMobile ? '0.7rem' : '0.8rem',
                                  filter:
                                    'drop-shadow(0 1px 1px rgba(0,0,0,0.3))',
                                }}
                              >
                                ⚠
                              </Box>
                              <span
                                style={{
                                  whiteSpace: 'nowrap',
                                  overflow: 'hidden',
                                  textOverflow: 'ellipsis',
                                  textShadow: '0 1px 2px rgba(0,0,0,0.2)',
                                }}
                              >
                                {isMobile ? 'Error' : 'Error'}
                              </span>
                            </Box>
                          );
                        }

                        // Show data age if data exists and is older than 1 hour
                        if (
                          dataAge &&
                          (dataAge.days > 0 || dataAge.hours > 0)
                        ) {
                          const ageText =
                            dataAge.days > 0
                              ? `${dataAge.days}d ago`
                              : `${dataAge.hours}h ago`;

                          return (
                            <Tooltip
                              title={`Autosaved data from ${ageText}. Data expires in ${EXPIRY_DAYS} days.`}
                              placement="top"
                              componentsProps={{
                                tooltip: {
                                  sx: {
                                    bgcolor: 'rgba(0, 0, 0, 0.8)',
                                    color: '#ffffff',
                                    fontSize: '0.75rem',
                                    borderRadius: '6px',
                                    backdropFilter: 'blur(8px)',
                                  },
                                },
                              }}
                            >
                              <Box
                                sx={{
                                  ...baseStatusStyle,
                                  background:
                                    'linear-gradient(135deg, rgba(156, 39, 176, 0.9) 0%, rgba(142, 36, 170, 0.9) 100%)',
                                  color: '#ffffff',
                                  border: '1px solid rgba(156, 39, 176, 0.3)',
                                  cursor: 'help',
                                  '&:hover': {
                                    ...baseStatusStyle['&:hover'],
                                    background:
                                      'linear-gradient(135deg, rgba(156, 39, 176, 1) 0%, rgba(142, 36, 170, 1) 100%)',
                                  },
                                }}
                              >
                                <Box
                                  sx={{
                                    fontSize: isMobile ? '0.65rem' : '0.7rem',
                                    filter:
                                      'drop-shadow(0 1px 1px rgba(0,0,0,0.3))',
                                  }}
                                >
                                  📁
                                </Box>
                                <span
                                  style={{
                                    whiteSpace: 'nowrap',
                                    overflow: 'hidden',
                                    textOverflow: 'ellipsis',
                                    textShadow: '0 1px 2px rgba(0,0,0,0.2)',
                                  }}
                                >
                                  {isMobile ? ageText : ageText}
                                </span>
                              </Box>
                            </Tooltip>
                          );
                        }

                        return null;
                      })()}
                    </TableCell>
                  )}
                </TableRow>
              ))}
            </TableBody>
          </Table>
        </TableContainer>

        {/* Pagination Controls */}
        <Box
          sx={{
            borderTop: '1px solid #ddd',
            backgroundColor: '#f8f9fa',
            px: 2,
            py: 0.5,
            display: 'flex',
            justifyContent: 'space-between',
            alignItems: 'center',
            flexWrap: 'wrap',
            gap: 2,
            minHeight: '40px',
          }}
        >
          {/* Left side - Items per page and showing info */}
          <Box
            sx={{
              display: 'flex',
              alignItems: 'center',
              gap: 2,
              flexWrap: 'wrap',
            }}
          >
            <Box sx={{ display: 'flex', alignItems: 'center', gap: 1 }}>
              <Typography
                variant="body2"
                sx={{ fontSize: '0.875rem', color: '#666' }}
              >
                Show
              </Typography>
              <FormControl size="small" sx={{ minWidth: 60 }}>
                <Select
                  value={pageSize}
                  onChange={handlePageSizeChange}
                  sx={{
                    fontSize: '0.875rem',
                    backgroundColor: 'white',
                    '& .MuiSelect-select': {
                      padding: '4px 8px',
                    },
                  }}
                >
                  {pageSizeOptions.map(option => (
                    <MenuItem
                      key={option}
                      value={option}
                      sx={{ fontSize: '0.875rem' }}
                    >
                      {option}
                    </MenuItem>
                  ))}
                </Select>
              </FormControl>
              <Typography
                variant="body2"
                sx={{ fontSize: '0.875rem', color: '#666' }}
              >
                Per Page
              </Typography>
            </Box>

            <Typography
              variant="body2"
              sx={{ fontSize: '0.875rem', color: '#666' }}
            >
              {totalCount > 0
                ? `${startItem}-${endItem} of ${totalCount}`
                : '0 of 0'}
            </Typography>
          </Box>

          {/* Right side - Pagination */}
          <Box sx={{ display: 'flex', alignItems: 'center', gap: 2 }}>
            <Pagination
              count={totalPages}
              page={page}
              onChange={handlePageChange}
              color="primary"
              size={isMobile ? 'small' : 'medium'}
              showFirstButton
              showLastButton
              sx={{
                '& .MuiPaginationItem-root': {
                  fontSize: isMobile ? '0.75rem' : '0.875rem',
                },
              }}
            />
          </Box>
        </Box>
      </Box>
    </Box>
  );
};

export default AttendanceTable;
