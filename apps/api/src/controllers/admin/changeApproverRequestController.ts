import { Request, Response, NextFunction } from 'express';
import { getLoginEmployeeId, getNewReferenceNo, pageSortHelper } from "@utils/helper";
import { successResponse, errorResponse, getResponse } from '@utils/responseHandler';
import { SUCCESS_MESSAGES, ERROR_MESSAGES } from '@utils/messages';
import { StatusCodes } from "@utils/statusCodes";
import { getEmployeeById } from '@utils/getEmployeebyId';
import ChangeApproverRequest from '@root/models/changeApproverRequests';
import { sortChangeApproverRequestCols } from '@root/constants';
import { dateMonthYear, formatCreatedDate, formatCreatedDateOnly } from '@root/utils/dateformat';
import { changeApproverRequestSchema } from '@root/validators/changeApproverRequestValidator';

import moment from 'moment';
import Approver from '@root/models/approvers';
import { getCurrentApprovers } from '@root/utils/getApprover';
import Todo from '@root/models/todos';
import CostCentre from '@root/models/costCentres';
import Employee from '@root/models/employees';



class ChangeApproverRequestController {

  public async getAllChangeApproverRequest(req: Request, res: Response, next: NextFunction): Promise<void> {
    try {
      const { keyword, employeeId, costCentreCode } = req.query;

      const { pageNumber, perPage, offset, sortColumn, sortOrder } = pageSortHelper(req.query, sortChangeApproverRequestCols);

      let query = ChangeApproverRequest.query()
        .select('ChangeApproverRequest.*') // Explicitly select only ChangeApproverRequest columns to avoid conflicts
        .modify(queryBuilder => {
          // Apply notDeleted logic with proper table qualification to avoid ambiguous column reference
          queryBuilder.where('ChangeApproverRequest.Status', 'Active');

          if (employeeId) {
            queryBuilder.where('ChangeApproverRequest.EmployeeId', Number(employeeId));
          }
          if (costCentreCode) {
            queryBuilder.join('Employee as emp', 'ChangeApproverRequest.EmployeeId', 'emp.EmployeeId')
              .join('CostCentreNew as ccn', 'emp.CostCentreCode', 'ccn.OldCostCentreCode');

            // Handle multi-select cost centre filter
            const costCentreCodes = Array.isArray(costCentreCode)
              ? costCentreCode.map(code => String(code))
              : String(costCentreCode).split(',');

            queryBuilder.whereIn('ccn.CostCentreCode', costCentreCodes);
          }
          queryBuilder.whereNot('ChangeApproverRequest.ApprovalStatus', 'Cancelled');
        })
      // Apply sorting
      query = query.orderBy('ChangeApproverRequest.ChangeApproverRequestId', sortOrder);

      // Get total count of items (before pagination)
      const totalItems = await query.resultSize();

      query = query.offset(offset).limit(perPage);

      const changeApproverRequests = await query;

      // Extract all unique employee IDs needed for this page
      const uniqueEmployeeIds = new Set<number>();
      changeApproverRequests.forEach(row => {
        if (row.ModifiedBy) uniqueEmployeeIds.add(row.ModifiedBy);
        if (row.CreatedBy) uniqueEmployeeIds.add(row.CreatedBy);
        if (row.EmployeeId) uniqueEmployeeIds.add(row.EmployeeId);

        if (row.ApproverEmployeeIds) {
          row.ApproverEmployeeIds.split(',').forEach((id: string) => {
            const numId = Number(id);
            if (!isNaN(numId)) uniqueEmployeeIds.add(numId);
          });
        }
      });

      // Fetch all required employees in a single batch query
      const employeeMap = new Map<number, any>();
      if (uniqueEmployeeIds.size > 0) {
        const employees = await Employee.query()
          .select(
            'Employee.EmployeeId',
            'Employee.Name',
            'c.CostCentreCode as CostCentreCode',
            Employee.raw("c.CostCentreCode + '-' + c.description as Department")
          )
          .leftJoin('CostCentreNew as c', 'Employee.CostCentreCode', 'c.OldCostCentreCode')
          .whereIn('Employee.EmployeeId', Array.from(uniqueEmployeeIds));

        employees.forEach((emp: any) => {
          employeeMap.set(emp.EmployeeId, emp);
        });
      }

      // Prepare the response synchronously using the map
      const resp = changeApproverRequests.map(row => {
        const requestor = employeeMap.get(row.EmployeeId) || {};
        const modifiedByEmp = employeeMap.get(row.ModifiedBy) || {};
        const createdByEmp = employeeMap.get(row.CreatedBy) || {};

        let approversCount = 0;
        const approverFields: Record<string, string> = {};

        if (row.ApproverEmployeeIds) {
          const approverIds = row.ApproverEmployeeIds.split(',').map(Number);
          approversCount = approverIds.length;

          approverIds.forEach((id, idx) => {
            const approverEmp = employeeMap.get(id);
            if (approverEmp && approverEmp.EmployeeId && approverEmp.Name) {
              approverFields[`Approver${idx + 1}`] = `${approverEmp.EmployeeId} - ${approverEmp.Name}`;
            } else {
              approverFields[`Approver${idx + 1}`] = '';
            }
          });
        }

        return {
          ...row,
          ApproverCount: approversCount,
          Requestor: requestor.EmployeeId && requestor.Name ? `${requestor.EmployeeId} - ${requestor.Name}` : 'N/A',
          CreatedDateFormat: formatCreatedDateOnly(row.CreatedDate) || '',
          ModifiedDateFormat: formatCreatedDateOnly(row.ModifiedDate) || '',
          ModifiedBy: modifiedByEmp.Name || 'N/A',
          CreatedBy: createdByEmp.Name || 'N/A',
          CostCentre: requestor.CostCentreCode || 'N/A',
          Department: requestor.Department || 'N/A',
          ...approverFields,
        };
      });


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



  public async getChangeApproverRequestByReferenceNo(req: Request, res: Response, next: NextFunction): Promise<void> {
    try {
      const { ReferenceNo, EmployeeId } = req.query;

      const numericEmployeeId = Number(EmployeeId);
      const referenceNo = String(ReferenceNo);

      if (isNaN(numericEmployeeId)) {
        res.status(StatusCodes.BAD_REQUEST).json(
          errorResponse(
            ERROR_MESSAGES.CHANGEAPPROVERREQUEST.INVALID_ID,
            ERROR_MESSAGES.INVALID,
            StatusCodes.BAD_REQUEST
          )
        );
        return;
      }

      const exists = await ChangeApproverRequest.query()
        .modify('notDeleted')
        .where('ReferenceNo', referenceNo)
        .where('EmployeeId', numericEmployeeId);

      if (exists && exists.length > 0) {
        // Fetch employee details
        const EmployeeDetails = await getEmployeeById(numericEmployeeId) || null;
        const changeApproverRequest: ChangeApproverRequest = exists[0] ?? {} as ChangeApproverRequest;
        console.log('changeApproverRequest', changeApproverRequest);
        // Process multiple ApproverEmployeeIds for requested approvers
        const approverIds = changeApproverRequest.ApproverEmployeeIds
          ? changeApproverRequest.ApproverEmployeeIds.split(',').map(id => Number(id))
          : [];
        const requestedApprovers = await Promise.all(approverIds.map(id => getEmployeeById(id)));
        console.log('requestedApprovers', requestedApprovers);
        // Map requested approvers into the desired format
        const RequestedApprovers = requestedApprovers.map(approver => ({
          ApproverEmployeeId: approver?.EmployeeId || 0,
          Name: approver?.Name || 'N/A',
        }));
        console.log('RequestedApprovers', RequestedApprovers);

        // Fetch and process current approvers
        const currentApprovers = await getCurrentApprovers(numericEmployeeId);
        console.log('currentApprovers', currentApprovers)
        // Extract unique ApproverEmployeeIds 
        const approverEmployeeIds = Array.from(
          new Set(currentApprovers.map((approver: any) => Number(approver.employeeId))) // Ensure they are numbers
        );
        console.log('approverEmployeeIds', approverEmployeeIds)
        // Batch fetch employee details for current approvers
        const employeeDetails = await Promise.all(
          approverEmployeeIds.map((employeeId: any) => getEmployeeById(employeeId))
        );
        console.log('employeeDetails', employeeDetails)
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
          EmployeeId: numericEmployeeId,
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


  public async createChangeApproverRequest(req: Request, res: Response, next: NextFunction): Promise<void> {
    try {

      const { ApproverEmployeeIds, Verifier1EmployeeId, Verifier2EmployeeId, Verifier3EmployeeId, ApproverEmployeeId, EmployeeId, ApprovalStatus } = req.body;

      const approverEmployeeIds = ApproverEmployeeIds.split(',');

      if (approverEmployeeIds.length === 0) {
        res.status(StatusCodes.INVALID_REQUEST).json({
          status: "failed",
          message: "Approver Employee Ids are required",
          statusCode: StatusCodes.INVALID_REQUEST
        });
        return;
      }

      const numericEmployeeId = Number(EmployeeId);

      // Validation to check if EmployeeId matches any of the other IDs
      if (approverEmployeeIds.filter(Boolean).includes(numericEmployeeId)) {
        res.status(StatusCodes.FORBIDDEN).json({
          status: "failed",
          message: "Login employee is not allowed to access this category.",
          statusCode: StatusCodes.FORBIDDEN
        });
        return;
      }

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
      // // Validation to check if ApproverId, ReviewerId, and VerifierId are all different
      // const uniqueIds = new Set(approverEmployeeIds.filter(Boolean));
      // if (uniqueIds.size !== approverEmployeeIds.filter(Boolean).length) {
      //   res.status(StatusCodes.BAD_REQUEST).json({
      //     status: "failed",
      //     message: "Approver, Reviewer, and Verifier must all be different employees.",
      //     statusCode: StatusCodes.BAD_REQUEST
      //   });
      //   return;
      // }

      //  const existRequest = await Todo.query().findOne({EmployeeId:EmployeeId,ApprovalStatus: 'Submitted'})
      //       if(existRequest){
      //         res.status(StatusCodes.BAD_REQUEST).json({
      //           status: "failed",
      //           message: "Request Already Created",
      //           statusCode: StatusCodes.BAD_REQUEST
      //         });
      //         return;
      //       }

      const newRequestReferenceNo = await getNewReferenceNo('CHANGEAPPROVER');

      req.body.ApprovalStatus = ApprovalStatus;
      req.body.ReferenceNo = newRequestReferenceNo;


      const newChangeApproverRequest = await ChangeApproverRequest.query().context({ user: res }).insert({ ...req.body, EmployeeId: numericEmployeeId });

      // const insertChangeRequest = {
      //   EmployeeId: numericEmployeeId,
      //   RequestType: 'Change Approver',
      //   ApprovalStatus: ApprovalStatus,
      //   ReferenceNo: newRequestReferenceNo,
      //   ChangeApproverRequestId: newChangeApproverRequest.ChangeApproverRequestId,
      // };

      // const newRequestRecord = await Todo.query().context({user: res}).insert(insertChangeRequest);        

      if (ApprovalStatus === 'Approved') {
        const approver = await Approver.query()
          .where('EmployeeId', numericEmployeeId)
          .first();
        const updateApprover = {
          EmployeeId: newChangeApproverRequest.EmployeeId,
          Verifier1EmployeeId: newChangeApproverRequest.Verifier1EmployeeId,
          Verifier2EmployeeId: newChangeApproverRequest.Verifier2EmployeeId,
          Verifier3EmployeeId: newChangeApproverRequest.Verifier3EmployeeId,
          ApproverEmployeeId: newChangeApproverRequest.ApproverEmployeeId,
          ApproverEmployeeIds: newChangeApproverRequest.ApproverEmployeeIds,
          ModifiedBy: Number(getLoginEmployeeId(res))
        };

        if (approver) {
          await approver.$query().context({ user: res })
            .context({ user: res })
            .update(updateApprover)
            .returning('*')
            .first();

        } else {
          await Approver.query().context({ user: res }).insert(updateApprover);
        }
      }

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



      const { ApproverEmployeeIds, Verifier1EmployeeId, Verifier2EmployeeId, Verifier3EmployeeId, ApproverEmployeeId, ReferenceNo, EmployeeId, ApprovalStatus } = req.body;

      const numericEmployeeId = Number(EmployeeId);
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
      if (approverEmployeeIds.filter(Boolean).includes(numericEmployeeId)) {
        res.status(StatusCodes.FORBIDDEN).json({
          status: "failed",
          message: "Login employee is not allowed to access this category.",
          statusCode: StatusCodes.FORBIDDEN
        });
        return;
      }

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

      // // Validation to check if ApproverId, ReviewerId, and VerifierId are all different
      // const uniqueIds = new Set(approverEmployeeIds.filter(Boolean));
      // if (uniqueIds.size !== approverEmployeeIds.filter(Boolean).length) {
      //   res.status(StatusCodes.BAD_REQUEST).json({
      //     status: "failed",
      //     message: "Approver, Reviewer, and Verifier must all be different employees.",
      //     statusCode: StatusCodes.BAD_REQUEST
      //   });
      //   return;
      // }


      // Check if change approver exists
      const updatedChangeApproverRequest = await ChangeApproverRequest.query()
        .where('ReferenceNo', ReferenceNo)
        .where('EmployeeId', numericEmployeeId)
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


      req.body.ApprovalStatus = ApprovalStatus;
      req.body.Status = "Active";

      let updated = await ChangeApproverRequest.query()
        .where('ReferenceNo', ReferenceNo)
        .where('EmployeeId', numericEmployeeId)
        .context({ user: res })
        .update({ ...req.body, ModifiedBy: Number(getLoginEmployeeId(res)) })
        .returning('*')
        .first();

      updated = (updated) ? updated : updatedChangeApproverRequest;


      if (ApprovalStatus === 'Approved') {
        const approver = await Approver.query()
          .where('EmployeeId', numericEmployeeId)
          .first();
        const updateApprover = {
          EmployeeId: updated.EmployeeId,
          Verifier1EmployeeId: updated.Verifier1EmployeeId,
          Verifier2EmployeeId: updated.Verifier2EmployeeId,
          Verifier3EmployeeId: updated.Verifier3EmployeeId,
          ApproverEmployeeId: updated.ApproverEmployeeId,
          ApproverEmployeeIds: updated.ApproverEmployeeIds,
          ModifiedBy: Number(getLoginEmployeeId(res))
        };

        if (approver) {
          await approver.$query().context({ user: res })
            .context({ user: res })
            .update(updateApprover)
            .returning('*')
            .first();

        } else {
          await Approver.query().context({ user: res }).insert(updateApprover);
        }
      }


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
        .context({ user: res })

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