import axios from 'axios';
import { constants as c } from '@mmhe/core';

type AppId = c.AppId;
const appId: AppId = 'eTR';

export interface Item {
  PermissionIds: never[];
  EmployeeIds: never[];
  EmployeeName: any;
  EmployeeId: any;
  EmployeeRoleId: any;
  IsHR: any;
  IsApprover: any;
  RoleName: string;
  CostCentreCodes: string;
  EmployeeRole?: {
    EmployeeRoleId: number;
    EmployeeId: number;
    RoleId: number;
    Status: number;
    CreatedBy: number;
    ModifiedBy: number;
    CreatedDate: string;
    ModifiedDate: string;
    EmployeeName: string;
  }[];
  Role: any;
  status: string;
  message: Item | PromiseLike<Item>;
  id: string;
  RoleId: number;
  Name: string;
  Department: string;
  DepartmentName: string;
  Employees: any;
  Description: string;
  ModifiedBy: string;
  ModifiedDate: any;
  Status: string;
  ModifiedDateFormat: string;
  CreatedDateFormat: string;
  CreatedBy: string;
  CreatedDate: any;
  EmployeeCounts: any;
  PermissionCounts: any;
}

export interface CreateEditDimensions {
  Name: string;
}

export const getAllItems = async (
  page: number,
  pageSize: number,
  keyword: string,
  sortBy: string = 'RoleId',
  orderBy: string = 'desc',
  roleId?: string
): Promise<{ data: any; totalCount: number }> => {
  const response = await axios.get<{ data: any; totalCount: number }>(
    `${process.env.NEXT_PUBLIC_API_URL}/admin/employee-role`,
    {
      params: {
        page,
        pageSize,
        keyword,
        sortBy,
        orderBy,
        roleId,
      },
      withCredentials: true,
    }
  );
  return {
    data: response.data.data,
    totalCount: response.data.totalCount,
  };
};

export const getEmployeeAllItems = async (
  page: number,
  pageSize: number,
  keyword?: string
): Promise<{ data: Item[]; totalCount: number }> => {
  const response = await axios.get<{ data: Item[]; totalCount: number }>(
    `${process.env.NEXT_PUBLIC_API_URL}/admin/employee-role`,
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
  itemData: Omit<CreateEditDimensions, 'RoleId'>
): Promise<CreateEditDimensions> => {
  const response = await axios.post<CreateEditDimensions>(
    `${process.env.NEXT_PUBLIC_API_URL}/admin/role`,
    itemData,
    {
      withCredentials: true,
    }
  );
  return response.data;
};

export const updateRoleItem = async (
  itemId: number,
  itemData: Partial<CreateEditDimensions>
): Promise<CreateEditDimensions> => {
  const response = await axios.put<CreateEditDimensions>(
    `${process.env.NEXT_PUBLIC_API_URL}/admin/role/${itemId}`,
    itemData,
    {
      withCredentials: true,
    }
  );
  return response.data;
};

export const createRoleItem = async (
  itemData: Partial<CreateEditDimensions>
): Promise<CreateEditDimensions> => {
  const response = await axios.post<CreateEditDimensions>(
    `${process.env.NEXT_PUBLIC_API_URL}/admin/employee-role`,
    itemData,
    {
      withCredentials: true,
    }
  );
  return response.data;
};

// New Update API
export const updateItem = async (
  itemId: number,
  itemData: Partial<CreateEditDimensions>
): Promise<CreateEditDimensions> => {
  const response = await axios.put<CreateEditDimensions>(
    `${process.env.NEXT_PUBLIC_API_URL}/admin/employee-role/${itemId}`,
    itemData,
    {
      withCredentials: true,
    }
  );
  return response.data;
};

export interface Department {
  ContentVersionId: number;
  Name: string;
  id: number;
  CostCentreCode: string;
  Department: string;
  Status: number;
  CreatedBy: number;
  ModifiedBy: number;
  CreatedDate: string | null;
  ModifiedDate: string;
}

export interface DepartmentOption {
  CostCentreCode: string;
  Department: string;
}

// In your API file
export interface RolePermissionDetail {
  RolePermissionId: number;
  RoleId: number;
  PermissionId: number;
  Permission: {
    PermissionId: number;
    Name: string;
    ModuleId: number;
  };
}

export interface RoleDetail {
  RoleId: number;
  Name: string;
  Role: any;
  Department: string;
  Description: string;
  RolePermission: RolePermissionDetail[];
}

export const getRolePermissions = async (
  roleId: number
): Promise<RoleDetail> => {
  try {
    const response = await axios.get(
      `${process.env.NEXT_PUBLIC_API_URL}/admin/employee-role/${roleId}`,
      {
        withCredentials: true,
      }
    );
    return response.data.data;
  } catch (error) {
    console.error('Error fetching role permissions:', error);
    throw error;
  }
};

export const getAllRoles = async (
  page?: number,
  pageSize?: number,
  sortBy?: string,
  orderBy?: string,
): Promise<{ data: any; totalCount: number }> => {
  try {
    const response = await axios.get(
      `${process.env.NEXT_PUBLIC_API_URL}/admin/role`,
      {
        params: {
          page,
          pageSize,
          sortBy,
          orderBy,
        },
        withCredentials: true,
      }
    );
    return {
      data: response.data.data,
      totalCount: response.data.totalCount,
    };
  } catch (error) {
    console.error('Error fetching role permissions:', error);
    throw error;
  }
};


export const getRoleById = async (roleId: number): Promise<RoleDetail> => {
  try {
    const response = await axios.get(
      `${process.env.NEXT_PUBLIC_API_URL}/admin/role/${roleId}`,
      {
        withCredentials: true,
      }
    );
    return response.data.data;
  } catch (error) {
    console.error('Error fetching role permissions:', error);
    throw error;
  }
};

export const getDepartments = async (): Promise<DepartmentOption[]> => {
  const response = await axios.get<{ data: DepartmentOption[] }>(
    `${process.env.NEXT_PUBLIC_API_URL}/employees/department?Status=1`,
    {
      withCredentials: true,
    }
  );
  return response.data.data;
};

export interface PermissionModule {
  ModuleId: number;
  ModuleName: string;
  page: {
    id: number;
    Name: string;
  }[];
}

export interface PermissionItem {
  moduleId: number;
  moduleName: string;
  pages: {
    id: number;
    name: string;
    createPermission: boolean;
    readPermission: boolean;
    updatePermission: boolean;
    editPermission: boolean;
    deletePermission: boolean;
  }[];
}
export const getPermissions = async () => {
  const response = await axios.get<{ data: PermissionModule[] }>(
    `${process.env.NEXT_PUBLIC_API_URL}/admin/permission`,
    {
      withCredentials: true,
    }
  );
  return response.data.data;
};

export const deleteItem = async (itemId: number) => {
  const response = await axios.delete(
    `${process.env.NEXT_PUBLIC_API_URL}/admin/employee-role/${itemId}`,
    {
      withCredentials: true,
    }
  );
  return response.data;
};

export const deleteRoleItem = async (itemId: number) => {
  const response = await axios.delete(
    `${process.env.NEXT_PUBLIC_API_URL}/admin/role/${itemId}`,
    {
      withCredentials: true,
    }
  );
  return response.data;
};

export interface UpdateStatusItem {
  id:number
  Status: number | string;
}
export const updateStatusItem = async (
  itemId: number,
  itemData: Partial<UpdateStatusItem>
): Promise<UpdateStatusItem> => {
  const response = await axios.put<UpdateStatusItem>(
    `${process.env.NEXT_PUBLIC_API_URL}/admin/employee-role/status/${itemId}`,
    itemData,
    {
      withCredentials: true,
    }
  );
  return response.data;
};

export const updateRoleStatusItem = async (
  itemId: number,
  itemData: Partial<UpdateStatusItem>
): Promise<UpdateStatusItem> => {
  const response = await axios.post<UpdateStatusItem>(
    `${process.env.NEXT_PUBLIC_API_URL}/admin/role/${itemId}`,
    itemData,
    {
      withCredentials: true,
    }
  );
  return response.data;
};
