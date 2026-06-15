import axios from 'axios';
import { constants as c } from '@mmhe/core';

type AppId = c.AppId;
const appId: AppId = 'eTR';

export interface ApproverInfo {
  ApproverInfoId: number;
  referenceNo: any;
  ReferenceNo: any;
  EmployeeId: number;
  EmployeeName: string;
  ApproverId: number;
  ApproverName: string;
  VerifierId: number;
  VerifierName: string;
  ReviewerId: number;
  ReviewerName: string;
  ApproverEmployeeId: any;
  ApproverEmployeeName: string;
  Comment: string;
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
  sortBy?: string,
  orderBy?: string
): Promise<{
  status: string;
  message: string;
  statusCode: number;
  data: ApproverInfo[];
  totalCount: number;
}> => {
  const response = await axios.get<{
    status: string;
    message: string;
    statusCode: number;
    data: ApproverInfo[];
    totalCount: number;
  }>(`${process.env.NEXT_PUBLIC_API_URL}/users/change-approver-request`, {
    params: {
      page,
      pageSize,
      keyword,
      sortBy,
      orderBy,
      // approvalStatus,
    },
    withCredentials: true,
  });
  return {
    status: response.data.status,
    message:response.data.message,
    statusCode:response.data.statusCode,
    data: response.data.data,
    totalCount: response.data.totalCount,
  };
};

export const getApprovers = async (): Promise<ApproverResponse> => {
  const response = await axios.get<ApproverResponse>(
    `${process.env.NEXT_PUBLIC_API_URL}/users/approver`,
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
}> => {
  const response = await axios.get<{
    status: string;
    message: string;
    statusCode: number;
    data: ApproverInfo;
  }>(
    `${process.env.NEXT_PUBLIC_API_URL}/change-approver/referenceno?referenceNo=${referenceNo}&EmployeeId=${itemId}`,
    {
      withCredentials: true,
    }
  );
  return response.data;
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
  referenceNo: any,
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
    `${process.env.NEXT_PUBLIC_API_URL}/change-approver/update?EmployeeId=${itemId}&referenceNo=${referenceNo}`,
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
    `${process.env.NEXT_PUBLIC_API_URL}/users/change-approver-request`,
    itemData,
    {
      withCredentials: true,
    }
  );
  return response.data;
};

export const cancelItem = async (
  itemId: number,
): Promise<any> => {
  const response = await axios.put<any>(
    `${process.env.NEXT_PUBLIC_API_URL}/users/change-approver-request/cancel/${itemId}`,
    {
      withCredentials: true,
    }
  );
  return response.data;
};