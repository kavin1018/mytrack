import { Request, Response, NextFunction  } from 'express';
import { getResponse } from '@utils/responseHandler';
import { SUCCESS_MESSAGES} from '@utils/messages';
import { StatusCodes } from "@utils/statusCodes";
import { pageSortHelper, searchAcrossAllKeys } from '@utils/helper';
import {getEmployeeById } from '@root/utils/getEmployeebyId';
import UpdatedTimeInOut from '@root/models/updatedTimeInOut';
import CostCentre from '@root/models/costCentres';
import { formatCreatedDateOnly } from '@root/utils/dateformat';
import Daily from '@root/models/daily';


class ReportController {

public async getDashboard(req: Request, res: Response, next: NextFunction): Promise<void> {
  try {
    // Extract query parameters
    const {
      keyword,
      Department,
      FromDate,
      ToDate
    } = req.query;

    const {
      pageNumber,
      perPage,
      offset,
      sortColumn,
      sortOrder
    } = pageSortHelper(req.query, ['Date']);

    // Start building the query
    let query = Daily.query().select('*','T&A Status as TAStatus').orderBy(sortColumn, sortOrder);
    if (FromDate && ToDate) query.whereBetween('Date', [FromDate as string, ToDate as string]);

    const records = await query;

    // Enrich records with additional data and apply complex filters
    const enrichedData = (await Promise.all(records.map(async (row) => {
      const employeeData = await getEmployeeById(Number(row.EMP_CODE));


      // ✅ FILTER: Department Group (Department in UI)
      if (Department && employeeData) {
        const employeeDepartment = employeeData.Department;
        if (Department !== employeeDepartment) {
          return null;
        }
      }

      

      // Build the enriched record
      return {
        
      };
    }))).filter((item): item is NonNullable<typeof item> => item !== null);

    // ✅ FILTER: Keyword-based search (searches across all fields)
    const filteredRecords = (keyword && typeof keyword === 'string')
      ? searchAcrossAllKeys(enrichedData, keyword)
      : enrichedData;

    // Paginate the final results
    const totalRecords = filteredRecords.length;
    const paginatedRecords = filteredRecords.slice(offset, offset + perPage);

    // Respond with paginated data
    res.status(StatusCodes.OK).json(getResponse(
      SUCCESS_MESSAGES.DAILY.RETRIEVED,
      paginatedRecords,
      StatusCodes.OK,
      pageNumber,
      perPage,
      totalRecords,
      keyword as string,
      sortColumn,
      sortOrder
    ));
  } catch (error) {
    next(error);
  }
}



static getHourDifference(start?: string, end?: string): string {
  if (!start || !end) return '';

  // Parse time strings - handle both "HH:MM" and "H:MM" formats
  const parseTime = (timeStr: string) => {
    const parts = timeStr.split(':');
    if (parts.length !== 2) {
      throw new Error(`Invalid time format: ${timeStr}`);
    }
    
    const hourStr = parts[0]!;  // Non-null assertion since we checked length
    const minuteStr = parts[1]!; // Non-null assertion since we checked length
    const hour = parseInt(hourStr, 10);
    const minute = parseInt(minuteStr, 10);
    
    if (isNaN(hour) || isNaN(minute)) {
      throw new Error(`Invalid time format: ${timeStr}`);
    }
    
    return { hour, minute };
  };

  const startTime = parseTime(start);
  const endTime = parseTime(end);

  // Create Date objects for calculation
  const startDate = new Date(2000, 0, 1, startTime.hour, startTime.minute);
  let endDate = new Date(2000, 0, 1, endTime.hour, endTime.minute);

  // Handle overnight case (end time is next day)
  if (endDate <= startDate) {
    endDate = new Date(2000, 0, 2, endTime.hour, endTime.minute);
  }

  // Calculate difference in milliseconds
  const diffMs = endDate.getTime() - startDate.getTime();
  
  // Convert to total minutes
  const totalMinutes = Math.floor(diffMs / (1000 * 60));
  
  // Extract hours and minutes
  const hours = Math.floor(totalMinutes / 60);
  const minutes = totalMinutes % 60;

  return `${hours.toString().padStart(2, '0')}:${minutes.toString().padStart(2, '0')}`;
}

}
export default new ReportController();