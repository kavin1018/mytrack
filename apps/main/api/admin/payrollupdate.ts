import axios from 'axios';
import { constants as c } from '@mmhe/core';

type AppId = c.AppId;
const appId: AppId = 'eHRD';

export interface Item {
  status: string;
  message: Item | PromiseLike<Item>;
  id: string;
  PayRollUpdateId: number;
  DateFrom:any;
  DateTo:any;
  Name:string;
  ClosingDate:any;
  PayrollStatus:string;
  Status: number;
  ModifiedBy:string;
  CreatedDate:string;
  CreatedOn:any;
}

export interface CreateEditDimensions {
  DateFrom: any;
  DateTo:any;
  ClosingDate:any;
  Name:string;
}

export interface UpdateStatusParams{
  Status:number;
}

export const getAllItems = async (): Promise<{ data: Item[]; totalCount: number }> => {
  const response = await axios.get<{ data: Item[]; totalCount: number }>(
    `${process.env.NEXT_PUBLIC_API_URL}/admin/payroll`,
    {
      withCredentials:true,
    }
  );
  return {
    data: response.data.data,
    totalCount: response.data.totalCount,
  };
};


export const createItem = async (
  itemData: Omit<CreateEditDimensions, 'PayRollUpdateId'>
): Promise<CreateEditDimensions> => {
  const response = await axios.post<CreateEditDimensions>(
    `${process.env.NEXT_PUBLIC_API_URL}/admin/payroll`,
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
    `${process.env.NEXT_PUBLIC_API_URL}/admin/payroll/${itemId}`,
    itemData,
    {
      withCredentials:true,
    }
  );
  return response.data;
};

export const deleteItem = async (itemId: number) => {
  const response = await axios.delete(
    `${process.env.NEXT_PUBLIC_API_URL}/admin/payroll/${itemId}`,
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
    `${process.env.NEXT_PUBLIC_API_URL}/admin/payroll/${itemId}?Status=${itemData.Status}`,
    itemData,
    {
      withCredentials: true,
    }
  );
  return response.data;
};

