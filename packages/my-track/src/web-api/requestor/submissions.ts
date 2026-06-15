import type { BaseApi, constants, CommonWebApi } from '@mmhe/core';

type CostAllocationType = keyof typeof constants.CostAllocation;
type SubmissionStatusType = keyof typeof constants.SubmissionStatus;

export interface GetSubmissions extends BaseApi {
  Method: 'GET';
  Route: '/api/requestor/submissions';
  ReqParams: {};
  ReqQuery: { keyword?: string; status?: SubmissionStatusType };
  ReqBody: {};
  ResBody: {
    query: {
      keyword: string | null;
      status: SubmissionStatusType | null;
    };
    submissions: {
      referenceNo: string;
      requestorId: string;
      requestorName: string;
      costAllocationType: CostAllocationType;
      costAllocationName: string;

      status: SubmissionStatusType;
      updatedAt: string;
      submittedAt: string | null;
      createdBy: { employeeId: string; name: string };
    }[];
  };
}

export type CreateSubmissionPayload = {
  requestorId?: string;
  costAllocationType: CostAllocationType;
  costAllocationName: string;
  attachment: { create: { remarks: string }[] };
};

export interface CreateSubmission extends BaseApi {
  Method: 'POST';
  Route: '/api/requestor/submissions';
  ReqParams: {};
  ReqQuery: {};
  ReqBody: {
    /** `payload` will be the stringified JSON of `CreateSubmissionPayload` */
    payload: string;
  };
  ResBody: { referenceNo: string };
}

export type DeleteSubmission = CommonWebApi.DeleteSubmission;
export type CancelSubmission = CommonWebApi.CancelSubmission;
