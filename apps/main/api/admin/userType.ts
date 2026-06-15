import axios from 'axios';
import { constants as c } from '@mmhe/core';

type AppId = c.AppId;
const appId: AppId = 'eHRD';


export interface Item {
  RoleandPermission: any;
  EmployeeId: number;
  EmployeeNo: string;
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
  Guid: string;
  "Employee Type": string;
  Role: string;
  EmployeeRole: any;
}

interface ApiResponse {
  status: string;
  message: string;
  statusCode: number;
  data: Item;
}

export const getUserRoleItems = async (itemId: string): Promise<Item> => {
  const response = await axios.get<ApiResponse>(
    `${process.env.NEXT_PUBLIC_API_URL}/user/${itemId}`,
    {
      withCredentials: true,
    }
  );
  return response.data.data;
};

export const getLoginUserRoleItems = async (): Promise<Item> => {
  const response = await axios.get<ApiResponse>(
    `${process.env.NEXT_PUBLIC_API_URL}/login`,
    {
      withCredentials: true,
    }
  );
  return response.data.data;
};