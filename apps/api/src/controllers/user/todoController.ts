import { Request, Response, NextFunction } from 'express';
import { azureStorageService } from '@root/utils/azurestorage';

import {
  toDoIdSchema,
  todoListBulkSchema,
  todoListSchema,
} from '@validators/todoListValidator';
import {
  successResponse,
  errorResponse,
  getResponse,
} from '@utils/responseHandler';
import { SUCCESS_MESSAGES, ERROR_MESSAGES } from '@utils/messages';
import { StatusCodes } from '@utils/statusCodes';
import { getEmployeeById } from '@utils/getEmployeebyId';
import { leaveCategories, sortTodoListCols } from '@constants';
import {
  FormToAgeing,
  getLoginEmployeeId,
  pageSortHelper,
} from '@root/utils/helper';

import { triggerMail } from '@root/utils/email';
import HRUser from '@root/models/hrUsers';
import moment from 'moment-timezone';

import ChangeApproverRequest from '@root/models/changeApproverRequests';
import Approver from '@root/models/approvers';
import Todo from '@root/models/todos';
import {
  dateMonthYear,
  formatCreatedDate,
  formatCreatedDateOnly,
} from '@root/utils/dateformat';
import Workflow from '@root/models/workflow';
import Submission from '@root/models/submissions';
import { getCurrentApprovers } from '@root/utils/getApprover';
import { addToTodo } from '@root/utils/addToTodo';
import { getEmployeesByIds } from '@root/utils/getEmployeesByIds';
import { addToWorkflow } from '@root/utils/addToWorkflow';
import {
  getPendingWorkflow,
  updateWorkflowStatus,
} from '@root/services/workflowService';
import { updateSubmissionStatus } from '@root/services/submissionService';
import { fetchLeaveType } from '@root/utils/axios';
import FileInfo from '@root/models/FileInfo';
import {
  ApprovalNotification,
  RejectedNotification,
} from '@root/utils/sendNotification';
import {
  getUpdatedTimeInOutByReference,
  getUpdatedTimeInOutCount,
} from '@root/utils/getbyId';
// import UpdatedTimeInOut from '@root/models/updatedTimeInOut';
import DailyTrack from '@root/models/dailyTrack';
import { toHHmm } from '@root/utils/dateformat';
import { updateDailyTrackStatusesByRef } from '@root/services/dailyTrackService';

interface EmployeeCountResult {
  CreatedDate: string;
  employeeCount: string; // Strings because SQL results are returned as strings
  approvedCount: string;
  requestType: string;
  ApprovalDate: string;
  ApproverEmployeeId: string;
  EmployeeId: number;
  ApprovalStatus: string;
  ModifiedBy: string;
}

interface RequestItem {
  [key: string]: any;
}

type Count = {
  Pending: number;
  Approved: number;
  Rejected: number;
};

interface StatusCount {
  RequestType: string;
  ApprovalStatus: string;
  Count: number;
}

class ToDoController {
  public async getOverallToDoList(
    req: Request,
    res: Response,
    next: NextFunction
  ): Promise<void> {
    try {
      const { referenceNo, approvalStatus, keyword, employeeId: filterEmployeeId } = req.query;
      const { pageNumber, perPage, offset, sortColumn, sortOrder } =
        pageSortHelper(req.query, sortTodoListCols);
      const employeeId = Number(getLoginEmployeeId(res));
      let approvalStatusFilter: any;
      const loginEmployeeId = Number(getLoginEmployeeId(res));

      if (approvalStatus == 'Pending') {
        approvalStatusFilter = ['Pending'];
      } else if (approvalStatus == 'Approved') {
        approvalStatusFilter = ['Approved'];
      } else if (approvalStatus == 'Rejected') {
        approvalStatusFilter = ['Rejected'];
      } else if (approvalStatus == 'Cancelled') {
        approvalStatusFilter = ['Cancelled'];
      } else {
        approvalStatusFilter = ['Approved', 'Rejected', 'Pending'];
      }

      let query = Todo.query()
        .whereNot('Todo.Status', 'Deleted')
        .whereIn('Todo.ApprovalStatus', approvalStatusFilter);
      if (employeeId && typeof employeeId === 'string') {
        query = query.where(function () {
          this.where('ApproverEmployeeId', employeeId);
        });
      }

      if (referenceNo && typeof referenceNo === 'string') {
        query = query.where('Todo.ReferenceNo', referenceNo);
      }

      if (filterEmployeeId && !isNaN(Number(filterEmployeeId))) {
        query = query.where('Todo.EmployeeId', Number(filterEmployeeId));
      }

      // If a keyword is provided, join the Employee table and filter by Employee Name or EmployeeId
      if (keyword && typeof keyword === 'string') {
        query = query
          .join(
            'Employee as Approver',
            'Todo.ApproverEmployeeId',
            'Approver.EmployeeId'
          ) // Join for ApproverEmployeeId
          .where(function () {
            this.where('Approver.Name', 'like', `%${keyword}%`) // Filter by approver's name
              .orWhere('Approver.EmployeeId', 'like', `%${keyword}%`); // Filter by approver's employee ID
          });
      }

      query = query.orderBy(sortColumn, sortOrder);

      const allTodoLists = await query;

      // if (!allTodoLists.length) {
      //   res.status(StatusCodes.NOT_FOUND).json(
      //     errorResponse(
      //       ERROR_MESSAGES.TODO.NOT_FOUND,
      //       ERROR_MESSAGES.NOT_FOUND,
      //       StatusCodes.NOT_FOUND
      //     )
      //   );
      //   return;
      // }

      const enrichedData = await Promise.all(
        allTodoLists.map(async row => {
          const [requestor] = await Promise.all([
            getEmployeeById(row.EmployeeId),
          ]);

          return {
            Application: 'myTrack',
            ReferenceNo: row.ReferenceNo,
            RequestorName: requestor.Name,
            CostAllocation: '',
            UpdatedOn: row.ModifiedDate
              ? formatCreatedDate(row.ModifiedDate)
              : 'N/A',
            ApprovalStatus: row.ApprovalStatus,
            ApproveStatusReason: row.ApproveStatusReason,
            Name: (requestor)?`${requestor.Name}`:'',
            EmployeeId: (requestor)?requestor.EmployeeId:0,
          };
        })
      );

      const totalItems = enrichedData.length;
      // Apply pagination to enriched data
      // Apply pagination to enriched data
      const paginatedData = enrichedData.slice(offset, offset + perPage);

      res
        .status(StatusCodes.OK)
        .json(
          getResponse(
            SUCCESS_MESSAGES.TODO.RETRIEVED,
            paginatedData,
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

  public async getAllToDoList(
    req: Request,
    res: Response,
    next: NextFunction
  ): Promise<void> {
    try {
      // Destructure query parameters for easier access
      const { approvalStatus, keyword, leaveId, referenceNo, employeeId: filterEmployeeId } = req.query;
      const employeeId = Number(getLoginEmployeeId(res));
      console.log('EmployeeId', employeeId);      

      let LeaveRequestApprovalStatusFilter: string[];

      if (approvalStatus === 'Pending') {
        LeaveRequestApprovalStatusFilter = ['Pending'];
      } else if (approvalStatus === 'Approved') {
        LeaveRequestApprovalStatusFilter = ['Approved'];
      } else if (approvalStatus === 'Rejected') {
        LeaveRequestApprovalStatusFilter = ['Rejected'];
      } else if (approvalStatus === 'Cancelled') {
        LeaveRequestApprovalStatusFilter = ['Cancelled'];
      } else {
        LeaveRequestApprovalStatusFilter = [
          'Approved',
          'Rejected',
          'Submitted',
          'Pending',
        ];
      }
      //new

      let todoQuery = Todo.query()
        .modify('notDeleted')
        .where('RequestType', 'Attendance')
        .where(builder =>
              builder
                .where('ApproverEmployeeId', employeeId)
                // .orWhere('DelegatedTo', employeeId)
                .orWhere(builder =>builder.where('DelegatedTo', employeeId).where('DelegationStatus',1))
            )
        .whereIn('ApprovalStatus', LeaveRequestApprovalStatusFilter);
        
      if (filterEmployeeId) {
        todoQuery.andWhere('EmployeeId', Number(filterEmployeeId));
      }

      const todos = await todoQuery;
      //console.log(todos)


      

      if (!todos.length) {
        res
          .status(StatusCodes.OK)
          .json(
            getResponse(SUCCESS_MESSAGES.TODO.RETRIEVED, [], StatusCodes.OK)
          );
        return;
      }

      // Enrich the data by fetching related details
      const enrichedRequests = await Promise.all(
        todos.map(async request => {
          const [requestor, employee] = await Promise.all([
            request.RequestBy ? getEmployeeById(request.RequestBy) : 'N/A',
            request.EmployeeId ? getEmployeeById(request.EmployeeId) : 'N/A',
          ]);
          // const count = await getUpdatedTimeInOutCount(request.ReferenceNo);
          //console.log(count)
          // let UpdatedTimeInOutdata;
          // if(count == 1){
          //   UpdatedTimeInOutdata = await getUpdatedTimeInOutByReference(request.ReferenceNo);
          // }else{
          //   UpdatedTimeInOutdata = '';
          // }
          // Fetch data from DailyTrack table instead of UpdatedTimeInOut
          let dailyTrackData = null;
          
          if (request.DailyTrackId) {
            dailyTrackData = await DailyTrack.query().modify('active')
              .select(
                'Date',
                'Day',
                'Name',
                'UpdateTimeIn',
                'UpdateTimeOut',
                'Reason',
                'Justification',
                'FileInfoId'
              )
              .where('DailyTrackId', request.DailyTrackId)
              .first();
          }
          
          if (!dailyTrackData && request.ReferenceNo) {
            dailyTrackData = await DailyTrack.query().modify('active')
              .select(
                'Date',
                'Day',
                'Name',
                'UpdateTimeIn',
                'UpdateTimeOut',
                'Reason',
                'Justification',
                'FileInfoId'
              )
              .where('ReferenceNo', request.ReferenceNo)
              .first();
          }

          const attachmentRows = await DailyTrack.query() // added
            .modify('active')
            .where('ReferenceNo', request.ReferenceNo)
            .select('FileInfoId');
          const isattachment = attachmentRows.some(
            (a: any) => a.FileInfoId && String(a.FileInfoId).trim() !== ''
          );

          return {
            todoId: request.TodoId,
            referenceNo: request.ReferenceNo,
            RequestorName: (employee)?`${employee.EmployeeId} - ${employee.Name}`:'',
            Name: (employee)?`${employee.Name}`:'',
            EmployeeId: (employee)?employee.EmployeeId:0,
            SubmittedBy: (requestor)?`${requestor.EmployeeId} - ${requestor.Name}`:'',
            RequestorId: (employee)?employee.EmployeeId:'',
            SubmittedId: (requestor)?requestor.EmployeeId:'',
            Date: dailyTrackData
              ? formatCreatedDateOnly(dailyTrackData.Date)
              : '',
            FormattedDate: dailyTrackData ? dailyTrackData.Date : '',
            Day: dailyTrackData ? dailyTrackData.Day : '',
            TimeIn: dailyTrackData ? toHHmm(dailyTrackData.UpdateTimeIn) : '',
            TimeOut: dailyTrackData ? toHHmm(dailyTrackData.UpdateTimeOut) : '',
            Reason: dailyTrackData ? dailyTrackData.Reason : '',
            Justification: dailyTrackData ? dailyTrackData.Justification : '',
            RequestType: request.RequestType,
            Ageing: ToDoController.calculateAgeing(
              request.CreatedDate || request.ModifiedDate,
              request.ApprovalStatus === 'Approved' ? request.ApprovalDate : undefined
            ),
            ModifiedDate: request.ModifiedDate
              ? formatCreatedDateOnly(request.ModifiedDate)
              : 'N/A',
            ModifiedDateFormat: request.ModifiedDate,
            ApprovalStatus: request.ApprovalStatus,
            ApproveStatusReason: request.ApproveStatusReason,
            IsAttachment: isattachment,
            FileInfoId:dailyTrackData?.FileInfoId||''
          };
        })
      );


       const groupedRequests: RequestItem[] = [];

      enrichedRequests.forEach(request => {      
          groupedRequests.push(request);
        
      });

      // Apply keyword filter on grouped data
      let filteredRequests = keyword && typeof keyword === 'string'
        ? groupedRequests.filter(request =>
            Object.values(request).some(value => 
              typeof value === 'string' && value.toLowerCase().includes(keyword.toLowerCase())
            )
          )
        : groupedRequests;



      // Send the response with all data
      res.status(StatusCodes.OK).json({
        status: 'success',
        message: SUCCESS_MESSAGES.TODO.RETRIEVED,
        statusCode: StatusCodes.OK,
        totalCount: filteredRequests.length,
        data: filteredRequests,
      });
    } catch (error) {
      next(error);
    }
  }

  public async getDetailByRefNo(
    req: Request,
    res: Response,
    next: NextFunction
  ): Promise<void> {
    try {
      const { referenceNo } = req.params;
      const ReferenceNo = String(referenceNo);

      const todoLists = await Todo.query()
        .modify('notDeleted')
        .where('ReferenceNo', ReferenceNo);

      if (!todoLists) {
        res
          .status(StatusCodes.NOT_FOUND)
          .json(
            errorResponse(
              ERROR_MESSAGES.TODO.NOT_FOUND,
              ERROR_MESSAGES.NOT_FOUND,
              StatusCodes.NOT_FOUND
            )
          );
        return;
      }
      let responseData: any[] = []; // Initialize as an empty array
      for (const todoList of todoLists) {
        const [requestor] = await Promise.all([
          getEmployeeById(todoList.EmployeeId),
        ]);

        const ageing = ToDoController.calculateAgeing(todoList.ModifiedDate);

        const enrichedData = {
          todoId: todoList.TodoId,
          referenceNo: todoList.ReferenceNo,
          requestorName: `${requestor.EmployeeId} - ${requestor.Name}`,
          requestorId: requestor.EmployeeId,
          typeofRequest: todoList.RequestType,
          ageing,
          modifiedDate: todoList.ModifiedDate
            ? formatCreatedDate(todoList.ModifiedDate)
            : 'N/A',
          approvalStatus: todoList.ApprovalStatus,
        };

        responseData.push(enrichedData);
      }
      res
        .status(StatusCodes.OK)
        .json(
          successResponse(
            SUCCESS_MESSAGES.TODO.DETAIL_RETRIEVED,
            responseData,
            StatusCodes.OK
          )
        );
    } catch (error) {
      next(error);
    }
  }

  public async TodoDataById(
    req: Request,
    res: Response,
    next: NextFunction
  ): Promise<void> {
    try {
      const { todoId } = req.query as { todoId?: string };

      if (!todoId || isNaN(Number(todoId))) {
        res.status(StatusCodes.BAD_REQUEST).json({
          message: 'Todo Id is required.',
        });
        return;
      }

      const todoData = await Todo.query()
        .modify('notDeleted')
        .findById(Number(todoId));
      if (!todoData) {
        res
          .status(StatusCodes.NOT_FOUND)
          .json(
            errorResponse(
              ERROR_MESSAGES.SUBMISSION.NOT_FOUND,
              ERROR_MESSAGES.NOT_FOUND,
              StatusCodes.NOT_FOUND
            )
          );
        return;
      }

      // Fetch DailyTrack using DailyTrackId from Todo
      let dailyTrackData = null as any;
      if (todoData.DailyTrackId) {
        dailyTrackData = await DailyTrack.query().modify('active')
          .select(
            'EmployeeId',
            'Date',
            'Name',
            'Day',
            'Shift',
            'Group',
            'TrackTimeIn',
            'TrackTimeOut',
            'UpdateTimeIn',
            'UpdateTimeOut',
            'OutDate',
            'Reason',
            'Justification',
            'Status',
            'CreatedBy',
            'CreatedDate',
            'ModifiedBy',
            'ModifiedDate',
            'CreatedMonth',
            'UpdatedMonth',
            'FileInfoId',
            'TrackStatus'
          )
          .where('DailyTrackId', todoData.DailyTrackId)
          .first();
      }

      const employeeData = await getEmployeeById(Number(todoData.EmployeeId));
      const formattedDate = dailyTrackData?.Date
        ? moment(dailyTrackData.Date).format('D/M/YYYY')
        : '';
      const formattedDated = formattedDate
        ? ToDoController.formatDate(formattedDate)
        : '';

      const enrichedData = {
        TodoId: todoData.TodoId,
        ReferenceNo: todoData.ReferenceNo,
        EmployeeId: dailyTrackData?.EmployeeId ?? todoData.EmployeeId,
        Name: dailyTrackData?.Name ?? '',
        Date: dailyTrackData?.Date ?? '',
        Day: dailyTrackData?.Day ?? '',
        Shift: dailyTrackData?.Shift ?? '',
        Group: dailyTrackData?.Group ?? '',
        OriginalTimeIn: toHHmm(dailyTrackData?.TrackTimeIn) ?? '',
        OriginalTimeOut: toHHmm(dailyTrackData?.TrackTimeOut) ?? '',
        UpdatedTimeIn: toHHmm(dailyTrackData?.UpdateTimeIn) ?? '',
        UpdatedTimeOut: toHHmm(dailyTrackData?.UpdateTimeOut) ?? '',
        OutDate: dailyTrackData?.OutDate ?? '',
        Reason: dailyTrackData?.Reason ?? '',
        Justification: dailyTrackData?.Justification ?? '',
        Status: dailyTrackData?.Status ?? '',
        CreatedBy: dailyTrackData?.CreatedBy ?? todoData.CreatedBy,
        CreatedDate: dailyTrackData?.CreatedDate ?? todoData.CreatedDate,
        ModifiedBy: dailyTrackData?.ModifiedBy ?? todoData.ModifiedBy,
        ModifiedDate: dailyTrackData?.ModifiedDate ?? todoData.ModifiedDate,
        CreatedMonth: dailyTrackData?.CreatedMonth ?? '',
        UpdatedMonth: dailyTrackData?.UpdatedMonth ?? '',
        TAStatus: todoData.ApprovalStatus,
        IsCompleted: dailyTrackData?.IsCompleted ?? 0,
        IsActive: todoData.Status === 'Active',
        FileInfoId: dailyTrackData?.FileInfoId ?? '',
        ApproverFileInfoId: todoData.ApproverFileInfoId ?? '',
        RequestorName: `${employeeData.EmployeeId} - ${employeeData.Name}`,
        Id: formattedDated ? `${formattedDated}${employeeData.EmployeeId}` : '',
        TrackStatus: dailyTrackData?.TrackStatus || '',
      };

      res
        .status(StatusCodes.OK)
        .json(
          successResponse(
            SUCCESS_MESSAGES.TODO.RETRIEVED,
            enrichedData,
            StatusCodes.OK
          )
        );
      return;
    } catch (error) {
      next(error);
    }
  }

  public async getAllStatusCount(
    req: Request,
    res: Response,
    next: NextFunction
  ): Promise<void> {
    try {
      const employeeId = Number(getLoginEmployeeId(res));
      const counts: Record<string, Count> = {};
      const currentYear = moment().tz('Asia/Kuala_Lumpur').year();

      // Combine queries using UNION and GROUP BY in SQL
      const statusCounts = (await Todo.query()
        .modify('notDeleted')
        // .where('ApproverEmployeeId', employeeId)
        .where(builder =>
              builder
                .where('ApproverEmployeeId', employeeId)
                // .orWhere('DelegatedTo', employeeId)
                .orWhere(builder =>builder.where('DelegatedTo', employeeId).where('DelegationStatus',1))
            )
        .whereNot('ApprovalStatus', 'Cancelled')
        .select(
          'RequestType',
          'ApprovalStatus',
          Todo.knex().raw('COUNT(*) as Count')
        )
        .groupBy('RequestType', 'ApprovalStatus')) as unknown as StatusCount[];

      // Process counts into a more usable format
      statusCounts.forEach(({ RequestType, ApprovalStatus, Count }) => {
        counts[RequestType] = counts[RequestType] || {
          Pending: 0,
          Approved: 0,
          Rejected: 0,
        };
        if (ApprovalStatus === 'Pending') counts[RequestType]!.Pending += Count;
        if (ApprovalStatus === 'Approved')
          counts[RequestType]!.Approved += Count;
        if (ApprovalStatus === 'Rejected')
          counts[RequestType]!.Rejected += Count;
      });

      // Prepare enriched requests with batched lookups
      const allRequests = await Todo.query()
        .modify('notDeleted')
	      .whereIn('ApprovalStatus',['Pending','Approved','Rejected'])
        .where(builder =>
              builder
                .where('ApproverEmployeeId', employeeId)
                // .orWhere('DelegatedTo', employeeId)
                .orWhere(builder =>builder.where('DelegatedTo', employeeId).where('DelegationStatus',1))
            );

      // Batch related data queries
      const [employees] = await Promise.all([
        getEmployeesByIds(allRequests.map(req => req.EmployeeId)),
      ]);

      // Map related data by ID for quick lookup
      const employeeMap = Object.fromEntries(
        employees.map((emp: any) => [emp.EmployeeId, emp])
      );

      // Enrich requests
      const enrichedRequests = allRequests.map(request => ({
        todoId: request.TodoId,
        referenceNo: request.ReferenceNo,
        requestorId: request.EmployeeId, // Add this line
        requestorName: `${
          employeeMap[request.EmployeeId]?.EmployeeId || 'N/A'
        } - ${employeeMap[request.EmployeeId]?.Name || 'N/A'}`,

        requestType: request.RequestType,
        ageing: ToDoController.calculateAgeing(request.ModifiedDate),
        modifiedDate: formatCreatedDate(request.ModifiedDate),
        approvalStatus: request.ApprovalStatus,
        approveStatusReason: request.ApproveStatusReason,
      }));

      // Group enriched requests
      const groupedRequests: RequestItem[] = [];
      enrichedRequests.forEach(request => {
        groupedRequests.push(request);
      });

      // Prepare final data object
      const data = {
        pendingTotalCount: Object.values(counts).reduce(
          (sum, type) => sum + (type.Pending || 0),
          0
        ),
        approvedTotalCount: Object.values(counts).reduce(
          (sum, type) => sum + (type.Approved || 0),
          0
        ),
        rejectedTotalCount: Object.values(counts).reduce(
          (sum, type) => sum + (type.Rejected || 0),
          0
        ),
        allTotalCount: groupedRequests.length,
      };

      // Send the response
      res.status(StatusCodes.OK).json({
        status: 'success',
        message: SUCCESS_MESSAGES.TODO.COUNT,
        statusCode: StatusCodes.OK,
        data,
      });
    } catch (error) {
      next(error);
    }
  }

  public async TodoView(
    req: Request,
    res: Response,
    next: NextFunction
  ): Promise<void> {
    try {
      // Validate the request query

      const { todoId, allocatableTypeId } = req.query;

      if (!todoId || typeof todoId !== 'string') {
        res.status(StatusCodes.BAD_REQUEST).json({
          status: 'error',
          message: 'Valid todoId is required',
          statusCode: StatusCodes.BAD_REQUEST,
        });
        return;
      }

      const todo = await Todo.query()
        .modify('notDeleted')
        .where('TodoId', todoId)
        .first();

      if (!todo) {
        res
          .status(StatusCodes.NOT_FOUND)
          .json(
            errorResponse(
              ERROR_MESSAGES.TODO.NOT_FOUND,
              ERROR_MESSAGES.NOT_FOUND,
              StatusCodes.NOT_FOUND
            )
          );
        return;
      }

      const [requestor] = await Promise.all([getEmployeeById(todo.EmployeeId)]);

      if (!requestor) {
        res
          .status(StatusCodes.NOT_FOUND)
          .json(
            errorResponse(
              ERROR_MESSAGES.EMPLOYEE.NOT_FOUND,
              ERROR_MESSAGES.NOT_FOUND,
              StatusCodes.NOT_FOUND
            )
          );
        return;
      }

      const currentDate = new Date();
      currentDate.setHours(0, 0, 0, 0);

      const modifiedDate = new Date(todo.ModifiedDate);
      modifiedDate.setHours(0, 0, 0, 0);

      const ageing = Math.floor(
        (currentDate.getTime() - modifiedDate.getTime()) / (1000 * 60 * 60 * 24)
      );

      res.status(StatusCodes.OK).json({
        status: 'success',
        message: SUCCESS_MESSAGES.TODO.RETRIEVED,
        statusCode: StatusCodes.OK,
        data: {
          StaffName: `${requestor.EmployeeId} - ${requestor.Name}`,
          Application: 'myLeave',
          typeOfRequest: todo.RequestType,
          chargeTo: requestor.Name,
          ageing: ageing,
          updatedOn: todo.ModifiedDate
            ? formatCreatedDate(todo.ModifiedDate)
            : 'N/A',
          approvalStatus: todo.ApprovalStatus,
          approvalStatusReason: todo.ApproveStatusReason,
        },
      });
      return;
    } catch (error) {
      next(error);
    }
  }

  public async LeaveWorkFlowToDoList(
    req: Request,
    res: Response,
    next: NextFunction
  ): Promise<void> {
    try {
      const { todoId, referenceNo, employeeId } = req.query;
      const numericEmployeeId = Number(getLoginEmployeeId(res));

      const employee = await getEmployeeById(numericEmployeeId);

      // Fetch workflows from Workflow table
      const workflows = await Workflow.query()
        .modify('notDeleted')
        .where('ReferenceNo', referenceNo as string);

      // Fetch ApproveStatusReason from Submission table
      const submission = await Todo.query()
        .select('ApproveStatusReason', 'CreatedDate')
        .where('ReferenceNo', referenceNo as string)
        .first();

      // Convert Workflow instances to plain objects and add extra fields
      const formattedWorkflows = await Promise.all(
        workflows.map(async workflow => {
          const employeeIdToUse =
            workflow.WorkflowType === 'Leave Request'
              ? workflow.EmployeeId
              : workflow.WorkflowEmployeeId;

          const employeeDetails = await getEmployeeById(employeeIdToUse);

          let delegationDetails;
          if(workflow.DelegatedTo){
            delegationDetails = await getEmployeeById(workflow.DelegatedTo);
          }

          let workflowStatus = workflow.WorkflowStatus;
          if (
            workflow.WorkflowType?.startsWith('Verifier') &&
            workflow.WorkflowStatus === 'Approved'
          ) {
            workflowStatus = 'Verified';
          }

          return {
            ...workflow.toJSON(),
            EmployeeName: employeeDetails?.Name || 'Unknown',
            WorkflowDate: workflow.WorkflowDate
              ? moment
                  .utc(workflow.WorkflowDate)
                  .local()
                  .format('DD/MM/YYYY hh:mm A')
              : '',
            CreatedDate: ToDoController.formatToUTC(workflow.CreatedDate),
            ModifiedDate: ToDoController.formatToUTC(workflow.ModifiedDate),
            WorkflowComment: workflow.WorkflowComment
              ? workflow.WorkflowComment
              : '',
            WorkflowType: ToDoController.formatWorkflowType(
              workflow.WorkflowType
            ),
            Ageing: workflow.WorkflowDate
              ? FormToAgeing(submission?.CreatedDate, workflow.WorkflowDate)
              : '',
            WorkflowStatus: workflowStatus,
            DelegatedToEmployeeName: delegationDetails?.Name || "",
          };
        })
      );

      res.status(StatusCodes.OK).json({
        status: 'success',
        message: SUCCESS_MESSAGES.SUBMISSION.WORKFLOW,
        statusCode: StatusCodes.OK,
        data: formattedWorkflows,
      });
    } catch (error) {
      next(error);
    }
  }

  public async TodoDetail(
    req: Request,
    res: Response,
    next: NextFunction
  ): Promise<void> {
    try {
      const { referenceNo } = req.query;

      if (!referenceNo || typeof referenceNo !== 'string') {
        res.status(StatusCodes.BAD_REQUEST).json({
          message: 'Reference number is required.',
        });
        return;
      }

      // Fetch all entries with the given reference number
      const records = await Todo.query().where(
        'ReferenceNo',
        referenceNo
      );

      const enrichedData = await Promise.all(
        records.map(async row => {
          const employeeData = await getEmployeeById(Number(row.EmployeeId));

          return {
            ...row,
            RequestorName: `${employeeData.EmployeeId} - ${employeeData.Name}`,
          };
        })
      );

      res
        .status(StatusCodes.OK)
        .json(
          successResponse(
            SUCCESS_MESSAGES.TODO.RETRIEVED,
            enrichedData,
            StatusCodes.OK
          )
        );
      return;
    } catch (error) {
      next(error);
    }
  }

  public async updateToDoStatus(
    req: Request,
    res: Response,
    next: NextFunction
  ): Promise<void> {
    try {
      // Validate the request query
      await todoListSchema.validate(req.body, { abortEarly: false });

      const { ApprovalStatus, ApprovalStatusReason } = req.body;

      const { id } = req.params;
      const numericId = Number(id);
      if (isNaN(numericId)) {
        // if(v.isInteger(id)){  // if(v.isNumber(id)){
        res
          .status(StatusCodes.INVALID_PARAMS)
          .json(
            errorResponse(
              ERROR_MESSAGES.TODO.INVALID_ID,
              ERROR_MESSAGES.INVALID,
              StatusCodes.INVALID_PARAMS
            )
          );
        return;
      }
      const now = moment()
        .tz('Asia/Kuala_Lumpur')
        .format('YYYY-MM-DD HH:mm:ss');

      let query = Todo.query().modify('notDeleted').findById(numericId);

      const todo = await query;

      if (!todo) {
        res
          .status(StatusCodes.NOT_FOUND)
          .json(
            errorResponse(
              ERROR_MESSAGES.TODO.NOT_FOUND,
              ERROR_MESSAGES.NOT_FOUND,
              StatusCodes.NOT_FOUND
            )
          );
        return;
      }

      if (todo.RequestType == 'Attendance') {

         let isUpdatedByDelegatedTo = 0;
        if(todo.DelegatedTo == Number(getLoginEmployeeId(res))){
          isUpdatedByDelegatedTo = 1;
        }

        // update to todo
        await todo
          .$query()
          .context({ user: res })
          .updateAndFetch({
            ApprovalStatus: ApprovalStatus,
            ApproveStatusReason: ApprovalStatusReason,
            ApprovalDate: now,
            ModifiedBy: Number(getLoginEmployeeId(res)),
            IsUpdatedByDelegatedTo: isUpdatedByDelegatedTo,
            DelegatedTo:todo.DelegatedTo,
          });
        // update to WorkflowStatus
        await updateWorkflowStatus(
          todo.WorkflowId,
          ApprovalStatus,
          req,
          res,
          numericId,
          0,
          ApprovalStatusReason,
          isUpdatedByDelegatedTo
        );

        if (ApprovalStatus == 'Approved') {
          await ApprovalNotification({
            ReferenceNo: todo.ReferenceNo,
            RequestoEmployeeId: todo.EmployeeId,
            ApproverId: todo.ApproverEmployeeId,
          });
          const pendingWorkflow = await getPendingWorkflow(todo.ReferenceNo);
          if (pendingWorkflow) {
            // Prepare data for insertion
            const todoData = {
              ReferenceNo: todo.ReferenceNo,
              EmployeeId: todo.EmployeeId,
              LeaveId: 0,
              ApproverEmployeeId: Number(pendingWorkflow.WorkflowEmployeeId), // Approver's EmployeeId
              ApprovalStatus: 'Pending',
              RequestType: 'Attendance',
              RequestBy: todo.RequestBy,
              WorkflowId: pendingWorkflow.WorkflowId,
              DailyTrackId: todo.DailyTrackId, // include if required by your UI/queries
              DelegatedTo: pendingWorkflow.DelegatedTo,
              DelegatioinId: pendingWorkflow.DelegationId,
              DelegatioinStatus: pendingWorkflow.DelegationStatus,
            };

            const insertedRequest = await addToTodo(todoData, req, res);
            if (!insertedRequest?.TodoId) {
              //new
              console.error(
                '[TODO-UPDATE] Next Todo insert failed; not linking workflow'
              );
              return;
            }
            await updateWorkflowStatus(
              pendingWorkflow.WorkflowId,
              insertedRequest.ApprovalStatus,
              req,
              res,
              insertedRequest.TodoId //new
            );

          

            await updateSubmissionStatus(
              todo.ReferenceNo,
              'Verified',
              ApprovalStatusReason,
              req,
              res
            );

            let isUpdatedByDelegatedTo = 0;
            if(todo.DelegatedTo == Number(getLoginEmployeeId(res))){
              isUpdatedByDelegatedTo = 1;
            }

            await updateWorkflowStatus(
              todo.WorkflowId,
              ApprovalStatus,
              req,
              res,
              todo.TodoId,
              0,
              '',
              isUpdatedByDelegatedTo
            );

            // Keep Submission as 'Verified' and TAstatus as 'Pending' while moving to next step
            await updateDailyTrackStatusesByRef(
              todo.ReferenceNo,
              'Pending',
              0,
              req,
              res
            );
          } else {
         

            await updateSubmissionStatus(
              todo.ReferenceNo,
              ApprovalStatus,
              ApprovalStatusReason,
              req,
              res
            );

            await updateWorkflowStatus(
              todo.WorkflowId,
              ApprovalStatus,
              req,
              res
            );

            await updateDailyTrackStatusesByRef(
              todo.ReferenceNo,
              'Approved',
              1,
              req,
              res
            );
          }
        }

        if (ApprovalStatus == 'Rejected') {
          

          await updateSubmissionStatus(
            todo.ReferenceNo,
            ApprovalStatus,
            ApprovalStatusReason,
            req,
            res
          );

          await updateWorkflowStatus(todo.WorkflowId, ApprovalStatus, req, res);

          await updateDailyTrackStatusesByRef(
            todo.ReferenceNo,
            'Rejected',
            0,
            req,
            res
          );

        }

        // send email
        // const ApproverDetails = await getEmployeeById(todo.ApproverEmployeeId);

        // const templateDataLeaveRequest = {
        //   'ApprovalStatus': ApprovalStatus,
        //   'LeaveId': todo.LeaveId,
        //   'EmployeeId': todo.EmployeeId,
        //   'RequestType': 'Leave',
        //   'ApproverName': ApproverDetails.Name
        // }

        // await triggerMail('leave_approval', todo.EmployeeId, templateDataLeaveRequest);

        res.status(StatusCodes.OK).json({
          status: 'success',
          message: SUCCESS_MESSAGES.TODO.REQUESTAPPROVERED,
          statusCode: StatusCodes.OK,
          data: todo,
        });
      } else {
        const todo = await Todo.query()
          .context({ user: res })
          .patchAndFetchById(numericId, {
            ApprovalStatus: ApprovalStatus,
            ApprovalDate: now,
            ModifiedBy: Number(getLoginEmployeeId(res)),
          });

        const changeApproverRequest = await ChangeApproverRequest.query()
          .context({ user: res })
          .patchAndFetchById(todo.ChangeApproverRequestId, {
            ApprovalStatus: ApprovalStatus,
            Comment: ApprovalStatusReason,
            ApprovalDate: now,
            ModifiedBy: Number(getLoginEmployeeId(res)),
          });

        if (changeApproverRequest && ApprovalStatus == 'Approved') {
          const approver = await Approver.query()
            .context({ user: res })
            .update({
              ApproverEmployeeIds: changeApproverRequest.ApproverEmployeeIds,
              ModifiedBy: Number(getLoginEmployeeId(res)),
            })
            .where('EmployeeId', changeApproverRequest.EmployeeId);
        }
      }
    } catch (error) {
      next(error);
    }
  }

  public async uploadTodoFiles(
  req: Request,
  res: Response,
  next: NextFunction
): Promise<void> {
  try {
    const files = req.files as Express.Multer.File[];
    const { id } = req.params;
    const numericId = Number(id);
    
    if (isNaN(numericId)) {
       res.status(StatusCodes.BAD_REQUEST).json(
        errorResponse(
          'Invalid Todo ID',
          'Validation Error',
          StatusCodes.BAD_REQUEST
        )
      );
    }

    // Get the todo item
    const todo = await Todo.query()
      .findById(numericId)
      .modify('notDeleted');

    if (!todo) {
       res.status(StatusCodes.NOT_FOUND).json(
        errorResponse(
          'Todo not found',
          ERROR_MESSAGES.NOT_FOUND,
          StatusCodes.NOT_FOUND
        )
      );
    }

    if (!files || files.length === 0) {
       res.status(StatusCodes.BAD_REQUEST).json(
        errorResponse(
          'No files uploaded',
          'Validation Error',
          StatusCodes.BAD_REQUEST
        )
      );
    }

    // Get existing file IDs
    // Update todo with new file info IDs
    const existingFileIds = todo && todo.ApproverFileInfoId 
      ? todo.ApproverFileInfoId.split(',').map(Number) 
      : [];
    
    const newFileInfoIds: number[] = [];

    try {
      // Upload files to storage
      const uploadResults = await azureStorageService.uploadMultipleImages(files);
      
      // Create file info records for new uploads
      const fileInfoPromises = uploadResults.map(async (result) => {
        const fileInfoData = {
          AttachementPath: result.url,
          FileName: result.filename,
        };
        
        const newFileInfo = await FileInfo.query()
          .context({ user: res })
          .insert(fileInfoData);
          
        return newFileInfo.FileInfoId;
      });

      newFileInfoIds.push(...(await Promise.all(fileInfoPromises)));

      // Combine existing and new file IDs, remove duplicates
      const allFileIds = Array.from(new Set(existingFileIds.concat(newFileInfoIds)));
      const updatedFileIdsString = allFileIds.join(',');

      // Update todo with combined file IDs
      await Todo.query()
        .findById(numericId)
        .patch({
          ApproverFileInfoId: updatedFileIdsString,
        });

      res.status(StatusCodes.OK).json(
        successResponse(
          'Files uploaded successfully',
          {
            todoId: numericId,
            ApproverFileInfoIds: allFileIds
          },
          StatusCodes.OK
        )
      );
    } catch (uploadError) {
      console.error('Error uploading files:', uploadError);
      throw new Error('Failed to upload files');
    }
  } catch (error) {
    next(error);
  }
}

  public async bulkUpdateToDoStatus(
    req: Request,
    res: Response,
    next: NextFunction
  ): Promise<void> {
    try {
      // Validate the request body
      await todoListBulkSchema.validate(req.body, { abortEarly: false });

      const { ApprovalStatus, ApprovalStatusReason, TodoIds } = req.body;

      // Split the TodoIds string into an array of numbers
      const idStrings = TodoIds.split(',')
        .map((id: string) => id.trim())
        .filter((s: string) => s !== '');
      const todoIds = idStrings
        .map((s: string) => Number(s))
        .filter((n: number) => !isNaN(n));

      if (todoIds.length === 0) {
        res
          .status(StatusCodes.INVALID_PARAMS)
          .json(
            errorResponse(
              'At least one valid todo id is required',
              ERROR_MESSAGES.INVALID,
              StatusCodes.INVALID_PARAMS
            )
          );
        return;
      }

      const now = moment()
        .tz('Asia/Kuala_Lumpur')
        .format('YYYY-MM-DD HH:mm:ss');
      const loginEmployeeId = Number(getLoginEmployeeId(res));

      // Get all todos with the provided todo ids
      let query = Todo.query().modify('notDeleted').whereIn('TodoId', todoIds);
      const todos = await query;

      if (todos.length === 0) {
        res
          .status(StatusCodes.NOT_FOUND)
          .json(
            errorResponse(
              'No todos found with the provided todo ids',
              ERROR_MESSAGES.NOT_FOUND,
              StatusCodes.NOT_FOUND
            )
          );
        return;
      }

      const results = [];

      // Process each todo
      for (const todo of todos) {
        try {
          if (todo.RequestType == 'Attendance') {

            let isUpdatedByDelegatedTo = 0;
             if(todo.DelegatedTo == Number(getLoginEmployeeId(res))){
              isUpdatedByDelegatedTo = 1;
            }
            // Update todo
            await todo.$query().context({ user: res }).updateAndFetch({
              ApprovalStatus: ApprovalStatus,
              ApproveStatusReason: ApprovalStatusReason,
              ApprovalDate: now,
              ModifiedBy: loginEmployeeId,
              IsUpdatedByDelegatedTo: isUpdatedByDelegatedTo,
            });

            
            // Update workflow status
            await updateWorkflowStatus(
              todo.WorkflowId,
              ApprovalStatus,
              req,
              res,
              todo.TodoId,
              0,
              ApprovalStatusReason,
              isUpdatedByDelegatedTo
            );

            if (ApprovalStatus == 'Approved') {
              await ApprovalNotification({
                ReferenceNo: todo.ReferenceNo,
                RequestoEmployeeId: todo.EmployeeId,
                ApproverId: todo.ApproverEmployeeId,
              });

              const pendingWorkflow = await getPendingWorkflow(
                todo.ReferenceNo
              );

              if (pendingWorkflow) {
                // Prepare data for insertion
                const todoData = {
                  ReferenceNo: todo.ReferenceNo,
                  EmployeeId: todo.EmployeeId,
                  LeaveId: 0,
                  ApproverEmployeeId: Number(
                    pendingWorkflow.WorkflowEmployeeId
                  ),
                  ApprovalStatus: 'Pending',
                  RequestType: 'Attendance',
                  RequestBy: todo.RequestBy,
                  WorkflowId: pendingWorkflow.WorkflowId,
                  DelegatedTo: pendingWorkflow.DelegatedTo,
                  DelegationStatus: pendingWorkflow.DelegationStatus,
                  DelegationId: pendingWorkflow.DelegationId,
                };

                const insertedRequest = await addToTodo(todoData, req, res);
                await updateWorkflowStatus(
                  pendingWorkflow.WorkflowId,
                  insertedRequest.ApprovalStatus,
                  req,
                  res
                );
                
                await updateSubmissionStatus(
                  todo.ReferenceNo,
                  'Verified',
                  ApprovalStatusReason,
                  req,
                  res
                );
                
                // Update daily track status to 'Pending' when there's a pending workflow
                await updateDailyTrackStatusesByRef(
                  todo.ReferenceNo,
                  'Pending',
                  0,
                  req,
                  res
                );
                
                await updateWorkflowStatus(
                  todo.WorkflowId,
                  ApprovalStatus,
                  req,
                  res,
                );
              } else {
                
                await updateSubmissionStatus(
                  todo.ReferenceNo,
                  ApprovalStatus,
                  ApprovalStatusReason,
                  req,
                  res
                );
                
                // Update daily track status to 'Approved' when no pending workflow
                await updateDailyTrackStatusesByRef(
                  todo.ReferenceNo,
                  'Approved',
                  1,
                  req,
                  res
                );
                
                await updateWorkflowStatus(
                  todo.WorkflowId,
                  ApprovalStatus,
                  req,
                  res
                );
              }
            }

            if (ApprovalStatus == 'Rejected') {
              
              await updateSubmissionStatus(
                todo.ReferenceNo,
                ApprovalStatus,
                ApprovalStatusReason,
                req,
                res
              );
              
              // Update daily track status to 'Rejected'
              await updateDailyTrackStatusesByRef(
                todo.ReferenceNo,
                'Rejected',
                0,
                req,
                res
              );
              
              await updateWorkflowStatus(
                todo.WorkflowId,
                ApprovalStatus,
                req,
                res
              );
            }

            results.push({
              ReferenceNo: todo.ReferenceNo,
              Status: 'Success',
              Message: `Todo ${ApprovalStatus} successfully`,
            });
          } else {
            // Handle non-attendance requests (Change Approver Request)
            await Todo.query()
              .context({ user: res })
              .patchAndFetchById(todo.TodoId, {
                ApprovalStatus: ApprovalStatus,
                ApprovalDate: now,
                ModifiedBy: loginEmployeeId,
              });

            const changeApproverRequest = await ChangeApproverRequest.query()
              .context({ user: res })
              .patchAndFetchById(todo.ChangeApproverRequestId, {
                ApprovalStatus: ApprovalStatus,
                Comment: ApprovalStatusReason,
                ApprovalDate: now,
                ModifiedBy: loginEmployeeId,
              });

            if (changeApproverRequest && ApprovalStatus == 'Approved') {
              await Approver.query()
                .context({ user: res })
                .update({
                  ApproverEmployeeIds:
                    changeApproverRequest.ApproverEmployeeIds,
                  ModifiedBy: loginEmployeeId,
                })
                .where('EmployeeId', changeApproverRequest.EmployeeId);
            }

            results.push({
              ReferenceNo: todo.ReferenceNo,
              Status: 'Success',
              Message: `Change Approver Request ${ApprovalStatus} successfully`,
            });
          }
        } catch (error) {
          results.push({
            ReferenceNo: todo.ReferenceNo,
            Status: 'Error',
            Message: (error as Error).message || 'Failed to update todo',
          });
        }
      }

      res.status(StatusCodes.OK).json({
        status: 'success',
        message: 'Bulk update completed',
        statusCode: StatusCodes.OK,
        data: {
          totalProcessed: todos.length,
          results: results,
        },
      });
    } catch (error) {
      next(error);
    }
  }

  public async deleteFileById(
      req: Request,
      res: Response,
      next: NextFunction
    ): Promise<void> {
      try {
        const { fileInfoId } = req.params;
        const numericId = Number(fileInfoId);
  
        if (isNaN(numericId)) {
          res.status(StatusCodes.BAD_REQUEST).json(
            errorResponse(
              'Invalid file ID',
              'Please provide a valid numeric file ID',
              StatusCodes.BAD_REQUEST
            )
          );
          return;
        }
  
        // Find and update DailyTrack records that reference this file
        const affectedTracks = await Todo.query().modify('active')
          .select('DailyTrackId', 'ApproverFileInfoId')
          .whereNotNull('ApproverFileInfoId')
          .andWhere('ApproverFileInfoId', '!=', '')
          .andWhere('ApproverFileInfoId', 'like', `%${numericId}%`);
  
        // Update each affected DailyTrack
        await Promise.all(
          affectedTracks.map(async (track) => {
            if (!track.ApproverFileInfoId) return;
            
            const parts = String(track.ApproverFileInfoId)
              .split(',')
              .map((p: string) => p.trim())
              .filter((p: string) => p.length > 0 && Number(p) !== numericId);
            
            const newFileInfoId = parts.join(',');
            
            await Todo.query()
              .patch({ ApproverFileInfoId: newFileInfoId })
              .where('DailyTrackId', track.DailyTrackId);
          })
        );
  
        // Delete the file from FileInfo table
        await FileInfo.query().deleteById(numericId);
  
        res.status(StatusCodes.OK).json( 
          successResponse(
            'File deleted successfully',
            { fileInfoId: numericId },
            StatusCodes.OK
          )
        );
      } catch (error) {
        console.error('Error deleting file:', error);
        next(error);
      }
    }

public async updateTodoStatusEmail(
  req: Request,
  res: Response,
  next: NextFunction
): Promise<void> {
  try {
    const { ApprovalStatus, id } = req.query;
    const numericId = Number(id);

    if (isNaN(numericId)) {
       res.status(StatusCodes.INVALID_PARAMS).send(`
        <html><body>Invalid Todo ID</body></html>
      `);
    }

    if (!ApprovalStatus) {
       res.status(StatusCodes.INVALID_PARAMS).send(`
        <html><body>Approval status is required</body></html>
      `);
    }

    const now = moment().tz('Asia/Kuala_Lumpur').format('YYYY-MM-DD HH:mm:ss');
    const todo = await Todo.query().modify('notDeleted').findById(numericId);

    if (!todo) {
       res.status(StatusCodes.NOT_FOUND).send(`
        <html><body>Todo not found</body></html>
      `);
    }

    if (todo?.ApprovalStatus !== "Pending") {
      res.status(StatusCodes.OK).send(`
        <html>
          <body style="font-family:Arial; text-align:center; padding-top:60px;">
            <h3>This Todo is already ${todo?.ApprovalStatus}. Action blocked.</h3>
            <p>This page will close automatically...</p>
            <script>
              setTimeout(() => {
                window.open('', '_self');
                window.close();
              }, 1500);
            </script>
          </body>
        </html>
      `);
      return;
    }

    // Update the todo status
    await todo?.$query().update({
      ApprovalStatus: ApprovalStatus as string,
      ApprovalDate: now,
      ModifiedDate: now,
    });

    // FINAL RESPONSE — ONLY ONE — AUTO CLOSE PAGE
    res.status(StatusCodes.OK).send(`
      <html>
        <body style="font-family:Arial; text-align:center; padding-top:60px;">
          <h3>Todo ${ApprovalStatus} Successfully!</h3>
          <p>This page will close automatically...</p>

          <script>
            setTimeout(() => {
              window.open('', '_self');
              window.close();
            }, 1500);
          </script>
        </body>
      </html>
    `);

  } catch (error) {
    console.error('Error updating todo status:', error);
    next(error);
  }
}
  static formatToUTC(value: any): string {
    if (!value) return ''; // Handle null or undefined cases
    const utcDate = moment.utc(value);
    return `${utcDate.format('DD/MM/YYYY')} ${utcDate.format('HH:mm:ss')}`;
  }

  static formatWorkflowType(type: string): string {
    if (type === 'Leave Request') {
      return 'Requester';
    }

    return type;
  }

  static calculateAgeing(createdDate: any, endDate?: any): number {
    const start = moment(createdDate).tz('Asia/Kuala_Lumpur');
    const end = endDate 
      ? moment(endDate).tz('Asia/Kuala_Lumpur') 
      : moment().tz('Asia/Kuala_Lumpur');
    const diffInDays = end.diff(start, 'days');
    return Math.max(diffInDays, 0); // Ensure ageing is at least 0
  }
  static formatDate = (dateStr: string): string => {
    const [day, month, year] = dateStr
      .split('/')
      .map(num => num.padStart(2, '0'));
    return `${day}${month}${year}`;
  };
}
export default new ToDoController();
