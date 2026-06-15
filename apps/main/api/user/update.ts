import axios from 'axios';
import { constants as c } from '@mmhe/core';

type AppId = c.AppId;
const appId: AppId = 'eHRD';

export interface Item {
  Id: number;
  DailyTrackId: number;
  Date: string;
  Day: string;
  Shift: string;
  Group: string;
  TimeIn: string;
  TimeOut: string;
  Status: string;
  Reason: string; // Add this
  Justification: string; // Add this
  Attachment: string; // Add this
  ScheduleTimeIn: string;
  ScheduleTimeOut: string;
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
  SubmissionStatus: 'Draft' | 'Submitted';
  IsBehalf: string;
  IsBehalfEmployeeId?: string;
  BehalfEmployeeIds?: string; // Comma-separated employee IDs for multi-select
  [key: string]: any; // For dynamic File[ID] properties
}

export interface AttendanceSubmissionResponse {
  success: boolean;
  message: string;
  referenceNo?: string;
  data?: any;
}

// Fix in api.ts - Make sure type parameter is properly handled
export const getAllItems = async (
  page: number,
  pageSize: number,
  employeeIds?: string, // Changed from employeeId to employeeIds (can be comma-separated)
  isHR: boolean = false,
  dateRange?: [Date, Date | null] | null,
  IsExcludePOR: boolean = false,
  includePresent: boolean = true,
  type?: string, // Add this parameter
  sortBy: string = 'Date',
  orderBy: string = 'asc'
): Promise<{ data: Item[]; totalCount: number; counts?: any }> => {
  const params: any = {
    page,
    pageSize,
    sortBy,
    orderBy,
  };

  // Support both single and multiple employee IDs (comma-separated)
  if (isHR && employeeIds && employeeIds.trim()) {
    params.employeeIds = employeeIds.trim();
  }

  // Only add date range parameters if dateRange is provided and not null
  if (dateRange && dateRange[0]) {
    // Format as local date (YYYY-MM-DD) to avoid timezone shift problems
    const formatDateLocal = (d: Date) => {
      const y = d.getFullYear();
      const m = String(d.getMonth() + 1).padStart(2, '0');
      const day = String(d.getDate()).padStart(2, '0');
      return `${y}-${m}-${day}`;
    };

    params.StartDate = formatDateLocal(dateRange[0]);

    if (dateRange[1]) {
      params.EndDate = formatDateLocal(dateRange[1]);
    }
  }

  // Only add public holiday parameter if it's true
  if (IsExcludePOR) {
    params.IsExcludePOR = 1;
  }

  // Add IsPresent parameter
  if (includePresent) {
    params.IsPresent = 1;
  }

  if (type) {
    params.dayStatusId = type;
  }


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
      counts: response.data.data.count,
    };
  } catch (error) {
    console.error('Error in getAllItems API call:', error);
    throw error;
  }
};

// Optimized submitAttendanceData function
export const submitAttendanceData = async (
  payload: AttendanceSubmissionPayload,
  fileAttachments?: { [rowId: string]: File[] }
): Promise<AttendanceSubmissionResponse> => {
  try {
    const formData = new FormData();

    // Add text fields efficiently
    Object.entries(payload).forEach(([key, value]) => {
      if (key !== 'IsBehalfEmployeeId' || value) {
        formData.append(key, String(value));
      }
    });

    // Optimize file handling
    if (fileAttachments) {
      Object.entries(fileAttachments).forEach(([rowId, files]) => {
        files.forEach((file, index) => {
          // Validate file size (limit to 10MB per file)
          if (file.size > 10 * 1024 * 1024) {
            throw new Error(
              `File ${file.name} is too large. Maximum size is 10MB.`
            );
          }

          const fieldName = `File[${rowId}]`;
          formData.append(fieldName, file);
        });
      });
    }

    const response = await axios.post(
      `${process.env.NEXT_PUBLIC_API_URL}/users/daily`,
      formData,
      {
        headers: {
          'Content-Type': 'multipart/form-data',
        },
        withCredentials: true,
        // timeout: 10000, // Reduced timeout to 10 seconds
        maxContentLength: 50 * 1024 * 1024,
        maxBodyLength: 50 * 1024 * 1024,
      }
    );

    // Handle the actual API response format immediately
    const apiResponse = response.data;

    return {
      success: apiResponse.status === 'success',
      message: apiResponse.message,
      data: apiResponse,
    };
  } catch (error: any) {
    console.error('Error submitting attendance data:', error);

    if (error.code === 'ECONNABORTED') {
      return {
        success: false,
        message: 'Request timeout. Please try again.',
      };
    }

    if (error.response) {
      const errorData = error.response.data;
      return {
        success: false,
        message: errorData?.message || `Server error: ${error.response.status}`,
        data: errorData,
      };
    } else if (error.request) {
      return {
        success: false,
        message: 'Network error: Unable to reach server',
      };
    } else {
      return {
        success: false,
        message: error.message || 'An unexpected error occurred',
      };
    }
  }
};

// Function to upload file (if needed)
export const uploadAttendanceFile = async (
  file: File
): Promise<{ success: boolean; fileName?: string; message: string }> => {
  try {
    const formData = new FormData();
    formData.append('file', file);

    const response = await axios.post(
      `${process.env.NEXT_PUBLIC_API_URL}/users/daily/upload`,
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
      message: 'File uploaded successfully',
    };
  } catch (error: any) {
    console.error('Error uploading file:', error);
    return {
      success: false,
      message: error.response?.data?.message || 'Failed to upload file',
    };
  }
};

// Add this new interface and function to your api.ts file

export interface DayStatusResponse {
  DayStatusId: number;
  DayStatus: string;
  Reason: string;
  Justification: string | null;
  IsAttachment: number;
  IsSalaryDeduction: number | null;
  Status: number;
  CreatedBy: number;
  CreatedDate: string;
  ModifiedDate: string | null;
  ModifiedBy: number | null;
}

export interface DayStatusApiResponse {
  status: string;
  message: string;
  statusCode: number;
  data: DayStatusResponse[];
}

// New function to fetch day status details
export const getDayStatusDetails = async (
  reason: string,
  dayStatus: string
): Promise<{
  data: DayStatusResponse[];
  success: boolean;
  message: string;
}> => {
  try {
    const response = await axios.get(
      `${process.env.NEXT_PUBLIC_API_URL}/users/daily/reason`,
      {
        params: {
          Reason: reason,
          DayStatus: dayStatus,
        },
        withCredentials: true,
      }
    );

    return {
      data: response.data.data,
      success: response.data.status === 'success',
      message: response.data.message,
    };
  } catch (error: any) {
    console.error('Error fetching day status details:', error);
    return {
      data: [],
      success: false,
      message:
        error.response?.data?.message || 'Failed to fetch day status details',
    };
  }
};

export const getApprovers = async (employeeId: string) => {
  const response = await axios.get<any>(
    `${process.env.NEXT_PUBLIC_API_URL}/users/approver?employeeId=${employeeId}`,
    {
      withCredentials: true,
    }
  );
  return response.data;
};

export const getEmployeeById = async (itemId: string) => {
  const response = await axios.get<any>(
    `${process.env.NEXT_PUBLIC_API_URL}/employees/${itemId}`,
    {
      withCredentials: true,
    }
  );
  return response.data.data;
};
