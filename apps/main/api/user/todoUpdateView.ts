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
  SubmissionID:any;
  TimeIn: string;
  TimeOut: string;
  Status: string;
  Reason: string;        // Add this
  Justification: string; // Add this
  Attachment: string;    // Add this
  ScheduleTimeIn:string;
  ScheduleTimeOut:string;
  referenceNo:any;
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
  SubmissionID: number;
  referenceNo: string;
  EmployeeID: string;
  EmployeeId:string;
  Name: string;
  Date: string;
  Day: string;
  OriginalTimeIn: string;
  OriginalTimeOut: string;
  OStatus: string;
  UpdatedTimeIn: string;
  UpdatedTimeOut: string;
  "T&A Status": string;
  TAStatus: string;
  Reason: string;
  Justification: string;
  Id: string;
  FileInfoId:any;
  ApproverFileInfoId?: any;
  // ... other fields
}

export interface DraftSubmissionResponse {
  status: string;
  message: string;
  statusCode: number;
  data: DraftSubmissionItem[];
}

// New function to get draft submissions
export const getDraftSubmissions = async (todoId: string): Promise<DraftSubmissionResponse> => {
  try {
    const response = await axios.get(
      `${process.env.NEXT_PUBLIC_API_URL}/users/todos/data`,
      {
        params: { todoId },
        withCredentials: true,
      }
    );
    return response.data;
  } catch (error) {
    console.error('Error fetching draft todos:', error);
    throw error;
  }
};



export interface AttendanceSubmissionPayload {
  Data: string; // JSON stringified array
  SubmissionStatus: 'Draft' | 'Submitted';
  IsBehalf: string;
  IsBehalfEmployeeId?: string;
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
    pageSize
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
      counts: response.data.data.count
    };
  } catch (error) {
    console.error('Error in getAllItems API call:', error);
    throw error;
  }
};

// Function to submit attendance data
// export const submissonViewAttendanceData = async (
//   payload: AttendanceSubmissionPayload,
//   fileAttachments?: { [rowId: string]: File[] } // New parameter for files
// ): Promise<AttendanceSubmissionResponse> => {
//   try {
//     // Create FormData instead of JSON payload
//     const formData = new FormData();
    
//     // Add all the text fields
//     formData.append('Data', payload.Data);
//     formData.append('SubmissionType', payload.SubmissionType);
//     formData.append('IsBehalf', payload.IsBehalf);
//     formData.append('ReferenceNo', payload.referenceNo);
    
//     // Only add IsBehalfEmployeeId if it exists in the payload
//     if (payload.IsBehalfEmployeeId) {
//       formData.append('IsBehalfEmployeeId', payload.IsBehalfEmployeeId);
//       console.log('Adding IsBehalfEmployeeId to FormData:', payload.IsBehalfEmployeeId);
//     } else {
//       console.log('IsBehalfEmployeeId not included in FormData');
//     }
    
//     // Add files as binary data
//     if (fileAttachments) {


//      Object.keys(payload).forEach(key => {
//   if (key.startsWith('ExistingFileId[')) {
//     const value = payload[key as keyof typeof payload];
    
//     if (value instanceof File || value instanceof Blob) {
//       // Append as binary
//       formData.append(key, value);
//     } else if (typeof value === 'string') {
//       // In case some entries are still string IDs
//       formData.append(key, value);
//     } else {
//       console.warn(`Unsupported type for ${key}:`, value);
//     }
//   }
// });

//       Object.entries(fileAttachments).forEach(([rowId, files]) => {
//         files.forEach((file, index) => {
//           if (index === 0) {
//             // First file uses the base key
//             formData.append(`File[${rowId}]`, file);
//           } else {
//             // Additional files use indexed keys
//             formData.append(`File[${rowId}]_${index}`, file);
//           }
//         });
//       });
//     }
    
//     const response = await axios.post<AttendanceSubmissionResponse>(
//       `${process.env.NEXT_PUBLIC_API_URL}/users/daily`,
//       formData,
//       {
//         headers: {
//           'Content-Type': 'multipart/form-data',
//         },
//         withCredentials: true,
//       }
//     );
    
//     return response.data;
//   } catch (error: any) {
//     console.error('Error submitting attendance data:', error);
    
//     // Handle different types of errors
//     if (error.response) {
//       return {
//         success: false,
//         message: error.response.data?.message || `Server error: ${error.response.status}`,
//         data: error.response.data
//       };
//     } else if (error.request) {
//       return {
//         success: false,
//         message: 'Network error: Unable to reach server'
//       };
//     } else {
//       return {
//         success: false,
//         message: error.message || 'An unexpected error occurred'
//       };
//     }
//   }
// };


export const submissonViewAttendanceData = async (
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
            throw new Error(`File ${file.name} is too large. Maximum size is 10MB.`);
          }
          
          const fieldName = index === 0 ? `File[${rowId}]` : `File[${rowId}]_${index}`;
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
        timeout: 30000,
        maxContentLength: 50 * 1024 * 1024,
        maxBodyLength: 50 * 1024 * 1024,
        onUploadProgress: (progressEvent) => {
          if (progressEvent.total) {
            const percentCompleted = Math.round((progressEvent.loaded * 100) / progressEvent.total);
            console.log(`Upload Progress: ${percentCompleted}%`);
          }
        },
      }
    );
    
    // Handle the actual API response format
    const apiResponse = response.data;
    
    return {
      success: apiResponse.status === 'success',
      message: apiResponse.message,
      data: apiResponse
    };
    
  } catch (error: any) {
    console.error('Error submitting attendance data:', error);
    
    if (error.code === 'ECONNABORTED') {
      return {
        success: false,
        message: 'Request timeout. Please try again with smaller files or check your connection.'
      };
    }
    
    if (error.response) {
      const errorData = error.response.data;
      return {
        success: false,
        message: errorData?.message || `Server error: ${error.response.status}`,
        data: errorData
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


// Interface for file info response
export interface FileInfoResponse {
  status: string;
  message: string;
  statusCode: number;
  data: {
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
export const getFileInfo = async (fileInfoId: string): Promise<FileInfoResponse> => {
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

 export const cancelDeleteItem = async (referenceNo:any, data: Partial<Item>): Promise<{ 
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
  