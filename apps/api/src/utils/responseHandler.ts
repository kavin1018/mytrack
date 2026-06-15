interface ApiResponse {
    status: string;
    message: string;
    statusCode: number;
    totalCount?: number;
    data?: any;
    error?: any;
    query?: {
      page: number;
      pageSize: number;
      keyword: string;
      sortBy: string;
      orderBy: string;
    };
  }
  
  const successResponse = (message: string, data: any, statusCode: number = 200, totalCount: number = 0): ApiResponse => {
    return {
      status: "success",
      message,
      statusCode,
      totalCount,
      data,      
    };
  };
  
  const getResponse = (message: string, data: any = null, statusCode: number = 200, page:number=0, pageSize:number=0,totalCount:number=0, keyword:any=null, sortBy:any=null,orderBy:any=null): ApiResponse => {
    return {
      status: "success",
      message,
      statusCode,
      totalCount,
      query:{
        page,
        pageSize,
        keyword,
        sortBy,
        orderBy
      },
      data      
    };
  };

  const errorResponse = (message: string, error: any = null, statusCode: number = 500): ApiResponse => {
    return {
      status: "failed",
      message,
      statusCode,
      error,
    };
  };
  
 export { successResponse, errorResponse, getResponse };