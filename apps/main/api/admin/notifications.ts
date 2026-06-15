import axios from 'axios';
import { constants as c } from '@mmhe/core';

type AppId = c.AppId;
const appId: AppId = 'eHRD';

export interface Item {
  EmailTemplateId: number;
  TemplateName: string;
  Subject: string;
  BodyTemplate: string;
  Status: string;
  CreatedBy: number; // Changed from string to number
  ModifiedBy: string;
  CreatedDate: any;
  ModifiedDate: any;
  ByMail: any; 
  ByInApp: any;
}


export interface CreateItemData {
  TemplateName: string;
  Subject: string;
  BodyTemplate: string;
  CreatedBy?: number;
  ModifiedBy?: number;
}

export interface Notification {
  EmailLoggerId: number;
  EmployeeId: number;
  FromEmail: string;
  ToEmail: string;
  EmailType: string;
  Subject: string;
  Message: string;
  EmailStatus: string;
  SentAt: string;
  IsRead: number;
  ReadAt: string;
}



interface NotificationResponse {
  status: string;
  message: string;
  statusCode: number;
  data: {
    IsRead: number;
    IsNotRead: number;
    NotificationList: Notification[];
  };
}

export const getAllItems = async (
  page: number,
  pageSize: number,
  keyword?: string,
  sortBy: string = 'EmailTemplateId',
  orderBy: string = 'desc',
): Promise<{ data: Item[]; totalCount: number }> => {
  const response = await axios.get<{ data: Item[]; totalCount: number }>(
    `${process.env.NEXT_PUBLIC_API_URL}/admin/email-template`,
    {
      params: {
        page,
        pageSize,
        keyword,
        sortBy,
        orderBy
      },
      withCredentials: true,
    }
  );
  return {
    data: response.data.data,
    totalCount: response.data.totalCount,
  };
};

//   Get item by Id (for edit)
export const getItem = async (itemId: string): Promise<Item> => {
  const response = await axios.get<{ data: Item }>(
    `${process.env.NEXT_PUBLIC_API_URL}/admin/email-templates/${itemId}`,
    {
      withCredentials: true,
    }
  );
  return response.data.data;
};


export const createItem = async (itemData: CreateItemData): Promise<Item> => {
  const response = await axios.post<Item>(
    `${process.env.NEXT_PUBLIC_API_URL}/admin/email-template`,
    itemData,
    {
      withCredentials: true,
    }
  );
  return response.data;
};

export const updateItem = async (
  itemId: string,
  itemData: Partial<CreateItemData>
): Promise<Item> => {
  const response = await axios.put<Item>(
    `${process.env.NEXT_PUBLIC_API_URL}/admin/email-template/${itemId}`,
    itemData,
    {
      withCredentials: true,
    }
  );
  return response.data;
};

// Delete Api
export const deleteItem = async (itemId: number) => {
  const response = await axios.delete(
    `${process.env.NEXT_PUBLIC_API_URL}/admin/email-template/${itemId}`,
    {
      withCredentials: true,
    }
  );
  return response.data;
};


// Navbar Notifications Dialog api's
export const getNotifications = async (): Promise<NotificationResponse> => {
  const response = await axios.get<NotificationResponse>(
    `${process.env.NEXT_PUBLIC_API_URL}/email-notification`,
    {
      withCredentials: true,
    }
  );
  return response.data;
};

export const notificationRead = async (
  itemId: string
): Promise<NotificationResponse> => {
  const response = await axios.put<NotificationResponse>(
    `${process.env.NEXT_PUBLIC_API_URL}/email-notification/${itemId}`,
    {},
    {
      withCredentials: true,
    }
  );
  return response.data;
};

// In your api/admin/notifications.ts file

// Add this interface
export interface NotificationModes {
  ByMail: number; // 1 or 0
  ByInApp: number; // 1 or 0
}

// Add this function
export const updateNotificationModes = async (id: string, modes: NotificationModes) => {
  try {
    const response = await axios.post(`${process.env.NEXT_PUBLIC_API_URL}/admin/email-template/${id}`, modes
      ,
      {
        withCredentials: true,
      }
    );
    return response.data;
  } catch (error) {
    throw error;
  }
};
