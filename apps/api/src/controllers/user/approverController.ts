import { Request, Response, NextFunction  } from 'express';
import { successResponse,errorResponse,getResponse } from '@utils/responseHandler';
import { SUCCESS_MESSAGES,ERROR_MESSAGES } from '@utils/messages';
import { StatusCodes } from "@utils/statusCodes";
import { getCurrentApprovers } from '@utils/getApprover';

import { getLoginEmployeeId } from '@utils/helper';


class ApproverController {

  public async getAllApprover(req: Request, res: Response, next: NextFunction): Promise<void> {
    try {
      const { employeeId } = req.query;
      const loginEmployeeId = Number(getLoginEmployeeId(res));
  
      // Determine the effective employee ID to use
      const targetEmployeeId = employeeId ? Number(employeeId) : loginEmployeeId;
  
      // Validate if the resolved employee ID is a valid number
      if (isNaN(targetEmployeeId)) {
        res.status(StatusCodes.BAD_REQUEST).json(
          errorResponse(
            ERROR_MESSAGES.EMPLOYEE.INVALID_ID,
            ERROR_MESSAGES.INVALID,
            StatusCodes.BAD_REQUEST
          )
        );
        return;
      }
  
      // Fetch approvers based on the determined employee ID
      const approvers = await getCurrentApprovers(targetEmployeeId);
  
      if (approvers && approvers.length > 0) {
        res.status(StatusCodes.OK).json(
          successResponse(
            SUCCESS_MESSAGES.APPROVER.RETRIEVEDCURRENTDATA,
            approvers,
            StatusCodes.OK
          )
        );
      } else {
        res.status(StatusCodes.NOT_FOUND).json(
          errorResponse(
            ERROR_MESSAGES.APPROVER.NOT_FOUND,
            ERROR_MESSAGES.NOT_FOUND,
            StatusCodes.NOT_FOUND
          )
        );
      }
    } catch (error) {
      next(error);
    }
  }
  

}
export default new ApproverController();