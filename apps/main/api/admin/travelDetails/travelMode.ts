import axios from 'axios';
import { constants as c } from '@mmhe/core';

type AppId = c.AppId;
const appId: AppId = 'eHRD';

export interface Item {
  status: string;
  message: Item | PromiseLike<Item>;
  id: string;
  TravelModeId: number;
  TravelMode:string;
  ModifiedOn:any;
  Status: number;
  ModifiedBy:string;
  CreatedDate:string;
  CreatedOn:any;
}

export interface CreateEditDimensions {
  TravelMode: string;
}

export interface UpdateStatusParams{
  Status:number;
}


export const getAllItems = async (
 
): Promise<{ data: Item[]; totalCount: number }> => {
  const response = await axios.get<{ data: Item[]; totalCount: number }>(
    `${process.env.NEXT_PUBLIC_API_URL}/admin/travelmode`,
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
  itemData: Omit<CreateEditDimensions, 'TravelModeId'>
): Promise<CreateEditDimensions> => {
  const response = await axios.post<CreateEditDimensions>(
    `${process.env.NEXT_PUBLIC_API_URL}/admin/travelmode`,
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
    `${process.env.NEXT_PUBLIC_API_URL}/admin/travelmode/${itemId}`,
    itemData,
    {
      withCredentials:true,
    }
  );
  return response.data;
};

export const deleteItem = async (itemId: number) => {
  const response = await axios.delete(
    `${process.env.NEXT_PUBLIC_API_URL}/admin/travelmode/${itemId}`,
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
    `${process.env.NEXT_PUBLIC_API_URL}/admin/travelmode/${itemId}?Status=${itemData.Status}`,
    itemData,
    {
      withCredentials: true,
    }
  );
  return response.data;
};

export const getTravelModeItems = async (): Promise<{ data: Item[];}> => {
  const response = await axios.get<{ data: Item[];}>(
    `${process.env.NEXT_PUBLIC_API_URL}/admin/travelmode?Status=1`,
    { 
      withCredentials:true,
    }
  );
  console.log('getTravelModeItems',response.data.data)
  return {
    data: response.data.data,
  };
};

export const getTravelModeId = async (): Promise<{ data: Item[];}> => {
  const response = await axios.get<{ data: Item[];}>(
    `${process.env.NEXT_PUBLIC_API_URL}/admin/travelmode`,
    {
      withCredentials:true,
    }
  );
  return {
    data: response.data.data,
  };
};

export interface TrOption{
  value: string;  
  label: string;
}

export const getTravelModeData = async (): Promise<TrOption[]> => {
    const response = await axios.get<{ data: TrOption[] }>(
      `${process.env.NEXT_PUBLIC_API_URL}/admin/travelmode?Status=1`,
      {
        withCredentials:true,
      }
    );
    return response.data.data.map((item: any) => ({
      value: String(item.TravelModeId),  // Convert to string since your state is string
      label: item.TravelMode
    }));
  };