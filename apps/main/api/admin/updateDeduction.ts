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

export interface TravelTrack {
  TravelTrackId: number;
  DailyTrackId: number;
  TravelId: number;
  ApprovalStatus: string;
  Status: number;
  CreatedBy: number;
  ModifiedBy: number;
  CreatedDate: string;
  ModifiedDate: string;
  ReferenceNo: string;
  TravelTypeId: number;
  TravelTypeName: string;
  TravelStartDate: string;
  TravelEndDate: string;
  Date: string;
  EmployeeId: number;
  SubmissionId: number;
}

// 2. Define the interface for a single LeaveTrack item
export interface LeaveTrack {
  LeaveTrackId: number;
  DailyTrackId: number;
  LeaveId: number;
  ApprovalStatus: string;
  Status: number;
  CreatedBy: number;
  ModifiedBy: number;
  CreatedDate: string;
  ModifiedDate: string;
  ReferenceNo: string;
  LeaveTypeId: number;
  LeaveTypeName: string;
  Date: string;
  EmployeeId: number;
  SubmissionId: number;
  StartCategory: number;
  EndCategory: number;
}

export interface Item {
  selected?: boolean;
  status: string;
  message: Item | PromiseLike<Item>;
  id: string;
  UpdateDeductionId: number;
  DailyTrackId: number;
  ReferenceNo: string;
  EmployeeID:any;
  EmployeeIds: any;
  Name: string;
  CostCenter: string;
  Date: any;
  Day: string;
  Reason: string;
  TAstatus: string;
  DeductionStatus: string;
  DeductionSalaryMonth: string;
  DeductionYear: string;
  Status: number;
  CreatedDate: string;
  ModifiedDate: any;
  ModifiedBy: any;
  CreatedOn: any;
  DeductedPayrollPeriod?: PaybackPayrollPeriod;
  PaybackPayrollPeriod?: PaybackPayrollPeriod;
  IncompleteStatusReason?:string;
  TravelTrack?: TravelTrack[];
  LeaveTrack?: LeaveTrack[];
  tastatus?:any;
}

export interface CreateEditDimensions {
  EmployeeIds: string;
}

export interface UpdateStatusParams {
  Status: number;
}

// Add EmployeeIds to your FilterParams interface
export interface FilterParams {
  CostCenter?: string;
  Department?: string;
  IsExcludeMSO?: number;
  TAstatus?: string;
  DayStatus?: string;
  EmployeeIds?: string;
  EmployeeType?:any;
  StartDate?: string;
  EndDate?: string;
  PayrollStartDate?: string;
  PayrollEndDate?: string;
  PayRollUpdateId?: number;
}

// Update your getAllItems function
export const getAllItems = async (
  page: number,
  pageSize: number,
  keyword?: string,
  sortBy?: string,
  orderBy?: string,
  filters?: FilterParams
): Promise<{ data: Item[]; totalCount: number }> => {
  console.log("filters",filters)
  const params: any = {
    page,
    pageSize,
    keyword,
    sortBy,
    orderBy,
  };

  // Add filters to params if they exist
  if (filters) {
    if (filters.CostCenter) params.costCentreCode = filters.CostCenter;
    if (filters.Department) params.sapdName = filters.Department;
    if (filters.IsExcludeMSO !== undefined)
      params.IsExcludePOR = filters.IsExcludeMSO;
    if (filters.TAstatus && filters.TAstatus !== 'All')
      params.DeductionStatus = filters.TAstatus;
    if (filters.DayStatus) params.dayStatusId = filters.DayStatus;
    if (filters.EmployeeIds) params.employeeIds = filters.EmployeeIds;
    if (filters.StartDate) params.StartDate = filters.StartDate;
    if (filters.EndDate) params.EndDate = filters.EndDate;
    if (filters.PayRollUpdateId)
      params.payrollPeriodId = filters.PayRollUpdateId;
    if (filters.PayrollStartDate)
      params.PayrollStartDate = filters.PayrollStartDate;
    if (filters.PayrollEndDate) params.PayrollEndDate = filters.PayrollEndDate;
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
  }

  const response = await axios.get<{ data: Item[]; totalCount: number }>(
    `${process.env.NEXT_PUBLIC_API_URL}/admin/updatededuction`,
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
    OldCode: item.OldCostCentreCode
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
    label: `${item.DateFrom} - ${item.DateTo} (${item.Name})`,
    PayRollUpdateId: item.PayRollUpdateId,
    DateFrom: item.DateFrom,
    DateTo: item.DateTo,
    Name: item.Name,
    ClosingDate: item.ClosingDate,
    PayrollStatus: item.PayrollStatus,
  }));
};
//

//  fetch department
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
  IncompleteAttendanceType?:string;
  IsSalaryDeduction?: number;
}

export const getDayStatusData = async (): Promise<any> => {
  const response = await axios.get<any>(
    `${process.env.NEXT_PUBLIC_API_URL}/admin/daystatus`,
    {
      withCredentials: true,
    }
  );

  return response.data.data
    .filter((item: any) => item.Status === 1 && item.IsSalaryDeduction === 1)
    .map((item: any) => ({
      value: item.DayStatusId,
      label: item.DayStatusType,
    }));
};
//

export interface ConfirmDeductionParams {
  Ids: string;
  DeductionDate: string;
  DeductionSalaryMonth: string;
}

export const confirmDeduction = async (
  data: ConfirmDeductionParams
): Promise<any> => {
  const response = await axios.post(
    `${process.env.NEXT_PUBLIC_API_URL}/admin/updatededuction`,
    data,
    {
      withCredentials: true,
    }
  );
  return response.data;
};

export const createItem = async (
  itemData: Omit<CreateEditDimensions, 'UpdateDeductionId'>
): Promise<CreateEditDimensions> => {
  const response = await axios.post<CreateEditDimensions>(
    `${process.env.NEXT_PUBLIC_API_URL}/admin/updatededuction`,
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
    `${process.env.NEXT_PUBLIC_API_URL}/admin/updatededuction/${itemId}`,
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
    `${process.env.NEXT_PUBLIC_API_URL}/admin/incomplete-status?Status=1`,
    {
      withCredentials: true,
    }
  );
  return response.data.data;
};
