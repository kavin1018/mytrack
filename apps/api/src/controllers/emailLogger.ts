// import Handlebars from 'handlebars';
import EmailTemplate from '@models/emailTemplate';
import { sendMail, triggerMail } from '../utils/email';  // Adjust the path based on your folder structure
import { dateMonthYear } from '../utils/dateformat';  // Adjust the path based on your folder structure
import { Request, Response, NextFunction  } from 'express';
import { contentType } from 'mime-types';
import { replaceTemplatePlaceholders } from '../utils/helper';
import EmailLogger from '@root/models/emailLogger';
import { StatusCodes } from '@root/utils/statusCodes';
import { errorResponse, successResponse } from '@root/utils/responseHandler';
import { ERROR_MESSAGES, SUCCESS_MESSAGES } from '@root/utils/messages';
import { getLoginEmployeeId } from '@root/utils/helper';
import { getEmployeeById } from '@root/utils/getEmployeebyId';
interface EmailLogCount {
  count: string;
}
class EmailLoggerController {

  public async getEmailLogger(req: Request, res: Response, next: NextFunction): Promise<void> {
    try {
      const EmployeeId = Number(getLoginEmployeeId(res));
      // const EmployeeId = 260781;

      const { EmailType} = req.query;

      let query = EmailLogger.query().where('EmployeeId', EmployeeId).where('IsRead', false).limit(5);


      const [emailLogs, isReadCountResult, isNotReadCountResult] = await Promise.all([
        query,
        EmailLogger.query()
          .where('IsRead', true)
          .count('* as count').where('EmployeeId', EmployeeId)
          .first()
          .castTo<EmailLogCount>(),
        EmailLogger.query()
          .where('IsRead', false).where('EmployeeId', EmployeeId)
          .count('* as count')
          .first()
          .castTo<EmailLogCount>()
      ]);

      const isReadCount = parseInt(isReadCountResult?.count ?? '0', 10);
      const isNotReadCount = parseInt(isNotReadCountResult?.count ?? '0', 10);

      const formattedEmailLogs = emailLogs.map((row: EmailLogger) => ({
        ...row,
        SentAt: row.SentAt ? dateMonthYear(row.SentAt) : '',
        ReadAt: row.ReadAt ? dateMonthYear(row.ReadAt) : ''
      }));

      const data = {
        IsRead: isReadCount,
        IsNotRead: isNotReadCount,
        NotificationList: formattedEmailLogs
      };

      res.status(StatusCodes.OK).json(
        successResponse(
          SUCCESS_MESSAGES.EMAILLOGGER.RETRIEVED,
          data,
          StatusCodes.OK
        )
      );
    } catch (error) {
      next(error);
    }
  }
  
  public async updateEmailLogger(req: Request, res: Response, next: NextFunction): Promise<void> {
    try {
      const { id } = req.params; // Retrieve the id from the request parameters
      const numericId = Number(id); // Convert the id to a number
  
      // Check if id is provided
      if (!id) {
         res.status(StatusCodes.BAD_REQUEST).json(
          errorResponse(
            ERROR_MESSAGES.EMAILLOGGER.REQUIRED_ID,
            ERROR_MESSAGES.REQUIRED,
            StatusCodes.BAD_REQUEST
          )
        );
        return
      }
  
      // Check if the id is a valid number
      if (isNaN(numericId)) {
         res.status(StatusCodes.INVALID_PARAMS).json(
          errorResponse(
            ERROR_MESSAGES.EMAILLOGGER.INVALID_ID,
            ERROR_MESSAGES.INVALID,
            StatusCodes.INVALID_PARAMS
          )
        );
        return
      }
  
      // Check if the EmailLogger exists
      const exists = await EmailLogger.query().where('EmailLoggerId', numericId).first();
      if (!exists) {
         res.status(StatusCodes.NOT_FOUND).json(
          errorResponse(
            ERROR_MESSAGES.EMAILLOGGER.NOT_FOUND,
            ERROR_MESSAGES.NOT_FOUND,
            StatusCodes.NOT_FOUND
          )
        );
        return
      }
  
      // Update the EmailLogger record
      const updatedEmailLogger = await exists.$query().patch({ IsRead: 1 }).context({ user: res, patch: true }); // Correcting the patch syntax
      if (updatedEmailLogger === 0) { // Check if no rows were updated
         res.status(StatusCodes.NOT_FOUND).json(
          errorResponse(
            ERROR_MESSAGES.EMAILLOGGER.NOT_FOUND,
            ERROR_MESSAGES.NOT_FOUND,
            StatusCodes.NOT_FOUND
          )
        );
        return
      }
      const formattedEmailLogger = {
        ...exists,
        SentAt: exists.SentAt ? dateMonthYear(exists.SentAt) : '',
        ReadAt: exists.ReadAt ? dateMonthYear(exists.ReadAt) : ''
      };
      // Send a successful response
      res.status(StatusCodes.OK).json(
        successResponse(
          SUCCESS_MESSAGES.EMAILLOGGER.UPDATED,
          formattedEmailLogger, // Return the existing record after update
          StatusCodes.OK
        )
      );
  
    } catch (error) {
      next(error); // Pass the error to the error handling middleware
    }
  }
  
}

export default new EmailLoggerController();