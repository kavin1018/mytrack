import React, { useState, useContext, useEffect, useCallback, useRef } from 'react';
import snackbar from '@modules/snackbar';
import {
  IndicatorStatusType,
  StatusIndicator,
} from '@mmhe/client/components/Indicator/index';
import { DateRangePicker } from '@mmhe/client/components';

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
  IconButton,
  Card,
  FormControlLabel,
  Checkbox,
} from '@mui/material';
import AddEmployeeModal from './AddEmployeeModal';

import RefreshIcon from '@mui/icons-material/Refresh';
import { confirmPayback, ConfirmPaybackParams } from '@api/admin/updatepayback';
import { Select } from '@mmhe/client';
import {
  getAllItems,
  Item,
  getDepartmentData,
  getDivisionsData,
  getCostCenterData,
  DepartmentOption,
  PayrollOption,
  getPayrollData,
} from '@api/user/deductionandpaybacktemplate';
import { FilterParams } from '@api/user/deductionandpaybacktemplate';
import { SortModel, Condition } from '@mmhe/client/components/Table/types';
import debounce from 'lodash/debounce';
import { Tooltip, styled, TooltipProps } from '@mui/material';
import { useClientTable } from '@components/CustomTable/utils';
import Searchbar from '@mmhe/client/components/Searchbar';
import {
  DatePicker,
  EmployeeTooltipIcon,
  Table,
} from '@mmhe/client/components';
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
import { getDecryptedItem } from '@utils/storageHelper';
import formatToYMD from '@utils/dateFormat';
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
type DateRangeValue = [Date | null, Date | null];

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
  const [formState, setFormState] = useState<{
    EmployeeIds: string;
    UpdatePaybackId: number;
    TAStatus?: string;
    Department: string;
    Division?: string;
    CostCenter: {
      CostCentreCode: string;
      Description: string;
    } | null;
    // Store complete payroll object
    Payroll: {
      PayRollUpdateId: number;
      DateFrom: string;
      DateTo: string;
      Name: string;
      ClosingDate: string;
      PayrollStatus: string;
    } | null;
    selectedDateFromTo: DateRangeValue;
    ReportType: string;
  }>(() => {
    return {
      EmployeeIds: '',
      UpdatePaybackId: 0,
      TAStatus: 'All',
      Department: '',
      Division: 'All',
      CostCenter: null,
      Payroll: null,
      selectedDateFromTo: [null, null] as DateRangeValue,
      ReportType: 'Deducted',
    };
  });

  const [initialPayroll, setInitialPayroll] = useState<{
    PayRollUpdateId: number;
    DateFrom: string;
    DateTo: string;
    Name: string;
    ClosingDate: string;
    PayrollStatus: string;
  } | null>(null);

  interface TypeOption {
    id?: number;
    value?: string;
    label?: string;
  }

  const [initialDepartment, setInitialDepartment] = useState<TypeOption | null>(null);
  const [initialCostCenter, setInitialCostCenter] = useState<TypeOption | null>(null);

  const [totalCount, setTotalCount] = useState(0);
  const [debouncedKeyword, setDebouncedKeyword] = useState('');
  const [keyword, setKeyword] = useState('');

  const [condition, setCondition] = useState<Condition>({
    paginationModel: { page: 1, pageSize: 10 },
    filters: [],
    sortModel: {
      sortBy: 'FormattedDate',
      orderBy: 'ASC',
    } as SortModel,
  });

  const [appliedFilters, setAppliedFilters] = useState<FilterParams | null>(
    null
  );

  const TAStatusOptions = [
    { value: 'All', label: 'All' },
    { value: 'Submitted', label: 'Pending' },
    { value: 'Verified', label: 'Verified' },
    { value: 'Approved', label: 'Approved' },
  ];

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
    const taRaw = (item.TAstatus ?? item.TAStatus ?? '').toString();
    const normalized = taRaw.trim().toLowerCase();
    const lines: string[] = [];

    if (allowedTAStatuses.includes(normalized)) {
      lines.push(
        `${item.TrackStatus ?? item.OStatus ?? 'N/A'} - ${item.IncompleteStatusInfo?.Reason ?? item.Reason ?? 'N/A'} - ${item.ReferenceNo ?? item.ReferenceNumber ?? ''
        } - ${taRaw || ''}`
      );
    }

    const travelLines = buildTrackLines(item.TravelTrackInfo, 'Travel');
    const leaveLines = buildTrackLines(item.LeaveTrackInfo, 'Leave');
    lines.push(...travelLines, ...leaveLines);

    return { display: lines.join('\n'), raw: taRaw, lines };
  };

  // function for list API
  const fetchItems = async (newFilters?: FilterParams | null) => {
    setLoading(true);

    try {
      const { page: currentPage, pageSize: currentPageSize } =
        condition.paginationModel;

      // Use newFilters if provided, otherwise use appliedFilters
      const filtersToUse =
        newFilters !== undefined ? newFilters : appliedFilters;

      const { data: fetchedItems, totalCount } = await getAllItems(
        filtersToUse || undefined,
        // currentPage,
        // currentPageSize
      );

      const fetchedData = fetchedItems.map((item: any) => {
        const {
          display: taStatusDisplay,
          raw: taStatusRaw,
          lines: taStatusLines,
        } = buildTAStatusValue(item);

        const getPaybackSalaryMonthName = (month: string) => {
          const trimmedValue = month.trim(); // "07"
          const monthIndex = parseInt(trimmedValue, 10) - 1;

          const monthName =
            !isNaN(monthIndex) && monthIndex >= 0 && monthIndex < 12
              ? new Date(0, monthIndex).toLocaleString('default', {
                month: 'long',
              })
              : trimmedValue;

          return monthName;
        };

        const getPaybackSalaryYear = (date: string) => {
          const dateStr = date;
          const year = dateStr.split('-')[0]; // "2025" 
          return year;
        }

        const getDeductionSalaryMonthName = (month: string) => {
          const trimmedValue = month.trim(); // "07"
          const monthIndex = parseInt(trimmedValue, 10) - 1;

          const monthName =
            !isNaN(monthIndex) && monthIndex >= 0 && monthIndex < 12
              ? new Date(0, monthIndex).toLocaleString('default', {
                month: 'long',
              })
              : trimmedValue;

          return monthName;
        };

        return {
          ...item,
          Status: item.Status || 2,
          selected: false, // Initialize selected as false for all items
          DeductionSalaryMonth:
            item.DeductionSalaryMonth && item.DeductionSalaryMonth
              ? `${getDeductionSalaryMonthName(item.DeductionSalaryMonth) ?? ''},${item.DeductionYear ?? ''
              }`
              : '',
          PaybackSalaryMonth:
            item.PayBackSalaryMonth && item.PaybackDate ? `${getPaybackSalaryMonthName(item.PayBackSalaryMonth) ?? ''},${getPaybackSalaryYear(item.PaybackDate) ?? ''}` : '',
          DeductionMonth: item?.DeductedPayrollPeriodInfo?.Name,
          PaybackMonth: item?.PaybackPayrollPeriodInfo?.Name,
          TAStatus: taStatusDisplay ?? 0,
          TAStatusRaw: taStatusRaw ?? 0,
          TAStatusLines: taStatusLines,
          IncompleteStatusReason: item?.IncompleteStatusInfo?.Reason ?? '',
        }
      })

      setItems(fetchedData);
      setTotalCount(totalCount);
    } catch (error) {
      console.error('Error fetching items:', error);
    } finally {
      setLoading(false);
    }
  };

  // useEffect(() => {
  //   fetchItems(
  //     condition.paginationModel.page,
  //     condition.paginationModel.pageSize,
  //     debouncedKeyword
  //   );
  // }, [condition, debouncedKeyword]);

  const handleConditionChange = (newCondition: Condition) => {
    setCondition(newCondition);
    fetchItems(appliedFilters);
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
    if (!formState.Payroll?.PayRollUpdateId && (!formState.selectedDateFromTo[0] && !formState.selectedDateFromTo[1])) {
      snackbar.open('Please Select Payroll Period or Select T&A Start Date - End Date', { variant: 'error' });
      return;
    }
    // Prepare filters
    const filters: FilterParams = {};

    if (formState.CostCenter?.CostCentreCode && formState.CostCenter?.Description !== 'All') {
      // Pass the full label format (API will extract the code)
      filters.CostCenter = `${formState.CostCenter.CostCentreCode} - ${formState.CostCenter.Description}`;
    }

    if (formState.Department && formState.Department !== 'All') {
      // Send SAPDCode (which is stored in formState.Department.value)
      filters.Department = formState.Department;
    }

    if (formState.Division && formState.Division !== 'All') {
      // Map Division to sapdName (will override Department if both are set)
      filters.Division = formState.Division;
    }

    // Use the checkbox state
    // filters.IsExclueMSO = excludeMSOStaff ? 1 : 0;

    // Add selected employee IDs filter
    if (selectedEmployees && selectedEmployees.length > 0) {
      filters.EmployeeIds = selectedEmployees.join(',');
    } else if (loggedInEmployeeId) {
      filters.EmployeeIds = loggedInEmployeeId;
    }

    if (formState.TAStatus && formState.TAStatus !== 'All') {
      filters.TAStatus = formState.TAStatus;
    }

    // Add ReportType filter
    if (formState.ReportType) {
      filters.ReportType = formState.ReportType;
    }

    // Add date filters with proper formatting
    if (formState.selectedDateFromTo[0]) {
      const startDate = new Date(formState.selectedDateFromTo[0]);
      filters.FromDate = startDate.toISOString().split('T')[0];
      filters.startDate = startDate.toISOString().split('T')[0];
    }

    if (formState.selectedDateFromTo[1]) {
      const endDate = new Date(formState.selectedDateFromTo[1]);
      filters.ToDate = endDate.toISOString().split('T')[0];
      filters.endDate = endDate.toISOString().split('T')[0];
    }
    if (formState.Payroll) {
      filters.startDate = formatToYMD(formState.Payroll.DateFrom);
      filters.endDate = formatToYMD(formState.Payroll.DateTo);
    }
    // Persist the filters
    setAppliedFilters(filters);

    // Fetch with new filters
    fetchItems(filters);
  };

  // Update your handleClearFilters function
  const handleClearFilters = () => {
    setAppliedFilters(null);

    // Reset form state
    setFormState({
      EmployeeIds: loggedInEmployeeId,
      UpdatePaybackId: 0,
      Department: initialDepartment?.value ?? '',
      CostCenter: {
        CostCentreCode: initialCostCenter?.value ?? '',
        Description: initialCostCenter?.label ?? '',
      },
      Payroll: {
        PayRollUpdateId: initialPayroll?.PayRollUpdateId ?? 0,
        DateFrom: initialPayroll?.DateFrom ?? '',
        DateTo: initialPayroll?.DateTo ?? '',
        Name: initialPayroll?.Name ?? '',
        ClosingDate: initialPayroll?.ClosingDate ?? '',
        PayrollStatus: initialPayroll?.PayrollStatus ?? '',
      },
      selectedDateFromTo: [null, null] as DateRangeValue,
      ReportType: 'Deducted',
    });



    fetchPayrollOptions();


    // Reset checkbox state
    setExcludeMSOStaff(true);

    // Clear selected employees - ADD THIS LINE
    setSelectedEmployees([]);
    setSelectedEmployeeDetails([]);
    setSelectedApprover('');


    // Reset pagination to first page
    setCondition(prev => ({
      ...prev,
      paginationModel: {
        ...prev.paginationModel,
        page: 0, // Reset to first page (0-indexed)
      },
    }));

    setSelectedEmployeeDetails(selectedEmployees);
    console.log('initialApprover', initialApprover);
    setSelectedApprover(initialApprover);
    // Fetch without filters

    fetchCostCenterOptions(); // Reset cost center options

    // setItems([]);
    fetchItems({
      ReportType: 'Deducted',
      EmployeeIds: loggedInEmployeeId,
      CostCenter: initialCostCenter?.value ?? '',
      Department: initialDepartment?.value ?? '',
      startDate: formatToYMD(PayrollOptions[0]?.DateFrom ?? ""),
      endDate: formatToYMD(PayrollOptions[0]?.DateTo ?? ""),
    });
  };

  // Update your handleApproverSelect function to store employee IDs properly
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
      if (selectedEmployees[0]) {
        setSelectedDepartment(selectedEmployees[0].Department);
        setSelectedCostCenter(selectedEmployees[0].CostCentreCode);
      }

      snackbar.open(
        `${selectedEmployees.length} employee(s) selected successfully.`,
        {
          variant: 'success',
        }
      );
    }

    handleCloseApproverModal();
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
      // const options = await getDepartmentData();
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
      CostCenter: {
        CostCentreCode: 'All',
        Description: 'All'
      }
    });
    const sapdName = value === 'All' ? undefined : value;
    await fetchCostCenterOptions(sapdName);
  };

  const handleTAStatusChange = async (value: string | null) => {
    setFormState({
      ...formState,
      TAStatus: value || '', // Handle null case
    });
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
      return optionsWithAll; // Return options for use in useEffect
    } catch (error: any) {
      console.error(
        'Error fetching job number options:',
        error.message || error
      );
      snackbar.open(
        `Error loading job numbers: ${error.message || 'Unknown error'}`,
        { variant: 'error' }
      );
      return [];
    } finally {
      setLoadingCostCenter(false);
    }
  };

  // Don't fetch cost centers initially - will be fetched with sapdName after division is matched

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
      setOldCostCentreCode(null);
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

      // Filter to only show payroll periods with "Completed" status
      // const completedOptions = options.filter(
      //   option => option.PayrollStatus === 'Completed'
      // );

      // Sort options by DateFrom in descending order (latest first)
      //  changed by TSK
      const sortedOptions = options.sort((a, b) => {
        // Parse DateFrom (DD/MM/YYYY format)
        const parseDate = (dateStr: string) => {
          const [day, month, year] = dateStr.split('/');
          return new Date(Number(year), Number(month) - 1, Number(day));
        };

        const dateA = parseDate(a.DateFrom);
        const dateB = parseDate(b.DateFrom);
        return dateB.getTime() - dateA.getTime();
      });

      setPayrollOptions(sortedOptions);

      if (sortedOptions.length > 0) {
        const firstPayroll = sortedOptions[0]!;
        setInitialPayroll(firstPayroll);
        setFormState(prev => ({
          ...prev,
          Payroll: {
            PayRollUpdateId: firstPayroll.PayRollUpdateId,
            DateFrom: firstPayroll.DateFrom,
            DateTo: firstPayroll.DateTo,
            Name: firstPayroll.Name,
            ClosingDate: firstPayroll.ClosingDate,
            PayrollStatus: firstPayroll.PayrollStatus,
          },
        }));
      }

      // Auto-select current month's payroll period
      const currentDate = new Date();

      // Find payroll period that contains current date
      const currentPayroll = sortedOptions.find(option => {
        try {
          // Parse DateFrom and DateTo (DD/MM/YYYY format)
          const parseDate = (dateStr: string) => {
            const [day, month, year] = dateStr.split('/');
            return new Date(Number(year), Number(month) - 1, Number(day));
          };

          const fromDate = parseDate(option.DateFrom);
          const toDate = parseDate(option.DateTo);

          // Check if current date falls within the payroll period
          return currentDate >= fromDate && currentDate <= toDate;
        } catch (error) {
          console.warn('Error parsing payroll dates:', error);
          return false;
        }
      });

      if (currentPayroll) {
        setFormState(prev => ({
          ...prev,
          Payroll: {
            PayRollUpdateId: currentPayroll.PayRollUpdateId,
            DateFrom: currentPayroll.DateFrom,
            DateTo: currentPayroll.DateTo,
            Name: currentPayroll.Name,
            ClosingDate: currentPayroll.ClosingDate,
            PayrollStatus: currentPayroll.PayrollStatus,
          },
        }));
      }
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
        selectedDateFromTo: [null, null],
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
    { value: 'Paid', label: 'Payback Salary' },
  ];

  const handleReportTypeChange = (value: string | null) => {
    setFormState({
      ...formState,
      ReportType: value || 'All',
    });
  };

  //

  const [excludeMSOStaff, setExcludeMSOStaff] = useState(true);

  const handleExcludeMSOStaffChange = (
    event: React.ChangeEvent<HTMLInputElement>
  ) => {
    setExcludeMSOStaff(event.target.checked);
  };

  // Add these imports to your index.tsx file (add to existing imports)

  // Add this state in your component (add to existing state declarations)
  const [isConfirmingPayback, setIsConfirmingPayback] = useState(false);

  // Add this function in your component
  const handleConfirmPayback = async () => {
    // Get selected items
    const selectedItems = items.filter(item => item.selected === true);

    if (selectedItems.length === 0) {
      snackbar.open('Please select at least one item to update payback.', {
        variant: 'error',
      });
      return;
    }

    try {
      setIsConfirmingPayback(true);

      // Get UpdatePaybackIds from selected items
      const selectedIds = selectedItems.map(item =>
        item.UpdatePaybackId.toString()
      );

      // Get current date and month with proper formatting
      const currentDate = new Date();
      const paybackDate = currentDate.toISOString().split('T')[0]!; // Format: YYYY-MM-DD
      const paybackMonth = String(currentDate.getMonth() + 1).padStart(2, '0'); // Format: MM

      const confirmData: ConfirmPaybackParams = {
        Ids: selectedIds.join(','), // Join IDs with comma
        PaybackDate: paybackDate,
        PaybackSalaryMonth: paybackMonth,
      };

      await confirmPayback(confirmData);

      snackbar.open('Payback Updated successfully!', {
        variant: 'success',
      });

      // Refresh the table data after successful submission
      fetchItems(appliedFilters);

      // Clear selections - this should happen automatically after fetchItems
    } catch (error: any) {
      console.error('Error Updating Payback:', error);
      snackbar.open(
        `Error Updating Payback: ${error.response?.data?.message || error.message || 'Unknown error'
        }`,
        { variant: 'error' }
      );
    } finally {
      setIsConfirmingPayback(false);
    }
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

  const [oldCostCentrecode, setOldCostCentreCode] = useState<any>(null);
  const hasInitialSetupRef = useRef(false);
  const hasFetchedCostCentersWithSapdNameRef = useRef(false);
  const hasMatchedCostCenterRef = useRef(false);

  // First useEffect: Match division and fetch cost centers with sapdName
  useEffect(() => {
    // Only run initial setup once when options are available
    if (hasInitialSetupRef.current) {
      return;
    }

    // Only proceed if we have department options loaded
    if (departmentOptions.length === 0) {
      return;
    }

    let storedData = getDecryptedItem('userRoleData');
    const userData = [storedData];
    const userRole = userData[0]?.Role;
    setUserRole(userRole);

    if (storedData) {
      // Match Division by SAPDName (label) from storedData.Division
      const matchedDivision = departmentOptions.find(
        option => option.label === storedData.Division || option.label?.trim() === storedData.Division?.trim()
      );

      // console.log(matchedDivision);
      setInitialDepartment(matchedDivision ?? null);

      if (matchedDivision) {
        setFormState(prev => ({
          ...prev,
          Department: matchedDivision.value, // Use SAPDCode or SAPDName as value
          Division: matchedDivision.label, // SAPDName
        }));

        // Fetch cost centers with sapdName when Division is matched
        // The value is either SAPDCode or SAPDName, both should work for sapdName parameter
        fetchCostCenterOptions(matchedDivision.value).then(() => {
          hasFetchedCostCentersWithSapdNameRef.current = true;
        });
      }

      // Mark initial setup as done (division matching is complete)
      hasInitialSetupRef.current = true;
    }
  }, [departmentOptions]);

  // Second useEffect: Match cost center after cost centers are loaded with sapdName (same pattern as timeandattendance)
  useEffect(() => {
    // Only proceed if we have fetched cost centers with sapdName
    if (!hasFetchedCostCentersWithSapdNameRef.current) {
      return;
    }

    // Only proceed if we have the necessary options loaded
    if (departmentOptions.length === 0 || CostCenterOptions.length === 0) {
      return;
    }

    // Only match cost center once
    if (hasMatchedCostCenterRef.current) {
      return;
    }

    let storedData = getDecryptedItem('userRoleData');
    const userData = [storedData];
    const userRole = userData[0]?.Role;
    setUserRole(userRole);

    if (storedData) {
      // Match Division by SAPDName (label) from storedData.Division
      const matchedDivision = departmentOptions.find(
        option => option.label === storedData.Division || option.label?.trim() === storedData.Division?.trim()
      );

      console.log('matchedDivision', matchedDivision);
      console.log('CostCenterOptions', CostCenterOptions);
      console.log('storedData', storedData);

      const matchedCostCenter = CostCenterOptions.find(
        option => option.OldCode === storedData.CostCentreCode
      );

      console.log('matchedCostCenter', matchedCostCenter);
      setInitialCostCenter(matchedCostCenter ?? null);

      if (matchedCostCenter) {
        setOldCostCentreCode(matchedCostCenter.OldCode);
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
          Department: matchedDivision.value, // Use SAPDCode or SAPDName as value
          Division: matchedDivision.label, // SAPDName
        }));
      }

      // Mark cost center matching as done
      hasMatchedCostCenterRef.current = true;
    }
  }, [CostCenterOptions, departmentOptions]);

  // store logged in employeeid
  useEffect(() => {
    const loggedInUser = `${user.employee.employeeId} - ${user.employee.name}`;
    setSelectedApprover(loggedInUser);
    setInitialApprover(loggedInUser);
    setLoggedInEmployeeId(user.employee.employeeId);
  }, [user.employee.employeeId]);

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

  const [selectedApprover, setSelectedApprover] = useState('');
  const [initialApprover, setInitialApprover] = useState('');
  const [loggedInEmployeeId, setLoggedInEmployeeId] = useState('');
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

  const [selectedEmployees, setSelectedEmployees] = useState<string[]>([]); // Store employee IDs
  const [selectedEmployeeDetails, setSelectedEmployeeDetails] = useState<any[]>(
    []
  ); // Store full employee details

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
            Division: item.Division || '',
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
        { header: 'Employee Name', width: 60, id: 'EmployeeName' },
        { header: 'Date', width: 32, id: 'Date' },
        { header: 'Day', width: 20, id: 'Day' },
        { header: 'Reason', width: 45, id: 'Reason' },
        { header: 'T&A Status', width: 35, id: 'TAStatus' },
        { header: 'Deduction Status', width: 35, id: 'DeductionStatus' },
        { header: 'Deducted Month', width: 25, id: 'DeductionMonth' },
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

      addText('DEDUCTION & PAYBACK REPORT', pageWidth / 2, yPosition, {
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

        addText(
          `Division: ${employeeData.Division || '-'}`,
          margin,
          yPosition,
          { fontSize: 11 }
        );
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
            _division: employeeData.Division,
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

      const toText = (value: any): string => {
        if (value === null || value === undefined) return '';
        if (typeof value === 'string') return value;
        return String(value);
      };

      allItems.forEach(row => {
        const fontSize = 8;
        pdf.setFontSize(fontSize);

        const dateStr = formatDate(row.Date);
        const dayStr = row.Day || '';
        const reason = row.Reason || '';
        const taStatus = row.TAStatus || '';
        const deductionStatus = row.DeductionStatus || '';
        const deductionMonth = row.DeductionSalaryMonth || row.DeductionMonth || '';

        const getCellValue = (columnId: string): string => {
          switch (columnId) {
            case 'EmployeeId':
              return toText(row._employeeId ?? row.EmployeeId);
            case 'EmployeeName':
              return toText(row._employeeName ?? row.Name);
            case 'Date':
              return dateStr;
            case 'Day':
              return dayStr;
            case 'Reason':
              return reason;
            case 'TAStatus':
              return taStatus;
            case 'DeductionStatus':
              return deductionStatus;
            case 'DeductionMonth':
              return deductionMonth;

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

  const { tableProps, downloadCsv, exportData } = useClientTable({
    keyword,
    rows: items,
    columns: [
      {
        headerName: 'Employee Id',
        id: 'EmployeeId',
        width: 120,
        getSortValue: row => String(row.EmployeeId) ?? '',
        getFilterValue: row => String(row.EmployeeId) ?? '',
        getSearchValue: row => String(row.EmployeeId) ?? '',
      },
      {
        headerName: 'Employee Name',
        id: 'Name',
        width: 200,
        getSortValue: row => row.Name ?? '',
        getFilterValue: row => row.Name ?? '',
        getSearchValue: row => row.Name ?? '',
      },

      {
        headerName: 'Date',
        id: 'FormattedDate',
        width: 100,
        getSortValue: row => row.Date ?? '',
        getFilterValue: row => row.Date ?? '',
        getSearchValue: row => row.Date ?? '',
        renderCell: row => row.Date || '',
      },
      {
        headerName: 'Day',
        id: 'Day',
        width: 100,
        getSearchValue: row => row.Day ?? '',
        getFilterValue: row => row.Day ?? '',
        getSortValue: row => row.Day ?? '',
      },
      {
        headerName: 'Reason',
        id: 'IncompleteStatusReason',
        width: 150,
        getSearchValue: row => row.IncompleteStatusReason ?? '',
        getFilterValue: row => row.IncompleteStatusReason ?? '',
        getSortValue: row => row.IncompleteStatusReason ?? '',
      },
      {
        headerName: 'T&A Status',
        id: 'TAStatus',
        width: 420,
        getFilterValue: row => row.TAStatus ?? '',
        getSortValue: row => row.TAStatus ?? '',
        getSearchValue: row => row.TAStatus ?? '',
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
        // old
        // renderCell: row => {
        //   if (row.TAStatus !== '') {
        //     return (
        //       <StatusIndicator
        //         sx={{ textTransform: 'capitalize' }}
        //         type={mapStatusToIndicatorType(row.TAStatus)}
        //         label={capitalizedStatus(row.TAStatus)}
        //       />
        //     );
        //   }
        //   return '';
        // },
      },
      {
        headerName: 'Record Type',
        id: 'reportType',
        width: 140,
        getSortValue: (row: any) => row.reportType ?? '',
        getSearchValue: (row: any) => row.reportType ?? '',
        getFilterValue: (row: any) => row.reportType ?? '',
      },
      {
        headerName: 'Deduction Status',
        id: 'DeductionStatus',
        width: 150,
        getFilterValue: (row: any) => row.DeductionStatus ?? '',
        getSortValue: (row: any) => row.DeductionStatus ?? '',
        getSearchValue: (row: any) => row.DeductionStatus ?? '',
        renderCell: (row: any) => {
          if (row.DeductionStatus !== '') {
            return (
              <StatusIndicator
                sx={{ textTransform: 'capitalize' }}
                type={mapStatusToIndicatorType(row.DeductionStatus)}
                label={capitalizedStatus(row.DeductionStatus)}
              />
            );
          }
          return '';
        },
      },
      {
        headerName: 'Deducted Month',
        id: 'DeductionSalaryMonth',
        width: 150,
        getFilterValue: (row: any) => row.DeductionSalaryMonth ?? '',
        getSearchValue: (row: any) => row.DeductionSalaryMonth ?? '',
        getSortValue: (row: any) => row.DeductionSalaryMonth ?? '',
        renderCell: (row: any) => {
          const trimmedValue = row.DeductionSalaryMonth?.trim(); // "07"
          const monthIndex = parseInt(trimmedValue, 10) - 1; // convert to 0-based index

          const monthName =
            !isNaN(monthIndex) && monthIndex >= 0 && monthIndex < 12
              ? new Date(0, monthIndex).toLocaleString('default', {
                month: 'long',
              })
              : trimmedValue;

          return <>{monthName || '-'}</>;
        },
        // getSortValue: row => String(row.DeductionMonth) ?? '',
        // getSearchValue: row => String(row.DeductionMonth) ?? '',
        // getFilterValue: row => String(row.DeductionMonth) ?? '',
        // renderCell: row => (
        //   <div>{String(row.DeductionMonth ?? "")}</div>
        // ),
      },
      {
        headerName: 'Deduction Payroll',
        id: 'DeductionSalaryMonth',
        width: 170,
        // getFilterValue: (row: any) => row.DeductionSalaryMonth ?? '',
        // getSearchValue: (row: any) => row.DeductionSalaryMonth ?? '',
        // getSortValue: (row: any) => row.DeductionSalaryMonth ?? '',
        // renderCell: (row: any) => {
        //   const trimmedValue = row.DeductionSalaryMonth?.trim(); // "07"
        //   const monthIndex = parseInt(trimmedValue, 10) - 1; // convert to 0-based index

        //   const monthName =
        //     !isNaN(monthIndex) && monthIndex >= 0 && monthIndex < 12
        //       ? new Date(0, monthIndex).toLocaleString('default', {
        //         month: 'long',
        //       })
        //       : trimmedValue;

        //   return <>{monthName || '-'}</>;
        // },
        getSortValue: row => String(row.DeductionMonth) ?? '',
        getSearchValue: row => String(row.DeductionMonth) ?? '',
        getFilterValue: row => String(row.DeductionMonth) ?? '',
        renderCell: row => (
          <div>{String(row.DeductionMonth ?? "")}</div>
        ),
      },
      {
        headerName: 'Payback Status',
        id: 'PaybackStatus',
        getFilterValue: (row: any) => row.PaybackStatus ?? '',
        getSortValue: (row: any) => row.PaybackStatus ?? '',
        getSearchValue: (row: any) => row.PaybackStatus ?? '',
        width: 150,
        renderCell: (row: any) => {
          if (row.PaybackStatus !== '') {
            return (
              <StatusIndicator
                sx={{ textTransform: 'capitalize' }}
                type={mapStatusToIndicatorType(row.PaybackStatus)}
                label={capitalizedStatus(row.PaybackStatus)}
              />
            );
          }
          return '';
        },
      },
      {
        headerName: 'Payback Month',
        id: 'PaybackSalaryMonth',
        width: 150,
        // getSortValue: row => row.PaybackMonth ?? '',
        // getFilterValue: (row: any) => row.PaybackMonth ?? '',
        // getSearchValue: (row: any) => row.PaybackMonth ?? '',
        // renderCell: row => {
        //   const trimmedValue = row.PaybackMonth?.trim(); // "07"
        //   const monthIndex = parseInt(trimmedValue, 10) - 1; // convert to 0-based index

        //   const monthName =
        //     !isNaN(monthIndex) && monthIndex >= 0 && monthIndex < 12
        //       ? new Date(0, monthIndex).toLocaleString('default', {
        //         month: 'long',
        //       })
        //       : trimmedValue;

        //   return <>{monthName || '-'}</>;
        // },
        getSortValue: row => String(row.PaybackSalaryMonth) ?? '',
        getSearchValue: row => String(row.PaybackSalaryMonth) ?? '',
        getFilterValue: row => String(row.PaybackSalaryMonth) ?? '',
        renderCell: row => (
          <div>{String(row.PaybackSalaryMonth ?? "")}</div>
        ),
      },
      {
        headerName: 'Payback Payroll',
        id: 'PaybackMonth',
        width: 150,
        // getSortValue: row => row.PaybackMonth ?? '',
        // getFilterValue: (row: any) => row.PaybackMonth ?? '',
        // getSearchValue: (row: any) => row.PaybackMonth ?? '',
        // renderCell: row => {
        //   const trimmedValue = row.PaybackMonth?.trim(); // "07"
        //   const monthIndex = parseInt(trimmedValue, 10) - 1; // convert to 0-based index

        //   const monthName =
        //     !isNaN(monthIndex) && monthIndex >= 0 && monthIndex < 12
        //       ? new Date(0, monthIndex).toLocaleString('default', {
        //         month: 'long',
        //       })
        //       : trimmedValue;

        //   return <>{monthName || '-'}</>;
        // },
        getSortValue: row => String(row.PaybackMonth) ?? '',
        getSearchValue: row => String(row.PaybackMonth) ?? '',
        getFilterValue: row => String(row.PaybackMonth) ?? '',
        renderCell: row => (
          <div>{String(row.PaybackMonth ?? "")}</div>
        ),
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

  const handleClearPayroll = () => {
    setFormState({
      ...formState,
      Payroll: null,
    });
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
    exportData('pdf', 'Attendance Details Report'
      // , {
      // pdfColumnIds: PDF_EXPORT_COLUMN_IDS,
      // pdfOpenInNewTab: true,
      // }
    );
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
              label="Report Type"
              options={ReportTypeOptions}
              value={formState.ReportType}
              onChange={handleReportTypeChange}
            />
          </Grid>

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
          <Grid item xs={12} sm={3}>
            <Box sx={{ display: 'flex', alignItems: 'center', width: '100%' }}>
              <Select
                label="Payroll Period"
                options={PayrollOptions}
                value={
                  formState.Payroll
                    ? `${formState.Payroll.DateFrom}-${formState.Payroll.DateTo}`
                    : null
                }
                onChange={handlePayrollChange}
              />
              {formState.Payroll && (
                <IconButton
                  aria-label="Clear Payroll Period"
                  size="small"
                  onClick={handleClearPayroll}
                  sx={{
                    ml: 1,
                    bgcolor: 'white',
                    '&:hover': { bgcolor: '#eee' },
                    flexShrink: 0,
                  }}
                >
                  <CloseIcon fontSize="small" />
                </IconButton>
              )}
            </Box>
          </Grid>
          <Grid item xs={12} sm={3} mt={1}>
            <Select
              label="Select TAStatus"
              options={TAStatusOptions}
              value={formState.TAStatus ? formState.TAStatus : 'All'}
              onChange={handleTAStatusChange}
            />
          </Grid>
          <Grid item xs={12} sm={3}>
            <Box sx={{ display: 'flex', alignItems: 'center', width: '100%' }}>
              <DateRangePicker
                disableConfirm={true}
                label="Select T&A Start Date - End Date"
                value={
                  formState.selectedDateFromTo[0]
                    ? (formState.selectedDateFromTo as [Date, Date | null])
                    : undefined
                }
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
                      Payroll: null
                      // {
                      //   PayRollUpdateId: 0,
                      //   DateFrom: "",
                      //   DateTo: "",
                      //   Name: "",
                      //   ClosingDate: "",
                      //   PayrollStatus: "",
                      // }
                    });
                  } else {
                    setFormState({
                      ...formState,
                      selectedDateFromTo: [null, null] as DateRangeValue,
                    });
                  }
                }}
              />
              {formState.selectedDateFromTo && formState.selectedDateFromTo[0] && formState.selectedDateFromTo[1] && (
                <IconButton
                  aria-label="Clear Date Range"
                  size="small"
                  onClick={() => {
                    setFormState({
                      ...formState,
                      selectedDateFromTo: [null, null] as DateRangeValue,
                    });
                  }}
                  sx={{
                    ml: 1,
                    mt: 1,
                    bgcolor: 'white',
                    '&:hover': { bgcolor: '#eee' },
                  }}
                >
                  <CloseIcon fontSize="small" />
                </IconButton>
              )}
            </Box>
          </Grid>

          {/* <Grid item xs={12} sm={3} mt={1}>
            <FormControlLabel
              control={
                <Checkbox
                  checked={excludeMSOStaff}
                  onChange={handleExcludeMSOStaffChange}
                />
              }
              label="Exclude MSO Staff"
            />
          </Grid> */}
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
          <Grid
            item
            xs={12}
            sm={userRole === 'HR' ? 3 : 6}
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

      <Grid container spacing={1}>
        <Grid item xs={12}>
          <Box
            sx={{
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'space-between',
              width: '100%',
              mb: 1,
            }}
          >
            <Typography sx={{ fontWeight: 700, color: '#0083C2' }}>
              Deduction & Payback Template
            </Typography>
            <Box sx={{ display: 'flex', alignItems: 'center', gap: 1 }}>
              <Searchbar onChange={e => setKeyword(e.target.value)} />
              <IconButton
                aria-label="Download CSV"
                onClick={() =>
                  exportData('excel', 'Deduction & Payback Status')
                }
              >
                <DownloadIcon />
              </IconButton>
              <IconButton
                aria-label="Download PDF"
                onClick={downloadpdf}
              >
                <FontAwesomeIcon icon={faFilePdf} />
              </IconButton>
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

      <Table
        {...tableProps}
        loading={loading}
        // rows={items}
        // rowCount={totalCount}
        // condition={condition}
        // onConditionChange={handleConditionChange}
        minHeight={TABLE_MIN_HEIGHT}
        rowMinHeight={ROW_HEIGHT}
      />
    </Box>
  );
}
