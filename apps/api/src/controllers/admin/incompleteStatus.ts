import { Request, Response, NextFunction  } from 'express';
import IncompleteStatus from '@models/IncompleteStatus';
import { successResponse, errorResponse, getResponse } from '@utils/responseHandler';
import { SUCCESS_MESSAGES,ERROR_MESSAGES } from '@utils/messages';
import { StatusCodes } from "@utils/statusCodes";
import { pageSortHelper } from "@utils/helper";
import { getEmployeeById } from '@utils/getEmployeebyId';
import { sortIncompleteStatusCols } from '@root/constants';
import { searchAcrossAllKeys } from '@utils/searchUtils';
import { IncompleteStatusSchema } from '@root/validators/settingsValidator';
import moment from 'moment';
import { fetchAndFormatRecords  } from "@utils/formatRecords";

interface IncompleteData {
  [key: string]: any;
}

class IncompleteStatusController {

  public async getAllIncompleteStatus(req: Request, res: Response, next: NextFunction): Promise<void> {
    try {       
      const rows = await IncompleteStatus.query().modify('notDeleted');
      const formattedRecords = await fetchAndFormatRecords(rows);

      res.status(StatusCodes.OK).json({
        status: "success",
        message: SUCCESS_MESSAGES.INCOMPLETESTATUS.RETRIEVED,
        statusCode: StatusCodes.OK,
        totalCount: formattedRecords.length,
        data: formattedRecords
      });

    } catch (error) {
      next(error);
    }
}
  

  
  public async getAllIncompleteStatusById(req: Request, res: Response, next: NextFunction): Promise<void> {
    try {
      const { id } = req.params;
      const numericId = Number(id);
      if(isNaN(numericId)){

        res.status(StatusCodes.INVALID_PARAMS).json(
          errorResponse(
            ERROR_MESSAGES.INCOMPLETESTATUS.INVALID_ID,
            ERROR_MESSAGES.INVALID,
            StatusCodes.INVALID_PARAMS
          ));
          return;
      }
      const data = await IncompleteStatus.query().modify('active').findById(numericId);
      if (!data) {
        res.status(StatusCodes.NOT_FOUND).json(
          errorResponse(
            ERROR_MESSAGES.INCOMPLETESTATUS.NOT_FOUND,
            ERROR_MESSAGES.NOT_FOUND,
            StatusCodes.NOT_FOUND
          ));
        return;
      }
      res.status(StatusCodes.OK).json(
        successResponse(
          SUCCESS_MESSAGES.INCOMPLETESTATUS.RETRIEVED,
          data,
          StatusCodes.OK
        ));
    } catch (error) {
      next(error);
    }
  }

  static async checkIncomleteStatusIfExists(data: any, excludeId: string = '') {
    let query = IncompleteStatus.query()
      .where('IncompleteStatus', data.IncompleteStatus)
      .where('Reason', data.Reason ?? null)
      .modify('active');

    if (excludeId) {
      query.whereNot('IncompleteStatusId', Number(excludeId));
    }

    const existing = await query.first();
    return !!existing;
  }

  public async createIncompleteStatus(req: Request, res: Response, next: NextFunction): Promise<void> {
    try {
      const IncompleteData: IncompleteData = {
        IncompleteStatus: req.body.IncompleteStatus,
        Reason: req.body.Reason ?? null,
        Justification: req.body.Justification ?? null,
        IsAttachment: req.body.IsAttachment != null ? Number(req.body.IsAttachment) : null,
        IsSalaryDeduction: req.body.IsSalaryDeduction != null ? Number(req.body.IsSalaryDeduction) : null,
      };

      await IncompleteStatusSchema.validate(IncompleteData, { abortEarly: false });

      const exists = await IncompleteStatusController.checkIncomleteStatusIfExists(IncompleteData);
      if (exists) {
        res.status(StatusCodes.DUPLICATE).json(
          errorResponse(
            ERROR_MESSAGES.INCOMPLETESTATUS.DUPLICATE,
            ERROR_MESSAGES.DUPLICATE,
            StatusCodes.DUPLICATE
          )
        );
        return;
      }

      const newRow = await IncompleteStatus.query()
        .context({ user: res })
        .insert(IncompleteData);

      res.status(StatusCodes.CREATED).json(
        successResponse(
          SUCCESS_MESSAGES.INCOMPLETESTATUS.CREATED,
          newRow,
          StatusCodes.CREATED
        )
      );
    } catch (error) {
        next(error);
    }
  }

  public async updateIncompleteStatus(req: Request, res: Response, next: NextFunction): Promise<void> {
    try {
      const { id } = req.params;
      const numericId = Number(id);
      if (!id) {
        res.status(StatusCodes.BAD_REQUEST).json(
          errorResponse(
            ERROR_MESSAGES.INCOMPLETESTATUS.REQUIRED_ID,
            ERROR_MESSAGES.REQUIRED,
            StatusCodes.BAD_REQUEST
          ));
        return;
      }
      if (isNaN(numericId)) {
        res.status(StatusCodes.INVALID_PARAMS).json(
          errorResponse(
            ERROR_MESSAGES.INCOMPLETESTATUS.INVALID_ID,
            ERROR_MESSAGES.INVALID,
            StatusCodes.INVALID_PARAMS
          ));
        return;
      }

      const IncompleteData: IncompleteData = {
        IncompleteStatus: req.body.IncompleteStatus,
        Reason: req.body.Reason ?? null,
        Justification: req.body.Justification ?? null,
        IsAttachment: req.body.IsAttachment != null ? Number(req.body.IsAttachment) : null,
        IsSalaryDeduction: req.body.IsSalaryDeduction != null ? Number(req.body.IsSalaryDeduction) : null,
      };

      await IncompleteStatusSchema.validate(IncompleteData, { abortEarly: false });

      const exists = await IncompleteStatusController.checkIncomleteStatusIfExists(IncompleteData, id);
      if (exists) {
        res.status(StatusCodes.DUPLICATE).json(
          errorResponse(
            ERROR_MESSAGES.INCOMPLETESTATUS.DUPLICATE,
            ERROR_MESSAGES.DUPLICATE,
            StatusCodes.DUPLICATE
          ));
        return;
      }

      const updated = await IncompleteStatus.query()
        .modify('active')
        .context({ user: res, patch: true })
        .patchAndFetchById(numericId, IncompleteData);

      if (!updated) {
        res.status(StatusCodes.NOT_FOUND).json(
          errorResponse(
            ERROR_MESSAGES.INCOMPLETESTATUS.NOT_FOUND,
            ERROR_MESSAGES.NOT_FOUND,
            StatusCodes.NOT_FOUND
          ));
        return;
      }

      res.status(StatusCodes.OK).json(
        successResponse(
          SUCCESS_MESSAGES.INCOMPLETESTATUS.UPDATED,
          updated,
          StatusCodes.OK
        )
      );
    } catch (error) {
      next(error);
    }
  }

  public async deleteIncompleteStatus(req: Request, res: Response, next: NextFunction): Promise<void> {
    try {
      const { id } = req.params;
      const numericId = Number(id);

      if (!id) {
        res.status(StatusCodes.BAD_REQUEST).json(
          errorResponse(
            ERROR_MESSAGES.INCOMPLETESTATUS.REQUIRED_ID,
            ERROR_MESSAGES.REQUIRED,
            StatusCodes.BAD_REQUEST
          ));
          return;
      }
      if (isNaN(numericId)) {
        res.status(StatusCodes.INVALID_PARAMS).json(
          errorResponse(
            ERROR_MESSAGES.INCOMPLETESTATUS.INVALID_ID,
            ERROR_MESSAGES.INVALID,
            StatusCodes.INVALID_PARAMS
          ));
        return;
      }

      const row = await IncompleteStatus.query().findById(numericId);
      if (!row) {
        res.status(StatusCodes.NOT_FOUND).json(
          errorResponse(
            ERROR_MESSAGES.INCOMPLETESTATUS.NOT_FOUND,
            ERROR_MESSAGES.NOT_FOUND,
            StatusCodes.NOT_FOUND
          ));
        return;
      }

      const deleted = await IncompleteStatus.softDelete(numericId, req);
      if (deleted) {
        res.status(StatusCodes.OK).json(
          successResponse(
            SUCCESS_MESSAGES.INCOMPLETESTATUS.DELETED,
            [],
            StatusCodes.OK
          )
        );
      }
    } catch (error) {
      next(error);
    }
  }

  public async updateLocationStatus(req: Request, res: Response, next: NextFunction): Promise<void> {
    try {
      const { id } = req.params;
      const { Status } = req.query;
      const numericId = Number(id);

      if (!id) {
         res.status(StatusCodes.BAD_REQUEST).json(
          errorResponse(
            ERROR_MESSAGES.INCOMPLETESTATUS.REQUIRED_ID,
            ERROR_MESSAGES.REQUIRED,
            StatusCodes.BAD_REQUEST
          )
        );
        return;
      }
      if (isNaN(numericId)) {
         res.status(StatusCodes.INVALID_PARAMS).json(
          errorResponse(
            ERROR_MESSAGES.INCOMPLETESTATUS.INVALID_ID,
            ERROR_MESSAGES.INVALID,
            StatusCodes.INVALID_PARAMS
          )
        );
        return;
      }

      const exists = await IncompleteStatus.query().findById(numericId);
      if (!exists) {
        res.status(StatusCodes.NOT_FOUND).json(
          errorResponse(
            ERROR_MESSAGES.INCOMPLETESTATUS.NOT_FOUND,
            ERROR_MESSAGES.NOT_FOUND,
            StatusCodes.NOT_FOUND
          )
        );
        return;
      }

      const payload: IncompleteData = { Status: Number(Status) };
      const responseMessageKey = Status === '1' ? 'ACTIVE' : 'INACTIVE';

      const updated = await IncompleteStatus.query()
        .context({ user: res, patch: true })
        .patchAndFetchById(numericId, payload);

      if (updated) {
        res.status(StatusCodes.OK).json(
          successResponse(
            SUCCESS_MESSAGES.INCOMPLETESTATUS[responseMessageKey],
            [],
            StatusCodes.OK
          )
        );
      }
    } catch (error) {
      next(error);
    }
  }
}

export default new IncompleteStatusController();