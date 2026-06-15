import axios from 'axios';
import { constants as c } from '@mmhe/core';

type AppId = c.AppId;

export interface Item {
  status: string;
  message: Item | PromiseLike<Item>;
  id: string;
  ExcludeGradeId: number;
  Type:string;
  Reason:string;
  Justification:string
  IsAttachment:number;
  IsSalaryDeduction:number;
  Status: number;
  ModifiedBy:string;
  CreatedDate:string;
  CreatedOn:any;
}

export interface CreateEditDimensions {
  Type: string | any;
 
  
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
    `${process.env.NEXT_PUBLIC_API_URL}/admin/excludegrade`,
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
  itemData: Omit<CreateEditDimensions, 'ExcludeGradeId'>
): Promise<CreateEditDimensions> => {
  const response = await axios.post<CreateEditDimensions>(
    `${process.env.NEXT_PUBLIC_API_URL}/admin/excludegrade`,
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
    `${process.env.NEXT_PUBLIC_API_URL}/admin/excludegrade/${itemId}`,
    itemData,
    {
      withCredentials:true,
    }
  );
  return response.data;
};

export const deleteItem = async (itemId: number) => {
  const response = await axios.delete(
    `${process.env.NEXT_PUBLIC_API_URL}/admin/excludegrade/${itemId}`,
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
    `${process.env.NEXT_PUBLIC_API_URL}/admin/excludegrade/${itemId}?Status=${itemData.Status}`,
    itemData,
    {
      withCredentials: true,
    }
  );
  return response.data;
};

export interface TypeOption {
  Grade: string;
}

export const getGrade = async (): Promise<TypeOption[]> => {
  const response = await axios.get<{ 
    status: string;
    message: string;
    statusCode: number;
    data: {
      gradeInfos: { Grade: string }[];
      groupInfos: { eGroup: string }[];
    }
  }>(
    `${process.env.NEXT_PUBLIC_API_URL}/masters`,
    {
      withCredentials: true,
    }
  );
  return response.data.data.gradeInfos;
};