import axios from 'axios';
import { constants as c } from '@mmhe/core';

type AppId = c.AppId;

export interface Item {
  status: string;
  message: Item | PromiseLike<Item>;
  id: string;
  ExcludeStaffId: number;
  EmployeeId:any;
  Name:string;
  Status: number;
  CreatedDate:string;
  ModifiedDate:any;
  ModifiedBy:any;
  CreatedOn:any;
}

export interface CreateEditDimensions {
    EmployeeIds: string; 
  
}

export interface UpdateStatusParams{
  Status:number;
}

export const getAllItems = async (
  page: number,
  pageSize: number,
  keyword?: string
): Promise<{ data: Item[]; totalCount: number }> => {
  const response = await axios.get<{ data: Item[]; totalCount: number }>(
    `${process.env.NEXT_PUBLIC_API_URL}/admin/excludestaff`,
    {
      params: {
        page,
        pageSize,
        keyword,
      },
      withCredentials:true,
    }
  );
  return {
    data: response.data.data,
    totalCount: response.data.totalCount,
  };
};


export const createItem = async (
  itemData: Omit<CreateEditDimensions, 'ExcludeStaffId'>
): Promise<CreateEditDimensions> => {
  const response = await axios.post<CreateEditDimensions>(
    `${process.env.NEXT_PUBLIC_API_URL}/admin/excludestaff`,
    itemData,
    {
      withCredentials:true,
    }
  );
  return response.data;
};

export const updateItem = async (
  itemId: number,
  itemData: Partial<CreateEditDimensions>
): Promise<CreateEditDimensions> => {
  const response = await axios.put<CreateEditDimensions>(
    `${process.env.NEXT_PUBLIC_API_URL}/admin/excludestaff/${itemId}`,
    itemData,
    {
      withCredentials:true,
    }
  );
  return response.data;
};

export const deleteItem = async (itemId: number) => {
  const response = await axios.delete(
    `${process.env.NEXT_PUBLIC_API_URL}/admin/excludestaff/${itemId}`,
    {
      withCredentials:true,
    }
  );
  return response.data;
};

export const updateStatusItem = async (
  itemId: number,
  itemData: Partial<UpdateStatusParams>
): Promise<UpdateStatusParams> => {
  const response = await axios.post<UpdateStatusParams>(
    `${process.env.NEXT_PUBLIC_API_URL}/admin/excludestaff/${itemId}?Status=${itemData.Status}`,
    itemData,
    {
      withCredentials: true,
    }
  );
  return response.data;
};

export interface TypeOption {
  id: number;
  value: string|number;
  label: string;
  IncompleteStatusId: number;
  IncompleteAttendanceType: string;
  }


export const getIncompleteAttendanceType = async (): Promise<TypeOption[]> => {
    const response = await axios.get<{ data: TypeOption[] }>(
      `${process.env.NEXT_PUBLIC_API_URL}/admin/incomplete-status?Status=1`,
      {
        withCredentials:true,
      }
    );
    return response.data.data;
  };