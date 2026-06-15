import axios from 'axios';

export interface CompanyApiItem {
  Emp_code?: string;
  Emp_Name?: string;
  EMAIL?: string;
  IC_NO?: string;
  CARD_NO?: string;
  CATE_CODE?: string;
  POST_CODE?: string;
  COM_CODE: string;
  CompanyName: string;
  SHIFT_TEAM?: string;
  // IS_VALID_STAFF?: boolean;
}

export interface CompanyApiResponse {
  status: string;
  message: string;
  statusCode: number;
  totalCount: number;
  data: CompanyApiItem[];
}

export interface CompanyItem {
  Emp_code?: string;
  COM_CODE: string;
  CompanyName: string;
}

export const getCompanyNames = async (
  companyCode?: string,
  page: number = 1,
  pageSize: number = 10
): Promise<{ data: CompanyItem[]; totalCount: number }> => {
  const params: any = {
    page,
    pageSize,
  };
  if (companyCode && companyCode.trim()) {
    params.companyCode = companyCode.trim();
  }

  const response = await axios.get<CompanyApiResponse>(
    `${process.env.NEXT_PUBLIC_API_URL}/companynames`,
    {
      params,
      withCredentials: true,
    }
  );

  const items: CompanyItem[] = (response.data?.data || []).map(item => ({
    Emp_code: (item as any).Emp_code,
    COM_CODE: item.COM_CODE,
    CompanyName: item.CompanyName,
  }));

  return { data: items, totalCount: response.data?.totalCount || items.length };
};


