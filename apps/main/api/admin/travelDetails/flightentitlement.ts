import axios from 'axios';
import { constants as c } from '@mmhe/core';

type AppId = c.AppId;
const appId: AppId = 'eHRD';

export interface Item {
  status: string;
  message: Item | PromiseLike<Item>;
  id: string;
  FlightEntitlementId: number;
  TravelTypeId:number;
  Entitlement:string;
  Grade:string;
  Status: number;
  ModifiedBy:string;
  CreatedDate:string;
  CreatedOn:any;
 ModifiedOn:any;
  TravelType?: {
    TravelTypeId: number;
    Status: number;
    CreatedBy: number;
    ModifiedBy: number;
    CreatedDate: string;
    ModifiedDate: string;
    Type: string;
  }[];
}

export interface CreateEditDimensions {
  Entitlement: string;
}

export interface UpdateStatusParams{
  Status:number;
}


export const getAllItems = async (
 
): Promise<{ data: Item[]; totalCount: number }> => {
  const response = await axios.get<{ data: Item[]; totalCount: number }>(
    `${process.env.NEXT_PUBLIC_API_URL}/admin/flightentitlement`,
    {
  
      withCredentials:true,
    }
  );
  return {
    data: response.data.data,
    totalCount: response.data.totalCount,
  };
};


export interface CompanyOption {
    value: string;  // Changed to number
    label: string;
  }

  export interface CompanyResponse {
    status: string;
    message: string;
    statusCode: number;
    data: Company[];
  }

  export interface Company {
    TravelTypeId:string;
    Type:string;
  }
  
  export const getTravelTypeData = async (): Promise<CompanyOption[]> => {
    const response = await axios.get<CompanyResponse>(
      `${process.env.NEXT_PUBLIC_API_URL}/admin/traveltype?Status=1`,
      {
        withCredentials: true,
      }
    );
    
    return response.data.data.map((company) => ({
      value: company.TravelTypeId, 
      label: company.Type
    }));
  };

  


export const createItem = async (
  itemData: Omit<CreateEditDimensions, 'FlightEntitlementId'>
): Promise<CreateEditDimensions> => {
  const response = await axios.post<CreateEditDimensions>(
    `${process.env.NEXT_PUBLIC_API_URL}/admin/flightentitlement`,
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
    `${process.env.NEXT_PUBLIC_API_URL}/admin/flightentitlement/${itemId}`,
    itemData,
    {
      withCredentials:true,
    }
  );
  return response.data;
};

export const deleteItem = async (itemId: number) => {
  const response = await axios.delete(
    `${process.env.NEXT_PUBLIC_API_URL}/admin/flightentitlement/${itemId}`,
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
    `${process.env.NEXT_PUBLIC_API_URL}/admin/flightentitlement/${itemId}?Status=${itemData.Status}`,
    itemData,
    {
      withCredentials: true,
    }
  );
  return response.data;
};

export interface EntOption{
  value: string;  
  label: string;
}

export const getFlightEntitlementData = async (): Promise<EntOption[]> => {
    const response = await axios.get<{ data: EntOption[] }>(
      `${process.env.NEXT_PUBLIC_API_URL}/admin/flightentitlement?Status=1`,
      {
        withCredentials:true,
      }
    );
    return response.data.data.map((item: any) => ({
      value: String(item.FlightEntitlementId),  // Convert to string since your state is string
      label: item.Entitlement
    }));
  };
  export interface GradeOption {
    value: string;
    label: string;
  }
  
  export interface GradeResponse {
    status: string;
    message: string;
    statusCode: number;
    data: {
      gradeInfos: GradeInfo[];
    };
  }
  
  export interface GradeInfo {
    EmployeeId: number;
    Grade: string;
    Name: string;
  }
  
  export const getGradeData = async (): Promise<GradeOption[]> => {
    const response = await axios.get<GradeResponse>(
      `${process.env.NEXT_PUBLIC_API_URL}/masters`,
      {
        withCredentials: true,
      }
    );
    
    // Extract unique grades
    const grades = new Set<string>();
    response.data.data.gradeInfos.forEach(employee => {
      grades.add(employee.Grade);
    });
    
    // Convert to option format
    return Array.from(grades).map(grade => ({
      value: grade,
      label: `${grade}`
    }));
  };