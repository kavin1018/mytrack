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
  SubmissionID: any;
  TimeIn: string;
  TimeOut: string;
  Status: string;
  Reason: string; // Add this
  Justification: string; // Add this
  Attachment: string; // Add this
  ScheduleTimeIn: string;
  ScheduleTimeOut: string;
  referenceNo: any;
  FileInfoId?: any;
  ApproverFileInfoId?: any;
  DailyTrackId?: any;
  employeeId?: any;
}

// Interface for attendance submission data
export interface AttendanceSubmissionData {
  Id: number;
  TimeIn: string;
  TimeOut: string;
  Reason: string;
  Justification: string;
}

export interface DraftSubmissionItem {
  SubmissionID: any;
  SubmissionId: any;
  referenceNo: string;
  EmployeeID: string;
  EmployeeId: string;
  Name: string;
  Date: string;
  Day: string;
  OriginalTimeIn: string;
  OriginalTimeOut: string;
  OStatus: string;
  UpdatedTimeIn: string;
  UpdatedTimeOut: string;
  'T&A Status': string;
  TAStatus: string;
  Status: string;
  Reason: string;
  Justification: string;
  Id: string;
  FileInfoId: any;
  ApproverFileInfoId?: any;
  // ... other fields
}

export interface DraftSubmissionResponse {
  status: string;
  message: string;
  statusCode: number;
  data: any;
}

// New function to get draft submissions
export const getDraftSubmissions = async (
  submissionId: string
): Promise<DraftSubmissionResponse> => {
  try {
    const response = await axios.get(
      `${process.env.NEXT_PUBLIC_API_URL}/users/submissions/data`,
      {
        params: { submissionId },
        withCredentials: true,
      }
    );
    return response.data;
  } catch (error) {
    console.error('Error fetching draft submissions:', error);
    throw error;
  }
};

export interface AttendanceSubmissionPayload {
  Data: string; // JSON stringified array
  SubmissionStatus: 'Draft' | 'Submitted';
  IsBehalf: string;
  BehalfEmployeeIds?: string;
  [key: string]: any; // For dynamic File[ID] properties
}

export interface AttendanceSubmissionResponse {
  success: boolean;
  message: string;
  referenceNo?: string;
  data?: any;
}

export const getAllItems = async (
  page: number,
  pageSize: number,
  employeeId?: string,
  isHR: boolean = false,
  dateRange?: [Date, Date | null] | null,
  includePublicHoliday: boolean = false,
  includePresent: boolean = true // Add this new parameter
): Promise<{ data: Item[]; totalCount: number; counts?: any }> => {
  const params: any = {
    page,
    pageSize,
  };

  if (isHR && employeeId && employeeId.trim()) {
    params.EmployeeId = employeeId.trim();
  }

  // Only add date range parameters if dateRange is provided and not null
  if (dateRange && dateRange[0]) {
    const startDate = dateRange[0].toISOString().split('T')[0];
    params.StartDate = startDate;

    if (dateRange[1]) {
      const endDate = dateRange[1].toISOString().split('T')[0];
      params.EndDate = endDate;
    }
  }

  // Only add public holiday parameter if it's true
  if (includePublicHoliday) {
    params.IsPublicHoliday = 1;
  }

  // Add IsPresent parameter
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
      counts: response.data.data.count,
    };
  } catch (error) {
    console.error('Error in getAllItems API call:', error);
    throw error;
  }
};

export const submissonViewAttendanceData = async (
  payload: AttendanceSubmissionPayload,
  fileAttachments?: {
    [rowId: string]: {
      files: File[];
      existingFileInfo?: FileInfoResponse['data'];
    };
  }
): Promise<AttendanceSubmissionResponse> => {
  try {
    const formData = new FormData();

    // Add base payload fields
    formData.append('Data', payload.Data);
    formData.append('SubmissionStatus', payload.SubmissionStatus);
    formData.append('IsBehalf', payload.IsBehalf);

    if (payload.ReferenceNo) {
      formData.append('ReferenceNo', payload.ReferenceNo);
    }

    if (payload.BehalfEmployeeIds) {
      formData.append('BehalfEmployeeIds', payload.BehalfEmployeeIds);
    }

    // Handle file attachments (both new and existing)
    if (fileAttachments) {
      Object.entries(fileAttachments).forEach(
        ([rowId, { files, existingFileInfo }]) => {
          // Add new files
          files.forEach((file, index) => {
            if (file.size > 10 * 1024 * 1024) {
              throw new Error(`File ${file.name} exceeds 10MB size limit`);
            }
            const fieldName = `File[${rowId}]`;
            formData.append(fieldName, file);
          });

          // Add reference to existing file if it exists
          if (existingFileInfo?.FileInfoId) {
            formData.append(
              `ExistingFileId[${rowId}]`,
              existingFileInfo.FileInfoId.toString()
            );
          }
        }
      );
    }

    const response = await axios.post(
      `${process.env.NEXT_PUBLIC_API_URL}/users/daily`,
      formData,
      {
        headers: {
          'Content-Type': 'multipart/form-data',
        },
        withCredentials: true,
        timeout: 30000, // 30 seconds timeout
        onUploadProgress: progressEvent => {
          if (progressEvent.total) {
            const percentCompleted = Math.round(
              (progressEvent.loaded * 100) / progressEvent.total
            );
            console.log(`Upload Progress: ${percentCompleted}%`);
          }
        },
      }
    );

    return {
      success: response.data.status === 'success',
      message: response.data.message,
      referenceNo: response.data.referenceNo,
      data: response.data,
    };
  } catch (error: any) {
    console.error('Error submitting attendance data:', error);

    let errorMessage = 'An unexpected error occurred';
    if (error.response) {
      errorMessage =
        error.response.data?.message ||
        `Server error: ${error.response.status}`;
    } else if (error.request) {
      errorMessage = 'Network error: Unable to reach server';
    } else if (error.message) {
      errorMessage = error.message;
    }

    return {
      success: false,
      message: errorMessage,
      ...(error.response?.data && { data: error.response.data }),
    };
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

// Interface for file info response
export interface FileInfoResponse {
  status: string;
  message: string;
  statusCode: number;
  data: {
    isIncluded: any;
    FileType: any;
    FileSize: any;
    FileInfoId: number;
    Filename: string;
    AttachementPath: string;
    Status: number;
    CreatedBy: number;
    ModifiedBy: number;
    CreatedDate: string;
    ModifiedDate: string;
    SASUrl: string;
  };
}

// Function to get file info by FileInfoId
export const getFileInfo = async (
  fileInfoId: string
): Promise<FileInfoResponse> => {
  try {
    const response = await axios.get(
      `${process.env.NEXT_PUBLIC_API_URL}/file-info/${fileInfoId}`,
      {
        withCredentials: true,
      }
    );
    return response.data;
  } catch (error) {
    console.error('Error fetching file info:', error);
    throw error;
  }
};

export const cancelDeleteItem = async (
  referenceNo: any,
  data: Partial<Item>
): Promise<{
  status: string;
  message: string;
  statusCode: number;
  data: Item[];
}> => {
  const response = await axios.delete<{
    status: string;
    message: string;
    statusCode: number;
    data: Item[];
  }>(
    `${process.env.NEXT_PUBLIC_API_URL}/users/submissions/delete?referenceNo=${referenceNo}`,
    {
      data: data,
      withCredentials: true,
    }
  );
  return response.data;
};

export const draftItem = async (data: any) => {
  const response = await axios.post(
    `${process.env.NEXT_PUBLIC_API_URL}/users/submissions/reset-to-draft`,
    data,
    {
      withCredentials: true,
    }
  );
  return response.data;
};

// Function to delete attachment by FileInfoId
export const deleteAttachment = async (
  fileInfoId: string
): Promise<{
  status: string;
  message: string;
  statusCode: number;
}> => {
  try {
    const response = await axios.delete(
      `${process.env.NEXT_PUBLIC_API_URL}/users/submissions/file/${fileInfoId}`,
      {
        withCredentials: true,
      }
    );
    return response.data;
  } catch (error) {
    console.error('Error deleting attachment:', error);
    throw error;
  }
};
