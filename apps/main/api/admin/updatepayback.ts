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
  status: string;
  message: Item | PromiseLike<Item>;
  id: string;
  UpdatePaybackId: number;
  DailyTrackId: number;
  ReferenceNo: string;
  EmployeeID: any;
  Name: string;
  CostCenter: string;
  Date: any;
  Day: string;
  Reason: string;
  TAStatus: string;
  PaybackStatus: string;
  PaybackSalaryMonth: string;
  Status: number;
  CreatedDate: string;
  ModifiedDate: any;
  ModifiedBy: any;
  CreatedOn: any;
  PaybackDate: any;
  PaybackPayrollPeriod?: PaybackPayrollPeriod;
  IncompleteStatusReason?:string;
}

export interface CreateEditDimensions {
  EmployeeIds: string;
}

export interface UpdateStatusParams {
  Status: number;
}

// Add EmployeeID to your FilterParams interface
export interface FilterParams {
  CostCenter?: string;
  Department?: string;
  IsExcludeMSO?: number;
  TAStatus?: string;
  PaybackStatus?: string;
  OStatus?: string; // This is DayStatus
  EmployeeIds?: string; // Add this new filter for comma-separated employee IDs
  StartDate?: string; // Optional start date for filtering
  EndDate?: string; // Optional end date for filtering
  PayrollStartDate?: string;
  PayrollEndDate?: string;
  EmployeeType?: any;
  PayRollUpdateId?: number;
}

// Update your getAllItems function
export const getAllItems = async (
  page?: number,
  pageSize?: number,
  keyword?: string,
  filters?: FilterParams,
  sortBy?: string,
  orderBy?: string
): Promise<{ data: Item[]; totalCount: number }> => {
  console.log('filters',filters);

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
    if (filters.TAStatus && filters.TAStatus !== 'All')
      params.PaybackStatus = filters.TAStatus;
    if (filters.OStatus) params.OStatus = filters.OStatus;
    if (filters.EmployeeIds) params.employeeIds = filters.EmployeeIds; // Add this line
    if (filters.StartDate) params.StartDate = filters.StartDate; // Optional start date
    if (filters.EndDate) params.EndDate = filters.EndDate; // Optional end date
    //  payrollPeriodId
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
    `${process.env.NEXT_PUBLIC_API_URL}/admin/updatepayback`,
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
  OldCode?:string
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
    `${process.env.NEXT_PUBLIC_API_URL}/admin/incomplete-status?Status=1`,
    {
      withCredentials: true,
    }
  );
  return response.data.data;
};
