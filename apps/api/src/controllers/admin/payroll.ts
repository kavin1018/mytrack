import { Request, Response, NextFunction  } from 'express';
import SettingPayRoll from '@models/settingPayRoll';
import { successResponse,errorResponse,getResponse } from '@utils/responseHandler';
import { SUCCESS_MESSAGES,ERROR_MESSAGES } from '@utils/messages';
import { StatusCodes } from "@utils/statusCodes";
import { fetchAndFormatRecords, pageSortHelper, searchAcrossAllKeys } from "@utils/helper";
import { sortSettingPayrollCols } from "@constants";
import { getEmployeeById } from '@utils/getEmployeebyId';
import moment from 'moment-timezone';
interface PayrollData {
  [key: string]: any;
}


class PayrollController {

  public async getPayroll(req: Request, res: Response, next: NextFunction): Promise<void> {
    try {       
      const Payrolls = await SettingPayRoll.query().modify('notDeleted');
      
      // Format records with employee details
      const formattedRecords = await fetchAndFormatRecords(Payrolls);
      const data = formattedRecords.map((record, index) => ({
        ...record,
        ClosingDateFormat: Payrolls[index]?.ClosingDate,
        DateFromFormat:  Payrolls[index]?.DateFrom,
        DateToFormat:  Payrolls[index]?.DateTo,
        CreatedDateFormat: Payrolls[index]?.CreatedDate,
        ModifiedDateFormat: Payrolls[index]?.ModifiedDate,
      }));
      res.status(StatusCodes.OK).json({
        status: "success",
        message: SUCCESS_MESSAGES.PAYROLL.RETRIEVED,
        statusCode: StatusCodes.OK,
        totalCount: formattedRecords.length,
        data: data
      });

    } catch (error) {

      next(error);

    }
  }
  
  public async getPayrollById(req: Request, res: Response, next: NextFunction): Promise<void> {
    try {
      const { id } = req.params;
      const numericId = Number(id);
      if(isNaN(numericId)){ // if(v.isInteger(id)){  // if(v.isNumber(id)){
        res.status(StatusCodes.INVALID_PARAMS).json(
          errorResponse(
            ERROR_MESSAGES.PAYROLL.INVALID_ID,
            ERROR_MESSAGES.INVALID,
            StatusCodes.INVALID_PARAMS
          )); 
          return; 
      }
      const Payroll = await SettingPayRoll.query().modify('notDeleted').findById(numericId);
      if (!Payroll) {
        res.status(StatusCodes.NOT_FOUND).json(
          errorResponse(
            ERROR_MESSAGES.PAYROLL.NOT_FOUND,
            ERROR_MESSAGES.NOT_FOUND,
            StatusCodes.NOT_FOUND
          ));
          return;
      } else {
        res.status(StatusCodes.OK).json(
          successResponse(
            SUCCESS_MESSAGES.PAYROLL.RETRIEVED,
            Payroll,
            StatusCodes.OK
          ));

      }
    } catch (error) {
      next(error);
    }
  }


  static async checkPayrollIfExists(data: any, excludeId: string = '') {
  let query = SettingPayRoll.query()
    .where('Name', data.Name)  // check against Name too
    .where('DateFrom', data.DateFrom)
    .where('DateTo', data.DateTo)
    .modify('notDeleted');

  if (excludeId) {
    query.whereNot('PayrollUpdateId', excludeId);

  }

  const existingRecord = await query.first();
  return !!existingRecord;
}



  public async createPayroll(req: Request, res: Response, next: NextFunction): Promise<void> {
    try {
      // await createPayrollSchema.validate(req.body, { abortEarly: false });
     
      const exists = await PayrollController.checkPayrollIfExists(req.body);

      if (exists) {
        res.status(StatusCodes.DUPLICATE).json(
          errorResponse(
            ERROR_MESSAGES.PAYROLL.DUPLICATE,
            ERROR_MESSAGES.DUPLICATE,
            StatusCodes.DUPLICATE
          ));
          return;
      }else{
        req.body.PayrollStatus = 'ongoing'
        const newSettingPayroll = await SettingPayRoll.query().context({ user: res }).insert(req.body);
        res.status(StatusCodes.CREATED).json(
          successResponse(
            SUCCESS_MESSAGES.PAYROLL.CREATED,
            newSettingPayroll,
            StatusCodes.CREATED
          ));  
      }        

    } catch (error) {
      next(error);
    }
  }

  public async updatePayroll(req: Request, res: Response, next: NextFunction): Promise<void> {
    try {
      // await updatePayrollSchema.validate(req.body, { abortEarly: false });

      const { id } = req.params;
      if (!id) {
        res.status(StatusCodes.BAD_REQUEST).json(
          errorResponse(
            ERROR_MESSAGES.PAYROLL.REQUIRED_ID,
            ERROR_MESSAGES.REQUIRED,
            StatusCodes.BAD_REQUEST
          ));
          return;
      }
      const numericId = Number(id);
      if(isNaN(numericId)){//if(!v.isInteger(id)){

        res.status(StatusCodes.INVALID_PARAMS).json(
          errorResponse(
            ERROR_MESSAGES.PAYROLL.INVALID_ID,
            ERROR_MESSAGES.INVALID,
            StatusCodes.INVALID_PARAMS
          ));
          return;
      }

      const exists = await PayrollController.checkPayrollIfExists(req.body, id);
      if (exists) {

        res.status(StatusCodes.DUPLICATE).json(
          errorResponse(
            ERROR_MESSAGES.PAYROLL.DUPLICATE,
            ERROR_MESSAGES.DUPLICATE,
            StatusCodes.DUPLICATE
          ));
          return;
      }

        req.body.PayrollStatus = 'ongoing'
      const updatedSettingPayroll = await SettingPayRoll.query().modify('active').context({ user: res, patch: true }).patchAndFetchById(numericId, req.body);
      if (!updatedSettingPayroll) {
        res.status(StatusCodes.NOT_FOUND).json(
          errorResponse(
            ERROR_MESSAGES.PAYROLL.NOT_FOUND,
            ERROR_MESSAGES.NOT_FOUND,
            StatusCodes.NOT_FOUND
          ));
          return;
      } else {

        res.status(StatusCodes.OK).json(
          successResponse(
            SUCCESS_MESSAGES.PAYROLL.UPDATED,
            updatedSettingPayroll,
            StatusCodes.OK
          ));

      }
    } catch (error) {
      next(error);
    }
  }

  public async deletePayroll(req: Request, res: Response, next: NextFunction): Promise<void> {
    try {
      const { id } = req.params;
      const numericId = Number(id);
  
      if (!id) {
        res.status(StatusCodes.BAD_REQUEST).json(
          errorResponse(
            ERROR_MESSAGES.PAYROLL.REQUIRED_ID,
            ERROR_MESSAGES.REQUIRED,
            StatusCodes.BAD_REQUEST
          )
        );
        return;
      }
 
  
      if (isNaN(numericId)) {
        res.status(StatusCodes.INVALID_PARAMS).json(
          errorResponse(
            ERROR_MESSAGES.PAYROLL.INVALID_ID,
            ERROR_MESSAGES.INVALID,
            StatusCodes.INVALID_PARAMS
          )
        );
        return;
      }
  
      const updatedPayroll = await SettingPayRoll.query().where('PayRollUpdateId', numericId).first();
      
      if (!updatedPayroll) {
        res.status(StatusCodes.NOT_FOUND).json(
          errorResponse(
            ERROR_MESSAGES.PAYROLL.NOT_FOUND,
            ERROR_MESSAGES.NOT_FOUND,
            StatusCodes.NOT_FOUND
          )
        );
        return;
      } else {
        const updatedPayroll = await SettingPayRoll.softDelete(numericId,req);
        if (updatedPayroll) {
          res.status(StatusCodes.OK).json(
            successResponse(
              SUCCESS_MESSAGES.PAYROLL.DELETED,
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
  public async updatePayrollStatus(req: Request, res: Response, next: NextFunction): Promise<void> {
    try {
      const { id } = req.params;
      const { Status } = req.query;
      const numericId = Number(id);
  
      // Check if ID is provided
      if (!id) {
         res.status(StatusCodes.BAD_REQUEST).json(
          errorResponse(
            ERROR_MESSAGES.PAYROLL.REQUIRED_ID,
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
            ERROR_MESSAGES.PAYROLL.INVALID_ID,
            ERROR_MESSAGES.INVALID,
            StatusCodes.INVALID_PARAMS
          )
        );
        return
      }
  
      // Fetch the confirmation letter
      const ExistsAddressTypeData = await SettingPayRoll.query().findById(numericId);
      if (!ExistsAddressTypeData) {
         res.status(StatusCodes.NOT_FOUND).json(
          errorResponse(
            ERROR_MESSAGES.PAYROLL.NOT_FOUND,
            ERROR_MESSAGES.NOT_FOUND,
            StatusCodes.NOT_FOUND
          )
        );
        return
      }
  
      // Prepare the data for updating status
      const AddressTypeData: PayrollData = {
        Status: Number(Status) // Ensure Status is a number
      };
  
      // Determine the response message based on Status
      const responseMessageKey = Status === '1' ? 'ACTIVE' : 'INACTIVE';
      
      // Update the confirmation letter status
      const updatedAddressType = await SettingPayRoll.query()
        .context({ user: res,patch: true }).patchAndFetchById(numericId, AddressTypeData);
  
      // Send success response
      if (updatedAddressType) {
         res.status(StatusCodes.OK).json(
          successResponse(
            SUCCESS_MESSAGES.PAYROLL[responseMessageKey],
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

  public async manualUpdatePayrollStatus(req: Request, res: Response, next: NextFunction): Promise<void> {
    try {
      const today = moment().tz('Asia/Kuala_Lumpur').format('YYYY-MM-DD');

      // 1) SELECT rows that have passed ClosingDate and not yet completed
      const rows = await SettingPayRoll.query()
        .modify('active')
        .where('PayrollStatus', '!=', 'Completed')
        .where('ClosingDate', '<', today)
        .select('PayRollUpdateId');

      if (rows.length > 0) {
        const ids = rows.map(r => r.PayRollUpdateId);

        // 2) UPDATE in a single query
        await SettingPayRoll.query()
          .context({ patch: true, user: res })
          .patch({ PayrollStatus: 'Completed' })
          .whereIn('PayRollUpdateId', ids);

        res.status(StatusCodes.OK).json(
          successResponse(
            `Successfully updated ${ids.length} payroll record(s) to Completed status`,
            { updatedCount: ids.length, updatedIds: ids },
            StatusCodes.OK
          )
        );
      } else {
        res.status(StatusCodes.OK).json(
          successResponse(
            'No payroll records found that need to be updated',
            { updatedCount: 0 },
            StatusCodes.OK
          )
        );
      }
    } catch (error) {
      next(error);
    }
  }
}

export default new PayrollController();