import axios from 'axios';
import { constants } from '@mmhe/core';

type SubmissionStatusType = keyof typeof constants.SubmissionStatus;

export interface TodoList {
  referenceNo: any;
  ReferenceNo:string;
  RequestorName:string;
  EmployeeId:number;
  EmployeeName:string;
  Date:string;
  Day:string;
  Purpose: string;
  TimeIn:string;
  TimeOut:string;
  todoId:any;
  Reason: string;
  Justification: string;
  Ageing:number;
  ApprovalStatus: any;
  ModifiedDate: string;
  CreatedBy:string;
  SubmittedBy:string;
}


export interface ApiResponse<T> {
  status: string;
  message: string;
  statusCode: number;
  data: T;
  totalCount?: number;
}


// Get all todo requests with pagination, filtering and search
export const getTodosList = async (
  // page?: number,
  // pageSize?: number,
  approvalStatus?: string,
  keyword?: string,
  sortBy: string = 'ReferenceNo', // Default sort field
  orderBy: string = 'desc' ,
): Promise<{
  data: any;
  totalCount: number;
}> => {
  const response = await axios.get<ApiResponse<any>>(
    `${process.env.NEXT_PUBLIC_API_URL}/users/todos`,
    {
      params: {
        // page,
        // pageSize,
        approvalStatus,
        keyword,
        // sortBy,
        // orderBy
      },
      withCredentials: true,
    }
  );
  return {
    data: response.data.data,
    totalCount: response.data.totalCount || 0,
  };
};

// Get status counts
export interface StatusCounts {
  Pending?: number;
  Approved?: number;
  Rejected?: number;
  All?: number;
  // Keep the old ones too in case the API uses different naming
  approvedTotalCount?: number;
  rejectedTotalCount?: number;
  pendingTotalCount?: number;
  allTotalCount?: number;
}

export const getStatusCounts = async (): Promise<StatusCounts> => {
  try {
    const response = await axios.get<ApiResponse<StatusCounts>>(
      `${process.env.NEXT_PUBLIC_API_URL}/users/todos/status-count`,
      {
        withCredentials: true,
      }
    );
    
    return response.data.data;
  } catch (error) {
    console.error('Error in getStatusCounts API call:', error);
    throw error;
  }
};


// Get single todo request details
export const getTodoById = async (referenceNo: string): Promise<any> => {
  const response = await axios.get<ApiResponse<any>>(
    `${process.env.NEXT_PUBLIC_API_URL}/users/todos/details?ReferenceNo=${referenceNo}`,
    {
      withCredentials: true,
    }
  );
  return response.data.data;
};

export const updateStatus = async (
    todoId: number,
    ApprovalStatus: string,
    ApprovalStatusReason: string,
    data: any
): Promise<ApiResponse<TodoList>> => {
  // Construct the URL with only todoId as query parameter
  const url = `${process.env.NEXT_PUBLIC_API_URL}/users/todos/update-status/${todoId}`;
  
  // Include ApprovalStatus and ApprovalStatusReason in the request body 
  const requestBody = {
    ...data, // Spread any additional data
    ApprovalStatus,
    ApprovalStatusReason
  };
  
  const response = await axios.put<ApiResponse<TodoList>>(
    url,
    requestBody,
    
    {
      
      withCredentials: true,
    }
  );
  
  return response.data;
};



export const workflowItem = async (
    ReferenceNo: string | number,
    // DeclarationTypeId: number
  ): Promise<any> => {
    const response = await axios.get<{ data: any }>(
      `${process.env.NEXT_PUBLIC_API_URL}/users/todos/workflow?referenceNo=${ReferenceNo}`,
      {
        withCredentials: true,
      }
    );
    return response.data.data;
  };


  export interface UserInfo {
      SubmissionId:any;
      ApproverEmployeeId: string;
      ApprovalStatusReason:any;
      VerifierStatus: string;
      nomineeRequestId: number;
      EmployeeId: number;
      Comment: string;
      EmployeeName:string;
      ReferenceNo: string;
      RequestorName:any;
      Date:any;
      Day:any;
      TimeIn:any;
      TimeOut:any;
      Reason:any;
      Ageing:any;
      Justification:any;
      SubmissionStatus:any;
      ApprovalStatus: any;
      Submissionstatus:any;
      CreatedBy: string;
      ModifiedBy: number;
      CreatedDate: any;
      SubmittedDate:any;
      SubmittedBy:any;
      referenceNo:any;
  
    }


  export const updateItem = async (
  ReferenceNo: any,
  DeclarationTypeId: number,
  ApprovalStatus: string,
  ApprovalStatusReason: string,
  data: Partial<UserInfo>,
  ActionGift?: number  // Moved the optional parameter to the end
): Promise<{
  status: string;
  message: string;
  statusCode: number;
  data: UserInfo[];
}> => {
  const baseUrl = `${process.env.NEXT_PUBLIC_API_URL}/user/todo/update?ReferenceNo=${ReferenceNo}&DeclarationTypeId=${DeclarationTypeId}&ApprovalStatus=${ApprovalStatus}&ApprovalStatusReason=${ApprovalStatusReason}`;

  // Only add ActionGift to URL if it's provided
  const url = ActionGift ? `${baseUrl}&ActionGift=${ActionGift}` : baseUrl;

  const response = await axios.post<{
    status: string;
    message: string;
    statusCode: number;
    data: UserInfo[];
  }>(
    url,
    data,
    {
      withCredentials: true,
    }
  );
  return response.data;
};

export const bulkUpdateStatus = async (payload:any): Promise<any> => {
 
  const response = await axios.post(
    // `${process.env.NEXT_PUBLIC_API_URL}/user/todo/bulk-update`,
    `${process.env.NEXT_PUBLIC_API_URL}/users/todos/bulk-update`,
    payload,
    {
      withCredentials: true,
      headers: {
        'Content-Type': 'application/json'
      }
    }
  );
  return response.data;
};

// Upload files for a todo item
export const uploadTodoFiles = async (
  todoId: number | string,
  files: File[]
): Promise<ApiResponse<any>> => {
  const formData = new FormData();
  
  // Append each file to FormData with "files" as the parameter name
  files.forEach((file) => {
    formData.append('files', file);
  });

  const response = await axios.post<ApiResponse<any>>(
    `${process.env.NEXT_PUBLIC_API_URL}/users/todos/upload-files/${todoId}`,
    formData,
    {
      headers: {
        'Content-Type': 'multipart/form-data',
      },
      withCredentials: true,
      maxContentLength: 50 * 1024 * 1024, // 50MB
      maxBodyLength: 50 * 1024 * 1024, // 50MB
    }
  );

  return response.data;
};

// Delete an uploaded file (requestor or approver)
export const deleteTodoFile = async (
  fileInfoId: number | string
): Promise<ApiResponse<any>> => {
  const response = await axios.delete<ApiResponse<any>>(
    `${process.env.NEXT_PUBLIC_API_URL}/users/todos/file/${fileInfoId}`,
    {
      withCredentials: true,
    }
  );

  return response.data;
};