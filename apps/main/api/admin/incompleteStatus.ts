import axios from 'axios';
import { constants as c } from '@mmhe/core';

type AppId = c.AppId;

export interface Item {
  status: string;
  message: Item | PromiseLike<Item>;
  id: string;
  IncompleteStatusId: number;
  IncompleteStatus:string;
  Reason:string;
  Justification:string
  IsAttachment:number;
  Status: number;
  ModifiedBy:any;
  CreatedDate:string;
  CreatedOn:any;
  ModifiedDate:any;
  ModifiedDateFormat?:any;
}

export interface CreateEditDimensions {
  IncompleteStatus: string;
  Reason:string;
  Justification:string
  IsAttachment:number;
}

export interface UpdateStatusParams{
  Status:number;
}

export const getAllItems = async (): Promise<{ data: Item[]; totalCount: number }> => {
  const response = await axios.get<{ data: Item[]; totalCount: number }>(
    `${process.env.NEXT_PUBLIC_API_URL}/admin/incomplete-status`,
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
  itemData: Omit<CreateEditDimensions, 'IncompleteStatusId'>
): Promise<CreateEditDimensions> => {
  const response = await axios.post<CreateEditDimensions>(
    `${process.env.NEXT_PUBLIC_API_URL}/admin/incomplete-status`,
    itemData,
    {
      withCredentials:true,
    }
  );
  return response.data;
};

export const updateItem = async (
  itemId: number,
  itemData: any
): Promise<CreateEditDimensions> => {
  const response = await axios.put<CreateEditDimensions>(
    `${process.env.NEXT_PUBLIC_API_URL}/admin/incomplete-status/${itemId}`,
    itemData,
    {
      withCredentials:true,
    }
  );
  return response.data;
};

export const deleteItem = async (itemId: number) => {
  const response = await axios.delete(
    `${process.env.NEXT_PUBLIC_API_URL}/admin/incomplete-status/${itemId}`,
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
    `${process.env.NEXT_PUBLIC_API_URL}/admin/incomplete-status/${itemId}?Status=${itemData.Status}`,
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
  DayStatusId: number;
  Name: string;
  }


export const getDayStatusTypes = async (): Promise<TypeOption[]> => {
    const response = await axios.get<{ data: TypeOption[] }>(
      `${process.env.NEXT_PUBLIC_API_URL}/admin/daystatus`,
      {
        withCredentials:true,
      }
    );
    return response.data.data;
  };