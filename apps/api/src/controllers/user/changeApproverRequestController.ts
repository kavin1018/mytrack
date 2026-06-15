import { Request, Response, NextFunction } from 'express';
import { getLoginEmployeeId, getNewReferenceNo, pageSortHelper } from "@utils/helper";
import { successResponse, errorResponse, getResponse } from '@utils/responseHandler';
import { SUCCESS_MESSAGES, ERROR_MESSAGES } from '@utils/messages';
import { StatusCodes } from "@utils/statusCodes";

import { getEmployeeById } from '@utils/getEmployeebyId';
import { getEmployeesByIds } from '@utils/getEmployeesByIds';
import ChangeApproverRequest from '@root/models/changeApproverRequests';
import { sortChangeApproverRequestCols } from '@root/constants';
import { dateMonthYear, formatCreatedDate, formatCreatedDateOnly } from '@root/utils/dateformat';
import { changeApproverRequestSchema } from '@root/validators/changeApproverRequestValidator';

import moment from 'moment';
import Approver from '@root/models/approvers';
import { getCurrentApprovers } from '@root/utils/getApprover';
import Todo from '@root/models/todos';
import { addToTodo } from '@root/utils/addToTodo';
import { addToWorkflow } from '@root/utils/addToWorkflow';


class ChangeApproverRequestController {

  public async getAllChangeApproverRequest(req: Request, res: Response, next: NextFunction): Promise<void> {
    try {
      const { keyword, employeeId } = req.query;
      const numericEmployeeId = employeeId ? Number(employeeId) : Number(getLoginEmployeeId(res));
      const { pageNumber, perPage, offset, sortColumn, sortOrder } = pageSortHelper(req.query, sortChangeApproverRequestCols);

      let query = ChangeApproverRequest.query().modify('notDeleted')
        .where(function () {
          this.where('EmployeeId', numericEmployeeId)
            .orWhere('RequestBy', numericEmployeeId);
        })
        // .where('ApprovalStatus','Submitted')
        .modify(queryBuilder => {
          if (keyword) {
            queryBuilder.where('EmployeeId', 'like', `%${keyword}%`);
          }

        })

      // Apply sorting
      query = query.orderBy(sortColumn, sortOrder);

      // Get total count of items (before pagination)
      const totalItems = await query.resultSize();

      query = query.offset(offset).limit(perPage);

      const changeApproverRequests = await query;

      // Fetch employee details for ModifiedBy
      const modifiedByEmployees = await Promise.all(
        changeApproverRequests.map(row => getEmployeeById(row.ModifiedBy))
      );
      const createdByEmployees = await Promise.all(
        changeApproverRequests.map(row => getEmployeeById(row.CreatedBy))
      );
      const createdDates = await Promise.all(
        changeApproverRequests.map(row => formatCreatedDateOnly(row.CreatedDate))
      );
      const modifiedDates = await Promise.all(
        changeApproverRequests.map(row => formatCreatedDateOnly(row.ModifiedDate))
      );
      const requestorData = await Promise.all(
        changeApproverRequests.map(row => getEmployeeById(row.EmployeeId))
      );
      // Fetch details for each approver
      const approversData = await Promise.all(
        changeApproverRequests.map(row =>
          row.ApproverEmployeeIds
            ? Promise.all(row.ApproverEmployeeIds.split(',').map(id => getEmployeeById(Number(id))))
            : []
        )
      );

      // Prepare the response with dynamic approvers
      const resp = await Promise.all(
        changeApproverRequests.map(async (row, index) => {
          const approvers = approversData[index] || [];

          const approverFields = approvers.reduce((acc, approver, idx) => {
            const employeeId = approver?.EmployeeId;
            const name = approver?.Name;
            acc[`Approver${idx + 1}`] = employeeId && name ? `${employeeId} - ${name}` : '';
            return acc;
          }, {} as Record<string, string>);

          const EmployeeDetails = await getEmployeeById(requestorData[index]?.EmployeeId); // ✅ Getting CostCentre here

          return {
            ...row,
            ApproverCount: approvers.length,
            Requestor: `${requestorData[index]?.EmployeeId} - ${requestorData[index]?.Name}`,
            // CreatedDateFormat: createdDates[index] || 'N/A',
            // ModifiedDateFormat: modifiedDates[index] || 'N/A',
            CreatedDateFormat: createdDates[index] ? createdDates[index] : '',
            ModifiedDateFormat: modifiedDates[index] ? modifiedDates[index] : '',
            ModifiedBy: modifiedByEmployees[index]?.Name || 'N/A',
            CreatedBy: createdByEmployees[index]?.Name || 'N/A',
            CostCentre: EmployeeDetails?.CostCentreCode || 'N/A',
            ...approverFields,
          };
        })
      );


      res.status(StatusCodes.OK).json(
        getResponse(
          SUCCESS_MESSAGES.CHANGEAPPROVERREQUEST.RETRIEVED,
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

  public async getChangeApproverRequestByReferenceNo(req: Request, res: Response, next: NextFunction): Promise<void> {
    try {
      const { ReferenceNo } = req.query;

      const employeeId = Number(getLoginEmployeeId(res));
      const referenceNo = String(ReferenceNo);

      if (isNaN(employeeId)) {
        res.status(StatusCodes.BAD_REQUEST).json(
          errorResponse(
            ERROR_MESSAGES.APPROVER.INVALID_ID,
            ERROR_MESSAGES.INVALID,
            StatusCodes.BAD_REQUEST
          )
        );
        return;
      }

      const exists = await ChangeApproverRequest.query()
        .modify('notDeleted')
        .where('ReferenceNo', referenceNo)
        .where('EmployeeId', employeeId);

      if (exists && exists.length > 0) {
        // Fetch employee details
        const EmployeeDetails = await getEmployeeById(employeeId) || null;
        const changeApproverRequest: ChangeApproverRequest = exists[0] ?? {} as ChangeApproverRequest;

        // Process multiple ApproverEmployeeIds for requested approvers
        const approverIds = changeApproverRequest.ApproverEmployeeIds
          ? changeApproverRequest.ApproverEmployeeIds.split(',').map(id => Number(id))
          : [];
        const requestedApprovers = await Promise.all(approverIds.map(id => getEmployeeById(id)));

        // Map requested approvers into the desired format
        const RequestedApprovers = requestedApprovers.map(approver => ({
          ApproverEmployeeId: approver?.EmployeeId || 0,
          Name: approver?.Name || 'N/A',
        }));


        // Fetch and process current approvers
        const currentApprovers = await getCurrentApprovers(employeeId);
        // Extract unique ApproverEmployeeIds 
        const approverEmployeeIds = Array.from(
          new Set(currentApprovers.map((approver: any) => Number(approver.employeeId))) // Ensure they are numbers
        );
        // Batch fetch employee details for current approvers
        const employeeDetails = await Promise.all(
          approverEmployeeIds.map((employeeId: any) => getEmployeeById(employeeId))
        );
        // Create a map of employee details for quick lookup
        const employeeDetailsMap = new Map<number, { Name: string }>();
        employeeDetails.forEach(detail => {
          if (detail) {
            employeeDetailsMap.set(detail.EmployeeId, detail);
          }
        });

        // Build detailed info for each current approver
        const CurrentApprovers = currentApprovers.map((approver: any) => {
          const approverId = Number(approver.employeeId); // Ensure type consistency
          const employeeDetails = employeeDetailsMap.get(approverId);
          return {
            ApproverEmployeeId: approverId,
            Name: employeeDetails?.Name || 'N/A',
          };
        });

        // Construct the response data
        const data = {
          ReferenceNo: changeApproverRequest.ReferenceNo,
          EmployeeId: employeeId,
          EmployeeName: EmployeeDetails?.Name ?? 'N/A',
          ApprovalStatus: changeApproverRequest.ApprovalStatus,
          Comment: changeApproverRequest.Comment,
          CurrentApprovers, // Include current approvers array
          RequestedApprovers, // Include requested approvers array
        };

        res.status(StatusCodes.OK).json(
          successResponse(
            SUCCESS_MESSAGES.CHANGEAPPROVERREQUEST.RETRIEVED,
            data,
            StatusCodes.OK
          )
        );
      } else {
        res.status(StatusCodes.BAD_REQUEST).json(
          errorResponse(
            ERROR_MESSAGES.CHANGEAPPROVERREQUEST.INVALID_REFERENCENO,
            ERROR_MESSAGES.INVALID,
            StatusCodes.BAD_REQUEST
          )
        );
        return;
      }
    } catch (error) {
      next(error);
    }
  }


  public async getChangeApproverRequestById(req: Request, res: Response, next: NextFunction): Promise<void> {
    try {
      const { id } = req.params;
      const numericId = Number(id);
      if (isNaN(numericId)) { // if(v.isInteger(id)){  // if(v.isNumber(id)){

        res.status(StatusCodes.INVALID_PARAMS).json(
          errorResponse(
            ERROR_MESSAGES.CHANGEAPPROVERREQUEST.INVALID_ID,
            ERROR_MESSAGES.INVALID,
            StatusCodes.INVALID_PARAMS
          ));
        return;
      }
      const changeApproverRequest = await ChangeApproverRequest.query().modify('notDeleted').findById(numericId);
      if (!ChangeApproverRequest) {
        res.status(StatusCodes.NOT_FOUND).json(
          errorResponse(
            ERROR_MESSAGES.CHANGEAPPROVERREQUEST.NOT_FOUND,
            ERROR_MESSAGES.NOT_FOUND,
            StatusCodes.NOT_FOUND
          ));
        return;
      } else {
        res.status(StatusCodes.OK).json(
          successResponse(
            SUCCESS_MESSAGES.CHANGEAPPROVERREQUEST.RETRIEVED,
            changeApproverRequest,
            StatusCodes.OK
          ));
      }
    } catch (error) {
      next(error);
    }
  }

  public async createChangeApproverRequest(req: Request, res: Response, next: NextFunction): Promise<void> {
    try {

      const { ApproverEmployeeIds, EmployeeId } = req.body;

      const approverEmployeeIds = ApproverEmployeeIds.split(',');

      if (approverEmployeeIds.length === 0) {
        res.status(StatusCodes.INVALID_REQUEST).json({
          status: "failed",
          message: "Approver Employee Ids are required",
          statusCode: StatusCodes.INVALID_REQUEST
        });
        return;
      }

      const loginEmployeeId = EmployeeId ? Number(EmployeeId) : Number(getLoginEmployeeId(res));

      // Validation to check if EmployeeId matches any of the other IDs
      if (approverEmployeeIds.filter(Boolean).includes(loginEmployeeId)) {
        res.status(StatusCodes.FORBIDDEN).json({
          status: "failed",
          message: "Login employee is not allowed to access this category.",
          statusCode: StatusCodes.FORBIDDEN
        });
        return;
      }

      //  // Filter out "0" and empty strings, then check for duplicates
      //   const validIds = approverEmployeeIds.filter((id:number) => (id !== 0) && Boolean(id));
      //   const hasDuplicates = new Set(validIds).size !== validIds.length;

      //   if (hasDuplicates) {
      //     res.status(StatusCodes.BAD_REQUEST).json({
      //       status: "failed",
      //       message: "Verifier 1, Verifier 2, Verifier 3 and Approver must all be different employees.",
      //       statusCode: StatusCodes.BAD_REQUEST
      //     });
      //     return;
      //   }
      // Filter out 0 and falsy values
      const {
        ApproverEmployeeId,
        Verifier1EmployeeId,
        Verifier2EmployeeId,
        Verifier3EmployeeId
      } = req.body;

      const employeeIds = [
        ApproverEmployeeId,
        Verifier1EmployeeId,
        Verifier2EmployeeId,
        Verifier3EmployeeId
      ];

      // Filter out any undefined, null, or zero values
      const validIds = employeeIds.filter((id) => id && id !== 0);

      // Only check for duplicates if more than 1 valid ID is submitted
      if (validIds.length > 1) {
        const hasDuplicates = new Set(validIds).size !== validIds.length;

        if (hasDuplicates) {
          res.status(StatusCodes.BAD_REQUEST).json({
            status: "failed",
            message: "Verifier 1, Verifier 2, Verifier 3 and Approver must all be different employees.",
            statusCode: StatusCodes.BAD_REQUEST
          });
          return;
        }
      }

      const newRequestReferenceNo = await getNewReferenceNo('CHANGEAPPROVER');


      req.body.ApprovalStatus = "Submitted";
      req.body.ReferenceNo = newRequestReferenceNo;

      const newChangeApproverRequest = await ChangeApproverRequest.query().context({ user: res }).insert({ ...req.body, EmployeeId: Number(loginEmployeeId) });

      // const insertChangeRequest = {
      //   EmployeeId: loginEmployeeId,
      //   RequestType: 'Change Approver',
      //   ApprovalStatus: 'Submitted',
      //   ReferenceNo: newRequestReferenceNo,
      //   ChangeApproverRequestId: newChangeApproverRequest.ChangeApproverRequestId,
      // };


      // const newRequestRecord = await addToTodo(insertChangeRequest, req,res);

      // const insertWorkflow = {
      //             EmployeeId: loginEmployeeId,
      //             ReferenceNo: newRequestReferenceNo,
      //             WorkflowType: 'Change Approver',
      //             WorkflowStatus: 'Submitted',
      //             WorkflowEmployeeId: 0,
      //             TodoId: newRequestRecord.TodoId,
      //           };

      // await addToWorkflow(insertWorkflow, req,res);


      res.status(StatusCodes.CREATED).json(
        successResponse(
          SUCCESS_MESSAGES.CHANGEAPPROVERREQUEST.CREATED,
          newChangeApproverRequest,
          StatusCodes.CREATED
        ));


    } catch (error) {
      next(error);
    }
  }

  public async updateChangeApproverRequest(req: Request, res: Response, next: NextFunction): Promise<void> {
    try {

      const { id } = req.params;
      const numericId = Number(id);
      if (!id) {
        res.status(StatusCodes.BAD_REQUEST).json(
          errorResponse(
            ERROR_MESSAGES.CHANGEAPPROVERREQUEST.REQUIRED_ID,
            ERROR_MESSAGES.REQUIRED,
            StatusCodes.BAD_REQUEST
          ));
        return;
      }

      if (isNaN(numericId)) {//if(!v.isInteger(id)){

        res.status(StatusCodes.INVALID_PARAMS).json(
          errorResponse(
            ERROR_MESSAGES.CHANGEAPPROVERREQUEST.INVALID_ID,
            ERROR_MESSAGES.INVALID,
            StatusCodes.INVALID_PARAMS
          ));
        return;
      }
      const employeeId = Number(getLoginEmployeeId(res));


      const { ApproverEmployeeIds, ReferenceNo } = req.body;

      const approverEmployeeIds = ApproverEmployeeIds.split(',');

      if (approverEmployeeIds.length === 0) {
        res.status(StatusCodes.INVALID_REQUEST).json({
          status: "failed",
          message: "Approver Employee Ids are required",
          statusCode: StatusCodes.INVALID_REQUEST
        });
        return;
      }



      // Validation to check if EmployeeId matches any of the other IDs
      if (approverEmployeeIds.filter(Boolean).includes(employeeId)) {
        res.status(StatusCodes.FORBIDDEN).json({
          status: "failed",
          message: "Login employee is not allowed to access this category.",
          statusCode: StatusCodes.FORBIDDEN
        });
        return;
      }

      // Validation to check if ApproverId, ReviewerId, and VerifierId are all different
      const uniqueIds = new Set(approverEmployeeIds.filter(Boolean));
      if (uniqueIds.size !== approverEmployeeIds.filter(Boolean).length) {
        res.status(StatusCodes.BAD_REQUEST).json({
          status: "failed",
          message: "Approver, Reviewer, and Verifier must all be different employees.",
          statusCode: StatusCodes.BAD_REQUEST
        });
        return;
      }


      // Check if change approver exists
      const updatedChangeApproverRequest = await ChangeApproverRequest.query()
        .where('ReferenceNo', ReferenceNo)
        .where('EmployeeId', employeeId)
        .modify('notDeleted')
        .first();

      if (!updatedChangeApproverRequest) {
        res.status(StatusCodes.NOT_FOUND).json(
          errorResponse(
            ERROR_MESSAGES.CHANGEAPPROVERREQUEST.NOT_FOUND,
            ERROR_MESSAGES.NOT_FOUND,
            StatusCodes.NOT_FOUND
          )
        );
        return;
      }

      const now = moment().tz('Asia/Kuala_Lumpur').format('YYYY-MM-DD HH:mm:ss');


      // const updateRequestdata = {
      //   ReferenceNo: ReferenceNo,
      //   EmployeeId: employeeId,
      //   RequestType: 'Change Approver',
      //   ApprovalStatus: 'Submitted',
      //   ApprovalDate: now,
      //   ApproverEmployeeIds: req.body.ApproverEmployeeIds,
      //   Status: 'Active',
      // };

      // // Update Todo
      // await Todo.query()
      //   .where('ReferenceNo', ReferenceNo)
      //   .where('EmployeeId', employeeId)
      //   .context({user: res})
      //   .update(updateRequestdata)
      //   .returning('*')
      //   .first();

      req.body.ApprovalStatus = 'Submitted';
      req.body.Status = "Active";

      let updated = await ChangeApproverRequest.query()
        .where('ReferenceNo', ReferenceNo)
        .where('EmployeeId', employeeId)
        .context({ user: res })
        .update({ ...req.body, ModifiedBy: Number(getLoginEmployeeId(res)) })
        .returning('*')
        .first();

      updated = (updated) ? updated : updatedChangeApproverRequest;

      // Send success response
      res.status(StatusCodes.OK).json(
        successResponse(
          SUCCESS_MESSAGES.CHANGEAPPROVERREQUEST.UPDATED,
          updated,
          StatusCodes.OK
        )
      );
    } catch (error) {
      next(error);
    }
  }

  public async updateChangeApproverRequestStatus(req: Request, res: Response, next: NextFunction): Promise<void> {
    try {
      const { id } = req.params;
      const { Status } = req.body;
      const numericId = Number(id);

      if (!id) {
        res.status(StatusCodes.BAD_REQUEST).json(
          errorResponse(
            ERROR_MESSAGES.CHANGEAPPROVERREQUEST.REQUIRED_ID,
            ERROR_MESSAGES.REQUIRED,
            StatusCodes.BAD_REQUEST
          )
        );
        return;
      }

      if (!Status) {
        res.status(StatusCodes.BAD_REQUEST).json(
          errorResponse(
            ERROR_MESSAGES.REQUIRED_STATUS,
            ERROR_MESSAGES.REQUIRED,
            StatusCodes.BAD_REQUEST
          )
        );
        return;
      }

      if (isNaN(numericId)) {
        res.status(StatusCodes.INVALID_PARAMS).json(
          errorResponse(
            ERROR_MESSAGES.CHANGEAPPROVERREQUEST.INVALID_ID,
            ERROR_MESSAGES.INVALID,
            StatusCodes.INVALID_PARAMS
          )
        );
        return;
      }

      const updatedChangeApproverRequest = await ChangeApproverRequest.query()
        .patchAndFetchById(numericId, { Status: Status, ModifiedBy: Number(getLoginEmployeeId(res)) })
        .context({ user: res });

      if (!updatedChangeApproverRequest) {
        res.status(StatusCodes.NOT_FOUND).json(
          errorResponse(
            ERROR_MESSAGES.CHANGEAPPROVERREQUEST.NOT_FOUND,
            ERROR_MESSAGES.NOT_FOUND,
            StatusCodes.NOT_FOUND
          )
        );
        return;
      } else {


        res.status(StatusCodes.OK).json(
          successResponse(
            SUCCESS_MESSAGES.CHANGEAPPROVERREQUEST.UPDATED,
            updatedChangeApproverRequest,
            StatusCodes.OK
          )
        );
      }
    } catch (error) {
      next(error);
    }
  }

  public async deleteChangeApproverRequest(req: Request, res: Response, next: NextFunction): Promise<void> {
    try {
      const { id } = req.params;
      const numericId = Number(id);

      if (!id) {
        res.status(StatusCodes.BAD_REQUEST).json(
          errorResponse(
            ERROR_MESSAGES.CHANGEAPPROVERREQUEST.REQUIRED_ID,
            ERROR_MESSAGES.REQUIRED,
            StatusCodes.BAD_REQUEST
          ));
        return;
      }

      if (isNaN(numericId)) {  //if(!v.isInteger(id)){
        res.status(StatusCodes.INVALID_PARAMS).json(
          errorResponse(
            ERROR_MESSAGES.CHANGEAPPROVERREQUEST.INVALID_ID,
            ERROR_MESSAGES.INVALID,
            StatusCodes.INVALID_PARAMS
          ));
        return;
      }
      const changeApproverRequest = await ChangeApproverRequest.query().findById(numericId);
      if (!changeApproverRequest) {

        res.status(StatusCodes.NOT_FOUND).json(
          errorResponse(
            ERROR_MESSAGES.CHANGEAPPROVERREQUEST.NOT_FOUND,
            ERROR_MESSAGES.NOT_FOUND,
            StatusCodes.NOT_FOUND
          ));
        return;
      } else {
        const changeApproverRequestDeleted = await ChangeApproverRequest.softDelete(numericId, req);

        if (changeApproverRequestDeleted) {
          res.status(StatusCodes.OK).json(
            successResponse(
              SUCCESS_MESSAGES.CHANGEAPPROVERREQUEST.DELETED,
              [],
              StatusCodes.OK
            ));
        }

      }
    } catch (error) {
      next(error);
    }
  }
  public async updateChangeApproverRequestCancel(req: Request, res: Response, next: NextFunction): Promise<void> {
    try {
      const { id } = req.params;
      const numericId = Number(id);

      if (!id) {
        res.status(StatusCodes.BAD_REQUEST).json(
          errorResponse(
            ERROR_MESSAGES.CHANGEAPPROVERREQUEST.REQUIRED_ID,
            ERROR_MESSAGES.REQUIRED,
            StatusCodes.BAD_REQUEST
          )
        );
        return;
      }

      if (isNaN(numericId)) {
        res.status(StatusCodes.INVALID_PARAMS).json(
          errorResponse(
            ERROR_MESSAGES.CHANGEAPPROVERREQUEST.INVALID_ID,
            ERROR_MESSAGES.INVALID,
            StatusCodes.INVALID_PARAMS
          )
        );
        return;
      }

      const changeApproverRequest = await ChangeApproverRequest.query().findById(numericId);

      if (!changeApproverRequest) {
        res.status(StatusCodes.NOT_FOUND).json(
          errorResponse(
            ERROR_MESSAGES.CHANGEAPPROVERREQUEST.NOT_FOUND,
            ERROR_MESSAGES.NOT_FOUND,
            StatusCodes.NOT_FOUND
          )
        );
        return;
      }

      if (changeApproverRequest.ApprovalStatus !== 'Submitted') {
        res.status(StatusCodes.BAD_REQUEST).json(
          errorResponse(
            'Only requests with status "Submitted" can be cancelled.',
            ERROR_MESSAGES.INVALID,
            StatusCodes.BAD_REQUEST
          )
        );
        return;
      }

      // ✅ Update ApprovalStatus to 'Cancelled'
      await ChangeApproverRequest.query()
        .findById(numericId)
        .patch({
          ApprovalStatus: 'Cancelled',
        });

      res.status(StatusCodes.OK).json(
        successResponse(
          'Request has been successfully cancelled.',
          [],
          StatusCodes.OK
        )
      );
    } catch (error) {
      next(error);
    }
  }


}

export default new ChangeApproverRequestController();