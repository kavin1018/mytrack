import axios from 'axios';
import { constants as c } from '@mmhe/core';

type AppId = c.AppId;
const appId: AppId = 'eHRD';

export interface Item {
  id: any;
  DeductionTemplateId: number;
  TemplateName: string;
  IsFinalData: number;
  FileInfoId: number;
  CreatedBy: string;
  CreatedDate: string;
  ModifiedBy: string;
  ModifiedDate: string;
}

interface ApiResponse {
  status: string;
  message: string;
  statusCode: number;
  data: Item;
}

export const getAllItems = async () => {
  const response = await axios.get<any>(
    `${process.env.NEXT_PUBLIC_API_URL}/admin/deduction-sap-template`,
    {
      withCredentials: true,
    }
  );
  return response.data.data;
};

export const createItem = async (data: any) => {
  const response = await axios.post<any>(
    `${process.env.NEXT_PUBLIC_API_URL}/admin/sap-template/deduction`,
    data,
    { withCredentials: true }
  );
  return response.data;
};

export const updateItem = async (id: number, data: any) => {
  const response = await axios.put<any>(
    `${process.env.NEXT_PUBLIC_API_URL}/admin/deduction-sap-template/update-finaldata/${id}`,
    data,
    { withCredentials: true }
  );
  return response.data;
};

export const getFileInfo = async (fileInfoId: string)=> {
  try {
    const response = await axios.get(
      `${process.env.NEXT_PUBLIC_API_URL}/file-info/${fileInfoId}`,
      {
        withCredentials: true,
      }
    );

    return response.data;
  } catch (error) {
    console.error('Error fetching file info:', error);
    throw error;
  }
};

export const deleteItem = async (id: number) => {
  const response = await axios.delete<any>(
    `${process.env.NEXT_PUBLIC_API_URL}/admin/sap-template/deduction/delete/${id}`,
    {
      withCredentials: true,
    }
  );
  return response.data;
};