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
import { DateRange, DateRangePicker } from '@components/CustomDateRangePicker';
import TableComponent from '../../../../components/CustomTable';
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
  CircularProgress,
  Autocomplete,
} from '@mui/material';
import ClientIconButton from '@mmhe/client/components/IconButtons';
import Dialog from '@mui/material/Dialog';
import DialogActions from '@mui/material/DialogActions';
import DialogContent from '@mui/material/DialogContent';
import DialogContentText from '@mui/material/DialogContentText';
import DialogTitle from '@mui/material/DialogTitle';
import RefreshIcon from '@mui/icons-material/Refresh';

import {
  confirmDeduction,
  ConfirmDeductionParams,
} from '@api/admin/updateDeduction';

import { Select } from '@mmhe/client';

import {
  getAllItems,
  createItem,
  updateItem,
  deleteItem,
  updateStatusItem,
  Item,
  getIncompleteAttendanceType,
  getDepartmentData,
  getCostCenterData,
  DepartmentOption,
  PayrollOption,
  getPayrollData,
  getDayStatusData,
} from '@api/admin/updateDeduction';
import { FilterParams } from '@api/admin/updateDeduction';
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
import AddEmployeeModal from './AddEmployeeModal';
import { constants } from '@mmhe/core';
import { faEdit } from '@fortawesome/free-solid-svg-icons';
import SvgDeleteIcon from '../../../assets/actionIcons/delete.svg';
import Toggle from '@mmhe/client/components/Toggles/index';
import { GetServerSideProps } from 'next';
import UserContext from '@contexts/user/context';
import ssrModule from '@modules/ssr';
import { getDivisionsData } from '@api/admin/deductionandpaybacktemplate';
import { set } from 'nprogress';
import { getMastersData } from '@api/admin/attendenceReport';
import { findMatchingPayrollPeriod } from '@utils/payrollUtils';
import { UserInfo } from '@api/user/submissionList';
import { getDecryptedItem } from '@utils/storageHelper';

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

  const { user } = useContext(UserContext);
  const [accommodation, setAccommodation] = useState('');
  const [selectedDivision, setSelectedDivision] = useState<any>('');
  const [items, setItems] = useState<Item[]>([]);
  const [dayStatus, setDayStatus] = useState('');
  const [reason, setReason] = useState('');
  const [loading, setLoading] = useState(false);
  const [employeeTypeOptions, setEmployeeTypeOptions] = useState<any[]>([]);

  const [formState, setFormState] = useState<{
    EmployeeIds: string;
    DailyTrackId: number;

    Department: string;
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
    Status: string;
    DayStatus: string;
    DayStatusOptionValue: string;
    EmployeeType?: any;
  }>({
    EmployeeIds: '',
    DailyTrackId: 0,
    Department: 'All',
    CostCenter: null,
    // CostCenter: {
    //   CostCentreCode: 'All',
    //   Description: 'All',
    // },
    Payroll: null,
    Status: '',
    DayStatus: 'All',
    DayStatusOptionValue: '',
    EmployeeType: ['P', 'Z'],
  });

  interface TypeOption {
    id?: number;
    value?: string;
    label?: string;
  }
  const [totalCount, setTotalCount] = useState(0);
  const [debouncedKeyword, setDebouncedKeyword] = useState('');
  const [keyword, setKeyword] = useState('');
  const now = new Date();
  const firstDayOfMonth = new Date(now.getFullYear(), now.getMonth(), 1);
  const [dateRange, setDateRange] = useState<DateRange>(null);
  const [startDate, setStartDate] = useState<Date | null>(null);
  const [endDate, setEndDate] = useState<Date | null>(null);

  const [condition, setCondition] = useState<Condition>({
    paginationModel: { page: 1, pageSize: 10 },
    filters: [],
    sortModel: {
      sortBy: 'Date',
      orderBy: 'ASC',
    } as SortModel,
  });

  const [initialDepartment, setInitialDepartment] = useState<TypeOption | null>(null);
  const [initialCostCenter, setInitialCostCenter] = useState<TypeOption | null>(null);

  const [oldCostCentrecode, setOldCostCentreCode] = useState<any>(null);
  const hasInitialSetupRef = useRef(false);
  const hasFetchedCostCentersWithSapdNameRef = useRef(false);
  const hasMatchedCostCenterRef = useRef(false);

  //  for dropdown options
  const [departmentOptions, setDepartmentOptions] = useState<
    DepartmentOption[]
  >([]);
  const [loadingDepartment, setLoadingDepartment] = useState(false);

  // cost center code

  const [CostCenterOptions, setCostCenterOptions] = useState<
    DepartmentOption[]
  >([]);
  const [loadingCostCenter, setLoadingCostCenter] = useState(false);


  // First useEffect: Match division and fetch cost centers with sapdName
  // useEffect(() => {
  //   // Only run initial setup once when options are available
  //   if (hasInitialSetupRef.current) {
  //     return;
  //   }

  //   // Only proceed if we have department options loaded
  //   if (departmentOptions.length === 0) {
  //     return;
  //   }

  //   let storedData = getDecryptedItem('userRoleData');
  //   const userData = [storedData];
  //   const userRole = userData[0]?.Role;
  //   setUserRole(userRole);

  //   if (storedData) {
  //     // Match Division by SAPDName (label) from storedData.Division
  //     const matchedDivision = departmentOptions.find(
  //       option => option.label === storedData.Division || option.label?.trim() === storedData.Division?.trim()
  //     );

  //     // console.log(matchedDivision);
  //     setInitialDepartment(matchedDivision ?? null);

  //     if (matchedDivision) {
  //       setFormState(prev => ({
  //         ...prev,
  //         Department: matchedDivision.value, // Use SAPDCode or SAPDName as value
  //         Division: matchedDivision.label, // SAPDName
  //       }));

  //       // Fetch cost centers with sapdName when Division is matched
  //       // The value is either SAPDCode or SAPDName, both should work for sapdName parameter
  //       fetchCostCenterOptions(matchedDivision.value).then(() => {
  //         hasFetchedCostCentersWithSapdNameRef.current = true;
  //       });
  //     }

  //     // Mark initial setup as done (division matching is complete)
  //     hasInitialSetupRef.current = true;
  //   }
  // }, [departmentOptions]);

  // // Second useEffect: Match cost center after cost centers are loaded with sapdName (same pattern as timeandattendance)
  // useEffect(() => {
  //   // Only proceed if we have fetched cost centers with sapdName
  //   if (!hasFetchedCostCentersWithSapdNameRef.current) {
  //     return;
  //   }

  //   // Only proceed if we have the necessary options loaded
  //   if (departmentOptions.length === 0 || CostCenterOptions.length === 0) {
  //     return;
  //   }

  //   // Only match cost center once
  //   if (hasMatchedCostCenterRef.current) {
  //     return;
  //   }

  //   let storedData = getDecryptedItem('userRoleData');
  //   const userData = [storedData];
  //   const userRole = userData[0]?.Role;
  //   setUserRole(userRole);

  //   if (storedData) {
  //     // Match Division by SAPDName (label) from storedData.Division
  //     const matchedDivision = departmentOptions.find(
  //       option => option.label === storedData.Division || option.label?.trim() === storedData.Division?.trim()
  //     );

  //     console.log('matchedDivision',matchedDivision);
  //     console.log('CostCenterOptions',CostCenterOptions);
  //     console.log('storedData',storedData);

  //     const matchedCostCenter = CostCenterOptions.find(
  //       option => option.OldCode === storedData.CostCentreCode
  //     );

  //     console.log('matchedCostCenter',matchedCostCenter);
  //     setInitialCostCenter(matchedCostCenter ?? null);

  //     if (matchedCostCenter) {
  //       setOldCostCentreCode(matchedCostCenter.OldCode);
  //       setFormState(prev => ({
  //         ...prev,
  //         CostCenter: {
  //           CostCentreCode: matchedCostCenter.value,
  //           Description: matchedCostCenter.label,
  //         },
  //       }));
  //     }

  //     if (matchedDivision) {
  //       setFormState(prev => ({
  //         ...prev,
  //         Department: matchedDivision.value, // Use SAPDCode or SAPDName as value
  //         Division: matchedDivision.label, // SAPDName
  //       }));
  //     }

  //     // Mark cost center matching as done
  //     hasMatchedCostCenterRef.current = true;
  //   }
  // }, [CostCenterOptions, departmentOptions]);

  // // store logged in employeeid
  // useEffect(() => {
  //   const loggedInUser = `${user.employee.employeeId} - ${user.employee.name}`;
  //   setSelectedApprover(loggedInUser);
  //   setInitialApprover(loggedInUser);
  //   setLoggedInEmployeeId(user.employee.employeeId);
  // }, [user.employee.employeeId]);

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

  const selectableItems = items.filter(
    item => item.DeductionStatus !== 'Deducted'
  );
  const allSelected =
    selectableItems.length > 0 &&
    selectableItems.every(item => item.selected === true);
  const someSelected = selectableItems.some(item => item.selected === true);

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
        `${item.OStatus || 'N/A'} - ${item.Reason || 'N/A'} - ${item.ReferenceNumber || ''
        } - ${taRaw || ''}`
      );
    }

    const travelLines = buildTrackLines(item.TravelTrack, 'Travel');
    const leaveLines = buildTrackLines(item.LeaveTrack, 'Leave');
    lines.push(...travelLines, ...leaveLines);

    return { display: lines.join('\n'), raw: taRaw, lines };
  };

  // Helper function to check if item should be excluded
  const shouldExcludeItem = (item: any): boolean => {
    // Only check if DeductionStatus is Pending
    if (item.DeductionStatus !== 'Pending') {
      return false;
    }

    const hasApprovedTrack = item.TAstatus === 'Approved' ? true : false;
    // console.log('hasApprovedTrack', hasApprovedTrack);

    // Check if LeaveTrack has any approved records
    const hasApprovedLeave = Array.isArray(item.LeaveTrack) &&
      item.LeaveTrack.some((track: any) =>
        track?.ApprovalStatus?.toString().trim() === 'Approved'
      );

    // Check if TravelTrack has any approved records
    const hasApprovedTravel = Array.isArray(item.TravelTrack) &&
      item.TravelTrack.some((track: any) =>
        track?.ApprovalStatus?.toString().trim() === 'Approved'
      );

    // Exclude if either LeaveTrack or TravelTrack is approved
    return hasApprovedLeave || hasApprovedTravel || hasApprovedTrack;
  };

  // Helper function to transform items
  const transformItems = (items: any[]) => {
    console.log('items', items);

    // Filter out items that should be excluded
    const filteredItems = items.filter(item => !shouldExcludeItem(item));
    console.log('Filtered out items with Pending deduction and Approved leave/travel:',
      items.length - filteredItems.length);

    return filteredItems.map((item: any) => {
      const {
        display: taStatusDisplay,
        raw: taStatusRaw,
        lines: taStatusLines,
      } = buildTAStatusValue(item);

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

      const getReferenceNo = (row: any) => {
        const referenceNumbers: string[] = [];

        // Add main ReferenceNo if it exists
        if (row.ReferenceNumber ?? row.ReferenceNo) {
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
      };

      const getTaStatus = (row: any) => {
        const {
          display: taStatusDisplay,
          raw: taStatusRaw,
          lines: taStatusLines,
        } = buildTAStatusValue(row);

        console.log('taStatusLine', taStatusLines);
        const TaStatusLines: string[] = [];
        if (
          !Array.isArray(taStatusLines) ||
          taStatusLines.length === 0
        ) {
          return;
        }

        // return (
        //   <Box sx={{ display: 'flex', flexDirection: 'column', gap: 0.25 }}>
        //     {
        taStatusLines.map((line: string, idx: number) => (
          // <Typography
          //   key={idx}
          //   sx={{ display: 'flex', textWrap: 'nowrap' }}
          // >
          TaStatusLines.push(line)
          // </Typography>
        ))
        // }
        // </Box>
        // );
        return TaStatusLines.join(',');
      };

      return {
        ...item,
        Status: item.Status || 2,
        selected: false, // Initialize selected as false for all items
        Division: item.Division ?? '',
        CostCenter: item.Department ?? '',
        EType:
          item.EType === 'P'
            ? 'Permanent'
            : item.EType === 'Z'
              ? 'Direct Hired (Contract)'
              : item.EType === 'C'
                ? 'MSO'
                : '',
        DeductionSalaryMonth:
          item.DeductionSalaryMonth && item.DeductionSalaryMonth
            ? `${getDeductionSalaryMonthName(item.DeductionSalaryMonth) ?? ''},${item.DeductionYear ?? ''
            }`
            : '',
        DeductedPayrollPeriod: item?.DeductedPayrollPeriod?.Name,
        TAStatus: taStatusDisplay ?? 0,
        TAStatusRaw: taStatusRaw ?? 0,
        TAStatusLines: taStatusLines,
        tastatus: getTaStatus(item),
        referenceNo: getReferenceNo(item)
      };
    });
  };

  // function for list API with chunked fetching (progressive loading)
  const fetchItems = async (
    page?: any,
    pageSize?: any,
    keyword?: any,
    sortBy?: any,
    orderBy?: any,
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
      const filtersToUse = newFilters;
      let totalCount = 0;
      let currentPage = 1;
      const chunkPageSize = 1500; // Fixed page size for chunked fetching

      // Check before first API call
      if (!isMountedRef.current) {
        return;
      }

      // First call to get total count and first chunk
      const firstResponse = await getAllItems(
        currentPage,
        chunkPageSize,
        keyword,
        sortBy,
        orderBy?.toLowerCase() || 'asc',
        filtersToUse || undefined
      );

      // Check immediately after first API call
      if (!isMountedRef.current) {
        return;
      }

      totalCount = firstResponse.totalCount;
      const firstChunkItems = transformItems(firstResponse.data);
      console.log('firstChunkItems', firstChunkItems)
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
            currentPage,
            chunkPageSize,
            keyword,
            sortBy,
            orderBy?.toLowerCase() || 'asc',
            filtersToUse || undefined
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

  const fetchDropdownOptions = async () => {
    try {
      const response = await getMastersData();

      const masterResponse = response.data;

      const employeeTypeOptions = masterResponse.employeeTypeInfos.map(
        (obj: any) => {
          const key: any = Object.keys(obj)[0];
          return { value: key, label: obj[key] };
        }
      );

      setEmployeeTypeOptions(employeeTypeOptions);
    } catch (error: any) {
      console.error(
        'Error fetching leave type options:',
        error.message || error
      );
      snackbar.open(
        `Error loading leave types: ${error.message || 'Unknown error'}`,
        { variant: 'error' }
      );
    }
  };

  useEffect(() => {
    fetchDropdownOptions();
  }, []);

  const handleConditionChange = (
    newCondition: any,
    changedProperties: string[]
  ) => {
    setCondition(newCondition);

    // Only refetch if items have been loaded before (i.e., after first search)
    if (items.length > 0) {
      const sortBy = newCondition?.sortModel?.sortBy;
      const orderBy = newCondition?.sortModel?.orderBy;

      if (
        changedProperties?.includes('sortModel') ||
        changedProperties?.includes('paginationModel') ||
        changedProperties?.includes('filters')
      ) {
        fetchItems(
          newCondition.paginationModel?.page,
          newCondition.paginationModel?.pageSize,
          debouncedKeyword,
          sortBy,
          orderBy,
          appliedFilters
        );
      }
    }
  };

  // Create a debounced function
  const debouncedSearch = debounce((value: string) => {
    setDebouncedKeyword(value);
  }, 1000);

  const handleSearchbarChange = (
    event: React.ChangeEvent<HTMLInputElement>
  ) => {
    const value = event.target.value;
    setKeyword(value);
    debouncedSearch(value);
  };

  const [openConfirmDialog, setOpenConfirmDialog] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [shouldApplyFilters, setShouldApplyFilters] = useState(false);

  // Convert Date or string (DD/MM/YYYY) to YYYY-MM-DD
  function formatToYMD(input: Date | string): string {
    let date: Date;

    // If already a Date object
    if (input instanceof Date) {
      date = input;
    } else {
      // If string in DD/MM/YYYY
      const [day, month, year] = input.split('/');
      date = new Date(Number(year), Number(month) - 1, Number(day));
    }

    // Format as YYYY-MM-DD
    const yyyy = date.getFullYear();
    const mm = String(date.getMonth() + 1).padStart(2, '0');
    const dd = String(date.getDate()).padStart(2, '0');

    return `${yyyy}-${mm}-${dd}`;
  }

  const handleSearch = async () => {
    if (!formState.Payroll?.PayRollUpdateId && (!startDate && !endDate)) {
      snackbar.open('Please Select Payroll Period or Select T&A Start Date - End Date', { variant: 'error' });
      return;
    }
    // Prepare filters
    const filters: FilterParams = {};

    if (formState.CostCenter?.CostCentreCode && formState.CostCenter?.CostCentreCode !== 'All') {
      // Format: "Description - CostCentreCode"
      const costCenterLabel = CostCenterOptions.find(
        option => option.value === formState.CostCenter?.CostCentreCode
      )?.label;
      filters.CostCenter = formState.CostCenter.CostCentreCode;
    }

    // if (formState.Department && formState.Department !== 'All') {
    //   filters.Department = selectedDivision;
    // }

    if (formState.Department && formState.Department !== 'All') {
      filters.Department = formState.Department;
    }

    // Use the checkbox state instead of hardcoded value
    filters.IsExcludeMSO = excludeMSOStaff ? 1 : 0;

    if (formState.Status && formState.Status !== 'All') {
      filters.TAstatus = formState.Status;
    }

    if (formState.DayStatus && formState.DayStatus !== 'All') {
      filters.DayStatus = formState.DayStatus;
    }

    // Add selected employee IDs filter - THIS IS THE NEW PART
    if (selectedEmployees && selectedEmployees.length > 0) {
      filters.EmployeeIds = selectedEmployees.join(','); // Convert array to comma-separated string
    } else if (loggedInEmployeeId) {
      filters.EmployeeIds = loggedInEmployeeId;
    }

    if (startDate && endDate) {
      filters.StartDate = formatToYMD(startDate); // Format: YYYY-MM-DD
      filters.EndDate = formatToYMD(endDate); // Format: YYYY-MM-DD
    }

    console.log("formpayroll", formState.Payroll)
    if (formState.Payroll) {
      // filters.PayrollStartDate = formatToYMD(formState.Payroll.DateFrom);
      // filters.PayrollEndDate = formatToYMD(formState.Payroll.DateTo);
      // filters.PayRollUpdateId = formState.Payroll.PayRollUpdateId;
      filters.StartDate = formatToYMD(formState.Payroll.DateFrom);
      filters.EndDate = formatToYMD(formState.Payroll.DateTo);
    }

    if (
      formState.EmployeeType &&
      Array.isArray(formState.EmployeeType) &&
      !formState.EmployeeType.includes('All')
    ) {
      filters.EmployeeType = formState.EmployeeType.join(',');
    }

    // Persist the filters
    await setAppliedFilters(filters);

    await fetchItems(
      condition.paginationModel.page,
      condition.paginationModel.pageSize,
      debouncedKeyword,
      condition.sortModel.sortBy,
      condition.sortModel.orderBy,
      filters
    );
  };

  // Update your handleClearFilters function
  const handleClearFilters = async () => {
    // await fetchCostCenterOptions();
    const firstDayOfMonth = new Date(now.getFullYear(), now.getMonth(), 1);
    const nowDate = new Date();

    setAppliedFilters({
      StartDate: formatToYMD(firstDayOfMonth),
      EndDate: formatToYMD(nowDate),
    });

    setOldCostCentreCode(null);

    await setFormState({
      EmployeeIds: '',
      DailyTrackId: 0,
      Department: 'All',
      CostCenter: {
        CostCentreCode: 'All',
        Description: 'All',
      },
      Payroll: {
        PayRollUpdateId: PayrollOptions[0]?.PayRollUpdateId ?? 0,
        DateFrom: PayrollOptions[0]?.DateFrom ?? '',
        DateTo: PayrollOptions[0]?.DateTo ?? '',
        Name: PayrollOptions[0]?.Name ?? '',
        ClosingDate: PayrollOptions[0]?.ClosingDate ?? '',
        PayrollStatus: PayrollOptions[0]?.PayrollStatus ?? '',
      },
      Status: 'All',
      DayStatus: 'All',
      DayStatusOptionValue: '',
      EmployeeType: ['P', 'Z'],
    });

    // Reset checkbox state
    await setExcludeMSOStaff(true);

    // Clear selected employees - ADD THIS LINE
    await setSelectedEmployees([]);
    await setSelectedEmployeeDetails([]);
    await setSelectedApprover('');
    await setStartDate(null);
    await setEndDate(null);
    await setDateRange(null);
    await setSelectedDivision('All');

    // setSelectedEmployeeDetails(selectedEmployees);
    // console.log('initialApprover',initialApprover);
    // setSelectedApprover(initialApprover);
    fetchCostCenterOptions(); // Reset cost center options
    fetchPayrollOptions(); // Reset payroll options

    await fetchItems(
      1, // Reset to first page
      condition.paginationModel.pageSize,
      debouncedKeyword,
      condition.sortModel.sortBy,
      condition.sortModel.orderBy,
      {
        IsExcludeMSO: 1,
        // EmployeeIds: loggedInEmployeeId,
        // CostCenter: initialCostCenter?.value ?? '',
        // Department: initialDepartment?.value ?? '',
        // PayRollUpdateId: PayrollOptions[0]?.PayRollUpdateId ?? 0,
        EmployeeType: ['P', 'Z'],
        StartDate: formatToYMD(PayrollOptions[0]?.DateFrom ?? ""),
        EndDate: formatToYMD(PayrollOptions[0]?.DateTo ?? ""),
        // StartDate: formatToYMD(firstDayOfMonth),
        // EndDate: formatToYMD(nowDate),
      }
    );
    // await fetchCostCenterOptions();
  };

  const handleClearPayroll = () => {
    setFormState({
      ...formState,
      Payroll: null,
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

  // Fetch job number options for select field
  const fetchJobNoOptions = async () => {
    setLoadingDepartment(true);
    try {
      const options = await getDivisionsData();

      // Add "All" option at the beginning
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
    setFormState({
      ...formState,
      EmployeeIds: '',
      Department: value === 'All' || !value ? '' : value, // Set to empty string for "All"
      CostCenter: {
        CostCentreCode: 'All',
        Description: 'All',
      },
    });

    setLoggedInEmployeeId('');

    await setSelectedApprover('');
    await setSelectedEmployees([]);
    // Find the selected department option by value
    const selectedOption = departmentOptions.find(
      option => option.value === value
    );

    setSelectedDivision(selectedOption ? selectedOption.label : '');

    const sapdName = value === 'All' ? undefined : value;

    await fetchCostCenterOptions(sapdName);
  };

  // Fetch job number options for select field
  const fetchCostCenterOptions = async (sapdCode?: any) => {
    setLoadingCostCenter(true);
    try {
      const options = await getCostCenterData(sapdCode);

      let finalOptions = [{ value: 'All', label: 'All' }, ...options];
      if (sapdCode) {
        finalOptions = [{ value: 'All', label: 'All' }, ...options];
      }
      setCostCenterOptions(finalOptions);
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
  const fetchPayrollOptions = useCallback(async () => {
    setLoadingPayroll(true);
    try {
      const options = await getPayrollData();
      // Sort options by DateFrom in descending order (latest first)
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

      // console.log('sortedOptions', sortedOptions);

      setPayrollOptions(sortedOptions);

      if (sortedOptions.length > 0) {
        const firstPayroll = sortedOptions[0]!;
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

          console.log('currentDate', currentDate)
          console.log('fromDate', fromDate)
          console.log('toDate', toDate)

          console.log('currentPayroll', currentDate >= fromDate && currentDate <= toDate);
          // Check if current date falls within the payroll period
          return currentDate >= fromDate && currentDate <= toDate;
        } catch (error) {
          console.warn('Error parsing payroll dates:', error);
          return false;
        }
      });

      console.log('currentPayroll', currentPayroll);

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
  }, []);

  useEffect(() => {
    fetchPayrollOptions();
  }, [fetchPayrollOptions]);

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
      // Clear date range when payroll is selected

      // changed by TSK
      setDateRange(null);
      setStartDate(null);
      setEndDate(null);
    } else {
      setFormState({
        ...formState,
        Payroll: null,
      });
    }
  };

  //

  // T & A Status
  const statusOptions = [
    { value: 'All', label: 'All' },
    { value: 'Pending', label: 'Pending' },
    { value: 'Deducted', label: 'Deducted' },
  ];

  const handleStatusChange = (value: string | null) => {
    setFormState({
      ...formState,
      Status: value || 'All',
    });
  };

  //

  // options for Daystatus
  const [DayStatusOptions, setDayStatusOptions] = useState<DepartmentOption[]>(
    []
  );
  const [loadingDayStatus, setLoadingDayStatus] = useState(false);

  // Fetch job number options for select field
  const fetchDayStatusOptions = async () => {
    setLoadingDayStatus(true);
    try {
      const options: any = await getDayStatusData();
      const optionsWithAll = [{ value: 'All', label: 'All' }, ...options];
      setDayStatusOptions(optionsWithAll);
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

  const [excludeMSOStaff, setExcludeMSOStaff] = useState(true);

  const handleExcludeMSOStaffChange = (
    event: React.ChangeEvent<HTMLInputElement>
  ) => {
    setExcludeMSOStaff(event.target.checked);
  };

  // Add these imports to your index.tsx file (add to existing imports)

  // Add this state in your component (add to existing state declarations)
  const [isConfirmingDeduction, setIsConfirmingDeduction] = useState(false);

  // Add this function in your component
  const handleConfirmDeduction = async () => {
    // Get selected items
    const selectedItems = items.filter(item => item.selected === true);

    if (selectedItems.length === 0) {
      snackbar.open('Please select at least one item to confirm deduction.', {
        variant: 'error',
      });
      return;
    }

    try {
      setIsConfirmingDeduction(true);

      // Get DailyTrackIds from selected items
      const selectedIds = selectedItems.map((item: any) =>
        item.DailyTrackId.toString()
      );

      // Get current date and month with proper formatting
      const currentDate = new Date();
      const deductionDate = currentDate.toISOString().split('T')[0]!; // Format: YYYY-MM-DD
      const deductionMonth = String(currentDate.getMonth() + 1).padStart(
        2,
        '0'
      ); // Format: MM

      const confirmData: ConfirmDeductionParams = {
        Ids: selectedIds.join(','), // Join IDs with comma
        DeductionDate: deductionDate,
        DeductionSalaryMonth: deductionMonth,
      };

      await confirmDeduction(confirmData);

      snackbar.open('Deduction confirmed successfully!', {
        variant: 'success',
      });

      // Refresh the table data after successful submission
      fetchItems(
        condition.paginationModel.page,
        condition.paginationModel.pageSize,
        debouncedKeyword,
        condition.sortModel.sortBy,
        condition.sortModel.orderBy,
        appliedFilters
      );

      // Clear selections - this should happen automatically after fetchItems
    } catch (error: any) {
      console.error('Error confirming deduction:', error);
      snackbar.open(
        `Error confirming deduction: ${error.response?.data?.message || error.message || 'Unknown error'
        }`,
        { variant: 'error' }
      );
    } finally {
      setIsConfirmingDeduction(false);
    }
  };
  const handleConfirm = async () => {
    await handleConfirmDeduction(); // Call the existing handleApprove function
    setOpenConfirmDialog(false); // Close the dialog after confirmation
  };

  // Handle search input change
  const handleSearchChange = (event: React.ChangeEvent<HTMLInputElement>) => {
    const value = event.target.value;
    setKeyword(value);
    debouncedSearch(value);
  };

  // Function to handle selection of all items
  // Update the handleSelectAll function
  const handleSelectAll = (event: React.ChangeEvent<HTMLInputElement>) => {
    const isChecked = event.target.checked;
    const newItems = items.map(item => ({
      ...item,
      selected: item.DeductionStatus === 'Deducted' ? false : isChecked, // Don't select deducted items
    }));
    setItems(newItems);
  };
  // Function to handle individual item selection
  const handleSelectItem =
    (DailyTrackId: number) => (event: React.ChangeEvent<HTMLInputElement>) => {
      const isChecked = event.target.checked;
      const newItems = items.map(item =>
        item.DailyTrackId === DailyTrackId
          ? { ...item, selected: isChecked }
          : item
      );
      setItems(newItems);
    };

  // staff select functionality

  const userContext = useUserContext('required');
  const router = useRouter();


  const [isHR, setIsHR] = useState(false);
  const [userRole, setUserRole] = useState<string | null>(null);
  const [role, setRole] = useState(() => {
    return typeof window !== 'undefined'
      ? localStorage.getItem('currentRole') || 'user'
      : 'user';
  });

  useEffect(() => {
    if (user?.employee) {
      setSelectedDepartment(user.employee.departmentCode);
      setSelectedCostCenter(user.employee.costCentreCode);
      setSelectedEmployeeId(user.employee.employeeId);
    }
  }, [user, isHR]);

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
      case 'Pending Deduction':
        return 'PENDING';
      case 'Verified':
        return 'VERIFIED';
      case 'Rejected':
        return 'REJECTED';
      case 'Deducted':
        return 'SUSPEND';
      default:
        return status as IndicatorStatusType;
    }
  };

  const capitalizedStatus = (str: string | undefined) => {
    if (str === '') return 'Pending';
    if (!str) return ''; // Return an empty string if str is undefined or null
    return str.charAt(0).toUpperCase() + str.slice(1).toLowerCase();
  };

  // Add this helper function at the top of your component or in a utils file
  const formatDate = (dateString: string | number | Date) => {
    if (!dateString) return '';
    const date = new Date(dateString);
    const day = date.getDate().toString().padStart(2, '0');
    const month = (date.getMonth() + 1).toString().padStart(2, '0');
    const year = date.getFullYear();
    return `${day}/${month}/${year}`;
  };

  const getRowStyle = (row: Item) => ({
    opacity:
      row.DeductionStatus === 'Deducted' ||
        row.TAstatus === 'Approved' ||
        row?.LeaveTrack?.[0]?.ApprovalStatus === 'Approved' ||
        row?.TravelTrack?.[0]?.ApprovalStatus === 'Approved'
        ? 0.4
        : 1,
    backgroundColor:
      row.DeductionStatus === 'Deducted' ||
        row.TAstatus === 'Approved' ||
        row?.LeaveTrack?.[0]?.ApprovalStatus === 'Approved' ||
        row?.TravelTrack?.[0]?.ApprovalStatus === 'Approved'
        ? '#f5f5f5'
        : 'transparent',
  });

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

  const handleViewSubmissions = (row: UserInfo) => {
    // const referenceNo = row.ReferenceNo;
    const submissionId = row.SubmissionId;
    const url = `/mytrack/user/submissions/SubmitView?SubmissionId=${submissionId}`;
    window.open(url, '_blank');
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

  // console.log("PayrollOptions", PayrollOptions);

  // get sort for reference no
  const getAllReferenceNumbers = (row: any): string[] => {
    const refs: string[] = [];

    // Main ReferenceNo
    if (row.ReferenceNo) refs.push(row.ReferenceNo);

    // LeaveTrack
    if (Array.isArray(row.LeaveTrack)) {
      row.LeaveTrack.forEach((track: any) => {
        if (track.ReferenceNo) refs.push(track.ReferenceNo);
      });
    }

    // TravelTrack
    if (Array.isArray(row.TravelTrack)) {
      row.TravelTrack.forEach((track: any) => {
        if (track.ReferenceNo) refs.push(track.ReferenceNo);
      });
    }

    return refs;
  };


  console.log('condition', condition);
  const { tableProps, resetCondition, exportData } = useClientTable({
    keyword: debouncedKeyword,
    rows: items,
    columns: [
      // In your columns array, update the checkbox column:
      {
        headerName: 'checkbox',
        id: 'checkbox',
        width: 50,
        renderHeader: () => (
          <Checkbox
            checked={allSelected}
            indeterminate={someSelected && !allSelected}
            onChange={handleSelectAll}
            inputProps={{ 'aria-label': 'select all' }}
          />
        ),
        renderCell: (row: Item) => (
          <div style={getRowStyle(row)}>
            <Checkbox
              checked={row.selected === true}
              onChange={handleSelectItem(row.DailyTrackId)}
              disabled={
                row.DeductionStatus === 'Deducted' ||
                row.TAstatus === 'Approved' ||
                row.LeaveTrack?.[0]?.ApprovalStatus === 'Approved' ||
                row.TravelTrack?.[0]?.ApprovalStatus === 'Approved'
              }
              inputProps={{ 'aria-label': `select ${row.EmployeeID}` }}
            />
          </div>
        ),
      },
      {
        headerName: 'Staff No',
        id: 'EmployeeId',
        width: 100,
        getFilterValue: (row: any) => row.EmployeeId?.toString() ?? '',
        getSortValue: (row: any) => row.EmployeeId ?? '',
        getSearchValue: (row: any) => row.EmployeeId?.toString() ?? '',
        renderCell: (row: any) => (
          <div style={getRowStyle(row)}>{row.EmployeeId}</div>
        ),
      },
      {
        headerName: 'Staff Name',
        id: 'Name',
        width: 200,
        getFilterValue: (row: any) => row.Name ?? '',
        getSortValue: row => row.Name ?? '',
        getSearchValue: row => row.Name ?? '',
        renderCell: (row: Item) => (
          <div style={getRowStyle(row)}>{row.Name}</div>
        ),
      },
      {
        headerName: 'T&A Date',
        id: 'Date',
        width: 120,
        getSortValue: row => row.Date ?? '',
        getSearchValue: row => formatDate(row.Date) ?? '',
        getFilterValue: row => formatDate(row.Date) ?? '',
        renderCell: (row: Item) => (
          <div style={getRowStyle(row)}>{formatDate(row.Date)}</div>
        ),
      },
      {
        headerName: 'Day',
        id: 'Day',
        width: 100,
        getSearchValue: row => row.Day ?? '',
        getFilterValue: row => row.Day ?? '',
        getSortValue: row => row.Day ?? '',
        renderCell: (row: Item) => (
          <div style={getRowStyle(row)}>{row.Day}</div>
        ),
      },
      {
        headerName: 'Day Status',
        id: 'OStatus',
        width: 120,
        getSearchValue: (row: any) => row.OStatus ?? '',
        getFilterValue: (row: any) => row.OStatus ?? '',
        getSortValue: (row: any) => row.OStatus ?? '',
        renderCell: (row: any) => (
          <div style={getRowStyle(row)}>{row.OStatus}</div>
        ),
      },
      {
        headerName: 'Shift',
        id: 'Shift',
        width: 120,
        getSearchValue: (row: any) => row.Shift ?? '',
        getFilterValue: (row: any) => row.Shift ?? '',
        getSortValue: (row: any) => row.Shift ?? '',
        renderCell: (row: any) => (
          <div style={getRowStyle(row)}>{row.Shift}</div>
        ),
      },
      {
        headerName: 'Reason',
        id: 'IncompleteStatusReason',
        width: 160,
        getSearchValue: row => row.IncompleteStatusReason ?? '',
        getFilterValue: row => row.IncompleteStatusReason ?? '',
        getSortValue: row => row.IncompleteStatusReason ?? '',
        renderCell: (row: Item) => (
          <div style={getRowStyle(row)}>{row.IncompleteStatusReason}</div>
        ),
      },
      // new
      {
        headerName: 'T&A Status as at today',
        id: 'tastatus',
        width: 420,
        getSortValue: row => row.tastatus ?? '',
        getSearchValue: row => row.tastatus ?? '',
        getFilterValue: row => row.tastatus ?? '',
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
      // old
      // {
      //   headerName: 'T&A Status as at today',
      //   id: 'TAstatus',
      //   width: 200,
      //   getSortValue: row => row.TAstatus ?? '',
      //   getSearchValue: row => row.TAstatus ?? '',
      //   getFilterValue: row => row.TAstatus ?? '',
      //   renderCell: row => {
      //     const status = row.TAstatus as SubmissionStatusType;
      //     return (
      //       <div style={getRowStyle(row)}>
      //         {row.TAstatus ? (
      //           <StatusIndicator
      //             sx={{ textTransform: 'capitalize' }}
      //             type={mapStatusToIndicatorType(row.TAstatus)}
      //             label={capitalizedStatus(row.TAstatus)}
      //           />
      //         ) : (
      //           <></>
      //         )}
      //       </div>
      //     );
      //   },
      // },
      {
        headerName: 'Deduction Status',
        id: 'DeductionStatus',
        width: 160,
        getSortValue: row => row.DeductionStatus ?? '',
        getSearchValue: row => row.DeductionStatus ?? '',
        getFilterValue: row => row.DeductionStatus ?? '',
        renderCell: row => {
          const status = row.DeductionStatus as SubmissionStatusType;
          return (
            <div style={getRowStyle(row)}>
              <StatusIndicator
                sx={{ textTransform: 'capitalize' }}
                type={mapStatusToIndicatorType(row.DeductionStatus)}
                label={capitalizedStatus(row.DeductionStatus)}
              />
            </div>
          );
        },
      },
      {
        headerName: 'Deducted In',
        id: 'DeductedPayrollPeriod',
        width: 150,
        getSortValue: row => String(row.DeductionSalaryMonth) ?? '',
        getSearchValue: row => String(row.DeductionSalaryMonth) ?? '',
        getFilterValue: row => String(row.DeductionSalaryMonth) ?? '',
        renderCell: row => (
          <div style={getRowStyle(row)}>{String(row.DeductionSalaryMonth ?? "")}</div>
        ),
        // renderCell: row => {
        //   const matchingPayroll = findMatchingPayrollPeriod(
        //     row.DeductionSalaryMonth, 
        //     row.DeductionYear,
        //     PayrollOptions
        //   );
        //   return (
        //     <>
        //       <div style={getRowStyle(row)}>
        //         {row.DeductionSalaryMonth && row.DeductionYear 
        //           ? matchingPayroll ? `${matchingPayroll?.DateFrom} - ${matchingPayroll?.DateTo}` : ''
        //           : ""}
        //       </div>
        //     </>
        //   );
        // },
      },
      {
        headerName: 'Deduction Payroll',
        id: 'DeductedPayrollPeriod',
        width: 170,
        getSortValue: row => String(row.DeductedPayrollPeriod) ?? '',
        getSearchValue: row => String(row.DeductedPayrollPeriod) ?? '',
        getFilterValue: row => String(row.DeductedPayrollPeriod) ?? '',
        renderCell: row => (
          <div style={getRowStyle(row)}>{String(row.DeductedPayrollPeriod ?? "")}</div>
        ),
        // renderCell: row => {
        //   const matchingPayroll = findMatchingPayrollPeriod(
        //     row.DeductionSalaryMonth, 
        //     row.DeductionYear,
        //     PayrollOptions
        //   );
        //   return (
        //     <>
        //       <div style={getRowStyle(row)}>
        //         {row.DeductionSalaryMonth && row.DeductionYear 
        //           ? matchingPayroll ? `${matchingPayroll?.DateFrom} - ${matchingPayroll?.DateTo}` : ''
        //           : ""}
        //       </div>
        //     </>
        //   );
        // },
      },
      {
        headerName: 'Leave/Travel Reference No',
        id: 'referenceNo',
        width: 220,
        getSortValue: (row: any) => row.referenceNo ?? '',
        getSearchValue: (row: any) => row.referenceNo ?? '',
        getFilterValue: (row: any) => row.referenceNo ?? '',
        // getSortValue: row => row.EmployeeId.toString() ?? '',
        // getSortValue: (row: any) => {
        //   if (Array.isArray(row.LeaveTrack) && row.LeaveTrack.length > 0) {
        //     return row.LeaveTrack[0]?.ReferenceNo ?? '';
        //   }
        //   if (row.TravelId) {
        //     return row.TravelReferenceNo ?? '';
        //   }
        //   return '';
        // },
        // getSortValue: (row: any) => {
        //   return getAllReferenceNumbers(row).join(' ');
        // },
        // getSearchValue: (row: any) => {
        //   const referenceNumbers: string[] = [];

        //   // Add main ReferenceNo if it exists
        //   if (row.ReferenceNo) {
        //     referenceNumbers.push(row.ReferenceNo);
        //   }

        //   // Check for LeaveTrack records
        //   if (Array.isArray(row.LeaveTrack) && row.LeaveTrack.length > 0) {
        //     row.LeaveTrack.forEach((track: any) => {
        //       if (track.ReferenceNo) {
        //         referenceNumbers.push(track.ReferenceNo);
        //       }
        //     });
        //   }

        //   // Check for TravelTrack records
        //   if (Array.isArray(row.TravelTrack) && row.TravelTrack.length > 0) {
        //     row.TravelTrack.forEach((track: any) => {
        //       if (track.ReferenceNo) {
        //         referenceNumbers.push(track.ReferenceNo);
        //       }
        //     });
        //   }

        //   return referenceNumbers.join(' ');
        // },

        // getFilterValue: (row: any) => {
        //   const referenceNumbers: string[] = [];

        //   // Add main ReferenceNo if it exists
        //   if (row.ReferenceNumber??row.ReferenceNo) {
        //     referenceNumbers.push(row.ReferenceNumber??row.ReferenceNo);
        //   }

        //   // Check for LeaveTrack records
        //   if (Array.isArray(row.LeaveTrack) && row.LeaveTrack.length > 0) {
        //     row.LeaveTrack.forEach((track: any) => {
        //       if (track.ReferenceNo) {
        //         referenceNumbers.push(track.ReferenceNo);
        //       }
        //     });
        //   }

        //   // Check for TravelTrack records
        //   if (Array.isArray(row.TravelTrack) && row.TravelTrack.length > 0) {
        //     row.TravelTrack.forEach((track: any) => {
        //       if (track.ReferenceNo) {
        //         referenceNumbers.push(track.ReferenceNo);
        //       }
        //     });
        //   }

        //   // If no reference numbers found, show TravelReferenceNo as fallback
        //   if (referenceNumbers.length === 0 && row.TravelReferenceNo) {
        //     referenceNumbers.push(row.TravelReferenceNo);
        //   }

        //   return referenceNumbers.join(', ');
        // },
        renderCell: (row: any) => {
          const referenceNumbers: string[] = [];

          // Add main ReferenceNo if it exists
          if (row.ReferenceNo || row.ReferenceNumber) {
            referenceNumbers.push(row.ReferenceNo || row.ReferenceNumber);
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
          // if (referenceNumbers.length === 0 && row.TravelReferenceNo) {
          //   referenceNumbers.push(row.TravelReferenceNo);
          // }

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
                      if (row.ReferenceNo) {
                        handleViewSubmissions(row);
                      }
                      else if (row.LeaveTrack && row.LeaveTrack.length > 0) {
                        handleViewRequest('Leave', refNo);
                      }
                      else if (row.TravelTrack && row.TravelTrack.length > 0) {
                        handleViewRequest('Travel', refNo);
                      }
                      else {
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
        headerName: 'Division',
        id: 'Division',
        width: 220,
        getSortValue: (row: any) => row.Division ?? '',
        getSearchValue: (row: any) => row.Division ?? '',
        getFilterValue: (row: any) => row.Division ?? '',
        renderCell: (row: any) => (
          <div style={getRowStyle(row)}>{row.Division}</div>
        ),
      },
      {
        headerName: 'Cost Center',
        id: 'CostCenter',
        width: 200,
        getSortValue: row => row.CostCenter ?? '',
        getSearchValue: row => row.CostCenter ?? '',
        getFilterValue: row => row.CostCenter ?? '',
        renderCell: (row: Item) => (
          <div style={getRowStyle(row)}>{row.CostCenter}</div>
        ),
      },
      {
        headerName: 'Employee Type',
        id: 'EType',
        width: 180,
        getSortValue: (row: any) => row.EType ?? '',
        getSearchValue: (row: any) => row.EType ?? '',
        getFilterValue: (row: any) => row.EType ?? '',
        renderCell: (row: any) => (
          <div style={getRowStyle(row)}>{row.EType}</div>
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

  // const handleDateRangePicker = async (
  //   date: [Date | null, Date | null] | null
  // ) => {
  //   setDateRange(date);
  //   if (date && date[0] && date[1]) {
  //     setStartDate(date[0]); // Set the first date as startDate
  //     setEndDate(date[1]); // Set the second date as endDate
  //   } else {
  //     setStartDate(null); // Reset startDate if invalid
  //     setEndDate(null); // Reset endDate if invalid
  //   }
  // };
  const handleDateRangePicker = (date: [Date | null, Date | null] | null) => {
    if (date && date[0] instanceof Date && date[1] instanceof Date) {
      setDateRange(date as [Date, Date]);
      setStartDate(date[0]);
      setEndDate(date[1]);
      setFormState(prev => ({
        ...prev,
        Payroll: null
      }));
    } else {
      setDateRange(null);
      setStartDate(null);
      setEndDate(null);
    }
  };

  const handleAskConfirm = () => {
    const selectedItems = items.filter(item => item.selected === true);

    if (selectedItems.length === 0) {
      snackbar.open('Please select at least one item to confirm deduction.', {
        variant: 'error',
      });
      return;
    }
    setOpenConfirmDialog(true);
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
          <Grid item xs={12} sm={6} md={3} mt={1}>
            <Select
              label="Division"
              options={departmentOptions}
              value={formState.Department || 'All'}
              onChange={handleDepartmnetChange}
            />
          </Grid>
          <Grid item xs={12} sm={6} md={3} mt={1}>
            <Select
              label="Cost Centre"
              options={CostCenterOptions}
              value={formState.CostCenter?.CostCentreCode || 'All'}
              onChange={handleCostCenterChange}
            />
          </Grid>
          {/* Employee lookup */}
          <Grid item xs={12} sm={6} md={3}>
            <Box>
              <Box sx={{ display: 'flex', alignItems: 'center', mt: 1 }}>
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
            </Box>
          </Grid>
          <Grid item xs={12} sm={6} md={3} mt={1}>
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

          <Grid item xs={12} sm={6} md={3} mt={1}>
            <Select
              label="Deduction Status"
              options={statusOptions}
              value={formState.Status || 'All'}
              onChange={handleStatusChange}
            />
          </Grid>

          <Grid item xs={12} sm={6} md={3} mt={1}>
            <Select
              label="Day Status"
              options={DayStatusOptions}
              value={formState.DayStatus || null}
              onChange={handleDayStatusOptionChange}
            />
          </Grid>
          {/* <Grid item xs={12} sm={6} md={3}>
            <DateRangePicker
              label="Select Start Date - End Date"
              value={dateRange}
              onChange={handleDateRangePicker}
              disableConfirm={true}
            />
          </Grid> */}
          <Grid item xs={12} sm={6} md={3}>
            <Box sx={{ display: 'flex', alignItems: 'center', width: '100%' }}>
              <DateRangePicker
                label="Select T&A Start Date - End Date"
                value={dateRange}
                onChange={handleDateRangePicker}
                disableConfirm={true}
              />
              {dateRange && dateRange[0] && dateRange[1] && (
                <IconButton
                  aria-label="Clear Date Range"
                  size="small"
                  onClick={() => {
                    setDateRange(null);
                    setStartDate(null);
                    setEndDate(null);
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
          <Grid item xs={12} sm={6} md={3} mt={1}>
            <Box sx={{ display: 'flex', alignItems: 'center', width: '100%' }}>
              <Select
                label="Payroll Period"
                options={PayrollOptions}
                value={
                  formState.Payroll
                    ? `${formState.Payroll.DateFrom}-${formState.Payroll.DateTo}`
                    : null
                }
                onChange={value => {
                  handlePayrollChange(value);
                  // If payroll is picked, clear date range

                  // changed by TSK
                  if (value) {
                    setDateRange(null);
                    setStartDate(null);
                    setEndDate(null);
                  }
                }}
                fullWidth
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
        </Grid>
        <Grid container>
          {/* <Grid item xs={12} sm={3}>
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
          <Grid item xs={12} sm={12} md={12} sx={{ mt: 1, textAlign: 'end' }}>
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
              Search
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
              mb: 2,
            }}
          >
            <Typography sx={{ fontWeight: 700, color: '#0083C2' }}>
              Deduction List
            </Typography>
            <Box sx={{ display: 'flex', alignItems: 'center' }}>
              <Button
                variant="contained"
                onClick={handleAskConfirm}
                disabled={isConfirmingDeduction}
                sx={{
                  bgcolor: '#0288d1',
                  borderRadius: 5,
                  px: 3,
                  '&:hover': { bgcolor: '#0277bd' },
                  cursor: 'pointer',
                  mr: 1,
                }}
              >
                {isConfirmingDeduction ? 'Confirming...' : 'Confirm Deduction'}
              </Button>
              <ClientIconButton
                label="Download"
                icon={<DownloadIcon />}
                onClick={() => exportData('excel', 'Deduction List')}
              />

              <Searchbar value={keyword} onChange={handleSearchChange} />
            </Box>
          </Box>
        </Grid>
      </Grid>
      <TableComponent
        {...tableProps}
        loading={loading}
        // rowCount={totalCount}
        // condition={condition}
        // rows={items}
        // onConditionChange={handleConditionChange}
        minHeight={TABLE_MIN_HEIGHT}
        rowMinHeight={ROW_HEIGHT}
        stickyColumns={[
          'checkbox',
          'Staff No',
          'Staff Name',
          'T&A Date',
          'Day',
          'Day Status',
        ]}
        isFetchingChunks={isFetchingChunks}
        fetchingProgress={fetchingProgress}
      />

      {/* Confirmation Dialog */}
      <Dialog
        open={openConfirmDialog}
        onClose={() => setOpenConfirmDialog(false)}
      >
        <DialogTitle>Confirm Deduction</DialogTitle>
        <DialogContent>
          <Box>
            {isSubmitting && (
              <Box
                sx={{
                  position: 'absolute',
                  top: 0,
                  left: 0,
                  right: 0,
                  bottom: 0,
                  width: '100%',
                  height: '100%',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  backgroundColor: 'rgba(255, 255, 255, 0.8)',
                  zIndex: 1,
                }}
              >
                <CircularProgress />
              </Box>
            )}
            <DialogContentText>
              Are you sure you want to Deduct for selected requests?
            </DialogContentText>
          </Box>
        </DialogContent>
        <DialogActions>
          <Button
            onClick={() => setOpenConfirmDialog(false)}
            color="error"
            variant="outlined"
          >
            Cancel
          </Button>
          <Button onClick={handleConfirm} color="success" variant="contained">
            Confirm
          </Button>
        </DialogActions>
      </Dialog>
    </Box>
  );
}
