import axios from 'axios';
import { constants as c } from '@mmhe/core';

type AppId = c.AppId;

export interface Item {
  selected?: boolean;
  status: string;
  message: Item | PromiseLike<Item>;
  id: string;
  UpdatePaybackId: number;
  ReferenceNo: string;
  EmployeeId: any;
  Name: string;
  CostCenter: string;
  EmployeeStatus: string;
  EmployeeType: string;
  EmployeeGroup: string;
  TimeIn: string;
  TimeOut: string;
  TotalHour: string;
  Date: any;
  Day: string;
  Reason: string;
  UpdatedTimeIn: string;
  UpdatedTimeOut: string;
  Justification: string;
  MonthofDeduction: string;
  MonthofPayback: string;
  DeductionSalaryMonth?: string;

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
  TrackStatus?: string;
  EmployeeIds?: string;
  ReportType?: string;
  StartDate?: string;
  EndDate?: string;
  FromDate?: string;
  ToDate?: string;
  LeaveTravelType?: string;
  LeaveTravelStatus?: string;
  DayStatus?: string;
  LeaveTypeIds?: any;
  TravelTypeIds?: any;
  LeaveTypeStatus?: string;
  TravelTypeStatus?: string;
  SendMail?: number; // 1 to trigger email sending
}

// Updated getAllItems function with proper TypeScript handling
export const getAllItems = async (
  filters?: FilterParams,
  page?: number,
  pageSize?: number
): Promise<{ data: Item[]; totalCount: number }> => {
  const now = new Date();
  const startOfMonth = new Date(now.getFullYear(), now.getMonth(), 1);
  const endOfMonth = new Date(now.getFullYear(), now.getMonth() + 1, 0);

  const formatDate = (date: string | number | Date): string => {
    if (!date) return '';

    const d = new Date(date);
    const year = d.getFullYear();
    const month = (d.getMonth() + 1).toString().padStart(2, '0');
    const day = d.getDate().toString().padStart(2, '0');

    return `${year}-${month}-${day}`; // Format: YYYY-MM-DD
  };

  const params: any = {};

  // Add filters to params if they exist
  if (filters) {
    if (filters.CostCenter) params.costCentreCode = filters.CostCenter;
    if (filters.Department) params.Department = filters.Department;
    if (filters.Division) params.sapdName = filters.Division;
    if (filters.EmployeeStatus && filters.EmployeeStatus !== 'All') {
      if (filters.EmployeeStatus === 'Active') {
        params.sFTPActive = 1;
      } else {
        params.sFTPActive = 0;
      }
    }
    if (filters.EmployeeType) {
      if (Array.isArray(filters.EmployeeType)) {
        // Remove 'All' if present, then join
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
    if (filters.TrackStatus) params.TrackStatus = filters.TrackStatus;
    if (filters.EmployeeIds) params.employeeIds = filters.EmployeeIds;
    if (filters.ReportType) params.ReportType = filters.ReportType;
    // if (filters.LeaveTypeId) params.LeaveTypeId = filters.LeaveTypeId;
    // if (filters.TravelTypeId) params.TravelTypeId = filters.TravelTypeId;
    if (filters.TravelTypeIds) params.travelTypeIds = filters.TravelTypeIds;
    if (filters.LeaveTypeIds) params.leaveTypeIds = filters.LeaveTypeIds;
    if (filters.LeaveTypeStatus && filters.LeaveTypeStatus !== 'All') {
      params.leaveApprovalStatus = filters.LeaveTypeStatus;
    }
    if (filters.TravelTypeStatus && filters.TravelTypeStatus !== 'All') {
      params.travelApprovalStatus = filters.TravelTypeStatus;
    }
    if (filters.DayStatus) params.dayStatusId = filters.DayStatus;
    // Send mail flag
    if (typeof filters.SendMail === 'number') {
      params.SendMail = filters.SendMail;
    }

    // Override date parameters with explicit string type checking
    if (filters.StartDate && typeof filters.StartDate === 'string') {
      params.startDate = filters.StartDate;
    }
    if (filters.EndDate && typeof filters.EndDate === 'string') {
      params.endDate = filters.EndDate;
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
    `${process.env.NEXT_PUBLIC_API_URL}/admin/report/attendance`,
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
    `${process.env.NEXT_PUBLIC_ORIGIN}/myleave/api/users/leave-type`,
    {
      withCredentials: true,
    }
  );

  return response.data.data.map(item => ({
    value: item.LeaveTypeName,
    label: `${item.LeaveTypeName}`,
  }));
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
    oldCostCentreCode: item.OldCostCentreCode,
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

export const getMastersData = async (): Promise<any> => {
  const response = await axios.get<any>(
    `${process.env.NEXT_PUBLIC_API_URL}/masters`,
    {
      withCredentials: true,
    }
  );

  return response.data;
};

export const getViewSubmissions = async (
  referenceNo: string,
  submissionId?: any
): Promise<any> => {
  const response = await axios.get<any>(
    `${process.env.NEXT_PUBLIC_ORIGIN}/myleave/api/users/submissions/data?referenceNo=${referenceNo}&submissionId=${submissionId}`,
    {
      withCredentials: true,
    }
  );
  return response.data;
};

export const getDocument = async (itemId: string): Promise<any> => {
  const response = await axios.get<{ data: any }>(
    `${process.env.NEXT_PUBLIC_ORIGIN}/myleave/api/file-info/${itemId}`,
    {
      withCredentials: true,
    }
  );
  return response.data.data;
};

// Manual Trigger
export const getManualTriggerData = async (filters?: Pick<FilterParams, 'EmployeeIds' | 'StartDate' | 'EndDate'>,page?: number, pageSize?: number): Promise<any> => {

  const params: any = {};

  // Add filters to params if they exist
  if (filters) {
    if (filters.EmployeeIds) params.employeeIds = filters.EmployeeIds;
    
    // Override date parameters with explicit string type checking
    if (filters.StartDate && typeof filters.StartDate === 'string') {
      params.startDate = filters.StartDate;
    }
    if (filters.EndDate && typeof filters.EndDate === 'string') {
      params.endDate = filters.EndDate;
    }
  }

  if (page !== undefined) {
    params.page = page;
  }
  if (pageSize !== undefined) {
    params.pageSize = pageSize;
  }

  const response = await axios.post<{ data: Item[]; totalCount: number }>(
    `${process.env.NEXT_PUBLIC_API_URL}/admin/sync-daily-data`,
    params,
    {
      withCredentials: true,
    }
  );

   return {
    data: response.data.data,
    totalCount: response.data.totalCount,
  };
};
