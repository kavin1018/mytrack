import axios from 'axios';
import { constants as c } from '@mmhe/core';

type AppId = c.AppId;
const appId: AppId = 'eHRD';

export interface Item {
  status: string;
  message: Item | PromiseLike<Item>;
  id: string;
  PurposeId: number;
  Purpose:string;
  Status: number;
  ModifiedBy:string;
  CreatedDate:string;
  CreatedOn:any;
}

export interface CreateEditDimensions {
  Purpose: string;
}

export interface UpdateStatusParams{
  Status:number;
}


export const getAllItems = async (
  
): Promise<{ data: Item[]; totalCount: number }> => {
  const response = await axios.get<{ data: Item[]; totalCount: number }>(
    `${process.env.NEXT_PUBLIC_ORIGIN}/mytravel/api/admin/purpose`,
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
  itemData: Omit<CreateEditDimensions, 'PurposeId'>
): Promise<CreateEditDimensions> => {
  const response = await axios.post<CreateEditDimensions>(
    `${process.env.NEXT_PUBLIC_ORIGIN}/mytravel/api/admin/purpose`,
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
    `${process.env.NEXT_PUBLIC_ORIGIN}/mytravel/api/admin/purpose/${itemId}`,
    itemData,
    {
      withCredentials:true,
    }
  );
  return response.data;
};

export const deleteItem = async (itemId: number) => {
  const response = await axios.delete(
    `${process.env.NEXT_PUBLIC_ORIGIN}/mytravel/api/admin/purpose/${itemId}`,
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
    `${process.env.NEXT_PUBLIC_ORIGIN}/mytravel/api/admin/purpose/${itemId}?Status=${itemData.Status}`,
    itemData,
    {
      withCredentials: true,
    }
  );
  return response.data;
};

export const getPurposeId = async (): Promise<{ data: Item[];}> => {
  const response = await axios.get<{ data: Item[];}>(
    `${process.env.NEXT_PUBLIC_ORIGIN}/mytravel/api/admin/purpose`,
    {
      withCredentials:true,
    }
  );
  console.log('getPurposeItems',response.data.data)
  return {
    data: response.data.data,
  };
};

export interface PurOption{
  value: string;  
  label: string;
}

export const getPurposeData = async (): Promise<PurOption[]> => {
    const response = await axios.get<{ data: PurOption[] }>(
      `${process.env.NEXT_PUBLIC_ORIGIN}/mytravel/api/admin/purpose?Status=1`,
      {
        withCredentials:true,
      }
    );
    return response.data.data.map((item: any) => ({
      value: String(item.PurposeId),  // Convert to string since your state is string
      label: item.Purpose
    }));
  };