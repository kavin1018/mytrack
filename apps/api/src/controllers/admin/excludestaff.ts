import { Request, Response, NextFunction  } from 'express';
import ExcludeStaff from '@models/excludeStaff';
import { successResponse,errorResponse,getResponse } from '@utils/responseHandler';
import { SUCCESS_MESSAGES,ERROR_MESSAGES } from '@utils/messages';
import { StatusCodes } from "@utils/statusCodes";
import { fetchAndFormatRecords, pageSortHelper, searchAcrossAllKeys } from "@utils/helper";
import { sortSettingExcludestaffCols } from "@constants";
import { getEmployeeById } from '@utils/getEmployeebyId';
interface ExcludestaffData {
  [key: string]: any;
}


class ExcludestaffController {

  public async getExcludestaff(req: Request, res: Response, next: NextFunction): Promise<void> {
    try {       
      const Excludestaffs = await ExcludeStaff.query().modify('notDeleted');
      
      // Format records with employee details
// Make sure you're calling it with the third parameter as true
      const formattedRecords = await fetchAndFormatRecords(Excludestaffs, "DD/MM/YYYY", true);      
       
      res.status(StatusCodes.OK).json({
        status: "success",
        message: SUCCESS_MESSAGES.EXCLUDESTAFF.RETRIEVED,
        statusCode: StatusCodes.OK,
        totalCount: formattedRecords.length,
        data: formattedRecords
      });

    } catch (error) {
      next(error);
    }
}
  
  public async getExcludestaffById(req: Request, res: Response, next: NextFunction): Promise<void> {
    try {
      const { id } = req.params;
      const numericId = Number(id);
      if(isNaN(numericId)){ // if(v.isInteger(id)){  // if(v.isNumber(id)){
        res.status(StatusCodes.INVALID_PARAMS).json(
          errorResponse(
            ERROR_MESSAGES.EXCLUDESTAFF.INVALID_ID,
            ERROR_MESSAGES.INVALID,
            StatusCodes.INVALID_PARAMS
          )); 
          return; 
      }
      const Excludestaff = await ExcludeStaff.query().modify('notDeleted').findById(numericId);
      if (!Excludestaff) {
        res.status(StatusCodes.NOT_FOUND).json(
          errorResponse(
            ERROR_MESSAGES.EXCLUDESTAFF.NOT_FOUND,
            ERROR_MESSAGES.NOT_FOUND,
            StatusCodes.NOT_FOUND
          ));
          return;
      } else {
        res.status(StatusCodes.OK).json(
          successResponse(
            SUCCESS_MESSAGES.EXCLUDESTAFF.RETRIEVED,
            Excludestaff,
            StatusCodes.OK
          ));

      }
    } catch (error) {
      next(error);
    }
  }


  static async checkExcludestaffIfExists(data: any, excludeId: string = '') {
    const ids = typeof data.EmployeeIds === 'string'
      ? data.EmployeeIds.split(',').map((id: string) => Number(id.trim()))
      : [Number(data.EmployeeId)];

    const query = ExcludeStaff.query().modify('notDeleted').whereIn('EmployeeId', ids);

    if (excludeId) {
      query.whereNot('ExcludeStaffId', excludeId);
    }

    const results = await query;
    return results && results.length > 0 ? results.map(r => r.EmployeeId) : [];
  }

  static async checkupdateExcludestaffIfExists(data: any, excludeId: string = '') {
  const query = ExcludeStaff.query()
    .where('EmployeeId', data.EmployeeId);

  if (excludeId !== '') {
    query.whereNot('ExcludeStaffId', excludeId);
  }

  const result = await query.first();
  return !!result;
}


  public async createExcludestaff(req: Request, res: Response, next: NextFunction): Promise<void> {
     try {
    const { EmployeeIds } = req.body;

    if (!EmployeeIds) {
      res.status(StatusCodes.BAD_REQUEST).json(
        errorResponse('EmployeeIds are required', 'Missing input', StatusCodes.BAD_REQUEST)
      );
      return;
    }

    const ids = EmployeeIds.split(',').map((id: string) => id.trim()).filter(Boolean);
    const existing = await ExcludestaffController.checkExcludestaffIfExists({ EmployeeIds });

    const newRecords = [];

    for (const id of ids) {
      if (existing.includes(Number(id))) continue;

      const emp = await getEmployeeById(id);
      const name = emp?.Name || 'Unknown';

      const inserted = await ExcludeStaff.query()
        .context({ user: res })
        .insert({
          EmployeeId: Number(id),
          Name: name
        });

      newRecords.push(inserted);
    }

    if (newRecords.length === 0) {
      res.status(StatusCodes.DUPLICATE).json(
        errorResponse(
          ERROR_MESSAGES.EXCLUDESTAFF.DUPLICATE,
          'All selected employees are already excluded.',
          StatusCodes.DUPLICATE
        )
      );
    } else {
      res.status(StatusCodes.CREATED).json(
        successResponse(
          SUCCESS_MESSAGES.EXCLUDESTAFF.CREATED,
          newRecords,
          StatusCodes.CREATED
        )
      );
    }

  } catch (error) {
    next(error);
  }
  }

  public async updateExcludestaff(req: Request, res: Response, next: NextFunction): Promise<void> {
    try {

      const { id } = req.params;
      if (!id) {
        res.status(StatusCodes.BAD_REQUEST).json(
          errorResponse(
            ERROR_MESSAGES.EXCLUDESTAFF.REQUIRED_ID,
            ERROR_MESSAGES.REQUIRED,
            StatusCodes.BAD_REQUEST
          ));
          return;
      }
      const numericId = Number(id);
      if(isNaN(numericId)){//if(!v.isInteger(id)){

        res.status(StatusCodes.INVALID_PARAMS).json(
          errorResponse(
            ERROR_MESSAGES.EXCLUDESTAFF.INVALID_ID,
            ERROR_MESSAGES.INVALID,
            StatusCodes.INVALID_PARAMS
          ));
          return;
      }

      const exists = await ExcludestaffController.checkupdateExcludestaffIfExists(req.body, id);
      if (exists) {

        res.status(StatusCodes.DUPLICATE).json(
          errorResponse(
            ERROR_MESSAGES.EXCLUDESTAFF.DUPLICATE,
            ERROR_MESSAGES.DUPLICATE,
            StatusCodes.DUPLICATE
          ));
          return;
      }

      const updatedSettingExcludestaff = await ExcludeStaff.query().modify('active').context({ user: res, patch: true }).patchAndFetchById(numericId, req.body);
      if (!updatedSettingExcludestaff) {
        res.status(StatusCodes.NOT_FOUND).json(
          errorResponse(
            ERROR_MESSAGES.EXCLUDESTAFF.NOT_FOUND,
            ERROR_MESSAGES.NOT_FOUND,
            StatusCodes.NOT_FOUND
          ));
          return;
      } else {

        res.status(StatusCodes.OK).json(
          successResponse(
            SUCCESS_MESSAGES.EXCLUDESTAFF.UPDATED,
            updatedSettingExcludestaff,
            StatusCodes.OK
          ));

      }
    } catch (error) {
      next(error);
    }
  }

  public async deleteExcludestaff(req: Request, res: Response, next: NextFunction): Promise<void> {
    try {
      const { id } = req.params;
      const numericId = Number(id);
  
      if (!id) {
        res.status(StatusCodes.BAD_REQUEST).json(
          errorResponse(
            ERROR_MESSAGES.EXCLUDESTAFF.REQUIRED_ID,
            ERROR_MESSAGES.REQUIRED,
            StatusCodes.BAD_REQUEST
          )
        );
        return;
      }
 
  
      if (isNaN(numericId)) {
        res.status(StatusCodes.INVALID_PARAMS).json(
          errorResponse(
            ERROR_MESSAGES.EXCLUDESTAFF.INVALID_ID,
            ERROR_MESSAGES.INVALID,
            StatusCodes.INVALID_PARAMS
          )
        );
        return;
      }
  
      const updatedExcludestaff = await ExcludeStaff.query().where('ExcludeStaffId', numericId).first();
      
      if (!updatedExcludestaff) {
        res.status(StatusCodes.NOT_FOUND).json(
          errorResponse(
            ERROR_MESSAGES.EXCLUDESTAFF.NOT_FOUND,
            ERROR_MESSAGES.NOT_FOUND,
            StatusCodes.NOT_FOUND
          )
        );
        return;
      } else {
        const updatedExcludestaff = await ExcludeStaff.softDelete(numericId,req);
        if (updatedExcludestaff) {
          res.status(StatusCodes.OK).json(
            successResponse(
              SUCCESS_MESSAGES.EXCLUDESTAFF.DELETED,
              [],
              StatusCodes.OK
            )
          );
        }

      }
    } catch (error) {
      next(error);
    }
  }
  public async updateExcludestaffStatus(req: Request, res: Response, next: NextFunction): Promise<void> {
    try {
      const { id } = req.params;
      const { Status } = req.query;
      const numericId = Number(id);
  
      // Check if ID is provided
      if (!id) {
         res.status(StatusCodes.BAD_REQUEST).json(
          errorResponse(
            ERROR_MESSAGES.EXCLUDESTAFF.REQUIRED_ID,
            ERROR_MESSAGES.REQUIRED,
            StatusCodes.BAD_REQUEST
          )
        );
        return
      }
  
      // Validate that the ID is a valid number
      if (isNaN(numericId)) {
         res.status(StatusCodes.INVALID_PARAMS).json(
          errorResponse(
            ERROR_MESSAGES.EXCLUDESTAFF.INVALID_ID,
            ERROR_MESSAGES.INVALID,
            StatusCodes.INVALID_PARAMS
          )
        );
        return
      }
  
      // Fetch the confirmation letter
      const ExistsAddressTypeData = await ExcludeStaff.query().findById(numericId);
      if (!ExistsAddressTypeData) {
         res.status(StatusCodes.NOT_FOUND).json(
          errorResponse(
            ERROR_MESSAGES.EXCLUDESTAFF.NOT_FOUND,
            ERROR_MESSAGES.NOT_FOUND,
            StatusCodes.NOT_FOUND
          )
        );
        return
      }
  
      // Prepare the data for updating status
      const AddressTypeData: ExcludestaffData = {
        Status: Number(Status) // Ensure Status is a number
      };
  
      // Determine the response message based on Status
      const responseMessageKey = Status === '1' ? 'ACTIVE' : 'INACTIVE';
      
      // Update the confirmation letter status
      const updatedAddressType = await ExcludeStaff.query()
        .context({ user: res,patch: true }).patchAndFetchById(numericId, AddressTypeData);
  
      // Send success response
      if (updatedAddressType) {
         res.status(StatusCodes.OK).json(
          successResponse(
            SUCCESS_MESSAGES.EXCLUDESTAFF[responseMessageKey],
            [],
            StatusCodes.OK
          )
        );
        return
      }
  
    } catch (error) {
      next(error);
    }
  }
}

export default new ExcludestaffController();