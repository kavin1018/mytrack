import type { Initialize } from '@mmhe/core/src/types/common-web-api';
import apiRequestModule from '@modules/request';
import { constants as c } from '@mmhe/core';
import axios from 'axios';

type AppId = c.AppId;
const appId: AppId = 'eHRD'; //eHRD

export interface Item {
  nominee: string;
  ReferenceNo: any;
  employeeId: number;
  department: string;
  programName: string;
  programDate: string;
  isPlayEnabled: Boolean;
  Status: string;
  ApprovalStatus: string;
}

export interface SubData{
  EmployeeId: number;
  Comment: string;
  EmployeeName: string;
  CostAllocation: string;
  CostCenter:string;
  JobNo:string;
  StartDate: any;
  EndDate: any;
  TravelFrom: any;
  TravelFromCountry: any;
  TravelToCountry: any;
  TravelTo: any;
  TRStatus: any;
  CAStatus: any;
  SubmissionStatus: any;
  ApprovalStatusReason: string;
  VerifierEmployeeId: any;
  VerifierEmployeeId2: any;
  nomineeType: string;
  DeclarationType: string;
  ModifiedDate: string;
  referenceNumber: string;
  ReferenceNo: string;
  DeclarationTypeId: number;
  ApprovalStatus: any;
  Submissionstatus: any;
  evaluationStatus: any;
  CreatedBy: string;
  ModifiedBy: number;
  CreatedDate: any;
  

}
export interface SubmissionViewData {
  AttachmentFile: any;
  EmployeeName: string;
  SubmissionDetails: any;
  Email: string;
  Description: string;
  SubmissionStatus: any;
  ApproverEmployeeId: any;
  RequesterType: any;
  ApprovalStatus: any;
  EmployeeId: number;
  ReferenceNo: string;
  CreatedDate: string;
  ModifiedDate: string;
  evaluationStatus: any;
  typeOfRequest: string;
  chargeTo: string;
  requestorName: string;
  updatedOn: string;
  FileInfo: {
    AttachementPath: string;
  };

  WorkflowApproverDetail: {
    EmployeeId: any;
    EmployeeName: any;
    ApproverEmployeeId: any;
    ApproverName: string;
    ApproverName2: string;
    ApproverName3: string;
    ApprovalStatus: any;
    SubmissionStatus: any;
    ModifiedDate: string;
    SubmissionDate: string;
    ApprovalDate: string;
    DeclarationTypeId: number;
    ReferenceNo: string;
  };
}

export interface UserInfo {
  ApproverEmployeeId: string;
  workflowType:any;
  VerifierStatus: string;
  nominationStatus:
    | 'DRAFT'
    | 'SUBMITTED'
    | 'VERIFIED'
    | 'APPROVED'
    | 'REJECTED'
    | 'CANCELLED';
  nomineeRequestId: number;
  EmployeeId: number;
  Comment: string;
  EmployeeName: string;
  CostAllocation: string;
  CostCenter:string;
  JobNo:string;
  StartDate: any;
  EndDate: any;
  TravelFrom: any;
  TravelFromCountry: any;
  TravelToCountry: any;
  TravelTo: any;
  TRStatus: any;
  CAStatus: any;
  SubmissionStatus: any;
  ApprovalStatusReason: string;
  VerifierEmployeeId: any;
  VerifierEmployeeId2: any;
  nomineeType: string;
  DeclarationType: string;
  ModifiedDate: string;
  referenceNumber: string;
  ReferenceNo: string;
  DeclarationTypeId: number;
  ApprovalStatus: any;
  Submissionstatus: any;
  evaluationStatus: any;
  CreatedBy: string;
  ModifiedBy: number;
  CreatedDate: any;
  comment: string;
  programId: number;
  reason: string;

  DeclarationTypeDetails: {
    IsAutoApproved: number;
    DeclarationTypeId: number;
  };
}

export interface WorkflowData {
  viewRating: {
    Rating: number;
    EmployeeId: number;
    EmployeeName: string;
  };
  WorkflowData: {
    ReferenceNo: string;
    Requestor?: number;
    RequestorName?: string;
    Approver?: string;
    ApproverName?: string;
    Status: string;
    Date: string;
  }[];
  AutoApprovers?: {
    id: number;
    RequestType: string;
    Department: string;
    EmployeeId: number;
    Name: string;
    ApprovalOrder: number;
    IsActive: string;
    // ... other properties
  }[];
}

const createApi = apiRequestModule.createApi;

export const initialize = createApi<Initialize>({
  url: `${process.env.NEXT_PUBLIC_ROOT_API_URL}/auth/initialize`,
  method: 'GET',
  params: { app_id: appId },
});

export const getItem = async (
  itemId: any,
  page: number,
  pageSize: number,
  ApprovalStatus?: string,
  keyword?: string,
  sortBy: string = 'ReferenceNo', // Default sort field
  orderBy: string = 'desc', // Default sort direction
  year?: number // Add year parameter
): Promise<{
  data: UserInfo[];
  totalCount: number;
  statusCounts: Record<string, number>;
}> => {
  const response = await axios.get<{
    status: string;
    message: string;
    statusCode: number;
    data: UserInfo[];
    totalCount: number;
    statusCounts: Record<string, number>;
  }>(`${process.env.NEXT_PUBLIC_ORIGIN}/mytravel/api/user/submissions/list`, {
    params: {
      page,
      pageSize,
      ApprovalStatus,
      keyword,
      sortBy,
      orderBy,
      Year: year 
    },
    withCredentials: true,
  });
  return {
    data: response.data.data,
    totalCount: response.data.totalCount,
    statusCounts: response.data.statusCounts,
  };
};

export const getAllItemsForCsv = async (itemId: any): Promise<UserInfo> => {
  const response = await axios.get<{ data: UserInfo }>(
    `${process.env.NEXT_PUBLIC_ORIGIN}/mytravel/api/user/submissions/list?employeeId=${itemId}`,
    {
      withCredentials: true,
    }
  );
  return response.data.data;
};

// lastlogin
export const getLastLogin = async (
  page: number,
  pageSize: number,
  keyword?: string
): Promise<{ data: Item[]; totalCount: number }> => {
  const response = await axios.post<{ data: Item[]; totalCount: number }>(
    `${process.env.NEXT_PUBLIC_ORIGIN}/mytravel/api/users/lastlogin`,
    {
      page,
      pageSize,
      keyword,
    },
    {
      withCredentials: true,
    }
  );
  return {
    data: response.data.data,
    totalCount: response.data.totalCount,
  };
};

//
export const getSubmissionView = async (
  ReferenceNo: string
  // DeclarationTypeId:number
): Promise<any> => {
  const response = await axios.get<{
    status: string;
    message: string;
    statusCode: number;
    data: any;
  }>(
    `${process.env.NEXT_PUBLIC_ORIGIN}/mytravel/api/user/submissions/details?ReferenceNo=${ReferenceNo}`,
    {
      withCredentials: true,
    }
  );
  return response.data.data;
};

export const deleteItem = async (
  lbvfEvaluatorId: number,
  modifiedBy: number
) => {
  const response = await axios.put(
    `${process.env.NEXT_PUBLIC_ORIGIN}/mytravel/api/submission/update-status/${lbvfEvaluatorId}`,
    {
      ApprovalStatus: 'Cancelled',
      ModifiedBy: modifiedBy,
    },

    {
      withCredentials: true,
    }
  );
  return response.data;
};

export const approveItem = async (
  lbvfEvaluatorId: number,
  modifiedBy: number
) => {
  const response = await axios.put(
    `${process.env.NEXT_PUBLIC_ORIGIN}/mytravel/api/submission/update-status/${lbvfEvaluatorId}`,
    {
      ApprovalStatus: 'Cancelled',
      ModifiedBy: modifiedBy,
      withCredentials: true,
    },
    {
      withCredentials: true,
    }
  );
  return response.data;
};

export interface UserInfoStatus {
  Submitted: number;
  Approved: number;
  Cancelled: number;
  Verified: number;
  Draft: number;
  Rejected: number;
  All: number;
}

export const StatusCount = async (): Promise<UserInfoStatus> => {
  const response = await axios.get<{ data: UserInfoStatus }>(
    `${process.env.NEXT_PUBLIC_ORIGIN}/mytravel/api/user/submissions/status-count`,
    {
      withCredentials: true,
    }
  );
  return response.data.data;
};

export const draftItem = async (
  ReferenceNo: any,
  data: Partial<UserInfo>
): Promise<{
  status: string;
  message: string;
  statusCode: number;
  data: UserInfo[];
}> => {
  const response = await axios.post<{
    status: string;
    message: string;
    statusCode: number;
    data: UserInfo[];
  }>(
    `${process.env.NEXT_PUBLIC_ORIGIN}/mytravel/api/user/submissions/revert?ReferenceNo=${ReferenceNo}`,
    data,
    {
      withCredentials: true,
    }
  );
  return response.data;
};

export const updateItem = async (
  ReferenceNo: any,
  DeclarationTypeId: number,
  ApprovalStatus: string,
  ApprovalStatusReason: string,
  data: Partial<UserInfo>
): Promise<{
  status: string;
  message: string;
  statusCode: number;
  data: UserInfo[];
}> => {
  const response = await axios.post<{
    status: string;
    message: string;
    statusCode: number;
    data: UserInfo[];
  }>(
    `${process.env.NEXT_PUBLIC_ORIGIN}/mytravel/api/user/submissions/update?ReferenceNo=${ReferenceNo}&DeclarationTypeId=${DeclarationTypeId}&ApprovalStatus=${ApprovalStatus}&ApprovalStatusReason=${ApprovalStatusReason}`,
    data,
    {
      withCredentials: true,
    }
  );
  return response.data;
};

// cancel delete
export const cancelDeleteItem = async (
  ReferenceNo: any,
  DeclarationTypeId: number,
  data: Partial<UserInfo>
): Promise<{
  status: string;
  message: string;
  statusCode: number;
  data: UserInfo[];
}> => {
  const response = await axios.post<{
    status: string;
    message: string;
    statusCode: number;
    data: UserInfo[];
  }>(
    `${process.env.NEXT_PUBLIC_ORIGIN}/mytravel/api/user/submissions/delete?ReferenceNo=${ReferenceNo}`,
    data,
    {
      withCredentials: true,
    }
  );
  return response.data;
};

//

// Create Api
export const postSubmissionList = async (itemData: any) => {
  const response = await axios.post(
    `${process.env.NEXT_PUBLIC_ORIGIN}/mytravel/api/lbvf-evaluator/submited`,
    itemData,
    {
      withCredentials: true,
    }
  );
  return response.data;
};

export const workflowItem = async (
  ReferenceNo: string | number
): Promise<WorkflowData> => {
  const response = await axios.get<{ data: WorkflowData }>(
    `${process.env.NEXT_PUBLIC_ORIGIN}/mytravel/api/user/submissions/workflow?ReferenceNo=${ReferenceNo}`,
    {
      withCredentials: true,
    }
  );
  return response.data.data;
};

export interface CobeResponse {
  status: string;
  message: string;
  statusCode: number;
  data: {
    PdpaId: number;
    DeclarationTypeId: number;
    EmployeeType: string;
    ContentVersionId: number;
    StartDate: string;
    EndDate: string;
    Content: string;
    Broadcasted: null | boolean;
    CurrentStatus: string;
    Status: number;
    CreatedBy: number;
    CreatedDate: string;
    ModifiedDate: string;
    SubmissionLetterDetail: SubmissionLetterDetail[];
    WorkflowApprover: WorkflowApprover;
    ReferenceNo: string;
  };
}

export interface WorkflowApprover {
  WorkflowApproverId: number;
  ReferenceNo: string;
  EmployeeId: number;
  RequesterType: number;
  DeclarationTypeId: number;
  ChangeInputRequest: string | null;
  SubmissionStatus: string;
  SubmissionDate: string;
  ApproverEmployeeId: number;
  ApprovalStatus: string;
  ApprovalStatusReason: string;
  ApprovalDate: string;
  Status: number;
  CreatedBy: number;
  ModifiedBy: number;
  CreatedDate: string;
  ModifiedDate: string;
}

export interface SubmissionLetterDetail {
  SubmissionLetterDetailId: number;
  ReferenceNo: string;
  EmployeeId: number;
  IsSelf: number;
  IsFamily: number;
  SelfDeclarationQuestionId: number;
  FamilyDeclarationQuestionId: number;
  Relationship: string | null;
  SelfCompany: string | null;
  FamilyCompany: string | null;
  NatureBusiness: string | null;
  Position: string | null;
  DateAppointment: string | null;
  Information: string | null;
  Status: number;
  CreatedBy: number;
  ModifiedBy: number;
  CreatedDate: string;
  ModifiedDate: string;
}

export const getLetterOfDeclaration = async (): Promise<CobeResponse> => {
  const response = await axios.get<CobeResponse>(
    `${process.env.NEXT_PUBLIC_ORIGIN}/mytravel/api/user/lod`,
    {
      withCredentials: true,
    }
  );
  return response.data;
};
