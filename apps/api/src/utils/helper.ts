import { leaveCategories, leaveCategory, maritalStatus, religion } from "./../constants";
import Group from "../models/groups";
import Reference from "../models/references";
import moment from "moment-timezone";
interface SearchableObject {
  [key: string]: any;
}

// Assuming `getEmployeeById` is defined elsewhere and imported here
import { getEmployeeById } from '@utils/getEmployeebyId';
import CostCentreNew from "@root/models/costCentresNew";
import Employee from "@root/models/employees";
export const validateId = (id: any): { valid: boolean, numericId?: number } => {
    const numericId = Number(id);
    if (!id || isNaN(numericId)) {
      return { valid: false };
    }
    return { valid: true, numericId };
  };

  export const keywordFilter = (originalData:any,keyword :string):{filteredData:any} => {
  return keyword && typeof keyword === "string" && keyword.trim() !== ""
  ? originalData.filter((request:any) => {
      return Object.entries(request).some(([key, value]) => {
          if (typeof value === "string" && value.trim().length > 0) { 
              return value.toLowerCase().includes(keyword.toLowerCase().trim());
          } 
          return false;
      });
  })
  : originalData;
}
export const columnSorting = (originalData :any,sortColumn:string,sortOrder: "asc" | "desc") => {
  return originalData = originalData.sort((a:any, b:any) => {
    const aValue = a[sortColumn as keyof typeof a]; // ✅ Type assertion
    const bValue = b[sortColumn as keyof typeof b];
  
    if (typeof aValue === "string" && typeof bValue === "string") {
      return sortOrder === "asc"
        ? aValue.localeCompare(bValue) // Alphabetical order
        : bValue.localeCompare(aValue); // Reverse order
    } else if (typeof aValue === "number" && typeof bValue === "number") {
      return sortOrder === "asc" ? aValue - bValue : bValue - aValue;
    }
    return 0; // If values are not comparable, maintain order
  });
}
export const applySorting = (
    query: any, // The query object
    sortBy: string | undefined, // The field to sort by
    orderBy: string | undefined, // The sort order
    allowedFields: string[] // List of allowed fields for sorting
  ) => {
    // Default sorting field and order
    let sortField = 'CompetencyId';
    let sortOrder = 'asc';
  
    // Validate sortBy field
    if (sortBy && allowedFields.includes(sortBy)) {
      sortField = sortBy;
    }
  
    // Validate orderBy value
    if (orderBy && ['asc', 'desc'].includes(orderBy.toLowerCase())) {
      sortOrder = orderBy.toLowerCase();
    }
  
    // Apply sorting to the query
    return query.orderBy(sortField, sortOrder);
  };

export const paginateHelper = (page: any,pageSize:any): { pageNumber: number, perPage: number, offset:number } => {

    const pageNumber = parseInt(page as string, 10) || parseInt(process.env.PAGENO as string, 10);
    const perPage = parseInt(pageSize as string, 10) || parseInt(process.env.PAGELIMIT as string, 10);
    const offset = (pageNumber - 1) * perPage;

    return { pageNumber: pageNumber, perPage: perPage,offset:offset};
  };


export const sortHelper = (sortBy: string,orderBy:string,columns:any): { sortColumn: string, sortOrder: 'asc' | 'desc' } => {

    // Define allowed columns for sorting
    const allowedSortColumns = columns;
    const sortColumn = allowedSortColumns.includes(sortBy as string) ? String(sortBy) : columns[0];
    const sortOrder = orderBy === 'asc' ? 'asc' : 'desc';

    return { sortColumn: sortColumn, sortOrder: sortOrder};
  };


  export const pageSortHelper = ( req:any, columns:any ): {pageNumber: number, perPage: number, offset:number, sortColumn: string, sortOrder: 'asc' | 'desc'} => {

    const pageNumber = parseInt(req.page as string, 10) || parseInt(process.env.PAGENO as string, 10);
    const perPage = parseInt(req.pageSize as string, 10) || parseInt(process.env.PAGELIMIT as string, 10);
    const offset = (pageNumber - 1) * perPage;

    const allowedSortColumns = columns;
    const sortColumn = allowedSortColumns.includes(req.sortBy as string) ? String(req.sortBy) : columns[0];
    const sortOrder = req.orderBy === 'asc' ? 'asc' : 'desc';

    return { pageNumber: pageNumber, perPage: perPage,offset:offset, sortColumn: sortColumn, sortOrder: sortOrder};
  }



export const fetchAndFormatRecords = async (
  records: any[],
  dateFormat = "DD/MM/YYYY",
  includeEmployeeDetails = false
) => {
  let processedRecords = records;

  // If includeEmployeeDetails is true, fetch and merge employee data
  if (includeEmployeeDetails && records.length > 0) {
    try {
      // Get unique employee IDs from records
      const employeeIds = Array.from(new Set(
        records.map(record => record.EmployeeId || record.EmployeeID)
          .filter(Boolean)
      ));

      if (employeeIds.length > 0) {
        // Fetch employee data with joins (similar to getUpdatepayback)
        const employeeQuery = Employee.query()
          .select(
            'Employee.EmployeeId',
            'Employee.Grade',
            'Employee.eType',
            'Employee.DivisionCode',
            'Employee.DepartmentCode',
            'Employee.eGroup',
            'Employee.CostCentreCode',
            'Employee.SAPDName as Division',
            Employee.raw("Employee.CostCentreCode + '-' + c.Description as Department")
          )
          .leftJoin('CostCentreNew as c', 'Employee.CostCentreCode', 'c.OldCostCentreCode')
          .whereIn('Employee.EmployeeId', employeeIds);

        const employees = await employeeQuery;
        console.log('Employee query successful, records found:', employees.length);

        // Create employee lookup map
        const employeeMap = new Map(employees.map(emp => [emp.EmployeeId, emp]));

        // Get unique cost centre codes
        const costCentreCodes = Array.from(new Set(
          employees.map(emp => emp.CostCentreCode).filter(Boolean)
        ));

        // Fetch cost centre data from CostCentreNew table
        const costCentreQuery = CostCentreNew.query()
          .select('OldCostCentreCode', 'CostCentreCode', 'Description')
          .whereIn('OldCostCentreCode', costCentreCodes);

        const costCentres = await costCentreQuery;
        const costCentreMap = new Map(costCentres.map(cc => [cc.OldCostCentreCode, cc]));

        // Merge employee and cost centre data with records
        processedRecords = records.map(record => {
          const employeeId = record.EmployeeId || record.EmployeeID;
          const employee = employeeId ? employeeMap.get(employeeId) : null;
          const costCentre = employee ? costCentreMap.get(employee.CostCentreCode) : null;

          return {
            ...record,
            // Add/override employee details if found
            Division: employee?.Division || record.Division || '',
            Department: employee?.Department || record.Department || '',
            CostCenter: costCentre 
              ? `${costCentre.CostCentreCode} - ${costCentre.Description}` 
              : (record.CostCenter || ''),
          };
        });
      }
    } catch (error) {
      console.error('Error fetching employee details:', error);
      // Continue with original records if employee fetch fails
      processedRecords = records;
    }
  }

  // Fetch employee details for 'CreatedBy' and 'ModifiedBy'
  const modifiedByEmployees = await Promise.all(
    processedRecords.map(record => 
      record.ModifiedBy ? getEmployeeById(record.ModifiedBy) : Promise.resolve(null)
    )
  );
  const createdByEmployees = await Promise.all(
    processedRecords.map(record => 
      record.CreatedBy ? getEmployeeById(record.CreatedBy) : Promise.resolve(null)
    )
  );

  // Construct the response with formatted data and employee names
  return processedRecords.map((record, index) => ({
    ...record,
    ModifiedBy: modifiedByEmployees[index]?.Name || record.ModifiedBy || 'N/A',
    CreatedBy: createdByEmployees[index]?.Name || record.CreatedBy || 'N/A',
    ...(record.ConfirmationLetterFormatId !== undefined && {
      ConfirmationLetterFormat: record.ConfirmationLetterFormatId === 1 ? "Hard Copy" : "Soft Copy",
    }),
    ...(record.StartDate !== undefined && {
        StartDate: moment(record.StartDate, "YYYY-MM-DD").format(dateFormat),
        EndDate: moment(record.EndDate, "YYYY-MM-DD").format(dateFormat),
    }),
    ...(record.FirstLoginDate !== undefined && {
        FirstLoginDate: formatToUTC(record.FirstLoginDate),
        LastLoginDate: formatToUTC(record.LastLoginDate),
    }),
    ...(record.DateFrom !== undefined && {
        DateFrom: moment(record.DateFrom, "YYYY-MM-DD").format(dateFormat),
        DateTo: moment(record.DateTo, "YYYY-MM-DD").format(dateFormat),
        ClosingDate: moment(record.ClosingDate, "YYYY-MM-DD").format(dateFormat),
    }),
    ...(record.CreatedDate !== undefined && {
        CreatedDate: moment(record.CreatedDate, "YYYY-MM-DD").format(dateFormat),
        ModifiedDate: moment(record.ModifiedDate, "YYYY-MM-DD").format(dateFormat),
        CreatedDateFormat : record.CreatedDate,
        ModifiedDateFormat : record.ModifiedDate
    }),
    ...(record.CreatedOn !== undefined && {
        CreatedOn: moment(record.CreatedOn, "YYYY-MM-DD").format(dateFormat),
        ModifiedOn: moment(record.ModifiedOn, "YYYY-MM-DD").format(dateFormat),
    }),
    ...(record.ApprovalDate !== undefined && {
        ApprovalDate: record.ApprovalDate? moment(record.ApprovalDate, "YYYY-MM-DD").utc().format(dateFormat) : null,
    }),
    ...(record.SubmissionDate !== undefined && {
        SubmissionDate: record.SubmissionDate? moment(record.SubmissionDate, "YYYY-MM-DD").format(dateFormat) : null,
    }),
    ...(record.BroadcastDate !== undefined && {
        BroadcastDate: record.BroadcastDate? moment(record.BroadcastDate, "YYYY-MM-DD").format(dateFormat) : null,
        BroadcastTime: record.BroadcastTime ? moment(record.BroadcastTime).utc().format("HH:mm:ss") : null,
      }),
  }));
};
function formatToUTC(value: any): string {
  const utcDate = moment.utc(value);
  return `${utcDate.format('DD/MM/YYYY')} ${utcDate.format('HH:mm:ss')}`;
}



export const getReferenceNumber = async(requestId:number) => {
  // Get current date in Malaysia timezone and format components
  const currentDate = moment().tz('Asia/Kuala_Lumpur');
  const formattedYear = currentDate.format('YY');    // Gets last 2 digits of year
  const formattedMonth = currentDate.format('MM');   // Gets month as 2 digits
  
  const refNumber = `EL${formattedYear}${formattedMonth}-1234-${requestId}`;
  return refNumber;
}

async function getNextReferenceId(): Promise<number> {
  try {
    const firstDayOfMonth = moment().tz('Asia/Kuala_Lumpur').startOf('month').toDate();
    
    const latestRow = await Reference.query()
      .where('CreatedDate', '>=', firstDayOfMonth)
      .orderBy("ReferenceId", "desc")
      .first();

    return latestRow ? latestRow.MonthlyNo + 1 : 1; // Start from 1 if no records this month
  } catch (error) {
    console.error("Error fetching latest ID:", error);
    throw error;
  }
}

// async function getNextReferenceId(): Promise<number> {
//   try {
//     const latestRow = await Reference.query()
//       .orderBy("ReferenceId", "desc") // Order by id in descending order
//       .first(); // Fetch the latest row

//     const latestId = latestRow ? latestRow.ReferenceId : 1; // Use 1 if no rows exist
//     const nextId = latestId + 1; // Increment the ID
//     return nextId;
//   } catch (error) {
//     console.error("Error fetching latest ID:", error);
//     throw error;
//   }
// }
async function saveReferenceNo(referenceNo: string,monthlyNo:number): Promise<number> {
  try {
    const insertRow = await Reference.query().insert({
                                    ReferenceNo: referenceNo,
                                    MonthlyNo: monthlyNo
                                  });
    
    return insertRow.ReferenceId;
  } catch (error) {
    console.error("Error insert latest ID:", error);
    throw error;
  }
};

export const getNewReferenceNo = async(referenceType:string) => {
   // Get current date in Malaysia timezone
   const currentDate = moment().tz('Asia/Kuala_Lumpur');
 
   // Format year and month using moment
   const formattedYear = currentDate.format('YY');    // Gets last 2 digits of year
   const formattedMonth = currentDate.format('MM');   // Gets month as 2 digits
 
   const nextReferenceId = await getNextReferenceId();
   const formattedRefId = nextReferenceId.toString().padStart(6, '0');
 
   let refNumber:string = 'N/A';
   switch(referenceType){
    case 'TA':
      refNumber = `TA${formattedYear}${formattedMonth}-${formattedRefId}`;
      break;
    case 'CHANGEAPPROVER':
      refNumber = `CA${formattedYear}${formattedMonth}-${formattedRefId}`;
      break;
    default:
      refNumber = 'N/A';
   }

   await saveReferenceNo(refNumber, nextReferenceId);
   return refNumber;
}

export const getLoginEmployeeId = (res: any): { empId: number } => {
  let empId:any;
  const localUser = res.locals?.user;
  empId =  localUser ? localUser.employee.employeeId:0;
  return empId;
};

export const getYear = (dateString: string): { year: number } => {
  try {
    // Split the date string
    const parts = dateString.split('-');
    // Ensure we have exactly 3 parts
    if (parts.length !== 3) {
      throw new Error('Invalid date format');
    }


    const numbers = parts.map(Number);
    if (numbers.length !== 3 || numbers.some(isNaN)) {
      throw new Error('Invalid date format');
    }
    const year = numbers[0]! > 31 ? numbers[0]! : numbers[2]!;

    if (isNaN(year) || year < 1900 || year > 9999) {
      throw new Error('Invalid year');
    }

    return { year };
  } catch (error) {
    throw new Error('Invalid date format');
  }
};

// export const getYear = (dateString: string): { year: number } => {
//   // Split the date string (assuming format 'DD-MM-YYYY')
//   const parts = dateString.split('-');

//   // Ensure we have exactly 3 parts
//   if (parts.length !== 3) {
//     throw new Error('Invalid date format');
//   }

//   // Convert to numbers and ensure all are valid
//   const year = Number(parts[0]);
//   const month = Number(parts[1]);
//   const day = Number(parts[2]);

//   // Check if day, month, or year is NaN (invalid number)
//   if (isNaN(day) || isNaN(month) || isNaN(year)) {
//     throw new Error('Invalid date format');
//   }

// return {year};
// };

export const excelDateToJSDate = (serial: number): { date: string } => {
    const date = new Date((serial - 25569) * 86400 * 1000);
    const formattedDate = date.toISOString().split('T')[0] ?? ''; // Ensure string fallback
    return { date: formattedDate };
};


// Utility function to replace placeholders in the template
export function replaceTemplatePlaceholders(template: string, values: { [key: string]: string }): string {
  return template.replace(/{{(.*?)}}/g, (_, key) => {
    return values[key.trim()] || '';  // Replace with the value or empty string if key is not found
  });
}

export const getLoginRole = (user: any): { empRole: string } => {

  const profile = user?.profile;

  let empRole:any;

  if(profile){
    empRole = 'role' in profile ? profile['role'] : null;  
  }
  
  return empRole;

};

export function getReligionByKey(key: string): string | undefined {
  return religion[key as keyof typeof religion];
}

export function getMaritalStatusByKey(key: string): string | undefined {
  return maritalStatus[key as keyof typeof maritalStatus];
}

export function calculateServicePeriod(doj: Date, doe: Date): string {
  if(!doj || !doe){
    return '';
  }
  const startDate = new Date(doj);
  const endDate = new Date(doe);

  let years = endDate.getFullYear() - startDate.getFullYear();
  let months = endDate.getMonth() - startDate.getMonth();
  let days = endDate.getDate() - startDate.getDate();

  // Adjust months and years if needed
  if (days < 0) {
      months -= 1;
      days += new Date(endDate.getFullYear(), endDate.getMonth(), 0).getDate();
  }
  if (months < 0) {
      years -= 1;
      months += 12;
  }

  return `${years} Year(s), ${months} month(s), ${days} day(s)`;
}

export function calculateServiceDays(doj: Date, doe: Date): number {
  if(!doj || !doe){
    return 0;
  }
  const startDate = new Date(doj);
  const endDate = new Date(doe);

   // Calculate total service days
   const totalMilliseconds = endDate.getTime() - startDate.getTime();
   const totalServiceDays = Math.floor(totalMilliseconds / (1000 * 60 * 60 * 24)); // Convert milliseconds to days

   return totalServiceDays;
}


export async function getCurrentGroupForEmployee(empId: number) {
  const currentDate = moment().tz('Asia/Kuala_Lumpur').toDate(); 

  const currentGroup = await Group.query()
    .where('EmployeeID', empId)                       // Match specific EmployeeID
    .where('StartDate', '<=', currentDate)            // StartDate is on or before today
    .andWhere(builder => {
      builder
        .where('EndDate', '>=', currentDate)          // EndDate is on or after today
        .orWhereNull('EndDate');                      // OR EndDate is null (ongoing)
    })
    .orderBy('StartDate', 'desc')                     // Order by StartDate descending to get the latest
    .first();                                         // Get only the first result

  return currentGroup?.Group || undefined;
}

export function getLeaveCategoryByKey(key: number): number | undefined {
  return Object.keys(leaveCategory).map(Number).find(k => k === key);
}



// Optimized function to get category key-value pairs
export function getLeaveCategoriesByKeys(keys: number[]): Partial<Record<number, string>> {
  return keys.reduce((acc, key) => {
    if (leaveCategories[key]) {
      acc[key] = leaveCategories[key]; // No need for type assertion
    }
    return acc;
  }, {} as Partial<Record<number, string>>);
}

export async function calculateDays(startDate: string, endDate: string) {
  const leaveStartDate = moment(startDate, "DD/MM/YYYY");
  const leaveEndDate = moment(endDate, "DD/MM/YYYY");

  const diffInDays = leaveEndDate.diff(leaveStartDate, "days");
  return diffInDays;
}

export const generate = (): string => {
  const now = new Date();
  
  // Get date and month
  const date = now.getDate().toString().padStart(2, '0'); // Get day of the month (01-31)
  const month = (now.getMonth() + 1).toString().padStart(2, '0'); // Get month (01-12)
  
  // Get minutes in 24-hour format
  const minutes = now.getMinutes().toString().padStart(2, '0'); // Get minutes (00-59)
  
  // Get seconds
  const seconds = now.getSeconds().toString().padStart(2, '0'); // Get seconds (00-59)
  
  // Combine date, month, minutes, and seconds
  return `${date}${month}${minutes}${seconds}`; // Example: "260324"
};


export const FormToAgeing = (startDate: any | Date, endDate: any | Date): number => {
  const start = new Date(startDate);
  const end = endDate ? new Date(endDate) : new Date(); // Default to current date

  if (isNaN(start.getTime())) {
    console.warn("Invalid startDate provided to FormToAgeing function.");
    return 0;
  }

  // Ensure correct order: Ageing = endDate - startDate
  const diffTime = end.getTime() - start.getTime();
  const diffDays = Math.floor(diffTime / (1000 * 60 * 60 * 24));

  return Math.max(diffDays, 0); // Ensure non-negative result
};

export const searchAcrossAllKeys = <T extends SearchableObject>(data: T[],keyword?: string | null): T[] => {
  // Return original data if keyword is empty or not a string
  if (!keyword || typeof keyword !== 'string') {
    return data;
  }

  const searchTerm = keyword.toLowerCase();

  return data.filter((item) => {
    // Check each key in the object
    return Object.keys(item).some((key) => {
      const value = item[key];

      // Skip null or undefined values
      if (value == null) {
        return false;
      }

      // Handle different value types
      try {
        // Convert value to string and search
        return value.toString().toLowerCase().includes(searchTerm);
      } catch (error) {
        // If toString() fails, skip this value
        return false;
      }
    });
  });
};