import { Request, Response, NextFunction  } from 'express';
import SettingDayStatus from '@models/settingDayStatus';
import { successResponse,errorResponse,getResponse } from '@utils/responseHandler';
import { SUCCESS_MESSAGES,ERROR_MESSAGES } from '@utils/messages';
import { StatusCodes } from "@utils/statusCodes";
import { fetchAndFormatRecords, pageSortHelper, searchAcrossAllKeys } from "@utils/helper";
import { sortSettingDayStatusCols } from "@constants";
import { getEmployeeById } from '@utils/getEmployeebyId';
interface DaystatusData {
  [key: string]: any;
}


class DaystatusController {

  public async getDayStatus(req: Request, res: Response, next: NextFunction): Promise<void> {
    try {       
      const Daystatuss = await SettingDayStatus.query().modify('notDeleted');
      
      // Format records with employee details
      let formattedRecords = await fetchAndFormatRecords(Daystatuss);
      
      formattedRecords = formattedRecords.map((record, index) => {
        return {
          ...record,
          CreatedDateFormat: Daystatuss[index]?.CreatedDate,
          ModifiedDateFormat: Daystatuss[index]?.ModifiedDate,
        };
      });
       
      res.status(StatusCodes.OK).json({
        status: "success",
        message: SUCCESS_MESSAGES.DAYSTATUS.RETRIEVED,
        statusCode: StatusCodes.OK,
        totalCount: formattedRecords.length,
        data: formattedRecords
      });

    } catch (error) {
      next(error);

    }
  }
  
  public async getDayStatusById(req: Request, res: Response, next: NextFunction): Promise<void> {
    try {
      const { id } = req.params;
      const numericId = Number(id);
      if(isNaN(numericId)){
        res.status(StatusCodes.INVALID_PARAMS).json(
          errorResponse(
            ERROR_MESSAGES.DAYSTATUS.INVALID_ID,
            ERROR_MESSAGES.INVALID,
            StatusCodes.INVALID_PARAMS
          )); 
          return; 
      }
      const Daystatus = await SettingDayStatus.query().modify('notDeleted').findById(numericId);
      if (!Daystatus) {
        res.status(StatusCodes.NOT_FOUND).json(
          errorResponse(
            ERROR_MESSAGES.DAYSTATUS.NOT_FOUND,
            ERROR_MESSAGES.NOT_FOUND,
            StatusCodes.NOT_FOUND
          ));
          return;
      } else {
        res.status(StatusCodes.OK).json(
          successResponse(
            SUCCESS_MESSAGES.DAYSTATUS.RETRIEVED,
            Daystatus,
            StatusCodes.OK
          ));

      }
    } catch (error) {
      next(error);
    }
  }

  static async checkDaystatusIfExists(data:any, excludeId: string = '') {
    // Map Name to DayStatusType for backward compatibility
    const dayStatusType = data.Name || data.DayStatusType;
    
    if (!dayStatusType) {
      return false; // If no name provided, consider it as not existing
    }

    if (excludeId != '') {
      var answerOptionType = await SettingDayStatus.query()
        .where('DayStatusType', dayStatusType)
        .whereNot('DayStatusId',Number(excludeId))
        .modify('notDeleted')
        .first();
    } else {
      var answerOptionType = await SettingDayStatus.query().modify('notDeleted').findOne({ DayStatusType: dayStatusType });
    }
    return !!answerOptionType;
  }

  public async createDayStatus(req: Request, res: Response, next: NextFunction): Promise<void> {
    try {
      console.log('Raw request body:', JSON.stringify(req.body, null, 2));
      console.log('req.body.Name:', req.body.Name);
      console.log('req.body.DayStatusType:', req.body.DayStatusType);
      console.log('req.body.IsSalaryDeduction:', req.body.IsSalaryDeduction);

      // Check if either Name or DayStatusType is provided
      const hasName = req.body.Name && req.body.Name.trim() !== '';
      const hasDayStatusType = req.body.DayStatusType && req.body.DayStatusType.trim() !== '';
      
      console.log('hasName:', hasName);
      console.log('hasDayStatusType:', hasDayStatusType);

      if (!hasName && !hasDayStatusType) {
        console.log('Validation failed: No name provided');
        res.status(StatusCodes.BAD_REQUEST).json(
          errorResponse(
            "Name or DayStatusType is required",
            ERROR_MESSAGES.REQUIRED,
            StatusCodes.BAD_REQUEST
          ));
        return;
      }

      // Map Name to DayStatusType for backward compatibility
      const requestData = {
        DayStatusType: req.body.Name || req.body.DayStatusType,
        IsSalaryDeduction: req.body.IsSalaryDeduction
      };

      console.log('Final requestData:', JSON.stringify(requestData, null, 2));

      const exists = await DaystatusController.checkDaystatusIfExists(requestData);
      if (exists) {
        res.status(StatusCodes.DUPLICATE).json(
          errorResponse(
            ERROR_MESSAGES.DAYSTATUS.DUPLICATE,
            ERROR_MESSAGES.DUPLICATE,
            StatusCodes.DUPLICATE
          ));
          return;
      }else{
        const newSettingDayStatus = await SettingDayStatus.query().context({ user: res }).insert(requestData);
        res.status(StatusCodes.CREATED).json(
          successResponse(
            SUCCESS_MESSAGES.DAYSTATUS.CREATED,
            newSettingDayStatus,
            StatusCodes.CREATED
          ));  
      }        

    } catch (error) {
      console.error('Error in createDayStatus:', error);
      next(error);
    }
  }

  public async updateDayStatus(req: Request, res: Response, next: NextFunction): Promise<void> {
    try {
      const { id } = req.params;
      if (!id) {
        res.status(StatusCodes.BAD_REQUEST).json(
          errorResponse(
            ERROR_MESSAGES.DAYSTATUS.REQUIRED_ID,
            ERROR_MESSAGES.REQUIRED,
            StatusCodes.BAD_REQUEST
          ));
          return;
      }
      const numericId = Number(id);
      if(isNaN(numericId)){
        res.status(StatusCodes.INVALID_PARAMS).json(
          errorResponse(
            ERROR_MESSAGES.DAYSTATUS.INVALID_ID,
            ERROR_MESSAGES.INVALID,
            StatusCodes.INVALID_PARAMS
          ));
          return;
      }

      // Check if either Name or DayStatusType is provided
      const hasName = req.body.Name && req.body.Name.trim() !== '';
      const hasDayStatusType = req.body.DayStatusType && req.body.DayStatusType.trim() !== '';

      if (!hasName && !hasDayStatusType) {
        res.status(StatusCodes.BAD_REQUEST).json(
          errorResponse(
            "Name or DayStatusType is required",
            ERROR_MESSAGES.REQUIRED,
            StatusCodes.BAD_REQUEST
          ));
        return;
      }

      // Map Name to DayStatusType for backward compatibility
      const requestData = {
        DayStatusType: req.body.Name || req.body.DayStatusType,
        IsSalaryDeduction: req.body.IsSalaryDeduction
      };

      const exists = await DaystatusController.checkDaystatusIfExists(requestData, id);
      if (exists) {

        res.status(StatusCodes.DUPLICATE).json(
          errorResponse(
            ERROR_MESSAGES.DAYSTATUS.DUPLICATE,
            ERROR_MESSAGES.DUPLICATE,
            StatusCodes.DUPLICATE
          ));
          return;
      }

      const updatedSettingDayStatus = await SettingDayStatus.query().modify('active').context({ user: res, patch: true }).patchAndFetchById(numericId, requestData);
      if (!updatedSettingDayStatus) {
        res.status(StatusCodes.NOT_FOUND).json(
          errorResponse(
            ERROR_MESSAGES.DAYSTATUS.NOT_FOUND,
            ERROR_MESSAGES.NOT_FOUND,
            StatusCodes.NOT_FOUND
          ));
          return;
      } else {

        res.status(StatusCodes.OK).json(
          successResponse(
            SUCCESS_MESSAGES.DAYSTATUS.UPDATED,
            updatedSettingDayStatus,
            StatusCodes.OK
          ));

      }
    } catch (error) {
      next(error);
    }
  }

  public async deleteDayStatus(req: Request, res: Response, next: NextFunction): Promise<void> {
    try {
      const { id } = req.params;
      const numericId = Number(id);
  
      if (!id) {
        res.status(StatusCodes.BAD_REQUEST).json(
          errorResponse(
            ERROR_MESSAGES.DAYSTATUS.REQUIRED_ID,
            ERROR_MESSAGES.REQUIRED,
            StatusCodes.BAD_REQUEST
          )
        );
        return;
      }
 
  
      if (isNaN(numericId)) {
        res.status(StatusCodes.INVALID_PARAMS).json(
          errorResponse(
            ERROR_MESSAGES.DAYSTATUS.INVALID_ID,
            ERROR_MESSAGES.INVALID,
            StatusCodes.INVALID_PARAMS
          )
        );
        return;
      }
  
      const updatedDaystatus = await SettingDayStatus.query().where('DaystatusId', numericId).first();
      
      if (!updatedDaystatus) {
        res.status(StatusCodes.NOT_FOUND).json(
          errorResponse(
            ERROR_MESSAGES.DAYSTATUS.NOT_FOUND,
            ERROR_MESSAGES.NOT_FOUND,
            StatusCodes.NOT_FOUND
          )
        );
        return;
      } else {
        const updatedDaystatus = await SettingDayStatus.softDelete(numericId,req);
        if (updatedDaystatus) {
          res.status(StatusCodes.OK).json(
            successResponse(
              SUCCESS_MESSAGES.DAYSTATUS.DELETED,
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

  public async updateDayStatusStatus(req: Request, res: Response, next: NextFunction): Promise<void> {
    try {
      const { id } = req.params;
      const { Status } = req.query;
      const numericId = Number(id);
  
      if (!id) {
         res.status(StatusCodes.BAD_REQUEST).json(
          errorResponse(
            ERROR_MESSAGES.DAYSTATUS.REQUIRED_ID,
            ERROR_MESSAGES.REQUIRED,
            StatusCodes.BAD_REQUEST
          )
        );
        return
      }
  
      if (isNaN(numericId)) {
         res.status(StatusCodes.INVALID_PARAMS).json(
          errorResponse(
            ERROR_MESSAGES.DAYSTATUS.INVALID_ID,
            ERROR_MESSAGES.INVALID,
            StatusCodes.INVALID_PARAMS
          )
        );
        return
      }
  
      const ExistsAddressTypeData = await SettingDayStatus.query().findById(numericId);
      if (!ExistsAddressTypeData) {
         res.status(StatusCodes.NOT_FOUND).json(
          errorResponse(
            ERROR_MESSAGES.DAYSTATUS.NOT_FOUND,
            ERROR_MESSAGES.NOT_FOUND,
            StatusCodes.NOT_FOUND
          )
        );
        return
      }
  
      const AddressTypeData: DaystatusData = {
        Status: Number(Status)
      };
  
      const responseMessageKey = Status === '1' ? 'ACTIVE' : 'INACTIVE';
      
      const updatedAddressType = await SettingDayStatus.query()
        .context({ user: res,patch: true }).patchAndFetchById(numericId, AddressTypeData);
  
      if (updatedAddressType) {
         res.status(StatusCodes.OK).json(
          successResponse(
            SUCCESS_MESSAGES.DAYSTATUS[responseMessageKey],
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

export default new DaystatusController();