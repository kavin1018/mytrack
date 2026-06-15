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

import { Popover, FormControlLabel, IconButton } from '@mui/material';
import SettingsIcon from '@mui/icons-material/Settings';
import { Checkbox } from '@mui/material';

import { Button } from '@mui/material';
import { IconButton as CustomIconButton } from '@mui/material';
import { getAllItems } from '@api/user/update'; // Adjust path as needed
import {
  AttendanceSubmissionPayload,
  DraftSubmissionItem,
  getDraftSubmissions,
} from '@api/user/todoUpdateView';
import { faUnderline } from '@fortawesome/free-solid-svg-icons';

interface ColumnVisibility {
  sno: boolean;
  dateDay: boolean;
  timeInOut: boolean;
  updateAttendance: boolean;
}
interface CheckboxState {
  [rowId: string]: boolean;
}

// Define an interface for the edited data
interface EditedRowData {
  timeIn?: string;
  timeOut?: string;
  reason?: string;
  justification?: string;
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
  onClick?: () => void;
};

// Define the API response interface
interface AttendanceRecord {
  Id: number;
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
  EmployeeId?: string; // Add this field
  isDraft?: boolean; // Add this field
  FileInfoId?: string; // Add this field
  ApproverFileInfoId?: string; // Add this field
}

// Define the props interface for AttendanceTable
interface AttendanceTableProps {
  getActions: (row: any) => ActionItem[];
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
  todoId?: string | null; // Add this new prop
}

const AttendanceTable: React.FC<AttendanceTableProps> = ({
  getActions,
  maxHeight = '500px',
  dateRange,
  includePublicHoliday = false,
  includePresent = true, // Add this prop with default value
  shouldRefresh = false,
  manualRefreshTrigger = 0,
  onDataLoaded,
  onEditedDataChange,
  selectedEmployeeId,
  todoId = '',
  isHR = false,
  onCountsLoaded,
}) => {
  const theme = useTheme();
  const isMobile = useMediaQuery(theme.breakpoints.down('sm'));
  const isTablet = useMediaQuery(theme.breakpoints.between('sm', 'md'));

  const [columnVisibility, setColumnVisibility] = useState<ColumnVisibility>({
    sno: true,
    dateDay: true,
    timeInOut: true,
    updateAttendance: true,
  });

  const [settingsAnchorEl, setSettingsAnchorEl] =
    useState<HTMLButtonElement | null>(null);
  const [viewOnly, setViewOnly] = useState(true);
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
  // draft datas

  const [draftData, setDraftData] = useState<DraftSubmissionItem[]>([]);
  const [hasDraftData, setHasDraftData] = useState(false);

  // Add this function to merge draft data with attendance data
  // Add this function to merge draft data with attendance data
  const mergeDraftWithAttendance = (
    attendanceData: AttendanceRecord[],
    draftData: DraftSubmissionItem[]
  ) => {
    return attendanceData.map(attendanceRow => {
      // Find matching draft item using the new Id format from API
      const draftItem = draftData.find(
        draft => draft.Id === attendanceRow.Id.toString()
      );

      if (draftItem) {
        return {
          ...attendanceRow,
          TimeIn: draftItem.UpdatedTimeIn || attendanceRow.TimeIn,
          TimeOut: draftItem.UpdatedTimeOut || attendanceRow.TimeOut,
          Status: draftItem.OStatus || attendanceRow.Status,
          Reason: draftItem.Reason || attendanceRow.Reason,
          Justification: draftItem.Justification || attendanceRow.Justification,
          FileInfoId: draftItem.FileInfoId || attendanceRow.FileInfoId || '',
          ApproverFileInfoId: draftItem.ApproverFileInfoId || attendanceRow.ApproverFileInfoId || '',
          isDraft: true, // Flag to identify draft items
        };
      }

      return attendanceRow;
    });
  };

  //

  // State for attendance data
  const [attendanceData, setAttendanceData] = useState<AttendanceRecord[]>([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [totalCount, setTotalCount] = useState(0);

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
      const currentPageRowIds = attendanceData.map(row => row.Id.toString());
      const allCurrentPageSelected =
        currentPageRowIds.length > 0 &&
        currentPageRowIds.every(id => newState[id] === true);
      setSelectAll(allCurrentPageSelected);

      return newState;
    });
  };

  // Add this function to handle select all checkbox
  const handleSelectAllChange = (checked: boolean) => {
    const currentPageRowIds = attendanceData.map(row => row.Id.toString());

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

      if (!todoId) {
        setAttendanceData([]);
        setTotalCount(0);
        setLoading(false);
        return;
      }

      // Fetch draft data directly
      const draftResponse = await getDraftSubmissions(todoId);

      const draftItems = Array.isArray(draftResponse.data)
        ? draftResponse.data
        : draftResponse.data
        ? [draftResponse.data]
        : [];

      const transformedData: AttendanceRecord[] = draftItems.map(
        (draftItem: any) => {
          // Safe date formatting function
          const formatDate = (dateString: string | undefined): string => {
            if (!dateString) return '';
            const date = new Date(dateString);
            if (isNaN(date.getTime())) return '';
            const day = date.getDate();
            const month = date.getMonth() + 1; // months are 0-indexed
            const year = date.getFullYear();
            return `${day}/${month}/${year}`;
          };

          // Safe string conversion function
          const safeString = (value: any): string => {
            return value ? String(value) : '';
          };

          // Debug: Log ApproverFileInfoId from draftItem
          if (draftItem.ApproverFileInfoId) {
            console.log('DraftItem ApproverFileInfoId found:', {
              ApproverFileInfoId: draftItem.ApproverFileInfoId,
              type: typeof draftItem.ApproverFileInfoId,
              draftItemId: draftItem.Id
            });
          }

          const result = {
            Id:
              parseInt(String(draftItem.Id).replace(/\D/g, '')) ||
              draftItem.SubmissionId ||
              0,
            Date: formatDate(draftItem.Date),
            Day: safeString(draftItem.Day),
            Shift: safeString(draftItem.Shift),
            Group: safeString(draftItem.Group),
            TimeIn: safeString(draftItem.OriginalTimeIn),
            TimeOut: safeString(draftItem.OriginalTimeOut),
            Status: safeString(draftItem.OStatus),
            ScheduleTimeIn: safeString(draftItem.UpdatedTimeIn),
            ScheduleTimeOut: safeString(draftItem.UpdatedTimeOut),
            OStatus: draftItem.OStatus,
            Reason: safeString(draftItem.Reason),
            Justification: safeString(draftItem.Justification),
            Attachment: '',
            EmployeeId: safeString(draftItem.EmployeeID),
            isDraft: true,
            FileInfoId: safeString(draftItem.FileInfoId),
            ApproverFileInfoId: safeString(draftItem.ApproverFileInfoId),
            referenceNo: safeString(draftItem.ReferenceNo),
          };

          // Debug: Log the transformed result
          if (result.ApproverFileInfoId) {
            console.log('Transformed ApproverFileInfoId:', {
              ApproverFileInfoId: result.ApproverFileInfoId,
              Id: result.Id
            });
          }

          return result;
        }
      );

      setAttendanceData(transformedData);
    } catch (err) {
      console.error('Error fetching draft data:', err);
      setError('Failed to load draft data');
      setAttendanceData([]);
      setTotalCount(0);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    if (todoId) {
      fetchAttendanceData();
    }
  }, [todoId, manualRefreshTrigger]);

  useEffect(() => {
    if (attendanceData.length > 0) {
      const currentPageRowIds = attendanceData.map(row => row.Id.toString());
      // Check if ALL rows on current page are selected
      const allCurrentPageSelected =
        currentPageRowIds.length > 0 &&
        currentPageRowIds.every(id => selectedRows[id] === true);
      setSelectAll(allCurrentPageSelected);
    } else {
      setSelectAll(false);
    }
  }, [attendanceData, selectedRows]);

  // Call onEditedDataChange when editedData changes
  useEffect(() => {
    if (onEditedDataChange) {
      // Create a more persistent way to track edited data
      const editedDataWithIds: Record<string, any> = {};

      Object.entries(editedData).forEach(([index, edited]) => {
        const rowIndex = parseInt(index);
        const row = attendanceData[rowIndex]; // Store the row in a variable
        if (row) {
          // Check the variable instead
          editedDataWithIds[row.Id] = edited; // Now TypeScript knows row is defined
        }
      });

      onEditedDataChange(editedData, attendanceData, selectedRows);
    }
  }, [editedData, attendanceData, selectedRows]);

  const STORAGE_KEY = 'attendance_table_autosave';
  const EXPIRY_DAYS = 30; // Data will persist for 30 days

  // Function to generate a unique key for each row
  const generateRowKey = (row: AttendanceRecord) => {
    return `${row.Id}_${row.Date}_${row.Shift}`;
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
      const existingData = JSON.parse(
        localStorage.getItem(STORAGE_KEY) || '{}'
      );
      const cleanedData: any = {};
      let hasExpiredData = false;

      Object.keys(existingData).forEach(key => {
        const rowData = existingData[key];
        if (rowData.timestamp && !isDataExpired(rowData.timestamp)) {
          cleanedData[key] = rowData;
        } else {
          hasExpiredData = true;
        }
      });

      if (hasExpiredData) {
        localStorage.setItem(STORAGE_KEY, JSON.stringify(cleanedData));
      }
    } catch (error) {
      console.error('Error cleaning expired data:', error);
    }
  };

  // Function to save row data to localStorage with expiration
  const saveRowToStorage = (rowKey: string, editedData: EditedRowData) => {
    try {
      // Clean expired data before saving new data
      cleanExpiredData();

      const existingData = JSON.parse(
        localStorage.getItem(STORAGE_KEY) || '{}'
      );
      existingData[rowKey] = {
        ...editedData,
        timestamp: new Date().toISOString(),
        expiryDate: new Date(
          Date.now() + EXPIRY_DAYS * 24 * 60 * 60 * 1000
        ).toISOString(),
      };
      localStorage.setItem(STORAGE_KEY, JSON.stringify(existingData));
    } catch (error) {
      console.error('Error saving to localStorage:', error);
    }
  };

  // Function to load row data from localStorage (with expiry check)
  const loadRowFromStorage = (rowKey: string): EditedRowData | null => {
    try {
      const existingData = JSON.parse(
        localStorage.getItem(STORAGE_KEY) || '{}'
      );
      const rowData = existingData[rowKey];

      if (!rowData) return null;

      // Check if data has expired
      if (rowData.timestamp && isDataExpired(rowData.timestamp)) {
        // Remove expired data
        delete existingData[rowKey];
        localStorage.setItem(STORAGE_KEY, JSON.stringify(existingData));
        return null;
      }

      return rowData;
    } catch (error) {
      console.error('Error loading from localStorage:', error);
      return null;
    }
  };

  // Function to clear specific row from storage
  const clearRowFromStorage = (rowKey: string) => {
    try {
      const existingData = JSON.parse(
        localStorage.getItem(STORAGE_KEY) || '{}'
      );
      delete existingData[rowKey];
      localStorage.setItem(STORAGE_KEY, JSON.stringify(existingData));
    } catch (error) {
      console.error('Error clearing from localStorage:', error);
    }
  };

  // Function to clear all autosave data
  const clearAllAutosaveData = () => {
    try {
      localStorage.removeItem(STORAGE_KEY);
    } catch (error) {
      console.error('Error clearing all autosave data:', error);
    }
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

  const getReasonOptions = (row: AttendanceRecord) => {
    if (row.Reason && row.Reason !== 'Enable' && row.Reason !== 'Disable') {
      return row.Reason.split(',').map(reason => reason.trim());
    }
    // Fallback to default options if API doesn't provide reasons
    return [
      'Absent',
      'Forgot to scan',
      'Unable to scan',
      'New Joiner',
      'Rejoin',
      'Night Shift',
      'Working in Shift',
      'Work from Home (WFH)',
      'Work from Office (Non-MMHE Yard)',
      'Break Contract',
      'Absent from work',
      'HR Matters',
      'Late Comer',
    ];
  };

  // 2. Update the useEffect to populate fields when status is "Absent"
  useEffect(() => {
    cleanExpiredData();
    const newEditedData: EditedDataState = {};

    attendanceData.forEach((row, index) => {
      const rowKey = generateRowKey(row);

      // Since we're using draft data directly, populate with existing values
      if (row.isDraft) {
        newEditedData[index] = {
          timeIn: row.ScheduleTimeIn || '',
          timeOut: row.ScheduleTimeOut || '',
          reason: row.Reason || '',
          justification: row.Justification || '',
        };
      } else {
        // Try to load from localStorage for non-draft items
        const savedData = loadRowFromStorage(rowKey);

        if (savedData) {
          newEditedData[index] = {
            timeIn: savedData.timeIn || '',
            timeOut: savedData.timeOut || '',
            reason: savedData.reason || '',
            justification: savedData.justification || '',
          };
        } else {
          // Default values based on status
          if (row.Status === 'Absent') {
            newEditedData[index] = {
              timeIn: row.ScheduleTimeIn,
              timeOut: row.ScheduleTimeOut,
              reason: '',
              justification: '',
            };
          } else if (row.Status === 'Present') {
            newEditedData[index] = {
              timeIn: row.TimeIn,
              timeOut: row.TimeOut,
              reason: '',
              justification: '',
            };
          } else if (row.Status === 'REST') {
            newEditedData[index] = {
              timeIn: row.ScheduleTimeIn,
              timeOut: row.ScheduleTimeOut,
              reason: '',
              justification: '',
            };
          }
        }
      }
    });

    setEditedData(newEditedData);
  }, [attendanceData, draftData]);

  const debouncedAutosave = useRef<{ [key: string]: NodeJS.Timeout }>({});

  const autosaveRow = (
    rowIndex: number,
    field: keyof EditedRowData,
    value: string
  ) => {
    const row = attendanceData[rowIndex];
    if (!row) return;

    const rowKey = generateRowKey(row);

    // Clear previous timeout for this row
    if (debouncedAutosave.current[rowKey]) {
      clearTimeout(debouncedAutosave.current[rowKey]);
    }

    // Set saving status
    setAutosaveStatus(prev => ({ ...prev, [rowKey]: 'saving' }));

    // Set new timeout for autosave
    debouncedAutosave.current[rowKey] = setTimeout(() => {
      try {
        const currentRowData = editedData[rowIndex] || {};
        const updatedData = { ...currentRowData, [field]: value };

        saveRowToStorage(rowKey, updatedData);

        // Set saved status
        setAutosaveStatus(prev => ({ ...prev, [rowKey]: 'saved' }));

        // Clear saved status after 2 seconds
        setTimeout(() => {
          setAutosaveStatus(prev => {
            const newStatus = { ...prev };
            delete newStatus[rowKey];
            return newStatus;
          });
        }, 2000);
      } catch (error) {
        console.error('Autosave error:', error);
        setAutosaveStatus(prev => ({ ...prev, [rowKey]: 'error' }));
      }
    }, 1000); // Debounce delay of 1 second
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

  // Handle change for text fields
  const handleInputChange = (
    rowIndex: number,
    field: keyof EditedRowData,
    value: string
  ) => {
    // Update local state immediately
    setEditedData({
      ...editedData,
      [rowIndex]: {
        ...editedData[rowIndex],
        [field]: value,
      },
    });

    // Trigger autosave
    autosaveRow(rowIndex, field, value);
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

  const reasonOptions = [
    'Absent',
    'Forgot to scan',
    'Unable to scan',
    'New Joiner',
    'Rejoin',
    'Night Shift',
    'Working in Shift',
    'Work from Home (WFH)',
    'Work from Office (Non-MMHE Yard)',
    'Break Contract',
    'Absent from work',
    'HR Matters',
    'Late Comer',
  ];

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
                    disabled={viewOnly}
                    indeterminate={
                      // Show indeterminate when some (but not all) current page rows are selected
                      (() => {
                        const currentPageRowIds = attendanceData.map(row =>
                          row.Id.toString()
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
                  key={row.Id}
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
                      checked={selectedRows[row.Id.toString()] === true} // Explicitly check for true
                      onChange={e =>
                        handleRowCheckboxChange(
                          row.Id.toString(),
                          e.target.checked
                        )
                      }
                      disabled={viewOnly}
                      size="small"
                      sx={{
                        color: 'rgb(0, 131, 194)',
                        '&.Mui-checked': {
                          color: 'rgb(0, 131, 194)',
                        },
                      }}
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

                      <Box sx={{ display: 'flex', alignItems: 'center' }}>
                        <Typography
                          variant="body2"
                          sx={{
                            color: '#666',
                            fontSize: isMobile ? '0.7rem' : '0.8rem',
                          }}
                        >
                          Status
                        </Typography>
                        <Typography
                          variant="body2"
                          sx={{
                            color: getStatusColor(row.Status),
                            fontWeight: 'medium',
                            fontSize: isMobile ? '0.7rem' : '0.8rem',
                            marginLeft: 1,
                            flex: 1,
                            overflow: 'hidden',
                            textOverflow: 'ellipsis',
                          }}
                        >
                          {row.Status}
                        </Typography>
                      </Box>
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
                            disabled={row.Reason === 'Disable' || viewOnly}
                            value={editedData[index]?.timeIn || ''}
                            onChange={e =>
                              handleInputChange(index, 'timeIn', e.target.value)
                            }
                            sx={{
                              backgroundColor:
                                row.Reason === 'Disable' || viewOnly
                                  ? '#f5f5f5'
                                  : '#fff',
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
                              },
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
                            value={editedData[index]?.reason || ''}
                            onChange={e =>
                              handleInputChange(index, 'reason', e.target.value)
                            }
                            disabled={row.Reason === 'Disable' || viewOnly}
                            renderValue={selected => {
                              if (!selected) {
                                return (
                                  <span
                                    style={{
                                      fontSize: isMobile ? '0.7rem' : '0.75rem',
                                    }}
                                  >
                                    Select Reason
                                  </span>
                                );
                              }
                              return selected;
                            }}
                            sx={{
                              backgroundColor:
                                row.Reason === 'Disable' ? '#f5f5f5' : '#fff',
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
                            disabled={row.Reason === 'Disable' || viewOnly}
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
                              },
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
                            value={editedData[index]?.justification || ''}
                            onChange={e =>
                              handleInputChange(
                                index,
                                'justification',
                                e.target.value
                              )
                            }
                            disabled={
                              row.Justification === 'Disable' || viewOnly
                            }
                            sx={{
                              backgroundColor:
                                row.Justification === 'Disable'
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
                          {getActions(row).map((action, actionIndex) => (
                            <Tooltip
                              key={actionIndex}
                              title={action.label}
                              placement="top"
                            >
                              <CustomIconButton
                                size="small"
                                color={(action.color as any) || 'default'}
                                onClick={action.onClick}
                                sx={{
                                  padding: '4px',
                                  fontSize: '1rem',
                                  '&:hover': {
                                    backgroundColor: 'rgba(0, 0, 0, 0.08)',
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
            py: 1.5,
            display: 'flex',
            justifyContent: 'space-between',
            alignItems: 'center',
            flexWrap: 'wrap',
            gap: 2,
            minHeight: '60px',
          }}
        >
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
