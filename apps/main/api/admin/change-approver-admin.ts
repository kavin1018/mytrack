import axios from 'axios';
import { constants as c } from '@mmhe/core';

type AppId = c.AppId;
const appId: AppId = 'eTR';

export interface ApproverInfo {
  ChangeApproverRequestId: number | any;
  ApproverInfoId: number;
  referenceNo: any;
  ReferenceNo: any;
  CostCentre:any;
  Requestor: string;
  ApprovalStatus: string;
  EmployeeId: number;
  ApproverCount: number;
  EmployeeName: string;
  ApproverId: number;
  ApproverName: string;
  ApproverEmployeeIds: string;
  RequestedApprovers: any;
  CurrentApprovers: any;
  ApprovalStatusReason: string;
  VerifierId: number;
  VerifierName: string;
  ReviewerId: number;
  ReviewerName: string;
  ApproverEmployeeId: any;
  ApproverEmployeeName: string;
  Comment: string;
ModifiedDateFormat:string;
  Status: string;
  RequestStatus: string;
  CurrentApproverId: number;
  CurrentVerifierId: number;
  CurrentReviewerId: number;
  CurrentVerifierName: string;
  CurrentApproverName: string;
  CurrentReviewerName: string;
  approvers: any;
  role: any;
  name: any;
  Approver1: string;
  Approver2: string;
  Approver3: string;
  ModifiedBy: string;
}

export interface AddStaff {
  disabled: any;
  actions: any;
  id: any;
  selected: boolean;
  EmployeeId: any;
  EmployeeNo: number;
  Name: string;
  NTAccount: string;
  Email: string;
  DesignationCode: string;
  DepartmentCode: string;
  CostCentreCode: string;
  eType: string;
  eMStatus: string;
  Status: string;
  Designation: string;
  Department: string;
  Division: string;
  Grade: string;
}

export interface GetApproversItem {
  name: string;
  email: string;
  NTAccount: string;
  employeeId: string;
  guid: string;
  role: string;
}

interface ApproverResponse {
  status: string;
  message: string;
  statusCode: number;
  data: GetApproversItem[];
}
export interface CreateEditStaff {
  ApproverEmployeeIds: any;
}

export interface ApproverItems {
  EmployeeId: number;
  ApproverEmployeeIds: any;
  ApprovalStatus: string;
}

export interface MastersData {
  costCentres: Array<{ CostCentreId: number; Description: string }>;
}

// Updated getEmployees function with pagination support
export const getEmployees = async (
  page: number,
  pageSize: number,
  costCentreCode?: string,
  keyword?: string
): Promise<{ data: AddStaff[]; totalCount: number }> => {
  const response = await axios.get<{ data: AddStaff[]; totalCount: number }>(
    `${process.env.NEXT_PUBLIC_API_URL}/employees`,
    {
      params: {
        page,
        pageSize,
        costCentreCode,
        keyword,
      },
      withCredentials: true,
    }
  );
  return {
    data: response.data.data,
    totalCount: response.data.totalCount,
  };
};

export interface Item {
  status: string;
  message: Item | PromiseLike<Item>;
  id: string;
  ChildrenRelationShipId: number;
  EmployeeId: any;
  Name: string;
  CostCentreCode: string;
  Division: string;
  Designation: string;
  Grade: string;
  Status: number;
  CreatedBy: string;
  CreatedDate: any;
}

export const getAllItems = async (
  page: number,
  pageSize: number,
  keyword?: string
): Promise<{ data: Item[]; totalCount: number }> => {
  const response = await axios.get<{ data: Item[]; totalCount: number }>(
    `${process.env.NEXT_PUBLIC_API_URL}/employees`,
    {
      params: {
        page,
        pageSize,
        keyword,
      },
      withCredentials: true,
    }
  );
  return {
    data: response.data.data,
    totalCount: response.data.totalCount,
  };
};

export const getAllEmptyApprovers = async (
  page: number,
  pageSize: number,
  keyword?: string,
  employeeId?: any
): Promise<{ data: any; totalCount: number }> => {
  const params: any = {
    page,
    pageSize,
    keyword,
  };

  // Only add employeeId to params if it is defined
  if (employeeId) {
    params.employeeId = employeeId;
  }

  const response = await axios.get<{ data: any; totalCount: number }>(
    `${process.env.NEXT_PUBLIC_API_URL}/admin/approver/empty`,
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

// Get Item by EmployeeID
export const getItemByEmpId = async (
  itemId: string
): Promise<{
  status: string;
  message: string;
  statusCode: number;
  data: ApproverInfo[];
}> => {
  const response = await axios.get<{
    status: string;
    message: string;
    statusCode: number;
    data: ApproverInfo[];
  }>(
    `${process.env.NEXT_PUBLIC_API_URL}/change-approver/current?EmployeeId=${itemId}`,
    {
      withCredentials: true,
    }
  );
  return response.data;
};

export const getApproversByEmpId = async (
  itemId: string
): Promise<{
  status: string;
  message: string;
  statusCode: number;
  data: ApproverInfo[];
}> => {
  const response = await axios.get<{
    status: string;
    message: string;
    statusCode: number;
    data: ApproverInfo[];
  }>(`${process.env.NEXT_PUBLIC_API_URL}/admin/approver?employeeId=${itemId}`, {
    withCredentials: true,
  });
  return response.data;
};

export const getItem = async (
  itemId: string,
  referenceNo: any
): Promise<{
  status: string;
  message: string;
  statusCode: number;
  data: ApproverInfo[];
}> => {
  const response = await axios.get<{
    status: string;
    message: string;
    statusCode: number;
    data: ApproverInfo[];
  }>(
    `${process.env.NEXT_PUBLIC_API_URL}/change-approver/referenceno?referenceNo=${referenceNo}&EmployeeId=${itemId}`,
    {
      withCredentials: true,
    }
  );
  return response.data;
};

// Change Approver Admin API
export const getApproverItem = async (
  page?: number,
  pageSize?: number,
  keyword?: string,
  sortBy?:string,
  orderBy?:string,
  // approvalStatus: string = 'Submitted'
): Promise<{
  data: ApproverInfo[];
  totalCount: number;
}> => {
  const response = await axios.get<{
    data: ApproverInfo[];
    totalCount: number;
  }>(`${process.env.NEXT_PUBLIC_API_URL}/admin/change-approver-request`, {
    params: {
      page,
      pageSize,
      keyword,
      sortBy,
      orderBy
      // approvalStatus,
    },
    withCredentials: true,
  });
  return {
    data: response.data.data,
    totalCount: response.data.totalCount,
  };
};

export const getApprovers = async (): Promise<ApproverResponse> => {
  const response = await axios.get<ApproverResponse>(
    `${process.env.NEXT_PUBLIC_API_URL}/user/approver`,
    {
      withCredentials: true,
    }
  );
  return response.data;
};
export const getApproverItemExcel = async (): Promise<any> => {
  const response = await axios.get<any>(
    `${process.env.NEXT_PUBLIC_API_URL}/admin/change-approver-request/all`,
    {
      withCredentials: true,
    }
  );
  return response.data;
};

export const getItemById = async (
  itemId: string,
  referenceNo: any
): Promise<{
  status: string;
  message: string;
  statusCode: number;
  data: ApproverInfo;
  totalCount:number;
}> => {
  const response = await axios.get<{
    status: string;
    message: string;
    statusCode: number;
    data: ApproverInfo;
    totalCount:number
  }>(
    `${process.env.NEXT_PUBLIC_API_URL}/admin/change-approver-request/referenceNo?ReferenceNo=${referenceNo}&EmployeeId=${itemId}`,
    {
      withCredentials: true,
    }
  );
  return {
    status: response.data.status,
    message:response.data.message,
    statusCode:response.data.statusCode,
    data: response.data.data,
    totalCount: response.data.totalCount
  }
};

// Request Api
export const updateRequestItem = async (
  itemId: string,
  referenceNo: any,
  data: Partial<ApproverInfo>
): Promise<{
  status: string;
  message: string;
  statusCode: number;
  data: ApproverInfo[];
}> => {
  const response = await axios.post<{
    status: string;
    message: string;
    statusCode: number;
    data: ApproverInfo[];
  }>(`${process.env.NEXT_PUBLIC_API_URL}/change-approver/add`, data, {
    withCredentials: true,
  });
  return response.data;
};

// Update Api
export const updateItem = async (
  itemId: string,
  data: Partial<ApproverInfo>
): Promise<{
  status: string;
  message: string;
  statusCode: number;
  data: ApproverInfo[];
}> => {
  const response = await axios.put<{
    status: string;
    message: string;
    statusCode: number;
    data: ApproverInfo[];
  }>(
    `${process.env.NEXT_PUBLIC_API_URL}/admin/change-approver-request/${itemId}`,
    data,
    {
      withCredentials: true,
    }
  );
  return response.data;
};

export const createItem = async (
  itemData: CreateEditStaff
): Promise<CreateEditStaff> => {
  const response = await axios.post<CreateEditStaff>(
    `${process.env.NEXT_PUBLIC_API_URL}/user/change-approver-request`,
    itemData,
    {
      withCredentials: true,
    }
  );
  return response.data;
};

export const approveItem = async (
  itemData: ApproverItems
): Promise<ApproverItems> => {
  const response = await axios.post<ApproverItems>(
    `${process.env.NEXT_PUBLIC_API_URL}/admin/change-approver-request`,
    itemData,
    {
      withCredentials: true,
    }
  );
  return response.data;
};

export interface BulkApprovalItem {
  ChangeApproverRequestId: string;
  ApprovalStatus: string;
}

export const bulkUpdateStatus = async (
  itemData: BulkApprovalItem
): Promise<BulkApprovalItem> => {
  const response = await axios.post<BulkApprovalItem>(
    `${process.env.NEXT_PUBLIC_API_URL}/admin/change-approver-request/bulk`,
    itemData,
    {
      withCredentials: true,
    }
  );
  return response.data;
};