import axios from 'axios';
import { constants as c } from '@mmhe/core';

type AppId = c.AppId;
const appId: AppId = 'eHRD';

// Updated Item interface to match your API response
export interface Item {
  id: string; // Required by Table component - will be set from SubmissionID
  SubmissionID: number;
  ReferenceNo: string;
  EmployeeID: string;
  Name: string;
  Date: string;
  Day: string;
  OriginalTimeIn: string;
  OriginalTimeOut: string;
  OStatus: string;
  UpdatedTimeIn: string;
  UpdatedTimeOut: string;
  Outdate: string;
  "T&A Status": string;
  Reason: string;
  Justification: string;
  Status: number;
  IsActive: number;
  CreatedBy: string;
  CreatedDate: string;
  ModifiedBy: string;
  ModifiedDate: string;
  CreatedMonth: string;
  UpdatedMonth: string;
  isRestDay: string | null;
  FileInfoId: string | null; // Can be comma-separated IDs for multiple files
  RequestorName: string;
  Id: string;
}





// Interface for file info response
export interface FileInfoData {
  FileInfoId: number;
  Filename: string;
  AttachementPath: string;
  Status: number;
  CreatedBy: number;
  ModifiedBy: number;
  CreatedDate: string;
  ModifiedDate: string;
  SASUrl: string;
}

export interface FileInfoResponse {
  status: string;
  message: string;
  statusCode: number;
  data: FileInfoData;
}

// Updated response interface
export interface DraftSubmissionResponse {
  status: string;
  message: string;
  statusCode: number;
  data: Item[];
}

// Function to get multiple file infos by comma-separated FileInfoIds
export const getMultipleFileInfo = async (fileInfoIds: string): Promise<FileInfoData[]> => {
  try {
    const ids = fileInfoIds.split(',').map(id => id.trim()).filter(id => id);
    const promises = ids.map(id => getFileInfo(id));
    const results = await Promise.all(promises);
    return results;
  } catch (error) {
    console.error('Error fetching multiple file info:', error);
    throw error;
  }
};

// Function to get file info by FileInfoId
export const getFileInfo = async (fileInfoId: string): Promise<FileInfoData> => {
  try {
    const response = await axios.get(
      `${process.env.NEXT_PUBLIC_API_URL}/file-info/${fileInfoId}`,
      {
        withCredentials: true,
      }
    );

    const responseData: FileInfoResponse = response.data;
    return responseData.data;
  } catch (error) {
    console.error('Error fetching file info:', error);
    throw error;
  }
};

// Updated getDraftSubmissions function to match your API structure
export const getDraftSubmissions = async (
  page: number,
  pageSize: number,
  keyword: string,
  referenceNo?: string
): Promise<{ data: Item[]; totalCount: number }> => {
  try {
    const params: any = {
      page,
      pageSize,
    };

    // Add referenceNo if provided
    if (referenceNo) {
      params.referenceNo = referenceNo;
    }

    // Add keyword search if provided
    if (keyword && keyword.trim()) {
      params.search = keyword.trim();
    }

    const response = await axios.get(
      `${process.env.NEXT_PUBLIC_API_URL}/users/submissions/data`,
      {
        params,
        withCredentials: true,
      }
    );

    const responseData: DraftSubmissionResponse = response.data;
    
    // Map the data to ensure each item has the required 'id' property
    const mappedData = responseData.data.map(item => ({
      ...item,
      id: item.SubmissionID.toString(), // Convert to string for consistency
    }));

    return {
      data: mappedData,
      totalCount: responseData.data.length, // You might need to adjust this based on your API pagination
    };
  } catch (error) {
    console.error('Error fetching draft submissions:', error);
    throw error;
  }
};

// Keep your existing interfaces and functions
export interface AttendanceSubmissionData {
  Id: number;
  TimeIn: string;
  TimeOut: string;
  Reason: string;
  Justification: string;
}

export interface AttendanceSubmissionPayload {
  Data: string;
  SubmissionType: 'Draft' | 'Submitted';
  IsBehalf: string;
  IsBehalfEmployeeId?: string;
  [key: string]: any;
}

export interface AttendanceSubmissionResponse {
  success: boolean;
  message: string;
  referenceNo?: string;
  data?: any;
}

// Keep your existing getAllItems function
export const getAllItems = async (
  page: number,
  pageSize: number,
  employeeId?: string,
  isHR: boolean = false,
  dateRange?: [Date, Date | null] | null,
  includePublicHoliday: boolean = false,
  includePresent: boolean = true
): Promise<{ data: Item[]; totalCount: number; counts?: any }> => {
  const params: any = {
    page,
    pageSize
  };

  if (isHR && employeeId && employeeId.trim()) {
    params.EmployeeId = employeeId.trim();
  }

  if (dateRange && dateRange[0]) {
    const startDate = dateRange[0].toISOString().split('T')[0];
    params.StartDate = startDate;
    
    if (dateRange[1]) {
      const endDate = dateRange[1].toISOString().split('T')[0];
      params.EndDate = endDate;
    }
  }

  if (includePublicHoliday) {
    params.IsPublicHoliday = 1;
  }

  if (includePresent) {
    params.IsPresent = 1;
  } else {
    params.IsPresent = 0;
  }

  console.log('API call params:', params);

  try {
    const response = await axios.get(
      `${process.env.NEXT_PUBLIC_API_URL}/users/daily`,
      {
        params,
        withCredentials: true,
      }
    );

    return {
      data: response.data.data.data,
      totalCount: response.data.totalCount,
      counts: response.data.data.count
    };
  } catch (error) {
    console.error('Error in getAllItems API call:', error);
    throw error;
  }
};

 export const updateItem = async (itemId:any, ApprovalStatus:string, ApprovalStatusReason:string): Promise<{ 
  status: string; 
  message: string; 
  statusCode: number; 
  data: Item[]; 
}> => {
  const response = await axios.put<{ 
    status: string; 
    message: string; 
    statusCode: number; 
    data: Item[]; 
  }>(
    `${process.env.NEXT_PUBLIC_API_URL}/users/submissions/update-status/${itemId}`,
    {
      ApprovalStatus,
      ApprovalStatusReason
    },
    {
      withCredentials:true,
    }
  );
  return response.data;
};