import type { BaseApi, constants, CommonWebApi } from '@mmhe/core';

type CostAllocationType = keyof typeof constants.CostAllocation;


export interface GetEmployees extends BaseApi {
  Method: 'GET';
  Route: '/api/employees';
  ReqParams: {};
  ReqQuery: { keyword?: string; status?: string };
  ReqBody: {};
  ResBody: {
    query: {
      keyword: string | null;
      status: string | null;
    };
    employees: {
      referenceNo: string;
      requestorId: string;
      requestorName: string;
      costAllocationType: CostAllocationType;
      costAllocationName: string;

      status: string;
      updatedAt: string;
      submittedAt: string | null;
      createdBy: { employeeId: string; name: string };
    }[];
  };
}