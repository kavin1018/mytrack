import axios from 'axios';
import { constants as c } from '@mmhe/core';

type AppId = c.AppId;
const appId: AppId = 'eHRD';

export interface Item {
  department: any;
  position: any;
  staffName: any;
  employeeName: any;
  EligibleStaffs: any;
  ProgramName: string;
  ProgramId: number;
  actions: any;
  id: number;
  Name: string;
  LBVFEligibleId: number;
  EmployeeId: number;
  EmployeeName: string;
  LBVFProgramId: string;
  Status: string;
  Description: string;
  CreatedBy: any;
  CreatedDate: string;
  ModifiedBy: string;
  ModifiedDate: string;
  addLink: string;
  isPlayEnabled: boolean;
}

export interface AddStaff {
  isExisting: boolean | undefined;
  actions: any;
  isSelected?: boolean;

  id: string;
  selected: boolean;
  EmployeeId: any;
  programId?: string;
  EmployeeNo: number;
  Name: string;
  NTAccount: string;
  Email: string;
  DesignationCode: string;
  DepartmentCode: string;
  CostCentreCode: string;
  eType: string;
  eMStatus: string;
  Status: string;
  Designation: string;
  Department: string;
  Division: string;
  Grade: string;
  GroupId:Number;
  GroupName:string;
  disabled: boolean;
}

export interface CreateEditStaff {
  Employees: any;
  LBVFProgramId: string;
}

export interface Program {
  Questions: any;
}


interface ApiResponse {
  status: string;
  message: string;
  statusCode: number;
  data: Group[];
}

export interface Group {
  GroupId: number;
  GroupName: string;
  // Add other fields as needed
}

export interface MastersData {
  costCentreInfos: Array<{ CostCentreId: number; Description: string }>;
}

export const getAllItems = async (): Promise<Item[]> => {
  const response = await axios.get<{ data: Item[] }>(
    `${process.env.NEXT_PUBLIC_API_URL}/lbvf-eligible-staffs`,{
      withCredentials:true,
    }
  );
  return response.data.data;
};
// Updated getEmployees function with pagination support
export const getEmployees = async (
  page: number,
  pageSize: number,
  costCentreCode?: string,
  keyword?: string,
  sapdName?: any,
  eTypes?:any,
  
): Promise<{ data: AddStaff[]; totalCount: number }> => {
  const response = await axios.get<{ data: AddStaff[]; totalCount: number }>(
    `${process.env.NEXT_PUBLIC_API_URL}/employees`,
    {
      params: {
        page,
        pageSize,
        costCentreCode,
        keyword,
        sapdName,
        eTypes
        
      },
      withCredentials:true,
    }
  );

  return {
    data: response.data.data,
    totalCount: response.data.totalCount,
  };
};


export const getExcludeEmployees = async (
  page: number,
  pageSize: number,
  costCentreCode?: string,
  keyword?: string,
  programId?: number,
  groupId?:number,
  
): Promise<{ data: AddStaff[]; totalCount: number }> => {
  const response = await axios.get<{ data: AddStaff[]; totalCount: number }>(
    `${process.env.NEXT_PUBLIC_API_URL}/employees/exclude`,
    {
      params: {
        page,
        pageSize,
        costCentreCode,
        keyword,
        programId, // Include programId as a query parameter
        groupId
        
      },
      withCredentials:true,
    }
  );

  return {
    data: response.data.data,
    totalCount: response.data.totalCount,
  };
};



export const getEmployeeDetails = async (employeeId: string) => {
  try {
      const response = await axios.get(`${process.env.NEXT_PUBLIC_API_URL}/admin/employees/${employeeId}`);
      return response.data;
  } catch (error) {
      console.error('Error fetching employee details:', error);
      throw error;
  }
};

export const getItem = async (itemId: string): Promise<Item> => {
  const response = await axios.get<{ data: Item }>(
    `${process.env.NEXT_PUBLIC_API_URL}/lbvf-eligible-staffs/${itemId}`,
    {
      withCredentials:true,
    }
  );
  return response.data.data;
};

// Create Api
export const createItem = async (
  itemData: Omit<CreateEditStaff, 'LBVFProgramId'>
): Promise<CreateEditStaff> => {
  const response = await axios.post<CreateEditStaff>(
    `${process.env.NEXT_PUBLIC_API_URL}/lbvf-eligible-staffs`,
    itemData,
    {
      withCredentials:true,
    }
  );
  return response.data;
};

// Edit Api
export const updateItem = async (
  itemId: string,
  itemData: Partial<Item>
): Promise<Item> => {
  const response = await axios.put<Item>(
    `${process.env.NEXT_PUBLIC_API_URL}/lbvf-eligible-staffs/${itemId}`,
    itemData,
    {
      withCredentials:true,
    }
  );
  return response.data;
};

// Delete Api
export const deleteItem = async (programId: number, employeeId: string) => {
  const response = await axios.delete(
    `${process.env.NEXT_PUBLIC_API_URL}/lbvf-eligible-staffs/${programId}?employeeId=${employeeId}`,
    {
      withCredentials:true,
    }
  );
  return response.data;
};
// get masters
export const getMasters = async (): Promise<MastersData[]> => {
  const response = await axios.get<{ data: MastersData[] }>(
    `${process.env.NEXT_PUBLIC_API_URL}/masters`,
    {
      withCredentials:true,
    }
  );
  return response.data.data;
};


// get groupName
export const getGroupName = async (
  ProgramId:number
): Promise<Group[]> => {
  try {
    const response = await axios.get<ApiResponse>(
      `${process.env.NEXT_PUBLIC_API_URL}/programs/group/${ProgramId}`,
      { withCredentials: true }
    );
    return response.data.data;
  } catch (error) {
    console.error('Error fetching programs:', error);
    throw error;
  }
};
