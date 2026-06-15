import axios from 'axios';
import { constants as c } from '@mmhe/core';

type AppId = c.AppId;
const appId: AppId = 'eHRD';

// Existing interfaces...
export interface Attachment {
  FileName: string;
  FileType: string;
  FileSize: number;
  File: any;
}

export interface Item {
  status: string;
  message: Item | PromiseLike<Item>;
  id: string;
  TravelId: number;
  ReferenceNo: string;
  EmployeeId: number;
  EmployeeName: string;
  PurposeId: number;
  CostAllocation: string;
  CostAllocationName: string;
  TravelTypeId: number;
  TravelTypeDetailId: number;
  Country: string;
  TravelFrom: string;
  TravelTo: string;
  StartDate: string;
  EndDate: string;
  Numberofdays: number;
  FlightEntitlementId: number;
  RequireAccomodation: boolean;
  RequireCashAdvance: number;
  CAAmountRequired: number;
  CADate: string;
  TravelRemarks: string;
  AttachmentId: number;
  Status: number;
  CreatedBy: string;
  CreatedDate: string;
  CreatedOn: any;
}

export interface CreateEditDimensions {
  TravelId: number;
  ReferenceNo: string;
  EmployeeId: number;
  EmployeeName: string;
  PurposeId: number;
  CostAllocation: string;
  TravelTypeId: number;
  TravelTypeDetailId: number;
  TravelFromCountry: string;
  TravelToCountry: string;
  TravelTo: string;
  StartDate: string;
  EndDate: string;
  Numberofdays: number;
  FlightEntitlementId: number;
  RequireAccomodation: string;
  RequireCashAdvance: number;
  CAAmountRequired: any;
  CADate: any;
  TravelRemarks: string;
  Attachments: Attachment[];
  // SaveType:string;
  // SubmissionType:string;
}

export interface ServiceProviderOption {
    id: number;
  value: string|number;
  label: string;
  FlightId: number;
  ProviderName: string;
  }

export const getProvider= async (): Promise<ServiceProviderOption[]> => {
    const response = await axios.get<{ data: ServiceProviderOption[] }>(
      `${process.env.NEXT_PUBLIC_API_URL}/admin/flight?Status=1`,
      {
        withCredentials:true,
      }
    );
    return response.data.data;
  };

export interface UpdateStatusParams {
  Status: number;
}

// Updated interface for approver based on new API response
export interface Approver {
  name: string;
  type: string;
  employeeId:any;
  status:any;
  Department:any;
  department:any;
  approverType:any;
  role:any;
  email:any;
  isCashAdvance?: boolean; // Make this optional if it might not always exist
}

// Updated ApproverResponse interface to match the new structure
export interface ApproverResponse {
  status: string;
  message: string;
  statusCode: number;
  data: Approver[];
}

// export const getApprovers = async (
//   employeeId: string,
//   costAllocation: string,
//   travelType: string,
//   requireCashAdvance?: number | null
// ): Promise<ApproverResponse> => {
//   const baseParams = {
//     EmployeeId: employeeId,
//     CostAllocation: costAllocation,
//     TravelType: travelType.replace(/\s+/g, '')
//   };

//   if (requireCashAdvance === 1) {
//     // Fetch both workflows and merge them
//     const [travelAdminApprovers, financeApprovers] = await Promise.all([
//       // Get travel approvers (no cash advance) - this gives Travel Admin
//       axios.get<ApproverResponse>(
//         `${process.env.NEXT_PUBLIC_API_URL}/dll/approvers`,
//         {
//           params: baseParams,
//           withCredentials: true,
//         }
//       ),
//       // Get cash advance approvers - this gives Finance Approver
//       axios.get<ApproverResponse>(
//         `${process.env.NEXT_PUBLIC_API_URL}/dll/approvers`,
//         {
//           params: {
//             ...baseParams,
//             RequireCashAdvance: 1
//           },
//           withCredentials: true,
//         }
//       )
//     ]);

//     // Merge both Travel Admin and Finance Approver workflows
//     return mergeApproverWorkflows(travelAdminApprovers.data, financeApprovers.data);
//   } else {
//     // Regular flow - no cash advance (Travel Admin only)
//     const response = await axios.get<ApproverResponse>(
//       `${process.env.NEXT_PUBLIC_API_URL}/dll/approvers`,
//       {
//         params: baseParams,
//         withCredentials: true,
//       }
//     );
//     return response.data;
//   }
// };

// // Helper function to merge approver workflows
// const mergeApproverWorkflows = (
//   travelAdminApprovers: ApproverResponse,
//   financeApprovers: ApproverResponse
// ): ApproverResponse => {
//   // Merge Travel Admin and Finance Approver workflows
//   // This ensures both Travel Admin (Level 3) and Finance Approver (Level 3) are included
//   return {
//     status: travelAdminApprovers.status,
//     message: "Travel Admin + Finance Approver workflow",
//     statusCode: travelAdminApprovers.statusCode,
//     data: [
//       ...travelAdminApprovers.data, // Includes Travel Admin
//       ...financeApprovers.data      // Includes Finance Approver
//     ]
//   };
// };


// export const getApprovers = async (
//   employeeId: string,
//   costAllocation: string,
//   travelType: string,
//   requireCashAdvance?: number | null // Make this optional or nullable
// ): Promise<ApproverResponse> => {
//   // Build params object conditionally
//   const params: any = {
//     EmployeeId: employeeId,
//     CostAllocation: costAllocation,
//     TravelType: travelType.replace(/\s+/g, '')
//   };
  
//    if (requireCashAdvance === 1) {
//     params.RequireCashAdvance = 1;
//   }
//   const response = await axios.get<ApproverResponse>(
//     `${process.env.NEXT_PUBLIC_API_URL}/dll/approvers`,
//     {
//       params,
//       withCredentials: true,
//     }
//   );
//   return response.data;
// };



// Existing API functions...
export const getAllItems = async (
  page: number,
  pageSize: number,
  keyword?: string
): Promise<{ data: Item[]; totalCount: number }> => {
  const response = await axios.get<{ data: Item[]; totalCount: number }>(
    `${process.env.NEXT_PUBLIC_API_URL}/user/travel`,
    {
      params: {
        page,
        pageSize,
        keyword,
      },
      withCredentials: true,
    }
  );
  return {
    data: response.data.data,
    totalCount: response.data.totalCount,
  };
};

export const createItem = async (
  itemData: Omit<CreateEditDimensions, 'TravelId'>
): Promise<CreateEditDimensions> => {
  const response = await axios.post<CreateEditDimensions>(
    `${process.env.NEXT_PUBLIC_API_URL}/user/travel`,
    itemData,
    {
      withCredentials: true,
    }
  );
  return response.data;
};


export interface UserData {
  EmployeeId: number;
  EmployeeNo: string;
  Name: string;
  NTAccount: string;
  Email: string;
  DesignationCode: string;
  DepartmentCode: string;
  CostCentreCode: string;
  PassNo: string;
  Designation: string;
  Department: string;
}

export interface UserDataResponse {
  status: string;
  message: string;
  statusCode: number;
  data: UserData;
}

// Add this function to fetch user data
export const getUserData = async (employeeId: string): Promise<UserDataResponse> => {
  const response = await axios.get<UserDataResponse>(
    `${process.env.NEXT_PUBLIC_API_URL}/users/${employeeId}`,
    {
      withCredentials: true,
    }
  );
  return response.data;
};

export const getCostCentres = async (): Promise<any> => {
  const response = await axios.get<{ data: any }>(
    `${process.env.NEXT_PUBLIC_API_URL}/masters`,
    {
      withCredentials:true,
    }
  );
  return response.data.data;
};

export const getApprovers = async (
  employeeId: string,
  costAllocation: string,
  travelType: string,
  requireCashAdvance?: number | null,
  costCentre?: string | null // Add new parameter for Cost Centre
): Promise<ApproverResponse> => {
  // Build params object conditionally
  const params: any = {
    EmployeeId: employeeId,
    CostAllocation: costAllocation,
    TravelType: travelType.replace(/\s+/g, '')
  };
  
  // Only add RequireCashAdvance parameter if it's explicitly 1
  if (requireCashAdvance === 1) {
    params.RequireCashAdvance = 1;
  }
  
  // Add CostCentre parameter only if CostAllocation is "Non-Project" and costCentre is provided
  if (costAllocation === "Non-Project" && costCentre) {
    params.CostCentre = costCentre;
  }
  
  const response = await axios.get<ApproverResponse>(
    `${process.env.NEXT_PUBLIC_API_URL}/dll/approvers`,
    {
      params,
      withCredentials: true,
    }
  );
  return response.data;
};

export const fetchApproversData = async (
  employeeId: string,
  costAllocation: string,
  travelType: string,
  requireCashAdvance: number | null,
  costCentre?: string | null // Add new parameter
) => {
  try {
    if (requireCashAdvance === 1) {
      // When cash advance is required, make two API calls
      const [normalWorkflow, cashAdvanceWorkflow] = await Promise.all([
        getApprovers(employeeId, costAllocation, travelType, undefined, costCentre), // Without cash advance
        getApprovers(employeeId, costAllocation, travelType, 1, costCentre) // With cash advance
      ]);
      
      return {
        normalWorkflow: normalWorkflow.data || [],
        cashAdvanceWorkflow: cashAdvanceWorkflow.data || [],
        showBothWorkflows: true
      };
    } else {
      // When no cash advance, make only one API call
      const normalWorkflow = await getApprovers(employeeId, costAllocation, travelType, undefined, costCentre);
      
      return {
        normalWorkflow: normalWorkflow.data || [],
        cashAdvanceWorkflow: [],
        showBothWorkflows: false
      };
    }
  } catch (error) {
    console.error('Error fetching approvers:', error);
    throw error;
  }
};

