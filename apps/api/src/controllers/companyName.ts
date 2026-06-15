import { Request, Response, NextFunction } from 'express';
import { StatusCodes } from '@utils/statusCodes';
import { getResponse } from '@utils/responseHandler';
import { pageSortHelper } from '@utils/helper';
import Staff from '@root/models/staffs';

class CompanyNameController {
  public async getAllCompanyNames(req: Request, res: Response, next: NextFunction): Promise<void> {
    try {
      const { keyword, companyCode } = req.query;

      // Get pagination and sorting parameters
      const { pageNumber, perPage, offset, sortColumn, sortOrder } = pageSortHelper(req.query, ['COM_CODE', 'CompanyName']);

      // Build the base query
      // First, create a subquery for unique companies
      const baseQuery = Staff.query()
        .select([
          'COMPANY.COM_CODE',
          'COMPANY.COM_DESC as CompanyName',
        ])
        .join('COMPANY', 'Staff.COM_CODE', '=', 'COMPANY.COM_CODE')
        .whereIn('Staff.CATE_CODE', ['WGO', 'WGOGP/PT'])
        .whereNotNull('COMPANY.COM_CODE')
        // .where('Staff.IS_VALID_STAFF', 1)
        .groupBy('COMPANY.COM_CODE', 'COMPANY.COM_DESC')

      // Create the main query with pagination
      const query = baseQuery.clone()


      if (keyword) {
        query.where('COMPANY.COM_DESC', 'like', `%${keyword}%`).orWhere('COMPANY.COM_CODE', 'like', `%${keyword}%`);
      }

      // Apply company code filter if provided
      if (companyCode) {
        query.where('COMPANY.COM_CODE', Number(companyCode));
      }

      query.orderBy(sortColumn, sortOrder);

      // Get total count for pagination using the same base query
      const totalItems = await baseQuery.clone().resultSize();

      // Apply pagination
      const records = await query.offset(offset).limit(perPage);

      // Send response with pagination metadata
      res.status(StatusCodes.OK).json(
        getResponse(
          'Company names retrieved successfully',
          records,
          StatusCodes.OK,
          pageNumber,
          perPage,
          totalItems,
          keyword,
          sortColumn,
          sortOrder
        )
      );

    } catch (error) {
      next(error);
    }
  }
}

export default new CompanyNameController();
