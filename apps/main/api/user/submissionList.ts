import type {
  Initialize,
  RequestViewAs,
  CancelViewAs,
} from '@mmhe/core/src/types/common-web-api';
import apiRequestModule from '@modules/request';
import { constants as c } from '@mmhe/core';
import axios from 'axios';

type AppId = c.AppId;
const appId: AppId = 'eHRD'; //eHRD

export interface Item {
  nominee: string;
  ReferenceNo: any;
  employeeId: number;
  prgramId: number;
  Position: string;
  nomineeType: string;
  department: string;
  programName: string;
  programDate: string;
  isPlayEnabled: Boolean;
  Status: string;
  ApprovalStatus: string;
}

export interface SubmissionViewData {
  Spouse: any;
  Children: any;
  Education: any;
  Address: any;
  EmergencyContact: any;
  BankInfo: any;
  AdditionalInformation: any;
  AttachmentFile: any;
  EmployeeName: string;
  SubmissionLetterDetail: any;
  SubmissionDetails: any;
  DeclarationTypeId: any;
  SpouseData: any;
  EPPUSpouse: any;
  EPPUChildren: any;
  EPPUEducation: any;
  EPPUAddress: any;
  EPPUEmergencyContact: any;
  EPPUBankInfo: any;
  EPPUAdditionalInformation: any;
  ConfirmationLetterId: any;
  ConfirmationLetterFormatId: any;
  InstitutionName: string;
  InstitutionBranch: string;
  Email: string;
  InstitutionAddress: string;
  Description: string;
  SubmissionStatus: any;
  EstimatedValue: string;
  DateReceived: string;
  GiftRelationshipId: number;
  PersonName: string;
  Desgination: string;
  CompanyName: string;
  ApproverEmployeeId: any;
  RequesterType: any;
  ApprovalStatus: any;
  EmployeeId: number;
  ReferenceNo: string;
  CreatedDate: string;
  ModifiedDate: string;
  evaluationStatus: any;
  nominee: string;
  StaffName: string;
  Nominee: string;
  Application: string;
  typeOfRequest: string;
  chargeTo: string;
  ageing: number;
  requestorName: string;
  programName: string;
  nomineeType: string;
  updatedOn: string;
  SignatureType: any;
  Signature: string;
  DeclarationDate: any;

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

    DeclarationType: {
      IsAutoApproved: number;
      DeclarationTypeId: number;
    };
  };
}

export interface UserInfo {
  SubmissionId: any;
  ApproverEmployeeId: string;
  ApprovalStatusReason: any;
  VerifierStatus: string;
  nomineeRequestId: number;
  EmployeeId: number;
  Comment: string;
  EmployeeName: string;
  ReferenceNo: string;
  RequestorName: any;
  Date: any;
  Day: any;
  TimeIn: any;
  TimeOut: any;
  Reason: any;
  Ageing: any;
  Justification: any;
  SubmissionStatus: any;
  ApprovalStatus: any;
  Submissionstatus: any;
  CreatedBy: string;
  ModifiedBy: number;
  CreatedDate: any;
  SubmittedDate: any;

  SubmittedBy: any;
  referenceNo: any;
  ModifiedDateFormat?: any;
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
  approvalStatus?: string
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
  }>(`${process.env.NEXT_PUBLIC_API_URL}/users/submissions/list`, {
    params: {
      approvalStatus,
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
    `${process.env.NEXT_PUBLIC_API_URL}/users/submissions/list?employeeId=${itemId}`,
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
    `${process.env.NEXT_PUBLIC_API_URL}/users/lastlogin`,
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
  ReferenceNo: string,
  DeclarationTypeId: number
): Promise<SubmissionViewData> => {
  const response = await axios.get<{
    status: string;
    message: string;
    statusCode: number;
    data: SubmissionViewData;
  }>(
    `${process.env.NEXT_PUBLIC_API_URL}/users/submissions/details?ReferenceNo=${ReferenceNo}&DeclarationTypeId=${DeclarationTypeId}`,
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
    `${process.env.NEXT_PUBLIC_API_URL}/submission/update-status/${lbvfEvaluatorId}`,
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
    `${process.env.NEXT_PUBLIC_API_URL}/submission/update-status/${lbvfEvaluatorId}`,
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
  submittedTotalCount: number;
  approvedTotalCount: number;
  cancelledTotalCount: number;
  verifiedTotalCount: number;
  draftTotalCount: number;
  rejectedTotalCount: number;
  allTotalCount: number;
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
    `${process.env.NEXT_PUBLIC_API_URL}/users/submissions/status-count`,
    {
      withCredentials: true,
    }
  );
  return response.data.data;
};

export const updateItem = async (
  itemId: any,
  ApprovalStatus: string,
  ApprovalStatusReason: string
): Promise<{
  status: string;
  message: string;
  statusCode: number;
  data: UserInfo[];
}> => {
  const response = await axios.put<{
    status: string;
    message: string;
    statusCode: number;
    data: UserInfo[];
  }>(
    `${process.env.NEXT_PUBLIC_API_URL}/users/submissions/update-status/${itemId}`,
    {
      ApprovalStatus,
      ApprovalStatusReason,
    },
    {
      withCredentials: true,
    }
  );
  return response.data;
};

// cancel delete
export const cancelDeleteItem = async (
  ReferenceNo: any,
  data: Partial<UserInfo>
): Promise<{
  status: string;
  message: string;
  statusCode: number;
  data: UserInfo[];
}> => {
  const response = await axios.delete<{
    status: string;
    message: string;
    statusCode: number;
    data: UserInfo[];
  }>(
    `${process.env.NEXT_PUBLIC_API_URL}/users/submissions/delete?referenceNo=${ReferenceNo}`,
    {
      data: data,
      withCredentials: true,
    }
  );
  return response.data;
};

//

// Create Api
export const postSubmissionList = async (itemData: any) => {
  const response = await axios.post(
    `${process.env.NEXT_PUBLIC_API_URL}/lbvf-evaluator/submited`,
    itemData,
    {
      withCredentials: true,
    }
  );
  return response.data;
};

export const workflowItem = async (
  itemId: any
  // DeclarationTypeId: number
): Promise<WorkflowData> => {
  const response = await axios.get<{ data: WorkflowData }>(
    `${process.env.NEXT_PUBLIC_API_URL}/users/submissions/workflow?submissionId=${itemId}`,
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
    `${process.env.NEXT_PUBLIC_API_URL}/user/lod`,
    {
      withCredentials: true,
    }
  );
  return response.data;
};
