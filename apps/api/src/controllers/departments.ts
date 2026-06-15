import { Request, Response, NextFunction  } from 'express';
import Department from '@models/departments';
import { successResponse,errorResponse,getResponse } from '@utils/responseHandler';
import { SUCCESS_MESSAGES,ERROR_MESSAGES } from '@utils/messages';
import { StatusCodes } from "@utils/statusCodes";
import { pageSortHelper } from "@utils/helper";
import { sortDepartmentCols } from "@constants";
import { getEmployeeById } from '@utils/getEmployeebyId';

class DepartmentController {

  public async getAllDepartments(req: Request, res: Response, next: NextFunction): Promise<void> {
    try {
      const { keyword } = req.query;
      const { pageNumber, perPage, offset, sortColumn, sortOrder } = pageSortHelper(req.query,sortDepartmentCols);
  
      let query = Department.query().modify('notDeleted')
        .modify(queryBuilder => {
          if (keyword) {
            queryBuilder.where('DepartmentName', 'like', `%${keyword}%`);
          }
        })
     
 
       // Apply sorting
       query = query.orderBy(sortColumn, sortOrder);
  

  
      // Get total count of items (before pagination)
      const totalItems = await query.resultSize();
      query = query.offset(offset).limit(perPage);     
  
      const departments = await query;

      // Fetch employee details for ModifiedBy
      const modifiedByEmployees = await Promise.all(
        departments.map(row => getEmployeeById(row.ModifiedBy))
      );
      const createdByEmployees = await Promise.all(
        departments.map(row => getEmployeeById(row.CreatedBy))
      );

      // reponse
      const resp = departments.map((row, index) => ({
        ...row,
        ModifiedBy: modifiedByEmployees[index]?.Name || 'N/A',
        CreatedBy: createdByEmployees[index]?.Name || 'N/A',
      }));
  
      res.status(StatusCodes.OK).json(
        getResponse(
          SUCCESS_MESSAGES.DEPARTMENT.RETRIEVED,
          resp,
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
  
  public async getDepartmentById(req: Request, res: Response, next: NextFunction): Promise<void> {
    try {
      const { id } = req.params;
      const numericId = Number(id);
      if(isNaN(numericId)){ // if(v.isInteger(id)){  // if(v.isNumber(id)){

        res.status(StatusCodes.INVALID_PARAMS).json(
          errorResponse(
            ERROR_MESSAGES.DEPARTMENT.INVALID_ID,
            ERROR_MESSAGES.INVALID,
            StatusCodes.INVALID_PARAMS
          ));
          return;
      }
      const department = await Department.query().modify('notDeleted').findById(numericId);
      if (!department) {
        res.status(StatusCodes.NOT_FOUND).json(
          errorResponse(
            ERROR_MESSAGES.DEPARTMENT.NOT_FOUND,
            ERROR_MESSAGES.NOT_FOUND,
            StatusCodes.NOT_FOUND
          ));
          return;
      } else {
        res.status(StatusCodes.OK).json(
          successResponse(
            SUCCESS_MESSAGES.DEPARTMENT.RETRIEVED,
            department,
            StatusCodes.OK
          ));
      }
    } catch (error) {
      next(error);
    }
  }
}

export default new DepartmentController();