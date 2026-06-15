import axios from 'axios';
import { constants as c } from '@mmhe/core';

type AppId = c.AppId;
const appId: AppId = 'eHRD';

export interface Item {
  Id: number;
  Date: string;
  Day: string;
  Shift: string;
  Group: string;
  TimeIn: string;
  TimeOut: string;
  Status: string;
}

// Interface for attendance submission data
export interface AttendanceSubmissionData {
  Id: number;
  TimeIn: string;
  TimeOut: string;
  Reason: string;
  Justification: string;
}



export interface AttendanceSubmissionPayload {
  Data: string; // JSON stringified array
  SubmissionType: 'Draft' | 'Submit';
  IsBehalf: string;
  IsBehalfEmployeeId: string;
  [key: string]: any; // For dynamic File[ID] properties
}

export interface AttendanceSubmissionResponse {
  success: boolean;
  message: string;
  referenceNo?: string;
  data?: any;
}

// In your api.ts file, add more debugging to verify the API call:

export const getAllItems = async (
  page: number,
  pageSize: number,
  keyword?: string,
  sortBy: string = 'EmailTemplateId',
  orderBy: string = 'desc',
  employeeId?: string // Add employeeId parameter
): Promise<{ data: Item[]; totalCount: number }> => {
  // Build params object properly
  const params: any = {
    page,
    pageSize,
    sortBy,
    orderBy
  };

  // Only add keyword if it exists and is not empty
  if (keyword && keyword.trim()) {
    params.keyword = keyword.trim();
  }

  // Only add EmployeeId if it exists and is not empty
  if (employeeId && employeeId.trim()) {
    params.EmployeeId = employeeId.trim();
    console.log('Adding EmployeeId to params:', employeeId.trim()); // Debug log
  }

  console.log('API params being sent:', params); // Debug log
  console.log('Full API URL will be:', `${process.env.NEXT_PUBLIC_API_URL}/users/daily`); // Debug log

  try {
    const response = await axios.get<{ data: Item[]; totalCount: number }>(
      `${process.env.NEXT_PUBLIC_API_URL}/users/daily`,
      {
        params,
        withCredentials: true,
      }
    );

    console.log('API response received:', {
      dataLength: response.data.data.length,
      totalCount: response.data.totalCount,
      firstRecord: response.data.data[0],
      requestedEmployeeId: employeeId
    }); // Enhanced debug log
    
    return {
      data: response.data.data,
      totalCount: response.data.totalCount,
    };
  } catch (error) {
    console.error('Error in getAllItems API call:', error);
    console.error('Request params were:', params); // Debug the failed request
    throw error;
  }
};

// Function to submit attendance data
export const submitAttendanceData = async (
  payload: AttendanceSubmissionPayload,
  fileAttachments?: { [rowId: string]: File[] } // New parameter for files
): Promise<AttendanceSubmissionResponse> => {
  try {
    // Create FormData instead of JSON payload
    const formData = new FormData();
    
    // Add all the text fields
    formData.append('Data', payload.Data);
    formData.append('SubmissionType', payload.SubmissionType);
    formData.append('IsBehalf', payload.IsBehalf);
    formData.append('IsBehalfEmployeeId', payload.IsBehalfEmployeeId);
    formData.append('ReferenceNo', payload.ReferenceNo);
    
    // Add files as binary data
    if (fileAttachments) {
      Object.entries(fileAttachments).forEach(([rowId, files]) => {
        files.forEach((file, index) => {
          if (index === 0) {
            // First file uses the base key
            formData.append(`File[${rowId}]`, file);
          } else {
            // Additional files use indexed keys
            formData.append(`File[${rowId}]_${index}`, file);
          }
        });
      });
    }
    
    const response = await axios.post<AttendanceSubmissionResponse>(
      `${process.env.NEXT_PUBLIC_API_URL}/users/daily`,
      formData,
      {
        headers: {
          'Content-Type': 'multipart/form-data',
        },
        withCredentials: true,
      }
    );
    
    return response.data;
  } catch (error: any) {
    console.error('Error submitting attendance data:', error);
    
    // Handle different types of errors
    if (error.response) {
      return {
        success: false,
        message: error.response.data?.message || `Server error: ${error.response.status}`,
        data: error.response.data
      };
    } else if (error.request) {
      return {
        success: false,
        message: 'Network error: Unable to reach server'
      };
    } else {
      return {
        success: false,
        message: error.message || 'An unexpected error occurred'
      };
    }
  }
};

// Function to upload file (if needed)
export const uploadAttendanceFile = async (file: File): Promise<{ success: boolean; fileName?: string; message: string }> => {
  try {
    const formData = new FormData();
    formData.append('file', file);
    
    const response = await axios.post(
      `${process.env.NEXT_PUBLIC_API_URL}/users/daily/upload`, // assuming there's an upload endpoint
      formData,
      {
        headers: {
          'Content-Type': 'multipart/form-data',
        },
        withCredentials: true,
      }
    );
    
    return {
      success: true,
      fileName: response.data.fileName,
      message: 'File uploaded successfully'
    };
  } catch (error: any) {
    console.error('Error uploading file:', error);
    return {
      success: false,
      message: error.response?.data?.message || 'Failed to upload file'
    };
  }
};