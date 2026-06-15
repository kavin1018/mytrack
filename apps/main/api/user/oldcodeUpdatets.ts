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
  Name: string;
  Date: string;
  Day: string;
  OriginalTimeIn: string;
  OriginalTimeOut: string;
  OStatus: string;
  UpdatedTimeIn: string;
  UpdatedTimeOut: string;
  "T&A Status": string;
  Reason: string;
  Justification: string;
  Id: string;
  FileInfoId:any;
  // ... other fields
}

export interface DraftSubmissionResponse {
  status: string;
  message: string;
  statusCode: number;
  data: DraftSubmissionItem[];
}

// New function to get draft submissions
export const getDraftSubmissions = async (referenceNo: string): Promise<DraftSubmissionResponse> => {
  try {
    const response = await axios.get(
      `${process.env.NEXT_PUBLIC_API_URL}/users/submissions/data`,
      {
        params: { referenceNo },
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
  SubmissionType: 'Draft' | 'Submitted';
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

