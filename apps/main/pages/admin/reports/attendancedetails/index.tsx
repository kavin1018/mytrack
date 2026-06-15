import React, {
  useState,
  useContext,
  useEffect,
  useCallback,
  useRef,
} from 'react';
import snackbar from '@modules/snackbar';
import {
  IndicatorStatusType,
  StatusIndicator,
} from '@mmhe/client/components/Indicator/index';
import AddEmployeeModal from './AddEmployeeModal';
import { Autocomplete, Container } from '@mui/material';
import {
  Box,
  Typography,
  Grid,
  MenuItem,
  Button,
  TextField,
  FormControl,
  InputLabel,
  SelectChangeEvent,
  Card,
  FormControlLabel,
  Checkbox,
  Dialog,
  DialogTitle,
  DialogContent,
  DialogActions,
} from '@mui/material';
import IconButton from '@mmhe/client/components/IconButtons';
import RefreshIcon from '@mui/icons-material/Refresh';
import { confirmPayback, ConfirmPaybackParams } from '@api/admin/updatepayback';
import { Select } from '@mmhe/client';
import { DateRangePicker } from '@mmhe/client/components';
import TableComponent from '@components/CustomTable';
import {
  getAllItems,
  Item,
  getDepartmentData,
  getCostCenterData,
  DepartmentOption,
  PayrollOption,
  getPayrollData,
  getLeaveTypeData,
  getDayStatusData,
  getMastersData,
  getManualTriggerData,
} from '@api/admin/attendenceReport';
import { FilterParams } from '@api/admin/attendenceReport';
import { SortModel, Condition } from '@mmhe/client/components/Table/types';
import debounce from 'lodash/debounce';
import { Tooltip, styled, TooltipProps, IconButton as MuiIconButton, SvgIcon } from '@mui/material';
import { useClientTable } from '@components/CustomTable/utils';
import Searchbar from '@mmhe/client/components/Searchbar';
import DownloadIcon from '@mui/icons-material/Download';
import CloseIcon from '@mui/icons-material/Close';
import {
  faCalendarDays,
  faEnvelope,
  faFilePdf,
  faInfoCircle,
  faMagnifyingGlass,
  faMinus,
  faPlus,
  faSitemap,
  faSuitcaseRolling,
  faUmbrellaBeach,
  faUsersViewfinder,
} from '@fortawesome/free-solid-svg-icons';
import { FontAwesomeIcon } from '@fortawesome/react-fontawesome';
import { useRouter } from 'next/router';
import useUserContext from '@hooks/useUserContext';
import { InputAdornment } from '@mui/material';
import { constants } from '@mmhe/core';
import { faEdit } from '@fortawesome/free-solid-svg-icons';
import SvgDeleteIcon from '../../../assets/actionIcons/delete.svg';
import Toggle from '@mmhe/client/components/Toggles/index';
import { GetServerSideProps } from 'next';
import UserContext from '@contexts/user/context';
import ssrModule from '@modules/ssr';
import { getDivisionsData } from '@api/admin/deductionandpaybacktemplate';
import { faEye } from '@fortawesome/free-regular-svg-icons';
import WorkflowModal from '../../../user/submissions/workflow';
import { workflowItem, WorkflowData, UserInfo } from '@api/user/submissionList';
import { jsPDF } from 'jspdf';
import { faTimes } from '@fortawesome/free-solid-svg-icons';
// import ManualTrigger from './manualTrigger';

export const getServerSideProps: GetServerSideProps =
  ssrModule.getServerSideProps(async (context, user) => {
    return {
      props: {
        user,
      },
    };
  });

type SubmissionStatusType = keyof typeof constants.SubmissionStatus;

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

export default function Relationship() {
  const [status, setStatus] = useState<string>('All');

  const [accommodation, setAccommodation] = useState('');

  const [items, setItems] = useState<Item[]>([]);
  const [dayStatus, setDayStatus] = useState('');
  const [reason, setReason] = useState('');
  const [loading, setLoading] = useState(false);
  const [selectedLeaveTypes, setSelectedLeaveTypes] = useState<any[]>([
    { LeaveTypeId: 'All', label: 'All' },
  ]);
  const [selectedTravelTypes, setSelectedTravelTypes] = useState<any[]>([
    { TravelTypeId: 'All', label: 'All' },
  ]);
  type DateRangeValue = [Date, Date | null];
  const [formState, setFormState] = useState<{
    EmployeeIds: string;
    UpdatePaybackId: number;
    Department: string;
    Division?: string;
    CostCenter: {
      CostCentreCode: string;
      Description: string;
    } | null;
    Payroll: {
      PayRollUpdateId: number;
      DateFrom: string | undefined;
      DateTo: string | undefined;
      Name: string;
      ClosingDate: string;
      PayrollStatus: string;
    } | null;
    selectedDateFromTo: DateRangeValue;
    // DateFrom: any;
    // DateTo: any;
    ReportType: string;
    LeaveTypeName: string;
    TravelTypeName: string;
    Status: string;
    EmployeeStatus: string;
    EmployeeType: any;
    DayStatus: string;
    DayStatusOptionValue: string;
    LeaveTypeId?: number | any;
    TravelTypeId?: number | any;
    LeaveTypeStatus?: string;
    TravelTypeStatus?: string;
  }>(() => {
    const now = new Date();
    // Get first day of current month
    const firstDayOfMonth = new Date(now.getFullYear(), now.getMonth(), 1);
    return {
      EmployeeIds: '',
      UpdatePaybackId: 0,
      Department: 'All',
      Division: '',
      CostCenter: null,
      Payroll: null,
      selectedDateFromTo: [firstDayOfMonth, now],
      // DateFrom: firstDayOfMonth, // First day of current month
      // DateTo: now, // Today's date
      ReportType: '',
      LeaveTypeName: 'All',
      Status: 'All',
      EmployeeStatus: 'Active', // Default to Active
      EmployeeType: ['P', 'Z'],
      TravelTypeName: 'All',
      DayStatus: 'All',
      DayStatusOptionValue: 'All',
      LeaveTypeId: undefined,
      TravelTypeId: undefined,
      LeaveTypeStatus: 'All',
      TravelTypeStatus: 'All',
    };
  });

  interface TypeOption {
    id: number;
    value: string;
    label: string;
  }
  const [totalCount, setTotalCount] = useState(0);
  const [debouncedKeyword, setDebouncedKeyword] = useState('');
  const [keyword, setKeyword] = useState('');

  const [condition, setCondition] = useState<Condition>({
    paginationModel: { page: 1, pageSize: 10 },
    filters: [],
    sortModel: [] as unknown as SortModel,
  });

  const [appliedFilters, setAppliedFilters] = useState<FilterParams | null>(
    null
  );

  // State for tracking chunked fetching progress
  const [isFetchingChunks, setIsFetchingChunks] = useState(false);
  const [fetchingProgress, setFetchingProgress] = useState({
    current: 0,
    total: 0,
  });

  // Ref to track if component is still mounted (to cancel API calls on unmount)
  const isMountedRef = useRef(true);

  // Send Email modal state
  const [sendEmailDialogOpen, setSendEmailDialogOpen] = useState(false);
  const [sendEmailLoading, setSendEmailLoading] = useState(false);

  // manual trigger
  const [manualSyncLoading, setManualSyncLoading] = useState(false);

  const handleOpenSendEmail = () => setSendEmailDialogOpen(true);
  const handleCloseSendEmail = () => setSendEmailDialogOpen(false);

  const handleConfirmSendEmail = async () => {
    // Build filters same as Generate, plus SendMail=1
    const filters: FilterParams = {} as any;

    if (formState.CostCenter?.CostCentreCode) {
      filters.CostCenter = formState.CostCenter.CostCentreCode;
    }
    if (formState.Department && formState.Department !== 'All') {
      filters.Division = formState.Department;
    }
    if (formState.EmployeeStatus && formState.EmployeeStatus !== 'All') {
      filters.EmployeeStatus = formState.EmployeeStatus;
    }
    if (selectedEmployees && selectedEmployees.length > 0) {
      filters.EmployeeIds = selectedEmployees.join(',');
    }
    if (
      formState.EmployeeType &&
      Array.isArray(formState.EmployeeType) &&
      !formState.EmployeeType.includes('All')
    ) {
      filters.EmployeeType = formState.EmployeeType.join(',');
    }
    if (formState.LeaveTypeName && formState.LeaveTypeName !== 'All') {
      filters.LeaveTravelType = formState.LeaveTypeName;
    }
    if (formState.Status && formState.Status !== 'All') {
      filters.TAStatus = formState.Status;
    }
    if (formState.DayStatus && formState.DayStatus !== 'All') {
      filters.DayStatus = formState.DayStatus;
    }
    filters.ExcludeOffDay = excludeMSOStaff ? 1 : 0;
    if (formState.ReportType && formState.ReportType !== 'Deducted') {
      filters.TAStatus = formState.ReportType;
    }
    if (formState.ReportType) {
      filters.ReportType = formState.ReportType;
    }
    if (formState.selectedDateFromTo[0]) {
      const startDate = new Date(formState.selectedDateFromTo[0]);
      filters.FromDate = startDate.toISOString().split('T')[0];
      filters.StartDate = startDate.toISOString().split('T')[0];
    }
    if (formState.selectedDateFromTo[1]) {
      const endDate = new Date(formState.selectedDateFromTo[1]);
      filters.ToDate = endDate.toISOString().split('T')[0];
      filters.EndDate = endDate.toISOString().split('T')[0];
    }
    if (
      selectedLeaveTypes.length > 0 &&
      selectedLeaveTypes[0].LeaveTypeId !== 'All'
    ) {
      filters.LeaveTypeIds = selectedLeaveTypes
        .map(opt => opt.LeaveTypeId)
        .join(',');
    }
    if (
      selectedTravelTypes.length > 0 &&
      selectedTravelTypes[0].TravelTypeId !== 'All'
    ) {
      filters.TravelTypeIds = selectedTravelTypes
        .map(opt => opt.TravelTypeId)
        .join(',');
    }
    if (formState.LeaveTypeStatus && formState.LeaveTypeStatus !== 'All') {
      filters.LeaveTypeStatus = formState.LeaveTypeStatus;
    }
    if (formState.TravelTypeStatus && formState.TravelTypeStatus !== 'All') {
      filters.TravelTypeStatus = formState.TravelTypeStatus;
    }

    // Add SendMail=1
    (filters as any).SendMail = 1;

    try {
      setSendEmailLoading(true);
      // Hit API only; do not refresh table
      await getAllItems(filters as any);
      snackbar.open('Email request sent successfully');
      setSendEmailDialogOpen(false);
    } catch (e) {
      snackbar.open('Failed to send email');
    } finally {
      setSendEmailLoading(false);
    }
  };

  const fetchManualTrigger = async (newFilters?: FilterParams | null) => {
    // Check if component is mounted before starting
    if (!isMountedRef.current) {
      return;
    }

    setManualTriggerOpen(false);

    setLoading(true);
    setIsFetchingChunks(true);
    setFetchingProgress({ current: 0, total: 0 });

    try {
      // Use newFilters if provided, otherwise use appliedFilters
      const filtersToUse =
        newFilters !== undefined ? newFilters : appliedFilters;

      let totalCount = 0;
      let currentPage = 1;
      const chunkPageSize = 1500; // Fixed page size for chunked fetching

      // Check before first API call
      if (!isMountedRef.current) {
        return;
      }

      // First call to get total count and first chunk
      const firstResponse = await getManualTriggerData(
        filtersToUse || undefined,
        currentPage,
        chunkPageSize
      );

      // Check immediately after first API call
      if (!isMountedRef.current) {
        return;
      }

      totalCount = firstResponse.totalCount;
      const firstChunkItems = transformItems(firstResponse.data);

      // Show first chunk immediately in the table (only if still mounted)
      if (isMountedRef.current) {
        setItems(firstChunkItems);
        setTotalCount(totalCount);

        setFetchingProgress({
          current: firstChunkItems.length,
          total: totalCount,
        });

        // Hide main loading spinner after first chunk is loaded
        setLoading(false);
      } else {
        return;
      }

      // Calculate how many records per page (assuming backend returns consistent chunk size)
      const recordsPerPage = firstResponse.data.length;

      // If we got records and totalCount is greater, continue fetching in background
      if (recordsPerPage > 0 && firstChunkItems.length < totalCount) {
        // Calculate how many more pages we need
        const remainingRecords = totalCount - firstChunkItems.length;
        const remainingPages = Math.ceil(remainingRecords / recordsPerPage);

        // Fetch remaining chunks in background
        for (let i = 2; i <= remainingPages + 1; i++) {
          // Check if component is still mounted - BREAK IMMEDIATELY if not
          if (!isMountedRef.current) {
            break;
          }

          currentPage = i;

          // Make API call
          const chunkResponse = await getManualTriggerData(
            filtersToUse || undefined,
            currentPage,
            chunkPageSize
          );

          // Check IMMEDIATELY after API call - BREAK if unmounted
          if (!isMountedRef.current) {
            break;
          }

          // Only process response if still mounted
          if (!isMountedRef.current) {
            break;
          }

          if (chunkResponse.data.length > 0) {
            const newChunkItems = transformItems(chunkResponse.data);

            // Merge new records with existing ones (only if still mounted)
            if (isMountedRef.current) {
              setItems(prevItems => {
                // Double check inside setState callback
                if (!isMountedRef.current) {
                  return prevItems; // Return unchanged if unmounted
                }
                const updatedItems = [...prevItems, ...newChunkItems];

                // Update progress with current count
                setFetchingProgress({
                  current: updatedItems.length,
                  total: totalCount,
                });

                return updatedItems;
              });
            } else {
              break;
            }
          }

          // If we've fetched all records or got empty response, stop
          if (chunkResponse.data.length === 0) {
            break;
          }

          // Final check before next iteration
          if (!isMountedRef.current) {
            break;
          }
        }
      }

      // All chunks fetched, hide progress indicator (only if still mounted)
      if (isMountedRef.current) {
        setIsFetchingChunks(false);
        setFetchingProgress({ current: 0, total: 0 });
      }
    } catch (error) {
      // Only handle error if component is still mounted
      if (isMountedRef.current) {
        console.error('Error fetching items:', error);
        setLoading(false);
        setIsFetchingChunks(false);
        setFetchingProgress({ current: 0, total: 0 });
        throw error;
      }
    }
  }

  const handleManualSyncData = async () => {
    // Build filters same as Generate, plus SendMail=1
    const filters: FilterParams = {} as any;
    
    if (selectedEmployees && selectedEmployees.length > 0) {
      filters.EmployeeIds = selectedEmployees.join(',');
    }
    if (formState.selectedDateFromTo[0]) {
      const startDate = new Date(formState.selectedDateFromTo[0]);
      filters.FromDate = startDate.toISOString().split('T')[0];
      filters.StartDate = startDate.toISOString().split('T')[0];
    }
    if (formState.selectedDateFromTo[1]) {
      const endDate = new Date(formState.selectedDateFromTo[1]);
      filters.ToDate = endDate.toISOString().split('T')[0];
      filters.EndDate = endDate.toISOString().split('T')[0];
    }

    try {
      setManualSyncLoading(true);
      // Hit API only; do not refresh table
      await getManualTriggerData(filters as Pick<FilterParams, 'EmployeeIds' | 'StartDate' | 'EndDate'>);
      snackbar.open('Manual sync request sent successfully');
      setManualTriggerOpen(false);
    } catch (e) {
      snackbar.open('Failed to manual sync', { variant: 'error' });
    } finally {
      setManualSyncLoading(false);
    }
  };

  const allowedTAStatuses = ['submitted', 'approved', 'verified'];

  const buildTrackLines = (tracks: any[], type: 'Travel' | 'Leave') => {
    if (!Array.isArray(tracks)) return [];

    return tracks.reduce((acc: string[], track: any) => {
      const rawStatus = (track?.ApprovalStatus ?? '').toString().trim();
      if (
        track?.ReferenceNo &&
        allowedTAStatuses.includes(rawStatus.toLowerCase())
      ) {
        if (type === 'Travel') {
          acc.push(
            `${track.TravelTypeName || 'Travel'} - ${track.ReferenceNo} - ${track.ApprovalStatus || ''
            }`
          );
        } else if (type === 'Leave') {
          const subType = track.SubLeaveType ? `- ${track.SubLeaveType}` : '';
          acc.push(
            `${(track.LeaveTypeName || 'Leave') + subType} - ${track.ReferenceNo
            } - ${track.ApprovalStatus || ''}`
          );
        }
      }
      return acc;
    }, []);
  };

  const buildTAStatusValue = (item: any) => {
    const taRaw = (item.TAStatus ?? item.TAstatus ?? '').toString();
    const normalized = taRaw.trim().toLowerCase();
    const lines: string[] = [];

    if (allowedTAStatuses.includes(normalized)) {
      lines.push(
        `${item.TrackStatus || 'N/A'} - ${item.Reason || 'N/A'} - ${item.ReferenceNo || ''
        } - ${taRaw || ''}`
      );
    }

    const travelLines = buildTrackLines(item.TravelTrack, 'Travel');
    const leaveLines = buildTrackLines(item.LeaveTrack, 'Leave');
    lines.push(...travelLines, ...leaveLines);

    return { display: lines.join('\n'), raw: taRaw, lines };
  };

  // Helper function to transform items
  const transformItems = (items: any[]) => {
    return items.map((item: any) => {
      const {
        display: taStatusDisplay,
        raw: taStatusRaw,
        lines: taStatusLines,
      } = buildTAStatusValue(item);

      return {
        ...item,
        Status: item.Status || 2,
        selected: false, // Initialize selected as false for all items
        EmployeeStatus: item.sFTPActive === 1 ? 'Active' : 'InActive',
        EmployeeType:
          item.EType === 'P'
            ? 'Permanent'
            : item.EType === 'Z'
              ? 'Direct Hired'
              : item.EType === 'C'
                ? 'MSO'
                : '',
        Division: item.Division ?? '',
        TimeIn: item.TrackTimeIn ?? '',
        TimeOut: item.TrackTimeOut ?? '',
        TotalHour: item.TrackedWorkingHours ?? '',
        CostCenter: item.Department ?? '',
        TAStatus: taStatusDisplay ?? 0,
        TAStatusRaw: taStatusRaw ?? 0,
        TAStatusLines: taStatusLines,
        DeductionSalaryMonth: item.DeductionSalaryMonth && item.DeductionYear ? `${item.DeductionSalaryMonth},${item.DeductionYear}` : '',
        PaybackSalaryMonth: item.PaybackSalaryMonth && item.PaidbackYear ? `${item.PaybackSalaryMonth},${item.PaidbackYear}` : '',
        DeductionPayroll: item.DeductedPayrollPeriod.Name ?? '',
        PaybackPayroll: item.PaybackPayrollPeriod.Name ?? '',
        Reason:item.IncompleteStatusInfo.Reason ?? '',
      };
    });
  };

  // function for list API with chunked fetching (progressive loading)
  const fetchItems = async (
    page: number,
    pageSize: number,
    keyword: string,
    newFilters?: FilterParams | null
  ) => {
    // Check if component is mounted before starting
    if (!isMountedRef.current) {
      return;
    }

    setLoading(true);
    setIsFetchingChunks(true);
    setFetchingProgress({ current: 0, total: 0 });

    try {
      // Use newFilters if provided, otherwise use appliedFilters
      const filtersToUse =
        newFilters !== undefined ? newFilters : appliedFilters;

      let totalCount = 0;
      let currentPage = 1;
      const chunkPageSize = 1500; // Fixed page size for chunked fetching

      // Check before first API call
      if (!isMountedRef.current) {
        return;
      }

      // First call to get total count and first chunk
      const firstResponse = await getAllItems(
        filtersToUse || undefined,
        currentPage,
        chunkPageSize
      );

      // Check immediately after first API call
      if (!isMountedRef.current) {
        return;
      }

      totalCount = firstResponse.totalCount;
      const firstChunkItems = transformItems(firstResponse.data);

      // Show first chunk immediately in the table (only if still mounted)
      if (isMountedRef.current) {
        setItems(firstChunkItems);
        setTotalCount(totalCount);

        setFetchingProgress({
          current: firstChunkItems.length,
          total: totalCount,
        });

        // Hide main loading spinner after first chunk is loaded
        setLoading(false);
      } else {
        return;
      }

      // Calculate how many records per page (assuming backend returns consistent chunk size)
      const recordsPerPage = firstResponse.data.length;

      // If we got records and totalCount is greater, continue fetching in background
      if (recordsPerPage > 0 && firstChunkItems.length < totalCount) {
        // Calculate how many more pages we need
        const remainingRecords = totalCount - firstChunkItems.length;
        const remainingPages = Math.ceil(remainingRecords / recordsPerPage);

        // Fetch remaining chunks in background
        for (let i = 2; i <= remainingPages + 1; i++) {
          // Check if component is still mounted - BREAK IMMEDIATELY if not
          if (!isMountedRef.current) {
            break;
          }

          currentPage = i;

          // Make API call
          const chunkResponse = await getAllItems(
            filtersToUse || undefined,
            currentPage,
            chunkPageSize
          );

          // Check IMMEDIATELY after API call - BREAK if unmounted
          if (!isMountedRef.current) {
            break;
          }

          // Only process response if still mounted
          if (!isMountedRef.current) {
            break;
          }

          if (chunkResponse.data.length > 0) {
            const newChunkItems = transformItems(chunkResponse.data);

            // Merge new records with existing ones (only if still mounted)
            if (isMountedRef.current) {
              setItems(prevItems => {
                // Double check inside setState callback
                if (!isMountedRef.current) {
                  return prevItems; // Return unchanged if unmounted
                }
                const updatedItems = [...prevItems, ...newChunkItems];

                // Update progress with current count
                setFetchingProgress({
                  current: updatedItems.length,
                  total: totalCount,
                });

                return updatedItems;
              });
            } else {
              break;
            }
          }

          // If we've fetched all records or got empty response, stop
          if (chunkResponse.data.length === 0) {
            break;
          }

          // Final check before next iteration
          if (!isMountedRef.current) {
            break;
          }
        }
      }

      // All chunks fetched, hide progress indicator (only if still mounted)
      if (isMountedRef.current) {
        setIsFetchingChunks(false);
        setFetchingProgress({ current: 0, total: 0 });
      }
    } catch (error) {
      // Only handle error if component is still mounted
      if (isMountedRef.current) {
        console.error('Error fetching items:', error);
        snackbar.open('Error fetching records. Please try again.', {
          variant: 'error',
        });
        setLoading(false);
        setIsFetchingChunks(false);
        setFetchingProgress({ current: 0, total: 0 });
      }
    }
  };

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

  const [shouldApplyFilters, setShouldApplyFilters] = useState(false);

  const handleSearch = () => {
    // Prepare filters
    const filters: FilterParams = {};

    if (formState.CostCenter?.CostCentreCode) {
      // Format: "Description - CostCentreCode"
      const costCenterLabel = CostCenterOptions.find(
        option => option.value === formState.CostCenter?.CostCentreCode
      )?.label;
      filters.CostCenter = formState.CostCenter.CostCentreCode;
    }

    if (formState.Department && formState.Department !== 'All') {
      // filters.Department = formState.Department;
      filters.Division = formState.Department;
    }

    if (formState.EmployeeStatus && formState.EmployeeStatus !== 'All') {
      filters.EmployeeStatus = formState.EmployeeStatus;
    }

    if (selectedEmployees && selectedEmployees.length > 0) {
      filters.EmployeeIds = selectedEmployees.join(','); // Convert array to comma-separated string
    }

    if (
      formState.EmployeeType &&
      Array.isArray(formState.EmployeeType) &&
      !formState.EmployeeType.includes('All')
    ) {
      filters.EmployeeType = formState.EmployeeType.join(',');
    }

    if (formState.LeaveTypeName && formState.LeaveTypeName !== 'All') {
      filters.LeaveTravelType = formState.LeaveTypeName;
    }

    // Multi-select: T&A Status
    if (
      selectedTAStatuses.length > 0 &&
      !selectedTAStatuses.some(s => s.value === 'All')
    ) {
      filters.TAStatus = selectedTAStatuses.map(s => s.value).join(',');
    }

    // Multi-select: Day Status
    if (
      selectedDayStatuses.length > 0 &&
      !selectedDayStatuses.some(s => s.value === 'All')
    ) {
      filters.DayStatus = selectedDayStatuses.map(s => s.value).join(',');
    }

    // Use the checkbox state with new parameter name
    filters.ExcludeOffDay = excludeMSOStaff ? 1 : 0;

    if (formState.ReportType && formState.ReportType !== 'Deducted') {
      filters.TAStatus = formState.ReportType;
    }

    // Add ReportType filter
    if (formState.ReportType) {
      filters.ReportType = formState.ReportType;
    }

    // Add date filters with proper formatting
    if (formState.selectedDateFromTo[0]) {
      const startDate = new Date(formState.selectedDateFromTo[0]);
      filters.FromDate = startDate.toISOString().split('T')[0];
      filters.StartDate = startDate.toISOString().split('T')[0];
    }

    if (formState.selectedDateFromTo[1]) {
      const endDate = new Date(formState.selectedDateFromTo[1]);
      filters.ToDate = endDate.toISOString().split('T')[0];
      filters.EndDate = endDate.toISOString().split('T')[0];
    }
    // if (formState.LeaveTypeId) {
    //   filters.LeaveTypeId = formState.LeaveTypeId;
    // }
    // if (formState.TravelTypeId) {
    //   filters.TravelTypeId = formState.TravelTypeId;
    // }
    if (
      selectedLeaveTypes.length > 0 &&
      selectedLeaveTypes[0].LeaveTypeId !== 'All'
    ) {
      filters.LeaveTypeIds = selectedLeaveTypes
        .map(opt => opt.LeaveTypeId)
        .join(',');
    }
    if (
      selectedTravelTypes.length > 0 &&
      selectedTravelTypes[0].TravelTypeId !== 'All'
    ) {
      filters.TravelTypeIds = selectedTravelTypes
        .map(opt => opt.TravelTypeId)
        .join(',');
    }
    if (
      selectedLeaveTypeStatuses.length > 0 &&
      !selectedLeaveTypeStatuses.some(s => s.value === 'All')
    ) {
      filters.LeaveTypeStatus = selectedLeaveTypeStatuses
        .map(s => s.value)
        .join(',');
    }
    if (
      selectedTravelTypeStatuses.length > 0 &&
      !selectedTravelTypeStatuses.some(s => s.value === 'All')
    ) {
      filters.TravelTypeStatus = selectedTravelTypeStatuses
        .map(s => s.value)
        .join(',');
    }
    // Persist the filters
    setAppliedFilters(filters);

    // Fetch with new filters
    fetchItems(
      condition.paginationModel.page,
      condition.paginationModel.pageSize,
      debouncedKeyword,
      filters
    );
  };

  const calculateTotalHours = (timeIn: string, timeOut: string): string => {
    if (!timeIn || !timeOut || timeIn === '00:00' || timeOut === '00:00') {
      return '0.00';
    }

    try {
      const inParts = timeIn.split(':').map(Number);
      const outParts = timeOut.split(':').map(Number);

      if (inParts.length < 2 || outParts.length < 2) {
        return '0.00';
      }

      const inHour = inParts[0] ?? 0;
      const inMin = inParts[1] ?? 0;
      const outHour = outParts[0] ?? 0;
      const outMin = outParts[1] ?? 0;

      if (isNaN(inHour) || isNaN(inMin) || isNaN(outHour) || isNaN(outMin)) {
        return '0.00';
      }

      const totalMinutes = outHour * 60 + outMin - (inHour * 60 + inMin);
      if (totalMinutes < 0) return '0.00';

      const hours = Math.floor(totalMinutes / 60);
      const minutes = totalMinutes % 60;

      return `${hours}:${minutes.toString().padStart(2, '0')}`;
    } catch {
      return '0.00';
    }
  };

  // Helper function to calculate working hours (subtract 1 hour break)
  const calculateWorkingHours = (totalHours: string): string => {
    if (totalHours === '0.00' || !totalHours.includes(':')) return '0.00';

    try {
      const parts = totalHours.split(':').map(Number);
      if (parts.length < 2) return '0.00';

      const hours = parts[0] ?? 0;
      const minutes = parts[1] ?? 0;

      if (isNaN(hours) || isNaN(minutes)) {
        return '0.00';
      }

      const totalMinutes = hours * 60 + minutes;
      const workingMinutes = Math.max(0, totalMinutes - 60); // Subtract 1 hour break
      const workingHours = Math.floor(workingMinutes / 60);
      const remainingMinutes = workingMinutes % 60;

      // Convert to decimal format (e.g., 9.25 for 9 hours 15 minutes)
      const decimalMinutes = Math.floor(remainingMinutes / 6) * 0.1;
      return (workingHours + decimalMinutes).toFixed(2);
    } catch {
      return '0.00';
    }
  };

  // Helper function to calculate extra working hours
  const calculateExtraWorkingHours = (workingHours: string): string => {
    if (workingHours === '0.00') return '0.00';

    try {
      const hours = parseFloat(workingHours);
      if (isNaN(hours)) return '0.00';

      // Assuming 8 hours is standard, but we'll use 9 hours based on the image
      const standardHours = 9.0;
      const extra = Math.max(0, hours - standardHours);
      return extra.toFixed(2);
    } catch {
      return '0.00';
    }
  };

  const downloadpdf = async () => {
    // const exportRows = tableRows.map((row: any) => ({
    //   ...row,
    //   TotalHours: calculateTotalHours(row.TimeIn, row.TimeOut),
    //   TotalWorkingHours: calculateWorkingHours(
    //     calculateTotalHours(row.TimeIn, row.TimeOut)
    //   ),
    //   ExtraWorkingHours: calculateExtraWorkingHours(
    //     calculateWorkingHours(calculateTotalHours(row.TimeIn, row.TimeOut))
    //   ),
    // }));
    exportData('pdf', 'Attendance Details Report', {
      pdfColumnIds: PDF_EXPORT_COLUMN_IDS,
      pdfOpenInNewTab: true,
    });
  };
  // Helper function to collect all reference numbers for PDF (same as frontend)
  const collectReferenceNumbersForPDF = (row: any): string => {
    const references: string[] = [];

    if (row.ReferenceNo) {
      references.push(row.ReferenceNo);
    }

    if (Array.isArray(row.LeaveTrack)) {
      row.LeaveTrack.forEach((track: any) => {
        if (
          track?.ReferenceNo &&
          ['submitted', 'verified', 'approved'].includes(
            (track.ApprovalStatus ?? '').toLowerCase()
          )
        ) {
          references.push(track.ReferenceNo);
        }
      });
    }

    if (Array.isArray(row.TravelTrack)) {
      row.TravelTrack.forEach((track: any) => {
        if (
          track?.ReferenceNo &&
          ['submitted', 'verified', 'approved'].includes(
            (track.ApprovalStatus ?? '').toLowerCase()
          )
        ) {
          references.push(track.ReferenceNo);
        }
      });
    }

    if (!references.length && row.TravelReferenceNo) {
      references.push(row.TravelReferenceNo);
    }

    return references.join('\n');
  };

  // Custom PDF export function matching the exact design from image
  const handleDownloadPDF = async () => {
    try {
      if (items.length === 0) {
        snackbar.open('No data to export', { variant: 'error' });
        return;
      }

      snackbar.open('Generating PDF...', { variant: 'success' });

      // Create PDF in landscape mode for better column fitting
      const pdf = new jsPDF('l', 'mm', 'a4');
      const pageWidth = pdf.internal.pageSize.getWidth();
      const pageHeight = pdf.internal.pageSize.getHeight();
      const margin = 10;
      let yPosition = margin;

      // Try to load Quicksand font, fallback to helvetica if not available
      let fontFamily = 'helvetica';
      try {
        // Attempt to load Quicksand font file
        // Note: jsPDF requires fonts to be loaded via addFont with base64 or file path
        // For now, we'll use helvetica which is similar to Quicksand
        // The font name '__quicksandFont_3b55a7' is a Next.js CSS variable, not directly usable in jsPDF
        fontFamily = 'helvetica';
      } catch (error) {
        console.warn(
          'Could not load Quicksand font, using helvetica fallback:',
          error
        );
        fontFamily = 'helvetica';
      }

      // Helper function to add text with font styling
      const addText = (
        text: string,
        x: number,
        y: number,
        options: any = {}
      ) => {
        pdf.setFontSize(options.fontSize || 10);
        pdf.setTextColor(options.color || '#000000');
        // Using helvetica as it's similar to Quicksand
        // The font family '__quicksandFont_3b55a7' is for CSS/HTML contexts
        pdf.setFont(fontFamily, options.fontStyle || 'normal');
        if (options.align === 'center') {
          pdf.text(text, x, y, { align: 'center' });
        } else {
          pdf.text(text, x, y);
        }
      };

      // Helper function to calculate how many lines text will need
      const calculateTextLines = (
        text: string,
        width: number,
        fontSize: number
      ): string[] => {
        if (!text || text.trim() === '') return [''];

        pdf.setFontSize(fontSize);
        const maxWidth = width - 4;
        const words = text.split(' ').filter(w => w.length > 0);
        const lines: string[] = [];
        let line = '';
        let currentLineWidth = 0;

        for (const word of words) {
          if (!word || word.length === 0) continue;

          const wordWidth = pdf.getTextWidth(word + ' ');

          if (currentLineWidth + wordWidth <= maxWidth) {
            line += word + ' ';
            currentLineWidth += wordWidth;
          } else {
            if (line) {
              lines.push(line.trim());
            }
            // Check if single word is too long
            const singleWordWidth = pdf.getTextWidth(word);
            if (singleWordWidth > maxWidth) {
              // Split long word by characters
              let charLine = '';
              for (const char of word) {
                if (!char || char.length === 0) continue;
                const charWidth = pdf.getTextWidth(char);
                if (pdf.getTextWidth(charLine + char) <= maxWidth) {
                  charLine += char;
                } else {
                  if (charLine) lines.push(charLine);
                  charLine = char;
                }
              }
              if (charLine) line = charLine + ' ';
            } else {
              line = word + ' ';
            }
            currentLineWidth = pdf.getTextWidth(line);
          }
        }
        if (line) {
          lines.push(line.trim());
        }

        return lines.length > 0 ? lines : [''];
      };

      // Helper function to draw cell with border and text - with proper spacing
      const drawCell = (
        x: number,
        y: number,
        width: number,
        height: number,
        text: string,
        options: any = {}
      ) => {
        const padding = 4; // Increased padding for better spacing

        // Draw cell background if specified
        if (options.fillColor) {
          pdf.setFillColor(options.fillColor);
          pdf.rect(x, y - height, width, height, 'F');
        }

        // Draw cell border - simple rectangle
        pdf.setDrawColor(0);
        pdf.setLineWidth(0.15); // Slightly thicker for visibility
        pdf.rect(x, y - height, width, height);

        // Add text
        const fontSize = options.fontSize || 8;
        pdf.setFontSize(fontSize);
        pdf.setTextColor(options.textColor || '#000000');
        // Using helvetica as it's similar to Quicksand
        // The font family '__quicksandFont_3b55a7' is for CSS/HTML contexts
        pdf.setFont(fontFamily, options.fontStyle || 'normal');

        // Calculate text lines with proper padding
        const maxWidth = width - padding * 2;
        const lines = calculateTextLines(text, maxWidth, fontSize);
        const lineHeight = 4.5; // Increased line height for better spacing
        const totalTextHeight = lines.length * lineHeight;
        const startY = y - height + (height - totalTextHeight) / 2 + lineHeight;

        lines.forEach((line, index) => {
          let textX = x + padding;
          if (options.align === 'center') {
            const lineWidth = pdf.getTextWidth(line);
            textX = x + (width - lineWidth) / 2;
          }
          const textY = startY + index * lineHeight;
          pdf.text(line, textX, textY);
        });
      };

      // Group items by employee
      const groupedByEmployee = items.reduce((acc: any, item: any) => {
        const key = `${item.EmployeeId}_${item.Name}`;
        if (!acc[key]) {
          acc[key] = {
            EmployeeId: item.EmployeeId,
            Name: item.Name,
            CostCenter: item.CostCenter || item.Department || '',
            Group: item.Group || 'H',
            items: [],
          };
        }
        acc[key].items.push(item);
        return acc;
      }, {});

      // Check if single or multiple employees
      const employeeCount = Object.keys(groupedByEmployee).length;
      const isSingleEmployee = employeeCount === 1;

      // Define columns - first 8 columns only (up to Total Working Hours)
      // Total available width: 277mm (page width 297mm - 20mm margins)
      const columns = [
        { header: 'Employee ID', width: 30, id: 'EmployeeId' },
        { header: 'Employee Name', width: 50, id: 'EmployeeName' },
        { header: 'T&A Date', width: 32, id: 'Date' },
        { header: 'Day', width: 22, id: 'Day' },
        { header: 'Time In', width: 28, id: 'TimeIn' },
        { header: 'Time Out', width: 28, id: 'TimeOut' },
        { header: 'Total Hours', width: 32, id: 'TotalHours' },
        { header: 'Total Working Hours', width: 45, id: 'TotalWorkingHours' },
      ];

      // Add header once (only for first page)
      // Add "STRICTLY CONFIDENTIAL" at top center
      addText('STRICTLY CONFIDENTIAL', pageWidth / 2, yPosition, {
        fontSize: 10,
        fontStyle: 'bold',
        align: 'center',
        color: '#000000',
      });
      yPosition += 8;

      // Company Header with proper spacing
      addText(
        'MALAYSIA MARINE AND HEAVY ENGINEERING SDN BHD',
        pageWidth / 2,
        yPosition,
        {
          fontSize: 16,
          fontStyle: 'bold',
          align: 'center',
        }
      );
      yPosition += 10;

      addText('ATTENDANCE REPORT', pageWidth / 2, yPosition, {
        fontSize: 14,
        fontStyle: 'bold',
        align: 'center',
      });
      yPosition += 12;

      // Employee Information section - only for single employee
      if (isSingleEmployee) {
        const employeeData = Object.values(groupedByEmployee)[0] as any;
        // Employee Information with proper spacing - matching design format
        addText(
          `Staff: ${employeeData.EmployeeId} - ${employeeData.Name}`,
          margin,
          yPosition,
          {
            fontSize: 11,
            fontStyle: 'bold',
          }
        );
        yPosition += 7;

        addText(`Cost Centre: ${employeeData.CostCenter}`, margin, yPosition, {
          fontSize: 11,
          fontStyle: 'bold',
        });
        yPosition += 7;

        addText(`Group: ${employeeData.Group}`, margin, yPosition, {
          fontSize: 11,
          fontStyle: 'bold',
        });
        yPosition += 15; // Extra spacing before table
      } else {
        // For multiple employees, add a small spacing
        yPosition += 5;
      }

      // Draw Table Headers with proper spacing (only once)
      let currentX = margin;
      const headerHeight = 12; // Increased header height
      const baseRowHeight = 10; // Increased base row height to prevent collapsing
      const tableStartX = margin;
      let tableStartY = yPosition; // Track table start for outer borders (use let for page breaks)

      columns.forEach(column => {
        drawCell(
          currentX,
          yPosition,
          column.width,
          headerHeight,
          column.header,
          {
            fontSize: 9,
            fontStyle: 'bold',
            fillColor: '#E8E8E8',
            align: 'center',
            textColor: '#000000',
          }
        );
        currentX += column.width;
      });

      yPosition += headerHeight;

      // Combine all employee items into a single list (keeps employee metadata for every row)
      const allItems: any[] = [];
      Object.values(groupedByEmployee).forEach((employeeData: any) => {
        employeeData.items.forEach((item: any) => {
          allItems.push({
            ...item,
            _employeeId: employeeData.EmployeeId,
            _employeeName: employeeData.Name,
            _costCenter: employeeData.CostCenter,
            _group: employeeData.Group,
          });
        });
      });

      // Sort data: by date for single employee, by employee then date for multiple
      if (isSingleEmployee) {
        allItems.sort((a: any, b: any) => {
          const dateA = new Date(a.Date);
          const dateB = new Date(b.Date);
          return dateA.getTime() - dateB.getTime();
        });
      } else {
        allItems.sort((a: any, b: any) => {
          const nameA = a._employeeName || '';
          const nameB = b._employeeName || '';
          const nameCompare = nameA.localeCompare(nameB);
          if (nameCompare !== 0) return nameCompare;
          const dateA = new Date(a.Date);
          const dateB = new Date(b.Date);
          return dateA.getTime() - dateB.getTime();
        });
      }

      // Draw Table Data - single continuous table
      allItems.forEach((row: any) => {
        // Calculate row height first
        const fontSize = 8;
        pdf.setFontSize(fontSize);

        // Format date
        const dateStr = formatDate(row.Date);
        const dayStr = row.Day || '';
        const timeIn = row.TimeIn || '00:00';
        const timeOut = row.TimeOut || '00:00';
        const totalHours = calculateTotalHours(timeIn, timeOut);
        const workingHours = calculateWorkingHours(totalHours);
        const extraHours = calculateExtraWorkingHours(workingHours);
        const estimateOT = row.EstimateOTHours || '0.00';
        const dayStatus = row.TrackStatus || '';
        let status = dayStatus;

        if (timeIn !== '00:00' && timeOut !== '00:00') {
          const timeParts = timeIn.split(':').map(Number);
          const hour = timeParts[0];
          if (hour !== undefined && !isNaN(hour) && hour > 8) {
            status = 'Late Comer';
          } else if (
            dayStatus &&
            !dayStatus.toLowerCase().includes('holiday') &&
            !dayStatus.toLowerCase().includes('off') &&
            !dayStatus.toLowerCase().includes('rest')
          ) {
            status = 'Present';
          }
        } else if (dayStatus) {
          status = dayStatus;
          if (row.ReferenceNo && dayStatus.toLowerCase().includes('working')) {
            status = `Half-Day Leave - ${row.ReferenceNo}`;
          }
        }

        const getCellValue = (columnId: string): string => {
          switch (columnId) {
            case 'EmployeeId':
              return (
                row._employeeId?.toString() || row.EmployeeId?.toString() || ''
              );
            case 'EmployeeName':
              return row._employeeName || row.Name || '';
            case 'Date':
              return dateStr;
            case 'Day':
              return dayStr;
            case 'TimeIn':
              return timeIn;
            case 'TimeOut':
              return timeOut;
            case 'TotalHours':
              return totalHours === '0.00' ? '0.00' : totalHours;
            case 'TotalWorkingHours':
              return workingHours;
            default:
              return '';
          }
        };

        let maxLines = 1;
        columns.forEach(column => {
          const cellValue = getCellValue(column.id) || '-';
          const lines = calculateTextLines(cellValue, column.width, fontSize);
          maxLines = Math.max(maxLines, lines.length);
        });

        // Calculate row height with proper padding to prevent collapsing
        const lineHeight = 4.5;
        const verticalPadding = 6; // Increased vertical padding
        const rowHeight = Math.max(
          baseRowHeight,
          maxLines * lineHeight + verticalPadding
        );

        // Check if we need a new page
        if (yPosition + rowHeight > pageHeight - 20) {
          // Draw outer borders for current table section before new page
          const tableEndY = yPosition;
          const totalWidth = columns.reduce((sum, col) => sum + col.width, 0);
          pdf.setDrawColor(0);
          pdf.setLineWidth(0.2);
          pdf.line(
            tableStartX,
            tableStartY,
            tableStartX + totalWidth,
            tableStartY
          ); // Top
          pdf.line(tableStartX, tableEndY, tableStartX + totalWidth, tableEndY); // Bottom
          pdf.line(tableStartX, tableStartY, tableStartX, tableEndY); // Left
          pdf.line(
            tableStartX + totalWidth,
            tableStartY,
            tableStartX + totalWidth,
            tableEndY
          ); // Right

          pdf.addPage();
          yPosition = margin;

          // Redraw headers on new page
          currentX = margin;
          tableStartY = yPosition; // Update table start for new page
          columns.forEach(column => {
            drawCell(
              currentX,
              yPosition,
              column.width,
              headerHeight,
              column.header,
              {
                fontSize: 9,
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

        // Draw all cells in the row
        currentX = margin;
        columns.forEach(column => {
          const cellValue = getCellValue(column.id);

          // Determine text color
          let textColor = '#000000';

          // Draw cell with border
          drawCell(
            currentX,
            yPosition,
            column.width,
            rowHeight,
            cellValue || '-',
            {
              fontSize: fontSize,
              align: 'left',
              textColor,
            }
          );
          currentX += column.width;
        });

        yPosition += rowHeight;
      });

      // Draw outer borders for the complete table (all 4 sides) - only once at the end
      const tableEndY = yPosition;
      const totalWidth = columns.reduce((sum, col) => sum + col.width, 0);
      pdf.setDrawColor(0);
      pdf.setLineWidth(0.2);
      pdf.line(tableStartX, tableStartY, tableStartX + totalWidth, tableStartY); // Top border
      pdf.line(tableStartX, tableEndY, tableStartX + totalWidth, tableEndY); // Bottom border
      pdf.line(tableStartX, tableStartY, tableStartX, tableEndY); // Left border
      pdf.line(
        tableStartX + totalWidth,
        tableStartY,
        tableStartX + totalWidth,
        tableEndY
      ); // Right border

      // Add footer - "STRICTLY CONFIDENTIAL" at bottom center
      yPosition = pageHeight - 10;
      addText('STRICTLY CONFIDENTIAL', pageWidth / 2, yPosition, {
        fontSize: 10,
        color: '#000000',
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

  // Update your handleClearFilters function

  const handleClearFilters = () => {
    setAppliedFilters(null);

    // Get current date for defaults
    const now = new Date();
    const firstDayOfMonth = new Date(now.getFullYear(), now.getMonth(), 1);

    // Reset form state to default values
    setFormState({
      EmployeeIds: '',
      UpdatePaybackId: 0,
      Department: 'All',
      CostCenter: null,
      Payroll: null,
      selectedDateFromTo: [firstDayOfMonth, now],
      ReportType: '',
      LeaveTypeName: 'All',
      Status: 'All',
      EmployeeStatus: 'Active', // Default to Active
      EmployeeType: [''],
      TravelTypeName: 'All',
      DayStatus: 'All',
      DayStatusOptionValue: 'All',
      LeaveTypeId: undefined,
      TravelTypeId: undefined,
      LeaveTypeStatus: 'All',
      TravelTypeStatus: 'All',
    });

    setSelectedLeaveTypes([{ LeaveTypeId: 'All', label: 'All' }]);
    setSelectedTravelTypes([{ TravelTypeId: 'All', label: 'All' }]);
    setSelectedApprover('');
    setSelectedEmployees([]);
    // Reset checkbox state
    setExcludeMSOStaff(true);
    // Fetch without filters
    // fetchItems(
    //   1, // Reset to first page
    //   condition.paginationModel.pageSize,
    //   debouncedKeyword,
    //   null
    // );
    setItems([]);
    fetchCostCenterOptions();
  };

  // options for Daystatus
  const [DayStatusOptions, setDayStatusOptions] = useState<any>([]);
  const [loadingDayStatus, setLoadingDayStatus] = useState(false);

  // Fetch job number options for select field
  const fetchDayStatusOptions = async () => {
    setLoadingDayStatus(true);
    try {
      const options = await getDayStatusData();

      // Add "All" option at the beginning
      const optionsWithAll = [{ value: 'All', label: 'All' }, ...options];
      setDayStatusOptions(optionsWithAll);
    } catch (error: any) {
      console.error(
        'Error fetching day status options:',
        error.message || error
      );
      snackbar.open(
        `Error loading day status: ${error.message || 'Unknown error'}`,
        { variant: 'error' }
      );
    } finally {
      setLoadingDayStatus(false);
    }
  };

  useEffect(() => {
    fetchDayStatusOptions();
  }, []);

  // Cleanup: Stop API calls when component unmounts
  useEffect(() => {
    isMountedRef.current = true;
    return () => {
      isMountedRef.current = false;
    };
  }, []);

  // Updated: Extract only DayStatus part before '|' for filtering
  // const handleDayStatusOptionChange = (value: string | null) => {
  //   let dayStatus: any = value || '';
  //   if (dayStatus && dayStatus.includes('-')) {
  //     dayStatus = dayStatus.split('-')[0];
  //   }
  //   const selectedOption = DayStatusOptions.find(
  //     (opt: any) => opt.value === value
  //   );
  //   console.log('Day id', selectedOption?.DayStatusId);
  //   setFormState({
  //     ...formState,
  //     DayStatus: dayStatus,
  //     DayStatusOptionValue: value || '',
  //   });
  // };

  const handleDayStatusOptionChange = (value: any) => {
    const selectedOption = DayStatusOptions.find(
      (opt: any) => opt.value === value
    );
    setFormState({
      ...formState,
      DayStatus: selectedOption ? selectedOption.value : '', // store ID for filter
      DayStatusOptionValue: selectedOption ? selectedOption.label : '', // store label for display
    });
  };
  //

  //  for  leave type dropdown options
  const [leaveTypeOptions, setLeaveTypeOptions] = useState<any[]>([
    { value: 'All', label: 'All' },
  ]);
  const [travelTypeOptions, setTravelTypeOptions] = useState<any[]>([
    { value: 'All', label: 'All' },
  ]);
  const [employeeTypeOptions, setEmployeeTypeOptions] = useState<any[]>([]);
  const [loadingLeaveType, setLoadingLeaveType] = useState(false);

  // Fetch job number options for select field
  const fetchDropdownOptions = async () => {
    setLoadingLeaveType(true);
    try {
      const response = await getMastersData();
      const masterResponse = response.data;
      const leaveOptions = masterResponse.leaveTypes.map((item: any) => ({
        value: item.LeaveTypeId,
        label: `${item.Name}`,
      }));
      const employeeTypeOptions = masterResponse.employeeTypeInfos.map(
        (obj: any) => {
          const key: any = Object.keys(obj)[0];
          return { value: key, label: obj[key] };
        }
      );
      const travelOptions = masterResponse.travelTypes.map((item: any) => ({
        value: item.TravelTypeId,
        label: `${item.Type}`,
      }));
      setLeaveTypeOptions([...leaveOptions]);
      setEmployeeTypeOptions(employeeTypeOptions);
      setTravelTypeOptions([...travelOptions]);
    } catch (error: any) {
      console.error(
        'Error fetching leave type options:',
        error.message || error
      );
      snackbar.open(
        `Error loading leave types: ${error.message || 'Unknown error'}`,
        { variant: 'error' }
      );
    } finally {
      setLoadingLeaveType(false);
    }
  };

  useEffect(() => {
    fetchDropdownOptions();
    // Set default selected value to 'All' for both dropdowns
    setFormState(prev => ({
      ...prev,
      LeaveTypeName: 'All',
      TravelTypeName: 'All',
    }));
  }, []);

  const handleLeaveTypeChange = (value: string | null) => {
    setFormState({
      ...formState,
      LeaveTypeId: value === 'All' ? 'All' : value ? Number(value) : undefined,
      LeaveTypeName:
        value === 'All'
          ? 'All'
          : leaveTypeOptions.find(opt => opt.value === value)?.label || '',
    });
  };
  const handleTravelTypeChange = (value: string | null) => {
    setFormState({
      ...formState,
      TravelTypeId: value === 'All' ? 'All' : value ? Number(value) : undefined,
      TravelTypeName:
        value === 'All'
          ? 'All'
          : travelTypeOptions.find(opt => opt.value === value)?.label || '',
    });
  };

  //  for dropdown options
  const [departmentOptions, setDepartmentOptions] = useState<
    DepartmentOption[]
  >([]);
  const [loadingDepartment, setLoadingDepartment] = useState(false);

  // Fetch job number options for select field
  const fetchJobNoOptions = async () => {
    setLoadingDepartment(true);
    try {
      const options = await getDivisionsData();

      const optionsWithAll = [{ value: 'All', label: 'All' }, ...options];
      setDepartmentOptions(optionsWithAll);
    } catch (error: any) {
      console.error(
        'Error fetching job number options:',
        error.message || error
      );
      snackbar.open(
        `Error loading job numbers: ${error.message || 'Unknown error'}`,
        { variant: 'error' }
      );
    } finally {
      setLoadingDepartment(false);
    }
  };

  useEffect(() => {
    fetchJobNoOptions();
  }, []);

  const handleDepartmnetChange = async (value: string | null) => {
    const selectedOption = departmentOptions.find(opt => opt.value === value);
    setFormState({
      ...formState,
      Department: value === 'All' || !value ? '' : value, // Set to empty string for "All"
      Division: selectedOption ? selectedOption.label : '',
    });
    const sapdName = value === 'All' ? undefined : value;
    await fetchCostCenterOptions(sapdName);
  };

  // cost center code

  const [CostCenterOptions, setCostCenterOptions] = useState<
    DepartmentOption[]
  >([]);
  const [loadingCostCenter, setLoadingCostCenter] = useState(false);

  // Fetch job number options for select field
  const fetchCostCenterOptions = async (sapdName?: any) => {
    setLoadingCostCenter(true);
    try {
      const options = await getCostCenterData(sapdName);

      const optionsWithAll = [{ value: 'All', label: 'All' }, ...options];
      setCostCenterOptions(optionsWithAll);
    } catch (error: any) {
      console.error(
        'Error fetching job number options:',
        error.message || error
      );
      snackbar.open(
        `Error loading job numbers: ${error.message || 'Unknown error'}`,
        { variant: 'error' }
      );
    } finally {
      setLoadingCostCenter(false);
    }
  };

  useEffect(() => {
    fetchCostCenterOptions();
  }, []);

  const [oldCostCentrecode, setOldCostCentreCode] = useState<any>(null);

  const handleCostCenterChange = (value: string | null) => {
    if (value && value !== 'All') {
      // Find the complete cost center object from options
      const selectedCostCenter: any = CostCenterOptions.find(
        option => option.value === value
      );
      setOldCostCentreCode(selectedCostCenter?.oldCostCentreCode);

      setFormState({
        ...formState,
        CostCenter: selectedCostCenter
          ? {
            CostCentreCode: selectedCostCenter.value,
            Description: selectedCostCenter.label,
          }
          : null,
      });
    } else {
      setFormState({
        ...formState,
        CostCenter: null,
      });
    }
  };

  //

  // payroll options

  const [PayrollOptions, setPayrollOptions] = useState<PayrollOption[]>([]);
  const [loadingPayroll, setLoadingPayroll] = useState(false);

  // Fetch job number options for select field
  const fetchPayrollOptions = async () => {
    setLoadingPayroll(true);
    try {
      const options = await getPayrollData();

      setPayrollOptions(options);
    } catch (error: any) {
      console.error(
        'Error fetching job number options:',
        error.message || error
      );
      snackbar.open(
        `Error loading job numbers: ${error.message || 'Unknown error'}`,
        { variant: 'error' }
      );
    } finally {
      setLoadingPayroll(false);
    }
  };

  useEffect(() => {
    fetchPayrollOptions();
  }, []);

  const handlePayrollChange = (value: string | null) => {
    if (value) {
      // Find the complete payroll object from options
      const selectedPayroll = PayrollOptions.find(
        option => option.value === value
      );

      setFormState({
        ...formState,
        Payroll: selectedPayroll
          ? {
            PayRollUpdateId: selectedPayroll.PayRollUpdateId,
            DateFrom: selectedPayroll.DateFrom,
            DateTo: selectedPayroll.DateTo,
            Name: selectedPayroll.Name,
            ClosingDate: selectedPayroll.ClosingDate,
            PayrollStatus: selectedPayroll.PayrollStatus,
          }
          : null,
      });
    } else {
      setFormState({
        ...formState,
        Payroll: null,
      });
    }
  };

  //

  // T & A Status
  const ReportTypeOptions = [
    { value: 'Deducted', label: 'Deduction Salary' },
    { value: 'Payback', label: 'Payback Salary' },
  ];

  const handleReportTypeChange = (value: string | null) => {
    setFormState({
      ...formState,
      ReportType: value || 'All',
    });
  };

  //

  // T & A Status
  const statusOptions = [
    { value: 'All', label: 'All' },
    { value: 'Submitted', label: 'Pending' },
    { value: 'Approved', label: 'Approved' },
    { value: 'Rejected', label: 'Rejected' },
  ];

  const handleStatusChange = (value: string | null) => {
    setFormState({
      ...formState,
      Status: value || 'All',
    });
  };

  //

  // Employee Status Option
  const EmployeeStatusOptions = [
    { value: 'All', label: 'All' },
    { value: 'Active', label: 'Active' },
    { value: 'InActive', label: 'InActive' },
  ];

  const handleEmployeeStatusChange = (value: string | null) => {
    setFormState({
      ...formState,
      EmployeeStatus: value || 'All',
    });
  };

  //

  // Employee Type Option
  const EmployeeTypeOptions = [
    { value: 'All', label: 'All' },
    { value: 'Permanent', label: 'Permanent' },
    { value: 'Contract', label: 'Contract' },
    { value: 'MSO', label: 'MSO' },
  ];

  const handleEmployeeTypeChange = (value: string[] | string | null) => {
    // Ensure value is always an array
    let selected = Array.isArray(value) ? value : value ? [value] : ['All'];
    setFormState({
      ...formState,
      EmployeeType: selected,
    });
  };
  //
  // Employee Type Option
  const LeaveTypeStatusOptions = [
    { value: 'All', label: 'All' },
    // { value: 'Draft', label: 'Draft' },
    { value: 'Submitted', label: 'Pending' },
    { value: 'Verified', label: 'Verified' },
    { value: 'Approved', label: 'Approved' },
  ];

  // Multi-select states
  const [selectedLeaveTypeStatuses, setSelectedLeaveTypeStatuses] = useState<
    { value: string; label: string }[]
  >([{ value: 'All', label: 'All' }]);
  const [selectedTravelTypeStatuses, setSelectedTravelTypeStatuses] = useState<
    { value: string; label: string }[]
  >([{ value: 'All', label: 'All' }]);
  const [selectedTAStatuses, setSelectedTAStatuses] = useState<
    { value: string; label: string }[]
  >([{ value: 'All', label: 'All' }]);
  const [selectedDayStatuses, setSelectedDayStatuses] = useState<
    { value: string; label: string }[]
  >([{ value: 'All', label: 'All' }]);

  const handleLeaveTypeStatusChange = (value: string | any) => {
    setFormState({
      ...formState,
      LeaveTypeStatus: value || '',
    });
  };

  const handleTravelTypeStatusChange = (value: string | any) => {
    setFormState({
      ...formState,
      TravelTypeStatus: value || '',
    });
  };
  //

  const [excludeMSOStaff, setExcludeMSOStaff] = useState(true);

  const handleExcludeMSOStaffChange = (
    event: React.ChangeEvent<HTMLInputElement>
  ) => {
    setExcludeMSOStaff(event.target.checked);
  };

  // Handle search input change
  const handleSearchChange = (event: React.ChangeEvent<HTMLInputElement>) => {
    const value = event.target.value;
    setKeyword(value);
    debouncedSearch(value);
  };

  // Function to handle selection of all items
  const handleSelectAll = (event: React.ChangeEvent<HTMLInputElement>) => {
    const isChecked = event.target.checked;
    const newItems = items.map(item => ({
      ...item,
      selected: isChecked,
    }));
    setItems(newItems);
  };
  // Function to handle individual item selection
  const handleSelectItem =
    (UpdatePaybackId: number) =>
      (event: React.ChangeEvent<HTMLInputElement>) => {
        const isChecked = event.target.checked;
        const newItems = items.map(item =>
          item.UpdatePaybackId === UpdatePaybackId
            ? { ...item, selected: isChecked }
            : item
        );
        setItems(newItems);
      };

  // staff select functionality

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

  //

  // Check if all items are selected
  const allSelected =
    items.length > 0 && items.every(item => item.selected === true);
  const someSelected = items.some(item => item.selected === true);

  const ROW_HEIGHT = 30;
  const TABLE_MIN_HEIGHT = 330;
  const PDF_EXPORT_COLUMN_IDS = [
    'EmployeeId',
    'Name',
    'Date',
    'Day',
    'TimeIn',
    'TimeOut',
    'TotalHour',
    'TrackStatus',
    'TAStatus',
    'referenceNo',
    'UpdatedTimeIn',
    'UpdatedTimeOut',
    'Reason',
    'Justification',
  ];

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
      case 'Verified':
        return 'VERIFIED';
      case 'Rejected':
        return 'REJECTED';
      case 'Deducted':
        return 'SUSPEND';
      case 'Payback':
        return 'ACTIVE';
      default:
        return status as IndicatorStatusType;
    }
  };

  const capitalizedStatus = (str: string | undefined) => {
    if (str === '') return 'Pending';
    if (!str) return ''; // Return an empty string if str is undefined or null
    return str.charAt(0).toUpperCase() + str.slice(1).toLowerCase();
  };

  const formatDate = (dateString: string | number | Date) => {
    if (!dateString) return '';
    const date = new Date(dateString);
    const day = date.getDate().toString().padStart(2, '0');
    const month = (date.getMonth() + 1).toString().padStart(2, '0');
    const year = date.getFullYear();
    return `${day}/${month}/${year}`;
  };

  const { tableProps, downloadCsv, exportData } = useClientTable({
    keyword,
    rows: items,
    columns: [
      {
        headerName: 'Employee Id',
        id: 'EmployeeId',
        width: 120,
        getSortValue: row => row.EmployeeId.toString(),
        getSearchValue: row => row.EmployeeId.toString() ?? '',
        getFilterValue: row => row.EmployeeId.toString() ?? '',
      },
      {
        headerName: 'Name',
        id: 'Name',
        width: 280,
        getSortValue: row => row.Name,
        getSearchValue: row => row.Name ?? '',
        getFilterValue: row => row.Name ?? '',
      },
      {
        headerName: 'T&A Date',
        id: 'Date',
        width: 120,
        getSortValue: row => formatDate(row.Date),
        getSearchValue: row => formatDate(row.Date),
        getFilterValue: row => formatDate(row.Date),
        renderCell: row => formatDate(row.Date),
      },
      {
        headerName: 'Day',
        id: 'Day',
        width: 100,
        getSearchValue: row => String(row.Day ?? ''),
        getFilterValue: row => String(row.Day ?? ''),
        getSortValue: row => row.Day,
      },
      {
        headerName: 'Time In',
        id: 'TimeIn',
        width: 100,
        getSearchValue: row => row.TimeIn ?? '',
        getFilterValue: row => row.TimeIn ?? '',
        getSortValue: row => row.TimeIn,
      },
      {
        headerName: 'Time Out',
        id: 'TimeOut',
        width: 100,
        getSearchValue: row => row.TimeOut ?? '',
        getFilterValue: row => row.TimeOut ?? '',
        getSortValue: row => row.TimeOut,
      },
      {
        headerName: 'Total Hours',
        id: 'TotalHour',
        width: 120,
        getSearchValue: row => row.TotalHour ?? '',
        getFilterValue: row => row.TotalHour ?? '',
        getSortValue: row => row.TotalHour,
      },
      {
        headerName: 'Day Status',
        id: 'TrackStatus',
        width: 200,
        getSearchValue: (row: any) => row.TrackStatus ?? '',
        getFilterValue: (row: any) => row.TrackStatus ?? '',
        getSortValue: (row: any) => row.TrackStatus,
      },

      {
        headerName: 'T&A Status',
        id: 'TAStatus',
        width: 420,
        getSearchValue: (row: any) => row.TAStatus ?? '',
        getFilterValue: (row: any) => row.TAStatusRaw ?? row.TAStatus ?? '',
        getSortValue: (row: any) => row.TAStatusRaw ?? row.TAStatus ?? '',
        renderCell: (row: any) => {
          if (
            !Array.isArray(row.TAStatusLines) ||
            row.TAStatusLines.length === 0
          ) {
            return <Typography></Typography>;
          }

          return (
            <Box sx={{ display: 'flex', flexDirection: 'column', gap: 0.25 }}>
              {row.TAStatusLines.map((line: string, idx: number) => (
                <Typography
                  key={idx}
                  sx={{ display: 'flex', textWrap: 'nowrap' }}
                >
                  {line}
                </Typography>
              ))}
            </Box>
          );
        },
      },
      // {
      //   headerName: 'Track Reference No',
      //   id: 'ReferenceNo',
      //   width: 200,
      //   getSearchValue: row => row.ReferenceNo ?? '-',
      //   getFilterValue: row => row.ReferenceNo ?? '-',
      //   getSortValue: row => row.ReferenceNo,
      //   renderCell: params => (
      //     <span style={{ color: '#0083C2' }}>{params.ReferenceNo || '-'}</span>
      //   ),
      // },
      {
        headerName: 'Reference No',
        id: 'referenceNo',
        width: 220,
        getSearchValue: (row: any) => row.ReferenceNo ?? '',
        getFilterValue: (row: any) => {
          const referenceNumbers: string[] = [];

          // Add main ReferenceNo if it exists
          if (row.ReferenceNo) {
            referenceNumbers.push(row.ReferenceNumber ?? row.ReferenceNo);
          }

          // Check for LeaveTrack records
          if (Array.isArray(row.LeaveTrack) && row.LeaveTrack.length > 0) {
            row.LeaveTrack.forEach((track: any) => {
              if (track.ReferenceNo) {
                referenceNumbers.push(track.ReferenceNo);
              }
            });
          }

          // Check for TravelTrack records
          if (Array.isArray(row.TravelTrack) && row.TravelTrack.length > 0) {
            row.TravelTrack.forEach((track: any) => {
              if (track.ReferenceNo) {
                referenceNumbers.push(track.ReferenceNo);
              }
            });
          }

          // If no reference numbers found, show TravelReferenceNo as fallback
          if (referenceNumbers.length === 0 && row.TravelReferenceNo) {
            referenceNumbers.push(row.TravelReferenceNo);
          }

          return referenceNumbers.join(', ');
        },
        getSortValue: (row: any) => row.ReferenceNo ?? '',
        getDownloadData: (row: any) => {
          const references: string[] = [];

          if (row.ReferenceNo) {
            references.push(row.ReferenceNo);
          }

          if (Array.isArray(row.LeaveTrack)) {
            row.LeaveTrack.forEach((track: any) => {
              if (
                track?.ReferenceNo &&
                ['submitted', 'verified', 'approved'].includes(
                  (track.ApprovalStatus ?? '').toLowerCase()
                )
              ) {
                references.push(track.ReferenceNo);
              }
            });
          }

          if (Array.isArray(row.TravelTrack)) {
            row.TravelTrack.forEach((track: any) => {
              if (
                track?.ReferenceNo &&
                ['submitted', 'verified', 'approved'].includes(
                  (track.ApprovalStatus ?? '').toLowerCase()
                )
              ) {
                references.push(track.ReferenceNo);
              }
            });
          }

          if (!references.length && row.TravelReferenceNo) {
            references.push(row.TravelReferenceNo);
          }

          return references.join('\n');
        },
        renderCell: (row: any) => {
          const referenceNumbers = collectReferenceNumbers(row);

          if (!referenceNumbers.length) {
            return <Typography></Typography>;
          }

          // Display all reference numbers
          return (
            <Box sx={{ display: 'flex', flexDirection: 'column', gap: 0.5 }}>
              {referenceNumbers.map((refNo, index) => (
                <Typography
                  key={index}
                  onClick={() => {
                    // Handle click for main ReferenceNo - check if it matches LeaveTrack or TravelTrack first
                    if (
                      row.LeaveTrack &&
                      row.LeaveTrack.some(
                        (track: any) => track.ReferenceNo === refNo
                      )
                    ) {
                      const track = row.LeaveTrack.find(
                        (track: any) => track.ReferenceNo === refNo
                      );
                      handleOpenLeaveSubmission(
                        refNo,
                        track?.SubmissionId || ''
                      );
                    } else if (
                      row.TravelTrack &&
                      row.TravelTrack.some(
                        (track: any) => track.ReferenceNo === refNo
                      )
                    ) {
                      // Handle click for TravelTrack references
                      handleViewRequest('Travel', refNo);
                    } else if (row.ReferenceNo === refNo) {
                      // Handle click for main ReferenceNo - try to determine type or use default
                      // Check if it's a leave or travel reference based on context
                      if (row.ReferenceNo) {
                        handleViewSubmissions(row);
                      } else if (row.LeaveTrack && row.LeaveTrack.length > 0) {
                        handleViewRequest('Leave', refNo);
                      } else if (
                        row.TravelTrack &&
                        row.TravelTrack.length > 0
                      ) {
                        handleViewRequest('Travel', refNo);
                      } else {
                        // Default to travel if we can't determine
                        handleViewRequest('Travel', refNo);
                      }
                    } else {
                      // Handle click for TravelTrack references (fallback)
                      handleViewRequest('Travel', refNo);
                    }
                  }}
                  sx={{
                    textDecoration: 'underline',
                    cursor: 'pointer',
                    color: '#008ECD',
                    fontSize: '0.875rem',
                  }}
                >
                  {refNo}
                </Typography>
              ))}
            </Box>
          );
        },
      },

      {
        headerName: 'Updated Time In',
        id: 'UpdatedTimeIn',
        width: 180,
        getSearchValue: row => String(row.UpdatedTimeIn ?? ''),
        getFilterValue: row => String(row.UpdatedTimeIn ?? ''),
        getSortValue: row => row.UpdatedTimeIn,
      },
      {
        headerName: 'Updated Time Out',
        id: 'UpdatedTimeOut',
        width: 180,
        getSearchValue: row => String(row.UpdatedTimeOut ?? ''),
        getFilterValue: row => String(row.UpdatedTimeOut ?? ''),
        getSortValue: row => row.UpdatedTimeOut,
      },
      {
        headerName: 'Reason',
        id: 'Reason',
        width: 180,
        getSearchValue: row => row.Reason ?? '',
        getFilterValue: row => row.Reason ?? '',
        getSortValue: row => row.Reason,
      },
      {
        headerName: 'Justification',
        id: 'Justification',
        width: 150,
        getSearchValue: row => row.Justification ?? '',
        getFilterValue: row => row.Justification ?? '',
        getSortValue: row => row.Justification,
      },
      {
        headerName: 'Month of Deduction',
        id: 'DeductionSalaryMonth',
        width: 180,
        getSearchValue: row => row.DeductionSalaryMonth ?? '',
        getFilterValue: row => row.DeductionSalaryMonth ?? '',
        getSortValue: row => row.DeductionSalaryMonth ?? '',

        // renderCell: row => {
        //   const trimmedValue = row.MonthofDeduction?.trim(); // "07"
        //   const monthIndex = parseInt(trimmedValue, 10) - 1; // convert to 0-based index

        //   const monthName =
        //     !isNaN(monthIndex) && monthIndex >= 0 && monthIndex < 12
        //       ? new Date(0, monthIndex).toLocaleString('default', {
        //           month: 'long',
        //         })
        //       : trimmedValue;

        //   return <>{monthName || ''}</>;
        // },
      },
      {
        headerName: 'Month of Payback',
        id: 'PaybackMonth',
        width: 180,
        getSortValue: row => row.MonthofPayback,
        getSearchValue: row => row.MonthofPayback ?? '',
        getFilterValue: row => row.MonthofPayback ?? '',
        renderCell: row => {
          const trimmedValue = row.MonthofPayback?.trim(); // "07"
          const monthIndex = parseInt(trimmedValue, 10) - 1; // convert to 0-based index

          const monthName =
            !isNaN(monthIndex) && monthIndex >= 0 && monthIndex < 12
              ? new Date(0, monthIndex).toLocaleString('default', {
                month: 'long',
              })
              : trimmedValue;

          return <>{monthName || ''}</>;
        },
      },
      {
        headerName: 'Deduction Payroll',
        id: 'DeductionPayroll',
        width: 180,
        getSortValue: (row: any) => row.DeductionPayroll ?? '',
        getSearchValue: (row: any) => row.DeductionPayroll ?? '',
        getFilterValue: (row: any) => row.DeductionPayroll ?? '',
      },
      {
        headerName: 'Payback Payroll',
        id: 'PaybackPayroll',
        width: 180,
        getSortValue: (row: any) => row.PaybackPayroll ?? '',
        getSearchValue: (row: any) => row.PaybackPayroll ?? '',
        getFilterValue: (row: any) => row.PaybackPayroll ?? '',
      },
      {
        headerName: 'Division',
        id: 'Division',
        width: 200,
        getSortValue: (row: any) => row.Division,
        getSearchValue: (row: any) => row.Division ?? '',
        getFilterValue: (row: any) => row.Division ?? '',
      },
      {
        headerName: 'Cost Center',
        id: 'CostCenter',
        width: 210,
        getSearchValue: row => row.CostCenter ?? '',
        getFilterValue: row => row.CostCenter ?? '',
        getSortValue: row => row.CostCenter,
      },
      {
        headerName: 'Employee Status',
        id: 'EmployeeStatus',
        width: 150,
        getSearchValue: row => row.EmployeeStatus ?? '',
        getFilterValue: row => row.EmployeeStatus ?? '',
        getSortValue: row => row.EmployeeStatus,
      },

      {
        headerName: 'Employee Type',
        id: 'EmployeeType',
        width: 150,
        getSearchValue: row => row.EmployeeType ?? '',
        getFilterValue: row => row.EmployeeType ?? '',
        getSortValue: row => row.EmployeeType,
      },
      {
        headerName: 'Group',
        id: 'Group',
        width: 100,
        getSearchValue: (row: any) => row.Group ?? '',
        getFilterValue: (row: any) => row.Group ?? '',
        getSortValue: (row: any) => row.Group,
      },
      // {
      //   headerName: 'Updated By',
      //   id: 'ModifiedBy',
      //   width: 200,
      //   getSearchValue: (row: any) => row.ModifiedBy ?? '',
      //   getFilterValue: (row: any) => row.ModifiedBy ?? '',
      //   getSortValue: (row: any) => row.ModifiedBy ?? '',
      // },
    ],
    tableProps: {},
    initialCondition: condition,
  });

  const smallIconStyle = { fontSize: '0.9rem' };
  const [workflowOpen, setWorkflowOpen] = useState(false);
  const [workflowData, setWorkflowData] = useState<WorkflowData | any>(null);
  const [workflowLoading, setWorkflowLoading] = useState(false);

  // Manual Trigger
  const [manualTriggerOpen, setManualTriggerOpen] = useState(false);

  const getActions = (row: any) => [
    {
      icon: <FontAwesomeIcon icon={faEye} style={smallIconStyle} />,
      label: 'View Updated T&A Details',
      disabled: row.SubmissionId === 0,
      onClick: () =>
        window.open(
          `/mytrack/user/submissions/SubmitView?SubmissionId=${row.SubmissionId}`,
          '_blank'
        ),
    },
    {
      icon: <FontAwesomeIcon icon={faSitemap} style={smallIconStyle} />,
      label: 'Workflow',
      disabled: row.SubmissionId === 0,
      onClick: async () => {
        try {
          setWorkflowLoading(true);
          const data = await workflowItem(row.SubmissionId);
          setWorkflowData(data);
          setWorkflowOpen(true);
        } catch (error) {
          console.error('Error fetching workflow data:', error);
        } finally {
          setWorkflowLoading(false);
        }
      },
    },
  ];

  const [selectedApprover, setSelectedApprover] = useState('');
  const [isAddApproverModalOpen, setIsAddApproverModal] = useState(false);

  const handleOpenApproverModal = () => {
    setIsAddApproverModal(true);
  };

  const handleCloseApproverModal = () => {
    setIsAddApproverModal(false);
  };
  const [selectedEmployeeId, setSelectedEmployeeId] = useState<string | null>(
    null
  );

  const [selectedEmployees, setSelectedEmployees] = useState<string[]>([]); // Store employee IDs
  const [selectedEmployeeDetails, setSelectedEmployeeDetails] = useState<any[]>(
    []
  ); // Store full employee details
  const handleApproverSelect = async (selectedEmployees: any[]) => {
    if (selectedEmployees && selectedEmployees.length > 0) {
      // Extract employee IDs and store details
      const employeeIds = selectedEmployees.map(emp => emp.EmployeeId);
      const employeeNames = selectedEmployees
        .map(emp => `${emp.EmployeeId} - ${emp.Name}`)
        .join(', ');

      setSelectedEmployees(employeeIds); // This should be an array of strings
      setSelectedEmployeeDetails(selectedEmployees);
      setSelectedApprover(employeeNames); // Display all selected employees

      // Update department and cost center from first selected employee (if needed)

      snackbar.open(
        `${selectedEmployees.length} employee(s) selected successfully.`,
        {
          variant: 'success',
        }
      );
    }

    handleCloseApproverModal();
  };

  const handleViewRequest = async (type: string, referenceNo: string) => {
    if (type === 'Leave') {
      const url = `/mytrack/admin/reports/attendancedetails/view-leave-details?referenceNo=${referenceNo}`;
      window.open(url, '_blank');
    } else {
      const url = `/mytrack/admin/reports/attendancedetails/view-travel-details?referenceNo=${referenceNo}`;
      window.open(url, '_blank');
    }
  };

  // for Track view page
  const handleViewSubmissions = (row: UserInfo) => {
    // const referenceNo = row.ReferenceNo;
    const submissionId = row.SubmissionId;
    const url = `/mytrack/admin/reports/attendancedetails/SubmitView?SubmissionId=${submissionId}`;
    window.open(url, '_blank');
  };

  const handleOpenLeaveSubmission = (
    referenceNo: string,
    submissionId: string | number
  ) => {
    const url = `${process.env.NEXT_PUBLIC_ORIGIN
      }/mytrack/admin/reports/attendancedetails/view-leave-details?referenceNo=${encodeURIComponent(
        referenceNo || ''
      )}&submissionId=${encodeURIComponent(String(submissionId || ''))}`;
    // const url = `http://localhost:3000/mytrack/admin/reports/attendancedetails/view-travel-details?referenceNo=${encodeURIComponent(
    //   referenceNo || ''
    // )}&submissionId=${encodeURIComponent(String(submissionId || ''))}`;
    // const url = `http://localhost:3000/mytrack/admin/reports/attendancedetails/view-leave-details?referenceNo=${encodeURIComponent(
    //   referenceNo || ''
    // )}&submissionId=${encodeURIComponent(String(submissionId || ''))}`;

    window.open(url, '_blank');
  };

  const collectReferenceNumbers = (row: any): string[] => {
    const references: string[] = [];

    if (row.ReferenceNo) {
      references.push(row.ReferenceNo);
    }

    if (Array.isArray(row.LeaveTrack)) {
      row.LeaveTrack.forEach((track: any) => {
        if (
          track?.ReferenceNo &&
          ['submitted', 'verified', 'approved'].includes(
            (track.ApprovalStatus ?? '').toLowerCase()
          )
        ) {
          references.push(track.ReferenceNo);
        }
      });
    }

    if (Array.isArray(row.TravelTrack)) {
      row.TravelTrack.forEach((track: any) => {
        if (
          track?.ReferenceNo &&
          ['submitted', 'verified', 'approved'].includes(
            (track.ApprovalStatus ?? '').toLowerCase()
          )
        ) {
          references.push(track.ReferenceNo);
        }
      });
    }

    if (!references.length && row.TravelReferenceNo) {
      references.push(row.TravelReferenceNo);
    }

    return references;
  };

  const handleCloseManualTrigger = useCallback(() => {
    setManualTriggerOpen(false);
  }, []);



  return (
    <Box sx={{ padding: 1 }}>
      <Box
        sx={{
          padding: 2,
          borderRadius: '10px',
          border: '1px solid rgb(221, 221, 221)',
          minHeight: 'auto',
        }}
      >
        <Grid container alignItems="center" spacing={2}>
          <Grid item xs={15} sm={3}>
            <Select
              label="Division"
              options={departmentOptions}
              value={formState.Department || 'All'}
              onChange={handleDepartmnetChange}
            />
          </Grid>
          <Grid item xs={15} sm={3}>
            <Select
              label="Cost Centre"
              options={CostCenterOptions}
              value={formState.CostCenter?.CostCentreCode || 'All'}
              onChange={handleCostCenterChange}
            />
          </Grid>

          <Grid item xs={12} sm={3}>
            <Select
              label="Employee Status"
              options={EmployeeStatusOptions}
              value={formState.EmployeeStatus}
              onChange={handleEmployeeStatusChange}
            />
          </Grid>

          <Grid item xs={12} sm={3}>
            <Autocomplete
              multiple
              options={employeeTypeOptions}
              getOptionLabel={option => option.label}
              value={employeeTypeOptions.filter(opt =>
                formState.EmployeeType.includes(opt.value)
              )}
              onChange={(_, value) => {
                // If "All" is selected, only keep "All"
                if (value.some(v => v.value === 'All')) {
                  setFormState({
                    ...formState,
                    EmployeeType: ['All'],
                  });
                } else {
                  setFormState({
                    ...formState,
                    EmployeeType: value.map(v => v.value),
                  });
                }
              }}
              getOptionDisabled={option =>
                formState.EmployeeType.includes('All') && option.value !== 'All'
              }
              renderInput={params => (
                <TextField
                  {...params}
                  label="Employee Type"
                  variant="outlined"
                />
              )}
            />
          </Grid>

          <Grid item xs={15} sm={3}>
            {/* <Select
              label="Leave Type"
              required
              options={leaveTypeOptions}
              value={formState.LeaveTypeId || 'All'}
              onChange={handleLeaveTypeChange}
            />
             */}
            <Autocomplete
              multiple
              options={[
                { LeaveTypeId: 'All', label: 'All' },
                ...leaveTypeOptions.map(opt => ({
                  LeaveTypeId: opt.value,
                  label: opt.label,
                })),
              ]}
              getOptionLabel={option => option.label}
              value={selectedLeaveTypes}
              onChange={(_, value) => {
                if (value.some(v => v.LeaveTypeId === 'All')) {
                  setSelectedLeaveTypes([{ LeaveTypeId: 'All', label: 'All' }]);
                } else {
                  setSelectedLeaveTypes(
                    value.filter(v => v.LeaveTypeId !== 'All')
                  );
                }
              }}
              getOptionDisabled={option =>
                selectedLeaveTypes.some(v => v.LeaveTypeId === 'All') &&
                option.LeaveTypeId !== 'All'
              }
              renderInput={params => (
                <TextField {...params} label="Leave Type" />
              )}
              isOptionEqualToValue={(option, value) =>
                option.LeaveTypeId === value.LeaveTypeId
              }
            />
          </Grid>
          <Grid item xs={15} sm={3}>
            {/* <Select
              label="Travel Type"
              required
              options={travelTypeOptions}
              value={formState.TravelTypeId || 'All'}
              onChange={handleTravelTypeChange}
            /> */}
            <Autocomplete
              multiple
              options={[
                { TravelTypeId: 'All', label: 'All' },
                ...travelTypeOptions.map(opt => ({
                  TravelTypeId: opt.value,
                  label: opt.label,
                })),
              ]}
              getOptionLabel={option => option.label}
              value={selectedTravelTypes}
              onChange={(_, value) => {
                if (value.some(v => v.TravelTypeId === 'All')) {
                  setSelectedTravelTypes([
                    { TravelTypeId: 'All', label: 'All' },
                  ]);
                } else {
                  setSelectedTravelTypes(
                    value.filter(v => v.TravelTypeId !== 'All')
                  );
                }
              }}
              getOptionDisabled={option =>
                selectedTravelTypes.some(v => v.TravelTypeId === 'All') &&
                option.TravelTypeId !== 'All'
              }
              renderInput={params => (
                <TextField {...params} label="Travel Type" />
              )}
              isOptionEqualToValue={(option, value) =>
                option.TravelTypeId === value.TravelTypeId
              }
            />
          </Grid>

          <Grid item xs={12} sm={3}>
            <Autocomplete
              multiple
              options={LeaveTypeStatusOptions}
              getOptionLabel={opt => opt.label}
              value={selectedLeaveTypeStatuses}
              onChange={(_, value) => {
                if (value.some(v => v.value === 'All')) {
                  setSelectedLeaveTypeStatuses([
                    { value: 'All', label: 'All' },
                  ]);
                } else {
                  setSelectedLeaveTypeStatuses(
                    value.filter(v => v.value !== 'All')
                  );
                }
              }}
              getOptionDisabled={opt =>
                selectedLeaveTypeStatuses.some(v => v.value === 'All') &&
                opt.value !== 'All'
              }
              renderInput={params => (
                <TextField {...params} label="Leave Type Status" />
              )}
              isOptionEqualToValue={(o, v) => o.value === v.value}
            />
          </Grid>
          <Grid item xs={12} sm={3}>
            <Autocomplete
              multiple
              options={LeaveTypeStatusOptions}
              getOptionLabel={opt => opt.label}
              value={selectedTravelTypeStatuses}
              onChange={(_, value) => {
                if (value.some(v => v.value === 'All')) {
                  setSelectedTravelTypeStatuses([
                    { value: 'All', label: 'All' },
                  ]);
                } else {
                  setSelectedTravelTypeStatuses(
                    value.filter(v => v.value !== 'All')
                  );
                }
              }}
              getOptionDisabled={opt =>
                selectedTravelTypeStatuses.some(v => v.value === 'All') &&
                opt.value !== 'All'
              }
              renderInput={params => (
                <TextField {...params} label="Travel Type Status" />
              )}
              isOptionEqualToValue={(o, v) => o.value === v.value}
            />
          </Grid>

          <Grid item xs={12} sm={3}>
            <Autocomplete
              multiple
              options={statusOptions}
              getOptionLabel={(opt: any) => opt.label}
              value={selectedTAStatuses}
              onChange={(_, value: any[]) => {
                if (value.some(v => v.value === 'All')) {
                  setSelectedTAStatuses([{ value: 'All', label: 'All' }]);
                } else {
                  setSelectedTAStatuses(value.filter(v => v.value !== 'All'));
                }
              }}
              getOptionDisabled={(opt: any) =>
                selectedTAStatuses.some(v => v.value === 'All') &&
                opt.value !== 'All'
              }
              renderInput={params => (
                <TextField {...params} label="T&A Status" />
              )}
              isOptionEqualToValue={(o: any, v: any) => o.value === v.value}
            />
          </Grid>

          <Grid item xs={12} sm={3}>
            <DateRangePicker
              disableConfirm={true}
              label="Date Range"
              value={formState.selectedDateFromTo}
              onChange={newValue => {
                if (newValue && newValue[0]) {
                  const startDate = new Date(newValue[0]);
                  startDate.setHours(12, 0, 0, 0);

                  let endDate = null;
                  if (newValue[1]) {
                    endDate = new Date(newValue[1]);
                    endDate.setHours(12, 0, 0, 0);
                  }

                  const safeValue: DateRangeValue = [startDate, endDate];
                  setFormState({
                    ...formState,
                    selectedDateFromTo: safeValue,
                  });
                }
              }}
            />
          </Grid>

          <Grid item xs={12} sm={3} mt={1}>
            <Autocomplete
              multiple
              options={DayStatusOptions}
              getOptionLabel={(opt: any) =>
                opt.label || opt.value || String(opt)
              }
              value={selectedDayStatuses}
              onChange={(_, value: any[]) => {
                if (value.some((v: any) => (v.value ?? v) === 'All')) {
                  setSelectedDayStatuses([{ value: 'All', label: 'All' }]);
                } else {
                  setSelectedDayStatuses(
                    value.filter((v: any) => (v.value ?? v) !== 'All')
                  );
                }
              }}
              getOptionDisabled={(opt: any) =>
                selectedDayStatuses.some(v => v.value === 'All') &&
                (opt.value ?? opt) !== 'All'
              }
              renderInput={params => (
                <TextField {...params} label="Day Status" />
              )}
              isOptionEqualToValue={(o: any, v: any) =>
                (o.value ?? o) === (v.value ?? v)
              }
            />
          </Grid>
          <Grid item xs={12} sm={6} md={3} mt={1}>
            <Box>
              <Box sx={{ display: 'flex', alignItems: 'center' }}>
                <TextField
                  variant="outlined"
                  value={selectedApprover}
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
                    '& .MuiOutlinedInput-root': {
                      height: '40px',
                    },
                  }}
                />
              </Box>
            </Box>
          </Grid>
        </Grid>
        <Grid container>
          <Grid item xs={12} sm={6}>
            <FormControlLabel
              control={
                <Checkbox
                  checked={excludeMSOStaff}
                  onChange={handleExcludeMSOStaffChange}
                />
              }
              label="Exclude Off Day, Rest Day & Public Holiday"
            />
          </Grid>

          <Grid
            item
            xs={12}
            sm={6}
            sx={{ mt: 1, textAlign: { xs: 'center', sm: 'end' } }}
          >
            <Button
              variant="contained"
              onClick={() => setManualTriggerOpen(true)}
              sx={{
                bgcolor: '#0288d1',
                borderRadius: 5,
                px: 3,
                mr: 1,
                '&:hover': { bgcolor: '#0277bd' },
              }}
            >
              Manual Trigger
            </Button>
            <Button
              variant="contained"
              onClick={handleSearch}
              sx={{
                bgcolor: '#0288d1',
                borderRadius: 5,
                px: 3,
                mr: 1,
                '&:hover': { bgcolor: '#0277bd' },
              }}
            >
              Generate
            </Button>
            <Button
              color="success"
              variant="contained"
              onClick={handleClearFilters}
              sx={{
                borderRadius: 5,
                px: 2,
              }}
            >
              <RefreshIcon fontSize="small" />
              Clear
            </Button>
          </Grid>
        </Grid>
      </Box>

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
            <Typography sx={{ fontWeight: 700, color: '#0083C2' }}>
              Attendance Details Report
            </Typography>
            <Box sx={{ display: 'flex', alignItems: 'center', gap: 1 }}>
              <Searchbar
                value={keyword}
                onChange={e => setKeyword(e.target.value)}
              />
              <IconButton
                label={'Download'}
                icon={<DownloadIcon />}
                onClick={() => exportData('excel', 'Attendance Details Report')}
              />
              <IconButton
                label={'Download PDF'}
                icon={<FontAwesomeIcon icon={faFilePdf} />}
                onClick={downloadpdf}
              />
              <IconButton
                label={'Send Email'}
                icon={<FontAwesomeIcon icon={faEnvelope} />}
                onClick={handleOpenSendEmail}
              />
            </Box>
          </Box>
        </Grid>
      </Grid>
      <AddEmployeeModal
        open={isAddApproverModalOpen}
        handleClose={handleCloseApproverModal}
        filterParams={{
          sapdName: formState.Department,
          oldCostCentreCode: oldCostCentrecode,
          eTypes: formState.EmployeeType,
        }}
        onApproverSelect={handleApproverSelect}
      />
      <WorkflowModal
        open={workflowOpen}
        onClose={() => setWorkflowOpen(false)}
        workflowData={workflowData}
        loading={workflowLoading}
      />

      {/* <ManualTrigger
      open={manualTriggerOpen}
      onClose={handleCloseManualTrigger}
      /> */}

      <Dialog open={sendEmailDialogOpen} onClose={handleCloseSendEmail}>
        <DialogTitle>Send Email</DialogTitle>
        <DialogContent>Are you sure you want to send the mail?</DialogContent>
        <DialogActions>
          <Button
            onClick={handleCloseSendEmail}
            color="error"
            variant="outlined"
            disabled={sendEmailLoading}
          >
            No
          </Button>
          <Button
            onClick={handleConfirmSendEmail}
            color="success"
            variant="contained"
            disabled={sendEmailLoading}
          >
            {sendEmailLoading ? 'Sending...' : 'Yes'}
          </Button>
        </DialogActions>
      </Dialog>

      <Dialog
        open={manualTriggerOpen}
        onClose={handleCloseManualTrigger}
        fullWidth
        maxWidth="md"
      >
        <DialogTitle>Manual Trigger</DialogTitle>
        <MuiIconButton
          color="error"
          sx={{ position: 'absolute', top: 15, right: 17 }}
          onClick={handleCloseManualTrigger}
        >
          <SvgIcon>
            <FontAwesomeIcon icon={faTimes} />
          </SvgIcon>
        </MuiIconButton>
        {/* </Box> */}
        {/* <DialogContent>Are you sure you want to send the mail?</DialogContent> */}
        <DialogContent sx={{ paddingTop: `5px !important`, minHeight: '50px' }}>
          <Grid container spacing={2} alignItems="center">
            <Grid item xs={12} md={6}>
              <TextField
                variant="outlined"
                value={selectedApprover}
                onChange={e => setSelectedApprover(e.target.value)}
                placeholder="Enter Employee ID or name"
                size="small"
                fullWidth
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
                  '& .MuiOutlinedInput-root': {
                    height: '40px',
                  },
                }}
              />
            </Grid>
            <Grid item xs={12} md={6}>
              <DateRangePicker
                disableConfirm={true}
                label="Date Range"
                value={formState.selectedDateFromTo}
                onChange={newValue => {
                  if (newValue && newValue[0]) {
                    const startDate = new Date(newValue[0]);
                    startDate.setHours(12, 0, 0, 0);

                    let endDate = null;
                    if (newValue[1]) {
                      endDate = new Date(newValue[1]);
                      endDate.setHours(12, 0, 0, 0);
                    }

                    const safeValue: DateRangeValue = [startDate, endDate];
                    setFormState({
                      ...formState,
                      selectedDateFromTo: safeValue,
                    });
                  }
                }}
              />
            </Grid>
          </Grid>
        </DialogContent>
        <DialogActions>
          <Button
            onClick={handleManualSyncData}
            color="success"
            variant="contained"
            disabled={manualSyncLoading}
          >
            {manualSyncLoading ? 'Syncing...' : 'Sync Data'}
          </Button>
        </DialogActions>
      </Dialog>
      <TableComponent
        {...tableProps}
        loading={loading}
        minHeight={TABLE_MIN_HEIGHT}
        rowMinHeight={ROW_HEIGHT}
        // rowCount={totalCount}
        // rows={items}
        getActions={getActions}
        stickyColumns={['Employee Id', 'Name', 'T&A Date', 'Day']}
        isFetchingChunks={isFetchingChunks}
        fetchingProgress={fetchingProgress}
      // condition={condition}
      // onConditionChange={handleConditionChange}
      />
    </Box>
  );
}
