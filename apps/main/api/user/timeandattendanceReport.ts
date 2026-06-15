import axios from 'axios';
import { constants as c } from '@mmhe/core';

type AppId = c.AppId;

export interface PaybackPayrollPeriod {
  PayRollUpdateId: number;
  DateFrom: string;        // ISO date string
  DateTo: string;          // ISO date string
  Name: string;
  ClosingDate: string;     // ISO date string
  PayrollStatus: string;
  Status: number;
  CreatedBy: number;
  ModifiedBy: number;
  CreatedDate: string;     // ISO date string
  ModifiedDate: string;     // ISO date string
}

export interface Item {
  selected?: boolean;
  id: string;
  UpdatePaybackId: number;
  ReferenceNo: string;
  EmployeeId: any;
  Name: string;
  CostCenter: string;
  EmployeeStatus: string;
  EmployeeType: any;
  EmployeeGroup: string;
  TimeIn: string;
  TrackTimeIn: any;
  TrackTimeOut: any;
  TrackedWorkingHours: any;
  TimeOut: string;
  TotalHour: string;
  Date: any;
  Group: any;
  Day: string;
  Reason: string;
  UpdatedTimeIn: string;
  UpdatedTimeOut: string;
  Justification: string;
  MonthofDeduction: string;
  MonthofPayback: string;
  DeductionSalaryMonth?:string;
  DeductedPayrollPeriod?: PaybackPayrollPeriod;
  PaybackPayrollPeriod?: PaybackPayrollPeriod;



  TAStatus: string;
  DeductionMonth: string;
  PaybackMonth: string;

  PaybackStatus: string;
  PaybackSalaryMonth: string;
  Status: number;
  CreatedDate: string;
  ModifiedDate: any;
  ModifiedBy: any;
  CreatedOn: any;
}

export interface CreateEditDimensions {
  EmployeeIds: string;
}

export interface UpdateStatusParams {
  Status: number;
}

// Updated FilterParams interface and getAllItems function
export interface FilterParams {
  CostCenter?: string;
  Department?: string;
  Division?: string;
  EmployeeStatus?: string;
  EmployeeType?: any;
  ExcludeOffDay?: number;
  TAStatus?: string;
  OStatus?: string;
  EmployeeId?: string;
  ReportType?: string;
  startDate?: string;
  endDate?: string;
  FromDate?: string;
  ToDate?: string;
  LeaveTravelType?: string;
  LeaveTravelStatus?: string;
  DayStatus?: string;
  LeaveTypeIds?: any;
  TravelTypeIds?: any;
  TravelTypeStatus?: string;
  LeaveTypeStatus?: string;
  EmployeeIds?: string;
}

// Updated getAllItems function with proper TypeScript handling
export const getAllItems = async (
  filters?: FilterParams,
  page?: number,
  pageSize?: number
): Promise<{ data: Item[]; totalCount: number }> => {
  const params: any = {};

  // Add filters to params if they exist
  if (filters) {
    if (filters.CostCenter) {
      // Extract only the code part (before " - ") if it contains a dash
      const costCenterRaw = `${filters.CostCenter}`;
      const dashIndex = costCenterRaw.indexOf(' - ');
      const costCenterCode =
        dashIndex >= 0
          ? costCenterRaw.substring(0, dashIndex).trim()
          : costCenterRaw;
      params.costCentreCode = costCenterCode;
    }
    if (filters.Department) params.sapdName = filters.Department;
    if (filters.Division) params.Division = filters.Division;
    if (filters.EmployeeStatus && filters.EmployeeStatus !== 'All') {
      if (filters.EmployeeStatus === 'Active') {
        params.sFTPActive = 1;
      } else {
        params.sFTPActive = 0;
      }
    }
    if (filters.EmployeeType) {
      if (Array.isArray(filters.EmployeeType)) {
        const filtered = filters.EmployeeType.filter(
          (v: string) => v !== 'All'
        );
        if (filtered.length > 0) {
          params.eTypes = filtered.join(',');
        }
      } else if (filters.EmployeeType !== 'All') {
        params.eTypes = filters.EmployeeType;
      }
    }
    if (filters.ExcludeOffDay !== undefined) {
      params.isExcludePOR = filters.ExcludeOffDay;
    }
    if (filters.TAStatus && filters.TAStatus !== 'All') {
      params.taStatus = filters.TAStatus;
    }
    if (filters.OStatus) params.OStatus = filters.OStatus;
    if (filters.EmployeeIds) params.employeeIds = filters.EmployeeIds;
    if (filters.ReportType) params.ReportType = filters.ReportType;
    if (filters.LeaveTypeIds) params.leaveTypeIds = filters.LeaveTypeIds;
    if (filters.LeaveTypeStatus && filters.LeaveTypeStatus !== 'All') {
      params.leaveApprovalStatus = filters.LeaveTypeStatus;
    }
    if (filters.TravelTypeIds) params.travelTypeIds = filters.TravelTypeIds;
    if (filters.TravelTypeStatus && filters.TravelTypeStatus !== 'All') {
      params.travelApprovalStatus = filters.TravelTypeStatus;
    }
    if (filters.DayStatus) params.dayStatusId = filters.DayStatus;

    // Override date parameters with explicit string type checking
    if (filters.startDate && typeof filters.startDate === 'string') {
      params.startDate = filters.startDate;
    }
    if (filters.endDate && typeof filters.endDate === 'string') {
      params.endDate = filters.endDate;
    }
    if (filters.FromDate && typeof filters.FromDate === 'string') {
      params.startDate = filters.FromDate;
    }
    if (filters.ToDate && typeof filters.ToDate === 'string') {
      params.endDate = filters.ToDate;
    }
  }

  // Add page and pageSize to params if provided
  if (page !== undefined) {
    params.page = page;
  }
  if (pageSize !== undefined) {
    params.pageSize = pageSize;
  }

  const response = await axios.get<{ data: Item[]; totalCount: number }>(
    `${process.env.NEXT_PUBLIC_API_URL}/users/report/attendance-user`,
    {
      params,
      withCredentials: true,
    }
  );

  return {
    data: response.data.data,
    totalCount: response.data.totalCount,
  };
};

//  fetch department
export interface DepartmentDataResponse {
  status: string;
  message: string;
  statusCode: number;
  totalCount: number;
  query: {
    page: number;
    pageSize: number;
    keyword: string | null;
    sortBy: string;
    orderBy: string;
  };
  data: DepartmentData[];
}
export interface DepartmentOption {
  value: string;
  label: string;
  OldCode?: any;
}
export interface DepartmentData {
  Department: string;
}

export const getDepartmentData = async (): Promise<DepartmentOption[]> => {
  const response = await axios.get<DepartmentDataResponse>(
    `${process.env.NEXT_PUBLIC_API_URL}/employees/department?Status=1`,
    {
      withCredentials: true,
    }
  );

  return response.data.data.map(item => ({
    value: item.Department,
    label: `${item.Department}`,
  }));
};
//

//  fetch department
export interface LeaveTypeDataResponse {
  status: string;
  message: string;
  statusCode: number;
  totalCount: number;
  query: {
    page: number;
    pageSize: number;
    keyword: string | null;
    sortBy: string;
    orderBy: string;
  };
  data: LeaveTypeData[];
}
export interface LeaveTypeOption {
  value: string;
  label: string;
}
export interface LeaveTypeData {
  LeaveTypeName: string;
}

export const getLeaveTypeData = async (): Promise<LeaveTypeOption[]> => {
  const response = await axios.get<LeaveTypeDataResponse>(
    `https://tst-apps.mmhe.com.my/myleave/api/users/leave-type`,
    {
      withCredentials: true,
    }
  );

  return response.data.data.map(item => ({
    value: item.LeaveTypeName,
    label: `${item.LeaveTypeName}`,
  }));
};

export const getMastersData = async (): Promise<any> => {
  const response = await axios.get<any>(
    `${process.env.NEXT_PUBLIC_API_URL}/masters`,
    {
      withCredentials: true,
    }
  );

  return response.data;
};
//

//  fetch daystatus
export interface DayStatusDataResponse {
  status: string;
  message: string;
  statusCode: number;
  totalCount: number;
  query: {
    page: number;
    pageSize: number;
    keyword: string | null;
    sortBy: string;
    orderBy: string;
  };
  data: DayStatusData[];
}
export interface DayStatusOption {
  value: string;
  label: string;
}
export interface DayStatusData {
  DayStatus: string;
  IncompleteAttendanceType: string;
}

export const getDayStatusData = async (): Promise<any> => {
  const response = await axios.get<any>(
    `${process.env.NEXT_PUBLIC_API_URL}/admin/daystatus`,
    {
      withCredentials: true,
    }
  );

  return response.data.data
    .filter((item: any) => item.Status === 1)
    .map((item: any) => ({
      value: item.DayStatusId,
      label: item.DayStatusType,
    }));
};

export const getReasonsData = async (): Promise<DayStatusOption[]> => {
  const response = await axios.get<any>(
    `${process.env.NEXT_PUBLIC_API_URL}/admin/incomplete-status`,
    {
      withCredentials: true,
    }
  );

  return response.data.data;

  // return response.data.data.map(item => ({
  //   value: item.DayStatus,
  //   label: `${item.DayStatus}`
  // }));
};
//

// fetch cost center
export interface CostCenterDataResponse {
  status: string;
  message: string;
  statusCode: number;
  totalCount: number;
  query: {
    page: number;
    pageSize: number;
    keyword: string | null;
    sortBy: string;
    orderBy: string;
  };
  data: CostCenterData[];
}
export interface CostCenterOption {
  value: string;
  label: string;
}
export interface CostCenterData {
  Description: string;
  CostCentreCode: string;
}

export const getCostCenterData = async (
  sapdName?: any
): Promise<DepartmentOption[]> => {
  const response = await axios.get<CostCenterDataResponse>(
    `${process.env.NEXT_PUBLIC_API_URL}/cost-centres`,
    {
      params: {
        sapdName,
      },
      withCredentials: true,
    }
  );

  return response.data.data.map((item: any) => ({
    value: item.CostCentreCode,
    label: `${item.CostCentreCode} - ${item.Description}`,
    OldCode: item.OldCostCentreCode,
  }));
};
//

// fetch payroll upadte period

// Updated API types for your api.ts file

export interface PayrollResponse {
  status: string;
  message: string;
  statusCode: number;
  totalCount: number;
  query: {
    page: number;
    pageSize: number;
    keyword: string | null;
    sortBy: string;
    orderBy: string;
  };
  data: PayrollData[];
}

export interface PayrollOption {
  value: string;
  label: string;
  PayRollUpdateId: number;
  DateFrom: string;
  DateTo: string;
  Name: string;
  ClosingDate: string;
  PayrollStatus: string;
}

export interface PayrollData {
  PayRollUpdateId: number;
  DateFrom: string;
  DateTo: string;
  Name: string;
  ClosingDate: string;
  PayrollStatus: string;
  Status: number;
  CreatedBy: string;
  ModifiedBy: string;
  CreatedDate: string;
  ModifiedDate: string;
}

export const getPayrollData = async (): Promise<PayrollOption[]> => {
  const response = await axios.get<PayrollResponse>(
    `${process.env.NEXT_PUBLIC_API_URL}/admin/payroll?page=1&pageSize=100&keyword=`,
    {
      withCredentials: true,
    }
  );

  return response.data.data.map(item => ({
    value: `${item.DateFrom}-${item.DateTo}`, // This will be used as the key
    label: `${item.DateFrom} - ${item.DateTo}`,
    PayRollUpdateId: item.PayRollUpdateId,
    DateFrom: item.DateFrom,
    DateTo: item.DateTo,
    Name: item.Name,
    ClosingDate: item.ClosingDate,
    PayrollStatus: item.PayrollStatus,
  }));
};
//

//

export interface ConfirmPaybackParams {
  Ids: string;
  PaybackDate: string;
  PaybackSalaryMonth: string;
}

export const confirmPayback = async (
  data: ConfirmPaybackParams
): Promise<any> => {
  const response = await axios.post(
    `${process.env.NEXT_PUBLIC_API_URL}/admin/updatepayback`,
    data,
    {
      withCredentials: true,
    }
  );
  return response.data;
};

export const createItem = async (
  itemData: Omit<CreateEditDimensions, 'UpdatePaybackId'>
): Promise<CreateEditDimensions> => {
  const response = await axios.post<CreateEditDimensions>(
    `${process.env.NEXT_PUBLIC_API_URL}/admin/updatepayback`,
    itemData,
    {
      withCredentials: true,
    }
  );
  return response.data;
};

export const updateItem = async (
  itemId: number,
  itemData: Partial<CreateEditDimensions>
): Promise<CreateEditDimensions> => {
  const response = await axios.put<CreateEditDimensions>(
    `${process.env.NEXT_PUBLIC_API_URL}/admin/updatepayback/${itemId}`,
    itemData,
    {
      withCredentials: true,
    }
  );
  return response.data;
};

export const deleteItem = async (itemId: number) => {
  const response = await axios.delete(
    `${process.env.NEXT_PUBLIC_API_URL}/admin/excludestaff/${itemId}`,
    {
      withCredentials: true,
    }
  );
  return response.data;
};

export const updateStatusItem = async (
  itemId: number,
  itemData: Partial<UpdateStatusParams>
): Promise<UpdateStatusParams> => {
  const response = await axios.post<UpdateStatusParams>(
    `${process.env.NEXT_PUBLIC_API_URL}/admin/excludestaff/${itemId}?Status=${itemData.Status}`,
    itemData,
    {
      withCredentials: true,
    }
  );
  return response.data;
};

export interface TypeOption {
  id: number;
  value: string | number;
  label: string;
  IncompleteStatusId: number;
  IncompleteAttendanceType: string;
}

export const getIncompleteAttendanceType = async (): Promise<TypeOption[]> => {
  const response = await axios.get<{ data: TypeOption[] }>(
    `${process.env.NEXT_PUBLIC_API_URL}/admin/incomplete-status?Status=1&page=1&pageSize=100`,
    {
      withCredentials: true,
    }
  );
  return response.data.data;
};
