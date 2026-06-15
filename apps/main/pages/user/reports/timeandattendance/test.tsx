
import React, {
  useState,
  useContext,
  useEffect,
  useCallback,
  useRef,
} from 'react';
import snackbar from '@modules/snackbar';
import { faEye } from '@fortawesome/free-regular-svg-icons';
import { workflowItem, WorkflowData } from '@api/user/submissionList';
import Workflow from './workflow';
import {
  IndicatorStatusType,
  StatusIndicator,
} from '@mmhe/client/components/Indicator/index';
import AddEmployeeModal from './AddEmployeeModal';
import { Autocomplete } from '@mui/material';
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
} from '@mui/material';
import IconButton from '@mmhe/client/components/IconButtons';
import RefreshIcon from '@mui/icons-material/Refresh';
import { confirmPayback, ConfirmPaybackParams } from '@api/admin/updatepayback';
import { Select } from '@mmhe/client';
import { DateRangePicker } from '@mmhe/client/components';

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
} from '@api/user/timeandattendanceReport';
import { FilterParams } from '@api/user/timeandattendanceReport';
import { SortModel, Condition } from '@mmhe/client/components/Table/types';
import debounce from 'lodash/debounce';
import { Tooltip, styled, TooltipProps } from '@mui/material';
import { useClientTable } from '@components/CustomTable/utils';
import Searchbar from '@mmhe/client/components/Searchbar';
import Table from '@components/CustomTable';
import DownloadIcon from '@mui/icons-material/Download';
import CloseIcon from '@mui/icons-material/Close';
import {
  faFilePdf,
  faInfoCircle,
  faMagnifyingGlass,
  faMinus,
  faPlus,
  faSitemap,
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
import { getDecryptedItem } from '@utils/storageHelper';
import { jsPDF } from 'jspdf';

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
    Division: string;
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
    LeaveTypeName: any;
    TravelTypeName: any;
    Status: string;
    EmployeeStatus: string;
    EmployeeType: any;
    DayStatus: string;
    DayStatusOptionValue: string;
    LeaveTypeId?: number;
    TravelTypeId?: number;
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
      Division: 'All',
      CostCenter: null,
      Payroll: null,
      selectedDateFromTo: [firstDayOfMonth, now],
      // DateFrom: firstDayOfMonth, // First day of current month
      // DateTo: now, // Today's date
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
    sortModel: {
      sortBy: 'Date',
      orderBy: 'ASC',
    } as SortModel,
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
  // Ref to track if initial division/cost center setup has been done
  const hasInitialSetupRef = useRef(false);

  // Helper function to transform items
  const transformItems = (items: any[]) => {
    return items.map(item => ({
      ...item,
      Status: item.Status || 2,
      selected: false, // Initialize selected as false for all items
      CostCenter: item.Department || '',
      Division: item.Division ?? '',
    }));
  };

  // function for list API with chunked fetching (progressive loading)
  const fetchItems = async (newFilters?: FilterParams | null) => {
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
      fetchItems();
    }
  };

  // Create a debounced function
  const debouncedSearch = useCallback(
    debounce((value: string) => {
      setDebouncedKeyword(value);
    }, 1000),
    []
  );

  const [shouldApplyFilters, setShouldApplyFilters] = useState(false);

  const handleSearch = () => {
    // Prepare filters
    const filters: FilterParams = {};

    if (formState.CostCenter?.CostCentreCode) {
      // Use just the CostCentreCode value (already just the code)
      filters.CostCenter = formState.CostCenter.CostCentreCode;
    }

    if (formState.Department && formState.Department !== 'All') {
      // Send SAPDCode (which is stored in formState.Department.value)
      filters.Department = formState.Department;
    }

    if (formState.EmployeeStatus && formState.EmployeeStatus !== 'All') {
      filters.EmployeeStatus = formState.EmployeeStatus;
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
      // filters.FromDate = startDate.toISOString().split('T')[0];
      filters.startDate = startDate.toISOString().split('T')[0];
    }

    if (formState.selectedDateFromTo[1]) {
      const endDate = new Date(formState.selectedDateFromTo[1]);
      // filters.ToDate = endDate.toISOString().split('T')[0];
      filters.endDate = endDate.toISOString().split('T')[0];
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
    if (selectedEmployees && selectedEmployees.length > 0) {
      filters.EmployeeIds = selectedEmployees.join(','); // Convert array to comma-separated string
    } else if (loggedInEmployeeId) {
      filters.EmployeeIds = loggedInEmployeeId;
    }
    // Persist the filters
    setAppliedFilters(filters);

    // Fetch with new filters
    fetchItems(filters);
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
      Division: 'All',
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

    setSelectedEmployees([]);

    setSelectedLeaveTypes([{ LeaveTypeId: 'All', label: 'All' }]);
    setSelectedTravelTypes([{ TravelTypeId: 'All', label: 'All' }]);
    setSelectedLeaveTypeStatuses([{ value: 'All', label: 'All' }]);
    setSelectedTravelTypeStatuses([{ value: 'All', label: 'All' }]);
    setSelectedTAStatuses([{ value: 'All', label: 'All' }]);
    setSelectedDayStatuses([{ value: 'All', label: 'All' }]);
    // Reset checkbox state
    setExcludeMSOStaff(false);
    // Clear items without fetching
    setItems([]);
    fetchCostCenterOptions();
  };

  // options for Daystatus
  const [DayStatusOptions, setDayStatusOptions] = useState<DepartmentOption[]>(
    []
  );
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
  const [leaveTypeOptions, setLeaveTypeOptions] = useState<any[]>([]);
  const [travelTypeOptions, setTravelTypeOptions] = useState<any[]>([]);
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
      setLeaveTypeOptions(leaveOptions);
      setEmployeeTypeOptions(employeeTypeOptions);
      setTravelTypeOptions(travelOptions);
      setLeaveTypeOptions(leaveOptions);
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
  }, []);

  const handleLeaveTypeChange = (value: any) => {
    setFormState({
      ...formState,
      LeaveTypeId: value ? Number(value) : undefined,
      LeaveTypeName:
        leaveTypeOptions.find(opt => opt.value === value)?.label || 'All',
    });
  };
  const handleTravelTypeChange = (value: any) => {
    setFormState({
      ...formState,
      TravelTypeId: value ? Number(value) : undefined,
      TravelTypeName:
        travelTypeOptions.find(opt => opt.value === value)?.label || '',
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
    if (!value || value === 'All') {
      setFormState({
        ...formState,
        Department: 'All',
        Division: 'All',
      });
      await fetchCostCenterOptions(value === 'All' ? undefined : value);
      return;
    }

    const selectedOption = departmentOptions.find(opt => opt.value === value);

    setFormState({
      ...formState,
      Department: value,
      Division: selectedOption ? selectedOption.label : '',
    });
    await fetchCostCenterOptions(value);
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
      setOldCostCentreCode(selectedCostCenter?.OldCode);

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

  useEffect(() => {
    // Only run initial setup once when options are available
    if (hasInitialSetupRef.current) {
      return;
    }

    // Only proceed if we have the necessary options loaded
    if (departmentOptions.length === 0 || CostCenterOptions.length === 0) {
      return;
    }

    let storedData = getDecryptedItem('userRoleData');
    const userData = [storedData];
    const userRole = userData[0]?.Role;
    setUserRole(userRole);

    if (storedData) {
      const matchedDivision = departmentOptions.find(
        option => option.label === storedData.Division
      );

      const matchedCostCenter = CostCenterOptions.find(
        option => option.OldCode === storedData.CostCentreCode
      );

      if (matchedCostCenter) {
        setFormState(prev => ({
          ...prev,
          CostCenter: {
            CostCentreCode: matchedCostCenter.value,
            Description: matchedCostCenter.label,
          },
        }));
      }

      if (matchedDivision) {
        setFormState(prev => ({
          ...prev,
          Department: matchedDivision.value, // Use SAPDCode as value
          Division: matchedDivision.label,
        }));
      }

      if (storedData && storedData.eType && employeeTypeOptions.length > 0) {
        const matchedType = employeeTypeOptions.find(
          opt => opt.value === storedData.eType
        );
        if (matchedType) {
          setFormState(prev => ({
            ...prev,
            EmployeeType: [matchedType.value],
          }));
        }
      }

      // Mark initial setup as done
      hasInitialSetupRef.current = true;
    }
  }, [CostCenterOptions, departmentOptions, employeeTypeOptions]);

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
    { value: 'Pending', label: 'Pending' },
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
    { value: 'Pending', label: 'Pending' },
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

  const handleLeaveTypeStatusChange = (value: string | null | undefined) => {
    setFormState({
      ...formState,
      LeaveTypeStatus: value || '',
    });
  };

  const handleTravelTypeStatusChange = (value: string | null | undefined) => {
    setFormState({
      ...formState,
      TravelTypeStatus: value || '',
    });
  };
  //

  const [excludeMSOStaff, setExcludeMSOStaff] = useState(false);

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
      case '':
        return 'PENDING';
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

  const calculateTotalHours = (timeIn: string, timeOut: string): string => {
    if (!timeIn || !timeOut) return '0.00';
    const [inHour = '0', inMinute = '0'] = timeIn.split(':');
    const [outHour = '0', outMinute = '0'] = timeOut.split(':');
    const inDate = new Date(0, 0, 0, Number(inHour), Number(inMinute));
    const outDate = new Date(0, 0, 0, Number(outHour), Number(outMinute));
    let diff = (outDate.getTime() - inDate.getTime()) / 1000 / 60 / 60;
    if (diff < 0) diff += 24;
    if (!Number.isFinite(diff)) return '0.00';
    return diff.toFixed(2);
  };

  const calculateWorkingHours = (totalHours: string): string => {
    if (!totalHours) return '0.00';
    const parsed = parseFloat(totalHours);
    if (Number.isNaN(parsed)) return '0.00';
    return parsed.toFixed(2);
  };

  const handleDownloadPDF = async () => {
    try {
      if (items.length === 0) {
        snackbar.open('No data to export', { variant: 'error' });
        return;
      }

      snackbar.open('Generating PDF...', { variant: 'success' });

      const pdf = new jsPDF('l', 'mm', 'a4');
      const pageWidth = pdf.internal.pageSize.getWidth();
      const pageHeight = pdf.internal.pageSize.getHeight();
      const margin = 10;
      let yPosition = margin;

      let fontFamily = 'helvetica';
      try {
        fontFamily = 'helvetica';
      } catch (error) {
        console.warn('Could not load Quicksand font, using helvetica fallback:', error);
        fontFamily = 'helvetica';
      }

      const addText = (
        text: string,
        x: number,
        y: number,
        options: any = {}
      ) => {
        pdf.setFontSize(options.fontSize || 10);
        pdf.setTextColor(options.color || '#000000');
        pdf.setFont(fontFamily, options.fontStyle || 'normal');
        if (options.align === 'center') {
          pdf.text(text, x, y, { align: 'center' });
        } else {
          pdf.text(text, x, y);
        }
      };

      const calculateTextLines = (
        text: any,
        width: number,
        fontSize: number
      ): string[] => {
        let normalizedText = '';
        if (typeof text === 'string') {
          normalizedText = text;
        } else if (text === null || text === undefined) {
          normalizedText = '';
        } else {
          normalizedText = String(text);
        }

        if (normalizedText.trim() === '') return [''];
        pdf.setFontSize(fontSize);
        pdf.setFont(fontFamily, 'normal');
        const maxWidth = width - 4;
        const words = normalizedText.split(' ').filter(w => w.length > 0);
        const lines: string[] = [];
        let line = '';
        let currentLineWidth = 0;

        for (const word of words) {
          const wordWidth = pdf.getTextWidth(word + ' ');
          if (currentLineWidth + wordWidth <= maxWidth) {
            line += word + ' ';
            currentLineWidth += wordWidth;
          } else {
            if (line) lines.push(line.trim());
            const singleWordWidth = pdf.getTextWidth(word);
            if (singleWordWidth > maxWidth) {
              let charLine = '';
              for (const char of word) {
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
        if (line) lines.push(line.trim());
        return lines.length > 0 ? lines : [''];
      };

      const drawCell = (
        x: number,
        y: number,
        width: number,
        height: number,
        text: string,
        options: any = {}
      ) => {
        const padding = 4;
        if (options.fillColor) {
          pdf.setFillColor(options.fillColor);
          pdf.rect(x, y - height, width, height, 'F');
        }
        pdf.setDrawColor(0);
        pdf.setLineWidth(0.15);
        pdf.rect(x, y - height, width, height);

        const fontSize = options.fontSize || 8;
        pdf.setFontSize(fontSize);
        pdf.setTextColor(options.textColor || '#000000');
        pdf.setFont(fontFamily, options.fontStyle || 'normal');

        const maxWidth = width - padding * 2;
        const lines = calculateTextLines(text, maxWidth, fontSize);
        const lineHeight = 4.5;
        const totalTextHeight = lines.length * lineHeight;
        const startY = y - height + (height - totalTextHeight) / 2 + lineHeight;

        lines.forEach((line, index) => {
          let textX = x + padding;
          if (options.align === 'center') {
            const lineWidth = pdf.getTextWidth(line);
            textX = x + (width - lineWidth) / 2;
          }
          pdf.text(line, textX, startY + index * lineHeight);
        });
      };

      const groupedByEmployee = items.reduce((acc: any, item: any) => {
        const key = `${item.EmployeeId}_${item.Name}`;
        if (!acc[key]) {
          acc[key] = {
            EmployeeId: item.EmployeeId,
            Name: item.Name,
            CostCenter: item.CostCenter || '',
            Group: item.Group || '',
            items: [],
          };
        }
        acc[key].items.push(item);
        return acc;
      }, {});

      const employeeCount = Object.keys(groupedByEmployee).length;
      const isSingleEmployee = employeeCount === 1;

      const columns = [
        { header: 'Employee ID', width: 30, id: 'EmployeeId' },
        { header: 'Employee Name', width: 50, id: 'EmployeeName' },
        { header: 'Group', width: 28, id: 'Group' },
        { header: 'T&A Date', width: 28, id: 'Date' },
        { header: 'Day', width: 30, id: 'Day' },
        { header: 'Time In', width: 28, id: 'TimeIn' },
        { header: 'Time Out', width: 28, id: 'TimeOut' },
        { header: 'Total Hours', width: 30, id: 'TotalHours' },

      ];

      addText('STRICTLY CONFIDENTIAL', pageWidth / 2, yPosition, {
        fontSize: 10,
        fontStyle: 'bold',
        align: 'center',
        color: '#000000',
      });
      yPosition += 8;

      addText('MALAYSIA MARINE AND HEAVY ENGINEERING SDN BHD', pageWidth / 2, yPosition, {
        fontSize: 16,
        fontStyle: 'bold',
        align: 'center',
      });
      yPosition += 10;

      addText('TIME & ATTENDANCE REPORT', pageWidth / 2, yPosition, {
        fontSize: 14,
        fontStyle: 'bold',
        align: 'center',
      });
      yPosition += 12;

      if (isSingleEmployee) {
        const employeeData = Object.values(groupedByEmployee)[0] as any;
        addText(
          `Staff1: ${employeeData.EmployeeId} - ${employeeData.Name}`,
          margin,
          yPosition,
          { fontSize: 11, fontStyle: 'bold' }
        );
        yPosition += 7;

        addText(
          `Cost Centre: ${employeeData.CostCenter || '-'}`,
          margin,
          yPosition,
          { fontSize: 11 }
        );
        yPosition += 7;

        addText(`Group: ${employeeData.Group || '-'}`, margin, yPosition, {
          fontSize: 11,
        });
        yPosition += 15;
      } else {
        yPosition += 5;
      }

      let currentX = margin;
      const headerHeight = 12;
      const baseRowHeight = 10;
      const tableStartX = margin;
      let tableStartY = yPosition;

      columns.forEach(column => {
        drawCell(currentX, yPosition, column.width, headerHeight, column.header, {
          fontSize: 9,
          fontStyle: 'bold',
          fillColor: '#E8E8E8',
          align: 'center',
          textColor: '#000000',
        });
        currentX += column.width;
      });
      yPosition += headerHeight;

      const allItems: any[] = [];
      Object.values(groupedByEmployee).forEach((employeeData: any) => {
        employeeData.items.forEach((item: any) => {
          allItems.push({
            ...item,
            _employeeId: employeeData.EmployeeId,
            _employeeName: employeeData.Name,
            _group: employeeData.Group,
          });
        });
      });

      if (isSingleEmployee) {
        allItems.sort((a, b) => {
          const dateA = new Date(a.Date);
          const dateB = new Date(b.Date);
          return dateA.getTime() - dateB.getTime();
        });
      } else {
        allItems.sort((a, b) => {
          const nameCompare =
            (a._employeeName || '').localeCompare(b._employeeName || '');
          if (nameCompare !== 0) return nameCompare;
          const dateA = new Date(a.Date);
          const dateB = new Date(b.Date);
          return dateA.getTime() - dateB.getTime();
        });
      }

      allItems.forEach(row => {
        const fontSize = 8;
        pdf.setFontSize(fontSize);

        const dateStr = formatDate(row.Date);
        const dayStr = row.Day || '';
        const timeIn = row.TrackTimeIn || row.TimeIn || '00:00';
        const timeOut = row.TrackTimeOut || row.TimeOut || '00:00';
        const totalHours =
          row.TrackedWorkingHours ||
          row.TotalHour ||
          calculateTotalHours(timeIn, timeOut);
        const taStatus =
          row.TAStatus || row.TAstatus || row.OStatus || row.Status || '';
        const referenceNo =
          row.ReferenceNo ||
          row.TravelReferenceNo ||
          (Array.isArray(row.LeaveTrack) && row.LeaveTrack[0]?.ReferenceNo) ||
          '';


        const toText = (value: any): string => {
          if (value === null || value === undefined) return '';
          if (typeof value === 'string') return value;
          return String(value);
        };

        const getCellValue = (columnId: string): string => {
          switch (columnId) {
            case 'EmployeeId':
              return toText(row._employeeId ?? row.EmployeeId);
            case 'EmployeeName':
              return toText(row._employeeName ?? row.Name);
            case 'Group':
              return toText(row._group ?? row.Group);
            case 'Date':
              return dateStr;
            case 'Day':
              return dayStr;
            case 'TimeIn':
              return timeIn;
            case 'TimeOut':
              return timeOut;
            case 'TotalHours':
              return totalHours;
            case 'TAStatus':
              return taStatus;
            case 'ReferenceNo':
              return referenceNo;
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

        const lineHeight = 4.5;
        const verticalPadding = 6;
        const rowHeight = Math.max(baseRowHeight, maxLines * lineHeight + verticalPadding);

        if (yPosition + rowHeight > pageHeight - 20) {
          const tableEndY = yPosition;
          const totalWidth = columns.reduce((sum, col) => sum + col.width, 0);
          pdf.setDrawColor(0);
          pdf.setLineWidth(0.2);
          pdf.line(tableStartX, tableStartY, tableStartX + totalWidth, tableStartY);
          pdf.line(tableStartX, tableEndY, tableStartX + totalWidth, tableEndY);
          pdf.line(tableStartX, tableStartY, tableStartX, tableEndY);
          pdf.line(tableStartX + totalWidth, tableStartY, tableStartX + totalWidth, tableEndY);

          pdf.addPage();
          yPosition = margin;

          currentX = margin;
          tableStartY = yPosition;
          columns.forEach(column => {
            drawCell(currentX, yPosition, column.width, headerHeight, column.header, {
              fontSize: 9,
              fontStyle: 'bold',
              fillColor: '#E8E8E8',
              align: 'center',
              textColor: '#000000',
            });
            currentX += column.width;
          });
          yPosition += headerHeight;
        }

        currentX = margin;
        columns.forEach(column => {
          const cellValue = getCellValue(column.id);
          drawCell(currentX, yPosition, column.width, rowHeight, cellValue || '-', {
            fontSize,
            align: 'left',
          });
          currentX += column.width;
        });

        yPosition += rowHeight;
      });

      const tableEndY = yPosition;
      const totalWidth = columns.reduce((sum, col) => sum + col.width, 0);
      pdf.setDrawColor(0);
      pdf.setLineWidth(0.2);
      pdf.line(tableStartX, tableStartY, tableStartX + totalWidth, tableStartY);
      pdf.line(tableStartX, tableEndY, tableStartX + totalWidth, tableEndY);
      pdf.line(tableStartX, tableStartY, tableStartX, tableEndY);
      pdf.line(tableStartX + totalWidth, tableStartY, tableStartX + totalWidth, tableEndY);

      yPosition = pageHeight - 10;
      addText('STRICTLY CONFIDENTIAL', pageWidth / 2, yPosition, {
        fontSize: 10,
        color: '#000000',
        align: 'center',
        fontStyle: 'bold',
      });

      const pdfBlob = pdf.output('blob');
      const pdfUrl = URL.createObjectURL(pdfBlob);
      window.open(pdfUrl, '_blank');

      setTimeout(() => {
        URL.revokeObjectURL(pdfUrl);
      }, 100);

      snackbar.open('PDF generated successfully', { variant: 'success' });
    } catch (error) {
      console.error('Error generating PDF:', error);
      snackbar.open('Failed to generate PDF', { variant: 'error' });
    }
  };

  useEffect(() => {
    const loggedInUser = `${user.employee.employeeId} - ${user.employee.name}`;
    setSelectedApprover(loggedInUser);
    setLoggedInEmployeeId(user.employee.employeeId);
  }, [user.employee.employeeId, user.employee.name]);

  const handleViewRequest = async (type: string, referenceNo: string) => {
    if (type === 'Leave') {
      const url = `/mytrack/user/reports/timeandattendance/view-leave-details?referenceNo=${referenceNo}`;
      window.open(url, '_blank');
    } else {
      const url = `/mytrack/user/reports/timeandattendance/view-travel-details?referenceNo=${referenceNo}`;
      window.open(url, '_blank');
    }
  };

  const handleOpenLeaveSubmission = (
    referenceNo: string,
    submissionId: string | number
  ) => {
    const url = `/mytrack/user/reports/timeandattendance/view-leave-details?referenceNo=${referenceNo}`;
    window.open(url, '_blank');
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
        headerName: 'Employee Name',
        id: 'Name',
        width: 200,
        getSortValue: row => row.Name,
        getSearchValue: row => row.Name ?? '',
        getFilterValue: row => row.Name ?? '',
      },
      {
        headerName: 'Group',
        id: 'Group',
        width: 100,
        getSearchValue: row => row.Group,
        getFilterValue: row => row.Group ?? '',
        getSortValue: row => row.Group ?? '',
      },

      {
        headerName: 'T&A Date',
        id: 'Date',
        width: 120,
        getSortValue: row => formatDate(row.Date),
        getSearchValue: row => formatDate(row.Date),
        getFilterValue: row => formatDate(row.Date),
        renderCell: row => formatDate(row.Date),
        //  renderCell: (row) => formatDate(row.Date)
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
        id: 'TrackTimeIn',
        width: 100,
        getSearchValue: row => row.TrackTimeIn ?? '',
        getFilterValue: row => row.TrackTimeIn ?? '',
        getSortValue: row => row.TrackTimeIn,
      },
      {
        headerName: 'Time Out',
        id: 'TrackTimeOut',
        width: 100,
        getSearchValue: row => row.TrackTimeOut ?? '',
        getFilterValue: row => row.TrackTimeOut ?? '',
        getSortValue: row => row.TrackTimeOut,
      },
      {
        headerName: 'Total Hours',
        id: 'TrackedWorkingHours',
        width: 120,
        getSearchValue: row => row.TrackedWorkingHours ?? '',
        getFilterValue: row => row.TrackedWorkingHours ?? '',
        getSortValue: row => row.TrackedWorkingHours,
      },
      {
        headerName: 'Day Status',
        id: 'OStatus',
        width: 130,
        getSearchValue: (row: any) => row.OStatus ?? '',
        getFilterValue: (row: any) => row.OStatus ?? '',
        getSortValue: (row: any) => row.OStatus,
      },

      {
        headerName: 'T&A Status',
        id: 'TAStatus',
        width: 450,
        getSearchValue: (row: any) => row.TAStatus ?? '',
        getFilterValue: (row: any) => row.TAStatus ?? '',
        getSortValue: (row: any) => row.TAStatus,
        renderCell: (row: any) => {
          // if (row.TAStatus !== '') {
          //   return (
          //     <StatusIndicator
          //       sx={{ textTransform: 'capitalize' }}
          //       type={mapStatusToIndicatorType(row.TAStatus)}
          //       label={capitalizedStatus(row.TAStatus)}
          //     />
          //   );
          // }
          // Normalize TA status; API may return `TAstatus` (lowercase 's')
          const taRaw = (row.TAStatus ?? row.TAstatus ?? '').toString();
          const status = taRaw.toString().trim().toLowerCase();
          const allowed = ['submitted', 'approved', 'verified'];
          const show = allowed.includes(status);
          if (!show) {
            return <Typography></Typography>;
          }

          const topLine = `${row.OStatus || 'N/A'} - ${row.Reason || 'N/A'} - ${row.ReferenceNo || ''
            } - ${(row.TAStatus ?? row.TAstatus) || ''}`;

          const allowedRef = ['submitted', 'verified', 'approved'];
          const lines: string[] = [];

          // Travel first
          if (Array.isArray(row.TravelTrack)) {
            row.TravelTrack.forEach((t: any) => {
              const st = (t.ApprovalStatus ?? '')
                .toString()
                .trim()
                .toLowerCase();
              if (t.ReferenceNo && allowedRef.includes(st)) {
                lines.push(
                  `${t.TravelTypeName || 'Travel'} - ${t.ReferenceNo} - ${t.ApprovalStatus
                  }`
                );
              }
            });
          }

          // Then Leave
          if (Array.isArray(row.LeaveTrack)) {
            row.LeaveTrack.forEach((l: any) => {
              const st = (l.ApprovalStatus ?? '')
                .toString()
                .trim()
                .toLowerCase();
              if (l.ReferenceNo && allowedRef.includes(st)) {
                const subType = l.SubLeaveType ? `- ${l.SubLeaveType}` : '';
                lines.push(
                  `${(l.LeaveTypeName || 'Leave') + subType} - ${l.ReferenceNo
                  } - ${l.ApprovalStatus}`
                );
              }
            });
          }

          return (
            <Box sx={{ display: 'flex', flexDirection: 'column', gap: 0.25 }}>
              <Typography sx={{ display: 'flex', textWrap: 'nowrap' }}>
                {topLine}
              </Typography>
              {lines.map((ln, idx) => (
                <Typography
                  key={idx}
                  sx={{ display: 'flex', textWrap: 'nowrap' }}
                >
                  {ln}
                </Typography>
              ))}
            </Box>
          );
        },
      },

      {
        headerName: 'Reference No',
        id: 'referenceNo',
        width: 220,
        renderCell: (row: any) => {
          const referenceNumbers: string[] = [];

          // Add main ReferenceNo if it exists
          if (row.ReferenceNo) {
            referenceNumbers.push(row.ReferenceNo);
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

          if (referenceNumbers.length === 0) {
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
                      if (row.LeaveTrack && row.LeaveTrack.length > 0) {
                        handleViewRequest('Leave', refNo);
                      } else if (row.TravelTrack && row.TravelTrack.length > 0) {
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
        width: 165,
        getSearchValue: row => row.UpdatedTimeIn ?? '',
        getFilterValue: row => row.UpdatedTimeIn ?? '',
        getSortValue: row => row.UpdatedTimeIn,
      },
      {
        headerName: 'Updated Time Out',
        id: 'UpdatedTimeOut',
        width: 165,
        getSearchValue: row => row.UpdatedTimeOut ?? '',
        getFilterValue: row => row.UpdatedTimeOut ?? '',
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
        id: 'DeductionMonth',
        width: 180,
        getSortValue: row => row.MonthofDeduction,
        renderCell: row => {
          const trimmedValue = row.MonthofDeduction?.trim(); // "07"
          const monthIndex = parseInt(trimmedValue, 10) - 1; // convert to 0-based index

          const monthName =
            !isNaN(monthIndex) && monthIndex >= 0 && monthIndex < 12
              ? new Date(0, monthIndex).toLocaleString('default', {
                month: 'long',
              })
              : trimmedValue;

          return <>{monthName || '-'}</>;
        },
      },
      {
        headerName: 'Month of Payback',
        id: 'PaybackMonth',
        width: 180,
        getSortValue: row => row.MonthofPayback,
        renderCell: row => {
          const trimmedValue = row.MonthofPayback?.trim(); // "07"
          const monthIndex = parseInt(trimmedValue, 10) - 1; // convert to 0-based index

          const monthName =
            !isNaN(monthIndex) && monthIndex >= 0 && monthIndex < 12
              ? new Date(0, monthIndex).toLocaleString('default', {
                month: 'long',
              })
              : trimmedValue;

          return <>{monthName || '-'}</>;
        },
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
        headerName: 'Division',
        id: 'Division',
        width: 150,
        getSearchValue: (row: any) => row.Division ?? '',
        getFilterValue: (row: any) => row.Division ?? '',
        getSortValue: (row: any) => row.Division,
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
    initialCondition: condition,
  });

  const smallIconStyle = { fontSize: '0.9rem' };
  const [workflowOpen, setWorkflowOpen] = useState(false);
  const [workflowData, setWorkflowData] = useState<WorkflowData | any>(null);
  const [workflowLoading, setWorkflowLoading] = useState(false);
  const getActions = (row: any) => [
    {
      icon: <FontAwesomeIcon icon={faEye} style={smallIconStyle} />,
      label: 'View Updated T&A Details',
      disabled: row.SubmissionId === 0 || row.SubmissionId === "",
      onClick: () =>
        window.open(
          `/mytrack/user/submissions/SubmitView?SubmissionId=${row.SubmissionId}`,
          '_blank'
        ),
    },
    {
      icon: <FontAwesomeIcon icon={faSitemap} style={smallIconStyle} />,
      label: 'Workflow',
      disabled: row.SubmissionId === 0 || row.SubmissionId === "",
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
  const [loggedInEmployeeId, setLoggedInEmployeeId] = useState('');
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

  const downloadAllRecords = async (
    exportType: 'excel' | 'pdf',
    fileName: string
  ) => {
    try {
      // Show loading state
      setLoading(true);

      // Use current filters but set page size to total count
      const { data: allRecords, totalCount: totalRecords } = await getAllItems(
        appliedFilters || undefined
      );

      // Format records the same way as in fetchItems
      const formattedRecords = allRecords.map(item => ({
        ...item,
        Status: item.Status || 2,
        selected: false,
      }));

      // Create a temporary table props object with the full dataset
      const tempTableProps = {
        ...tableProps,
        rows: formattedRecords,
      };

      // Use the exportData function with the temporary table props
      if (exportType === 'excel') {
        // Create CSV content from all records
        const headers = tableProps.columns.map(col => col.headerName);

        // Generate CSV content
        let csvContent = headers.join(',') + '\n';

        formattedRecords.forEach((row: any) => {
          const rowData = tableProps.columns
            .map((col: any) => {
              // Get the value for this cell
              let value = row[col.id as keyof typeof row] || '';

              // Handle special cases like formatted dates or indicators
              if (col.id === 'TAStatus' && row.TAStatus) {
                value = capitalizedStatus(row.TAStatus);
              } else if (col.id === 'DeductionMonth' && row.MonthofDeduction) {
                const trimmedValue = row.MonthofDeduction?.trim();
                const monthIndex = parseInt(trimmedValue, 10) - 1;
                value =
                  !isNaN(monthIndex) && monthIndex >= 0 && monthIndex < 12
                    ? new Date(0, monthIndex).toLocaleString('default', {
                      month: 'long',
                    })
                    : trimmedValue;
              } else if (col.id === 'PaybackMonth' && row.MonthofPayback) {
                const trimmedValue = row.MonthofPayback?.trim();
                const monthIndex = parseInt(trimmedValue, 10) - 1;
                value =
                  !isNaN(monthIndex) && monthIndex >= 0 && monthIndex < 12
                    ? new Date(0, monthIndex).toLocaleString('default', {
                      month: 'long',
                    })
                    : trimmedValue;
              } else if (col.id === 'referenceNo') {
                // Handle reference number column the same way as in the table
                if (row.LeaveId) {
                  value = row.LeaveReferenceNo || '';
                } else if (row.TravelId) {
                  value = row.TravelReferenceNo || '';
                }
              }

              // Escape quotes and wrap in quotes if contains comma
              if (
                typeof value === 'string' &&
                (value.includes(',') || value.includes('"'))
              ) {
                value = '"' + value.replace(/"/g, '""') + '"';
              }

              return value;
            })
            .join(',');

          csvContent += rowData + '\n';
        });

        // Create a Blob and download
        const blob = new Blob([csvContent], {
          type: 'text/csv;charset=utf-8;',
        });
        const link = document.createElement('a');
        const url = URL.createObjectURL(blob);
        link.setAttribute('href', url);
        link.setAttribute('download', `${fileName}.csv`);
        document.body.appendChild(link);
        link.click();
        document.body.removeChild(link);
      } else {
        // For PDF, we'll need to use a different approach
        // Since the exportData function expects a specific format for PDF
        snackbar.open('PDF export with all records is not supported yet', {
          variant: 'error',
        });
      }
    } catch (error) {
      console.error('Error downloading all records:', error);
      snackbar.open('Failed to download all records', { variant: 'error' });
    } finally {
      setLoading(false);
    }
  };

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
              disabled={userRole === 'HR' ? false : true}
            />
          </Grid>
          <Grid item xs={15} sm={3}>
            <Select
              label="Cost Centre"
              options={CostCenterOptions}
              value={formState.CostCenter?.CostCentreCode || 'All'}
              onChange={handleCostCenterChange}
              disabled={userRole === 'HR' ? false : true}
            />
          </Grid>

          {userRole === 'HR' && (
            <Grid item xs={12} sm={3}>
              <Select
                label="Employee Status"
                options={EmployeeStatusOptions}
                value={formState.EmployeeStatus}
                onChange={handleEmployeeStatusChange}
              />
            </Grid>
          )}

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
              disabled={userRole === 'HR' ? false : true}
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

          <Grid item xs={12} sm={3} mt={1}>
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

          {userRole === 'HR' && (
            <Grid item xs={12} sm={6} md={3} mt={1}>
              <Box>
                <Box sx={{ display: 'flex', alignItems: 'center' }}>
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
                      '& .MuiOutlinedInput-root': {
                        height: '40px',
                      },
                    }}
                  />
                </Box>
              </Box>
            </Grid>
          )}
          <Grid item xs={12} sm={3}>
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
            sm={userRole === 'HR' ? 9 : 3}
            sx={{ mt: 1, textAlign: { xs: 'center', sm: 'end' } }}
          >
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
        {/* <Grid container alignItems="center" spacing={2}>
            <Grid
              item
              xs={12}
              sm={12}
              sx={{ mt: 1, textAlign: { xs: 'center', sm: 'end' } }}
            >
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
          </Grid> */}
      </Box>

      <Grid container spacing={1}>
        <Grid item xs={12}>
          <Box
            sx={{
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'space-between',
              width: '100%',
              mb: 2,
            }}
          >
            <Typography sx={{ fontWeight: 700, color: '#0083C2' }}>
              Attendance Details Report
            </Typography>
            <Box sx={{ display: 'flex', alignItems: 'center' }}>
              <Searchbar value={keyword} onChange={handleSearchChange} />
              <IconButton
                label="Download CSV"
                onClick={() =>
                  downloadAllRecords('excel', 'Attendance Details Report')
                }
                icon={<DownloadIcon />}
              />
              <IconButton
                label="Download PDF"
                onClick={handleDownloadPDF}
                icon={<FontAwesomeIcon icon={faFilePdf} />}
              />
            </Box>
          </Box>
        </Grid>
      </Grid>
      <AddEmployeeModal
        open={isAddApproverModalOpen}
        handleClose={handleCloseApproverModal}
        filterParams={{
          sapdName: formState.Division,
          oldCostCentreCode: oldCostCentrecode,
          eTypes: formState.EmployeeType,
        }}
        onApproverSelect={handleApproverSelect}
      />
      <Table
        {...tableProps}
        loading={loading}
        minHeight={TABLE_MIN_HEIGHT}
        rowMinHeight={ROW_HEIGHT}
        getActions={getActions}
        isFetchingChunks={isFetchingChunks}
        fetchingProgress={fetchingProgress}
        // rows={items}
        // rowCount={totalCount}
        // condition={condition}
        // onConditionChange={handleConditionChange}
        stickyColumns={[
          'Employee Id',
          'Employee Name',
          'Group',
          'T&A Date',
          'Day',
        ]}
      />
      <Workflow
        open={workflowOpen}
        onClose={() => setWorkflowOpen(false)}
        workflowData={workflowData}
        loading={workflowLoading}
      />
    </Box>
  );
}
