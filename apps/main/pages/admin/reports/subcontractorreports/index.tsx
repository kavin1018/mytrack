import React, { useState, useContext, useEffect, useCallback } from 'react';
import snackbar from '@modules/snackbar';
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
} from '@api/admin/subContractorReport';
import { FilterParams } from '@api/admin/subContractorReport';
import { SortModel, Condition } from '@mmhe/client/components/Table/types';
import debounce from 'lodash/debounce';
import { Tooltip, styled, TooltipProps } from '@mui/material';
import { useClientTable } from '@components/CustomTable/utils';
import Searchbar from '@mmhe/client/components/Searchbar';
import DownloadIcon from '@mui/icons-material/Download';
import CloseIcon from '@mui/icons-material/Close';
import {
  faEnvelope,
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
import CompanyModal from './CompanyModal';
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

  // function for list API
  const fetchItems = async (
    newFilters?: FilterParams | null
  ) => {
    setLoading(true);

    try {
      // Use newFilters if provided, otherwise use appliedFilters
      const filtersToUse =
        newFilters !== undefined ? newFilters : appliedFilters;

      const { data: fetchedItems, totalCount } = await getAllItems(
        filtersToUse || undefined
      );

      setItems(
        fetchedItems.map((item: any) => ({
          ...item,
          Status: item.Status || 2,
          selected: false, // Initialize selected as false for all items
          EmployeeStatus: item.sFTPActive === true ? 'Active' : 'InActive',
        }))
      );
      setTotalCount(totalCount);
    } catch (error) {
      console.error('Error fetching items:', error);
    } finally {
      setLoading(false);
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
    }, 3000),
    []
  );

  const [shouldApplyFilters, setShouldApplyFilters] = useState(false);

  const handleSearch = () => {
    // Prepare filters
    const filters: FilterParams = {};

    if (formState.CostCenter?.CostCentreCode) {
      // Pass only the cost center code, not the full description
      filters.CostCenter = formState.CostCenter.CostCentreCode;
    }

    if (formState.Department && formState.Department !== 'All') {
      // filters.Department = formState.Department;
      filters.Division = formState.Division;
    }

    // Add company code filter (independent from employee selection)
    if (selectedCompanyCodes && selectedCompanyCodes.length > 0) {
      filters.CompanyCode = selectedCompanyCodes.join(',');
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

    if (formState.Status && formState.Status !== 'All') {
      filters.TAStatus = formState.Status;
    }

    if (formState.DayStatus && formState.DayStatus !== 'All') {
      filters.DayStatus = formState.DayStatus;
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
    if (formState.LeaveTypeStatus && formState.LeaveTypeStatus !== 'All') {
      filters.LeaveTypeStatus = formState.LeaveTypeStatus;
    }
    if (formState.TravelTypeStatus && formState.TravelTypeStatus !== 'All') {
      filters.TravelTypeStatus = formState.TravelTypeStatus;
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
    // Reset company selection
    setCompanySelectionText('');
    setSelectedCompanyCodes([]);
    setCompanyEmpCodes([]);
    // Reset checkbox state
    setExcludeMSOStaff(true);
    // Clear items without fetching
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
    // { value: 'Draft', label: 'Draft' },
    { value: 'Pending', label: 'Pending' },
    { value: 'Verified', label: 'Verified' },
    { value: 'Approved', label: 'Approved' },
  ];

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

  const calculateTotalHours = (timeIn: string, timeOut: string): string => {
    if (!timeIn || !timeOut) return '0.00';
    const [inHour = '0', inMinute = '0'] = timeIn.split(':');
    const [outHour = '0', outMinute = '0'] = timeOut.split(':');
    const inDate = new Date(0, 0, 0, Number(inHour), Number(inMinute));
    const outDate = new Date(0, 0, 0, Number(outHour), Number(outMinute));
    let diff = (outDate.getTime() - inDate.getTime()) / 1000 / 60 / 60;
    if (diff < 0) diff += 24;
    return diff.toFixed(2);
  };

  const calculateWorkingHours = (totalHours: string): string => {
    if (!totalHours) return '0.00';
    const parsed = parseFloat(totalHours);
    if (Number.isNaN(parsed)) return '0.00';
    return parsed.toFixed(2);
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
        width: 220,
        getSortValue: row => row.Name,
        getSearchValue: row => row.Name ?? '',
        getFilterValue: row => row.Name ?? '',
      },
      {
        headerName: 'T&A Date',
        id: 'Date',
        width: 140,
        getSortValue: row => row.Date,
        getSearchValue: row => row.Date ?? '',
        getFilterValue: row => row.Date ?? '',
        //  renderCell: (row) => formatDate(row.Date)
      },
      {
        headerName: 'Day',
        id: 'Day',
        width: 140,
        getSearchValue: row => row.Day ?? '',
        getFilterValue: row => row.Day ?? '',
        getSortValue: row => row.Day,
      },
      {
        headerName: 'Time In',
        id: 'TrackTimeIn',
        width: 140,
        getSearchValue: row => row.TrackTimeIn ?? '',
        getFilterValue: row => row.TrackTimeIn ?? '',
        getSortValue: row => row.TrackTimeIn,
      },
      {
        headerName: 'Time Out',
        id: 'TrackTimeOut',
        width: 140,
        getSearchValue: row => row.TrackTimeOut ?? '',
        getFilterValue: row => row.TrackTimeOut ?? '',
        getSortValue: row => row.TrackTimeOut
      },
      {
        headerName: 'Total Hours',
        id: 'TotalHours',
        width: 180,
        getSearchValue: row => row.TotalHours ?? '',
        getFilterValue: row => row.TotalHours ?? '',
        getSortValue: row => row.TotalHours,
      },
      {
        headerName: 'Estimated OT Hours',
        id: 'EstimatedOTHours',
        width: 200,
        getSearchValue: row => row.EstimatedOTHours ?? '',
        getFilterValue: row => row.EstimatedOTHours ?? '',
        getSortValue: row => row.EstimatedOTHours
      },
      {
        headerName: 'Day Status',
        id: 'DayStatus',
        width: 180,
        getSearchValue: (row: any) => row.DayStatus ?? '',
        getFilterValue: (row: any) => row.DayStatus ?? '',
        getSortValue: (row: any) => row.DayStatus,
      },

      {
        headerName: 'T&A Status',
        id: 'TAStatus',
        width: 250,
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
          return (
            <>
              <Box sx={{ display: 'flex', justifyContent: 'space-between' }}>
                <Typography sx={{ display: 'flex', textWrap: 'nowrap' }}>
                  {row.OStatus || row.Reason || row.ReferenceNo || row.TAStatus
                    ? `${row.OStatus || 'N/A'} - ${row.Reason || 'N/A'} ${row.ReferenceNo || ''
                      } ${row.TAStatus || ''}`.trim()
                    : ''}
                </Typography>
              </Box>
            </>
          );
        },
      },
    ],
    tableProps: {},
    initialCondition: condition,
  });

  const smallIconStyle = { fontSize: '0.9rem' };
  const getActions = (row: any) => [
    {
      icon: <FontAwesomeIcon icon={faEdit} style={smallIconStyle} />,
      label: 'Edit',
    },
    {
      icon: <SvgDeleteIcon width={16} height={16} />,
      label: 'Delete',
    },
  ];

  const [selectedApprover, setSelectedApprover] = useState('');
  const [isAddApproverModalOpen, setIsAddApproverModal] = useState(false);
  // Company modal state
  const [companyModalOpen, setCompanyModalOpen] = useState(false);
  const [companySelectionText, setCompanySelectionText] = useState('');
  const [selectedCompanyCodes, setSelectedCompanyCodes] = useState<string[]>([]); // Store company codes
  const [companyEmpCodes, setCompanyEmpCodes] = useState<string[]>([]); // Keep for backward compatibility if needed

  const handleOpenCompanyModal = () => setCompanyModalOpen(true);
  const handleCloseCompanyModal = () => setCompanyModalOpen(false);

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
      window.open(
        `${process.env.NEXT_PUBLIC_ORIGIN}/myleave/user/submissions/view?referenceNo=${referenceNo}`,
        '_blank'
      );
    } else {
      window.open(
        `${process.env.NEXT_PUBLIC_ORIGIN}/mytravel/user/submissions/view?referenceNo=${referenceNo}`,
        '_blank'
      );
    }
  };

  const handleOpenLeaveSubmission = (
    referenceNo: string,
    submissionId: string | number
  ) => {
    const url = `https://tst-apps.mmhe.com.my/myleave/user/submissions/view?referenceNo=${encodeURIComponent(
      referenceNo || ''
    )}&submissionId=${encodeURIComponent(String(submissionId || ''))}`;
    window.open(url, '_blank');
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
        text: string,
        width: number,
        fontSize: number
      ): string[] => {
        if (!text || text.trim() === '') return [''];
        pdf.setFontSize(fontSize);
        pdf.setFont(fontFamily, 'normal');
        const maxWidth = width - 4;
        const words = text.split(' ').filter(w => w.length > 0);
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
            CostCenter: item.CostCenter || item.Department || '',
            Group: item.Group || 'H',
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
        { header: 'T&A Date', width: 32, id: 'Date' },
        { header: 'Day', width: 22, id: 'Day' },
        { header: 'Time In', width: 28, id: 'TimeIn' },
        { header: 'Time Out', width: 28, id: 'TimeOut' },
        { header: 'Total Hours', width: 32, id: 'TotalHours' },
        { header: 'Total Working Hours', width: 45, id: 'TotalWorkingHours' },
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

      addText('SUBCONTRACTOR ATTENDANCE REPORT', pageWidth / 2, yPosition, {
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
          `Cost Centre: ${employeeData.CostCenter}`,
          margin,
          yPosition,
          { fontSize: 11 }
        );
        yPosition += 7;

        addText(`Group: ${employeeData.Group}`, margin, yPosition, { fontSize: 11 });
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
            _costCenter: employeeData.CostCenter,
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
          row.TotalHours && row.TotalHours !== ''
            ? row.TotalHours
            : calculateTotalHours(timeIn, timeOut);
        const workingHours = calculateWorkingHours(totalHours);

        const getCellValue = (columnId: string): string => {
          switch (columnId) {
            case 'EmployeeId':
              return row._employeeId?.toString() || row.EmployeeId?.toString() || '';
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
            <Select
              label="Day Status"
              required
              options={DayStatusOptions}
              value={formState.DayStatus}
              onChange={handleDayStatusOptionChange}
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
          <Grid item xs={12} sm={6} md={3} mt={1}>
            <Box>
              <Box sx={{ display: 'flex', alignItems: 'center' }}>
                <TextField
                  variant="outlined"
                  value={companySelectionText}
                  onChange={e => setCompanySelectionText(e.target.value)}
                  placeholder="Company Name"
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
                          onClick={handleOpenCompanyModal}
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

      <CompanyModal
        open={companyModalOpen}
        onClose={handleCloseCompanyModal}
        onConfirm={companies => {
          // Extract unique company codes (COM_CODE) from selected employees
          const uniqueCompanyCodes = Array.from(new Set(
            companies
              .map(c => String(c.COM_CODE || '').trim())
              .filter(Boolean)
          ));
          setSelectedCompanyCodes(uniqueCompanyCodes);

          // Create display text with unique company information
          const uniqueCompanies = companies.reduce((acc, curr) => {
            if (!acc.find(c => c.COM_CODE === curr.COM_CODE)) {
              acc.push(curr);
            }
            return acc;
          }, [] as typeof companies);

          setCompanySelectionText(
            uniqueCompanies.map(c => `${c.COM_CODE} - ${c.CompanyName}`).join(', ')
          );

          // Don't auto-open employee modal - keep them independent
        }}
      />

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
              Subcontractor Report
            </Typography>
            <Box sx={{ display: 'flex', alignItems: 'center', gap: 1 }}>
              <Searchbar
                value={keyword}
                onChange={e => setKeyword(e.target.value)}
              />
              <IconButton
                label={'Download'}
                icon={<DownloadIcon />}
                onClick={() => exportData('excel', 'Sub Contractor Report')}
              />
              <IconButton
                label={'Download PDF'}
                icon={<FontAwesomeIcon icon={faFilePdf} />}
                onClick={() => exportData('pdf', 'Sub Contractor Report')}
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
        }}
        onApproverSelect={handleApproverSelect}
      />
      <TableComponent
        {...tableProps}
        loading={loading}
        minHeight={TABLE_MIN_HEIGHT}
        rowMinHeight={ROW_HEIGHT}
        // rowCount={totalCount}
        // rows={items}
        stickyColumns={[
          'Employee Id',
          'Name',
          'Employee Status',
          'Employee Type',
          'Group',
          'T&A Date',
          'Day',
        ]}
      // condition={condition}
      // onConditionChange={handleConditionChange}
      />
    </Box>
  );
}
