import axios from 'axios';
import { constants as c } from '@mmhe/core';

type AppId = c.AppId;

export interface Item {
  selected?: boolean
  status: string;
  message: Item | PromiseLike<Item>;
  id: string;
  UpdatePaybackId: number;
  ReferenceNo: string;
  EmployeeId: any;
  Name: string;
  CostCenter: string;
  Date: any;
  Day: string;
  Reason: string;
  IncompleteStatusReason?:string;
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
  RecordType: string;
  IncompleteStatusInfo?: {
                IncompleteStatusId: number,
                IncompleteStatus: string,
                Reason: string,
                Justification: string,
                IsAttachment: number,
                IsSalaryDeduction: any,
                Status: number,
                CreatedBy: number,
                CreatedDate: string,
                ModifiedDate: string,
                ModifiedBy: number
            },
}

export interface CreateEditDimensions {
  EmployeeIds: string;

}

export interface UpdateStatusParams {
  Status: number;
}

// Updated FilterParams interface
export interface FilterParams {
  CostCenter?: string;
  Department?: string;
  Division?: string;
  IsExclueMSO?: number;
  TAStatus?: string;
  OStatus?: string;
  EmployeeId?: string;
  EmployeeIds?: string;
  ReportType?: string;
  startDate?: string;
  endDate?: string;
  FromDate?: string;
  ToDate?: string;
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
    // Department and Division both map to sapdName (Division takes precedence if both are set)
    if (filters.Division) {
      params.sapdName = filters.Division;
    } else if (filters.Department) {
      params.sapdName = filters.Department;
    }
    if (filters.IsExclueMSO !== undefined) params.isExcludeMSO = filters.IsExclueMSO;
    if (filters.TAStatus && filters.TAStatus !== 'All') params.TAStatus = filters.TAStatus;
    if (filters.OStatus) params.OStatus = filters.OStatus;
    if (filters.EmployeeIds) params.employeeIds = filters.EmployeeIds;
    if (filters.ReportType) params.reportType = filters.ReportType;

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
    `${process.env.NEXT_PUBLIC_API_URL}/users/report/deduction-payback`,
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

export interface DivisionDataResponse {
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
  data: DivisionData[];
}
export interface DivisionOption {
  value: string;
  label: string;
}
export interface DivisionData {
  SAPDName: string;
  SAPDCode?: string;
}

export const getDepartmentData = async (): Promise<DepartmentOption[]> => {
  const response = await axios.get<DepartmentDataResponse>(
    `${process.env.NEXT_PUBLIC_API_URL}/cost-centres`,
    {
      withCredentials: true,
    }
  );


  return response.data.data.map((item: any) => ({
    value: item.CostCentreCode,
    label: `${item.CostCentreCode} - ${item.Description}`,
    OldCode: item.OldCostCentreCode,
  }));
};

export const getDivisionsData = async (): Promise<DivisionOption[]> => {
  const response = await axios.get<DivisionDataResponse>(
    `${process.env.NEXT_PUBLIC_API_URL}/employees/division`,
    {
      withCredentials: true,
    }
  );


  return response.data.data
    .filter(item => item.SAPDName !== null && item.SAPDName !== '')
    .map((item: any) => ({
      value: item.SAPDName, // Use SAPDName as value since API only returns SAPDName
      label: item.SAPDName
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