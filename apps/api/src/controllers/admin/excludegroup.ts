import { Request, Response, NextFunction  } from 'express';
import ExcludeGroup from '@models/excludeGroup';
import { successResponse,errorResponse,getResponse } from '@utils/responseHandler';
import { SUCCESS_MESSAGES,ERROR_MESSAGES } from '@utils/messages';
import { StatusCodes } from "@utils/statusCodes";
import { fetchAndFormatRecords, pageSortHelper, searchAcrossAllKeys } from "@utils/helper";
import { sortSettingExcludegroupCols } from "@constants";
import { getEmployeeById } from '@utils/getEmployeebyId';
interface ExcludegroupData {
  [key: string]: any;
}


class ExcludegroupController {

  public async getExcludegroup(req: Request, res: Response, next: NextFunction): Promise<void> {
    try {       
      const Excludegroups = await ExcludeGroup.query().modify('notDeleted');
      
      // Format records with employee details
      const formattedRecords = await fetchAndFormatRecords(Excludegroups);
       
      res.status(StatusCodes.OK).json({
        status: "success",
        message: SUCCESS_MESSAGES.EXCLUDEGROUP.RETRIEVED,
        statusCode: StatusCodes.OK,
        totalCount: formattedRecords.length,
        data: formattedRecords
      });

    } catch (error) {
      next(error);
    }
}
  
  public async getExcludegroupById(req: Request, res: Response, next: NextFunction): Promise<void> {
    try {
      const { id } = req.params;
      const numericId = Number(id);
      if(isNaN(numericId)){ // if(v.isInteger(id)){  // if(v.isNumber(id)){
        res.status(StatusCodes.INVALID_PARAMS).json(
          errorResponse(
            ERROR_MESSAGES.EXCLUDEGROUP.INVALID_ID,
            ERROR_MESSAGES.INVALID,
            StatusCodes.INVALID_PARAMS
          )); 
          return; 
      }
      const Excludegroup = await ExcludeGroup.query().modify('notDeleted').findById(numericId);
      if (!Excludegroup) {
        res.status(StatusCodes.NOT_FOUND).json(
          errorResponse(
            ERROR_MESSAGES.EXCLUDEGROUP.NOT_FOUND,
            ERROR_MESSAGES.NOT_FOUND,
            StatusCodes.NOT_FOUND
          ));
          return;
      } else {
        res.status(StatusCodes.OK).json(
          successResponse(
            SUCCESS_MESSAGES.EXCLUDEGROUP.RETRIEVED,
            Excludegroup,
            StatusCodes.OK
          ));

      }
    } catch (error) {
      next(error);
    }
  }


   static async checkEmailTemplateIfExists(data:any, excludeId: string = '') {
     if (excludeId != '') {
       var answerOptionType = await ExcludeGroup.query()
         .where('Type', data.Type)
         .whereNot('ExcludeGroupId', excludeId)
         .modify('notDeleted')
         .first();
     } else {
       var answerOptionType = await ExcludeGroup.query().findOne({ Type: data.Type});
     }
     return !!answerOptionType;
   }
 
 
   public async createExcludegroup(req: Request, res: Response, next: NextFunction): Promise<void> {
  try {
      const types: string[] = Array.isArray(req.body.Type) ? req.body.Type : [req.body.Type];
      
      // Get all existing types in one query
      const existingRecords = await ExcludeGroup.query()
        .whereIn('Type', types)
        .modify('notDeleted');
      
      const existingTypes = existingRecords.map(record => record.Type);
      const newTypes = types.filter(type => !existingTypes.includes(type));
      
      if (newTypes.length === 0) {
        res.status(StatusCodes.DUPLICATE).json(
          errorResponse(
            `${ERROR_MESSAGES.EXCLUDEGRADE.DUPLICATE}: All types already exist`,
            ERROR_MESSAGES.DUPLICATE,
            StatusCodes.DUPLICATE
          )
        );
        return;
      }
      
      // Prepare data for batch insert
      const dataToInsert = newTypes.map(type => ({
        Type: type,
        // Add other common fields here if needed
      }));
      
      // Batch insert
      const insertedRecords = await ExcludeGroup.query()
        .context({ user: res })
        .insert(dataToInsert);
      
      let message = SUCCESS_MESSAGES.EXCLUDEGROUP.CREATED;
      if (existingTypes.length > 0) {
        message += `. Note: These types already existed and were skipped: ${existingTypes.join(', ')}`;
      }
      
      res.status(StatusCodes.CREATED).json(
        successResponse(
          message,
          {
            inserted: insertedRecords,
            
          },
          StatusCodes.CREATED
        )
      );
      
    } catch (error) {
      next(error);
    }
  }
    
   public async updateExcludegroup(req: Request, res: Response, next: NextFunction): Promise<void> {
     try {
 
       const { id } = req.params;
       if (!id) {
         res.status(StatusCodes.BAD_REQUEST).json(
           errorResponse(
             ERROR_MESSAGES.EXCLUDEGROUP.REQUIRED_ID,
             ERROR_MESSAGES.REQUIRED,
             StatusCodes.BAD_REQUEST
           ));
           return;
       }
       const numericId = Number(id);
       if(isNaN(numericId)){//if(!v.isInteger(id)){
 
         res.status(StatusCodes.INVALID_PARAMS).json(
           errorResponse(
             ERROR_MESSAGES.EXCLUDEGROUP.INVALID_ID,
             ERROR_MESSAGES.INVALID,
             StatusCodes.INVALID_PARAMS
           ));
           return;
       }
 
       const exists = await ExcludegroupController.checkEmailTemplateIfExists(req.body, id);
       if (exists) {
 
         res.status(StatusCodes.DUPLICATE).json(
           errorResponse(
             ERROR_MESSAGES.EXCLUDEGROUP.DUPLICATE,
             ERROR_MESSAGES.DUPLICATE,
             StatusCodes.DUPLICATE
           ));
           return;
       }
 
 
       const updatedEmailTemplate = await ExcludeGroup.query().context({ user: res, patch: true }).patchAndFetchById(numericId, req.body);
       if (!updatedEmailTemplate) {
         res.status(StatusCodes.NOT_FOUND).json(
           errorResponse(
             ERROR_MESSAGES.EXCLUDEGROUP.NOT_FOUND,
             ERROR_MESSAGES.NOT_FOUND,
             StatusCodes.NOT_FOUND
           ));
           return;
       } else {
 
         res.status(StatusCodes.OK).json(
           successResponse(
             SUCCESS_MESSAGES.EXCLUDEGROUP.UPDATED,
             updatedEmailTemplate,
             StatusCodes.OK
           ));
 
       }
     } catch (error) {
       next(error);
     }
   }

  public async deleteExcludegroup(req: Request, res: Response, next: NextFunction): Promise<void> {
    try {
      const { id } = req.params;
      const numericId = Number(id);
  
      if (!id) {
        res.status(StatusCodes.BAD_REQUEST).json(
          errorResponse(
            ERROR_MESSAGES.EXCLUDEGROUP.REQUIRED_ID,
            ERROR_MESSAGES.REQUIRED,
            StatusCodes.BAD_REQUEST
          )
        );
        return;
      }
 
  
      if (isNaN(numericId)) {
        res.status(StatusCodes.INVALID_PARAMS).json(
          errorResponse(
            ERROR_MESSAGES.EXCLUDEGROUP.INVALID_ID,
            ERROR_MESSAGES.INVALID,
            StatusCodes.INVALID_PARAMS
          )
        );
        return;
      }
  
      const updatedExcludegroup = await ExcludeGroup.query().where('ExcludegroupId', numericId).first();
      
      if (!updatedExcludegroup) {
        res.status(StatusCodes.NOT_FOUND).json(
          errorResponse(
            ERROR_MESSAGES.EXCLUDEGROUP.NOT_FOUND,
            ERROR_MESSAGES.NOT_FOUND,
            StatusCodes.NOT_FOUND
          )
        );
        return;
      } else {
        const updatedExcludegroup = await ExcludeGroup.softDelete(numericId,req);
        if (updatedExcludegroup) {
          res.status(StatusCodes.OK).json(
            successResponse(
              SUCCESS_MESSAGES.EXCLUDEGROUP.DELETED,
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
  public async updateExcludegroupStatus(req: Request, res: Response, next: NextFunction): Promise<void> {
    try {
      const { id } = req.params;
      const { Status } = req.query;
      const numericId = Number(id);
  
      // Check if ID is provided
      if (!id) {
         res.status(StatusCodes.BAD_REQUEST).json(
          errorResponse(
            ERROR_MESSAGES.EXCLUDEGROUP.REQUIRED_ID,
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
            ERROR_MESSAGES.EXCLUDEGROUP.INVALID_ID,
            ERROR_MESSAGES.INVALID,
            StatusCodes.INVALID_PARAMS
          )
        );
        return
      }
  
      // Fetch the confirmation letter
      const ExistsAddressTypeData = await ExcludeGroup.query().findById(numericId);
      if (!ExistsAddressTypeData) {
         res.status(StatusCodes.NOT_FOUND).json(
          errorResponse(
            ERROR_MESSAGES.EXCLUDEGROUP.NOT_FOUND,
            ERROR_MESSAGES.NOT_FOUND,
            StatusCodes.NOT_FOUND
          )
        );
        return
      }
  
      // Prepare the data for updating status
      const AddressTypeData: ExcludegroupData = {
        Status: Number(Status) // Ensure Status is a number
      };
  
      // Determine the response message based on Status
      const responseMessageKey = Status === '1' ? 'ACTIVE' : 'INACTIVE';
      
      // Update the confirmation letter status
      const updatedAddressType = await ExcludeGroup.query()
        .context({ user: res,patch: true }).patchAndFetchById(numericId, AddressTypeData);
  
      // Send success response
      if (updatedAddressType) {
         res.status(StatusCodes.OK).json(
          successResponse(
            SUCCESS_MESSAGES.EXCLUDEGROUP[responseMessageKey],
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

export default new ExcludegroupController();