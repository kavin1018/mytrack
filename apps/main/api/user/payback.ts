import axios from 'axios';
import { constants as c } from '@mmhe/core';

type AppId = c.AppId;

export interface Item {
  selected?: boolean
  status: string;
  message: Item | PromiseLike<Item>;
  id: string;
  UpdatePaybackId: number;
  ReferenceNo:string;
  
  EmployeeId:any;
  Name:string;
  CostCenter:string;
  Date:any;
  Day:string;
  DeductionStatus:string;
  TAStatus:string;
  DeductionMonth:string;
  PaybackMonth:string;

PaybackStatus:string;
PaybackSalaryMonth:string;
  Status: number;
  CreatedDate:string;
  ModifiedDate:any;
  ModifiedBy:any;
  CreatedOn:any;
}

export interface CreateEditDimensions {
    EmployeeIds: string; 
  
}

export interface UpdateStatusParams{
  Status:number;
}

// Add EmployeeId to your FilterParams interface
// Updated FilterParams interface
export interface FilterParams {
  CostCenter?: string;
  Department?: string;
  IsExclueMSO?: number;
  TAStatus?: string;
  OStatus?: string;
  ReportType?: string;      // New filter
  StartDate?: string;       // New filter (format: YYYY-MM-DD)
  EndDate?: string;         // New filter (format: YYYY-MM-DD)
}

// Updated getAllItems function
export const getAllItems = async (
  page: number,
  pageSize: number,
  EmployeeID:number,
  keyword?: string,
  filters?: FilterParams
): Promise<{ data: Item[]; totalCount: number }> => {
  const params: any = {
    page,
    pageSize,
    keyword,
    EmployeeID,
  };

  // Add filters to params if they exist
  if (filters) {
    if (filters.CostCenter) params.CostCenter = filters.CostCenter;
    if (filters.Department) params.Department = filters.Department;
    if (filters.IsExclueMSO !== undefined) params.IsExclueMSO = filters.IsExclueMSO;
    if (filters.TAStatus && filters.TAStatus !== 'All') params.TAStatus = filters.TAStatus;
    if (filters.OStatus) params.OStatus = filters.OStatus;
    if (filters.ReportType) params.ReportType = filters.ReportType;           // New filter
    if (filters.StartDate) params.StartDate = filters.StartDate;             // New filter
    if (filters.EndDate) params.EndDate = filters.EndDate;                   // New filter
  }

  const response = await axios.get<{ data: Item[]; totalCount: number }>(
    `${process.env.NEXT_PUBLIC_API_URL}/admin/report/deductionpayback`,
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
    label: `${item.Department}`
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
  CostCentreCode:string;
}

export const getCostCenterData = async (): Promise<DepartmentOption[]> => {
  const response = await axios.get<CostCenterDataResponse>(
    `${process.env.NEXT_PUBLIC_API_URL}/cost-centres/all`,
    {
      withCredentials: true,
    }
  );
  
  
  return response.data.data.map(item => ({
    value: item.CostCentreCode,
    label: `${item.Description} - ${item.CostCentreCode}`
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
    label: `${item.DateFrom} - ${item.DateTo} (${item.Name})`, // This will be displayed in the dropdown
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
      withCredentials:true,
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
      withCredentials:true,
    }
  );
  return response.data;
};

export const deleteItem = async (itemId: number) => {
  const response = await axios.delete(
    `${process.env.NEXT_PUBLIC_API_URL}/admin/excludestaff/${itemId}`,
    {
      withCredentials:true,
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
  value: string|number;
  label: string;
  IncompleteStatusId: number;
  IncompleteAttendanceType: string;
  }


export const getIncompleteAttendanceType = async (): Promise<TypeOption[]> => {
    const response = await axios.get<{ data: TypeOption[] }>(
      `${process.env.NEXT_PUBLIC_API_URL}/admin/incomplete-status?Status=1`,
      {
        withCredentials:true,
      }
    );
    return response.data.data;
  };