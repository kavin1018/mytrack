import { Request, Response, NextFunction } from 'express';

import {
  successResponse,
  errorResponse,
  getResponse,
} from '@utils/responseHandler';
import { SUCCESS_MESSAGES, ERROR_MESSAGES } from '@utils/messages';
import { StatusCodes } from '@utils/statusCodes';
import { getEmployeeById } from '@utils/getEmployeebyId';
import {
  leaveCategories,
  leaveCategory,
  sortSubmissionListCols,
} from '@constants';
import {
  FormToAgeing,
  getLoginEmployeeId,
  keywordFilter,
  pageSortHelper,
} from '@root/utils/helper';

import {
  submissionIdSchema,
  submissionListSchema,
  submissionReferenceNoSchema,
  approveRevertDraftSubmissionSchema,
} from '@validators/submissionListValidator';
import moment from 'moment-timezone';
import Workflow from '@root/models/workflow';
import { addToWorkflow } from '@root/utils/addToWorkflow';
import Todo from '@root/models/todos';
import Submission from '@root/models/submissions';
import {
  dateMonthYear,
  formatCreatedDate,
  formatCreatedDateOnly,
  toHHmm,
} from '@root/utils/dateformat';
import FileInfo from '@root/models/FileInfo';
import { fetchLeaveType } from '@root/utils/axios';
import {
  getUpdatedTimeInOutById,
  getUpdatedTimeInOutByReference,
  getUpdatedTimeInOutCount,
} from '@root/utils/getbyId';
// import UpdatedTimeInOut from '@root/models/updatedTimeInOut';
import { CancelNotification } from '@root/utils/sendNotification';
import DailyTrack from '@root/models/dailyTrack';
import { updateDailyTrackStatusesByRef } from '@root/services/dailyTrackService';

class SubmissionController {
  public async getAllSubmissionList(
    req: Request,
    res: Response,
    next: NextFunction
  ): Promise<void> {
    try {
      const { approverEmployeeId, approvalStatus } = req.query;

      const numericEmployeeId = Number(getLoginEmployeeId(res));

      let statusFilter: any;
      if (approvalStatus == 'Submitted') {
        statusFilter = ['Submitted'];
      } else if (approvalStatus == 'Draft') {
        statusFilter = ['Draft'];
      } else if (approvalStatus == 'Verified') {
        statusFilter = ['Verified'];
      } else if (approvalStatus == 'Approved') {
        statusFilter = ['Approved'];
      } else if (approvalStatus == 'Rejected') {
        statusFilter = ['Rejected'];
      } else if (approvalStatus == 'Cancelled') {
        statusFilter = ['Cancelled'];
      } else {
        statusFilter = [
          'Approved',
          'Rejected',
          'Submitted',
          'Cancelled',
          'Draft',
          'Verified',
        ];
      }

      let query = Submission.query().modify('notDeleted');
      query = query.whereIn('ApprovalStatus', statusFilter);

      query = query.where(function () {
        this.where('EmployeeId', numericEmployeeId).orWhere(
          'RequestBy',
          numericEmployeeId
        );
      });

      const submissions = await query;
      
       // Early return if no submissions found
      if (!submissions || submissions.length === 0) {
        res.status(StatusCodes.OK).json({
          status: 'success',
          message: SUCCESS_MESSAGES.SUBMISSION.RETRIEVED,
          statusCode: StatusCodes.OK,
          totalCount: 0,
          data: [],
        });
        return;
      }

      const enrichedData = (
        await Promise.all(
          submissions.map(async row => {
            const employeeData = await getEmployeeById(row.EmployeeId);
            const requestorData = await getEmployeeById(row.RequestBy);
            // const count = await getUpdatedTimeInOutCount(row.ReferenceNo);
            // let UpdatedTimeInOutdata;
            // if(count == 1){
            //   UpdatedTimeInOutdata = await getUpdatedTimeInOutByReference(row.ReferenceNo);
            // }else{
            //   UpdatedTimeInOutdata = '';
            // }
            // Fetch data from DailyTrack table instead of UpdatedTimeInOut
            let dailyTrackData = null;
            if (row.DailyTrackId) {
              dailyTrackData = await DailyTrack.query()
                .select(
                  'Date',
                  'Day',
                  'UpdateTimeIn',
                  'UpdateTimeOut',
                  'Reason',
                  'Justification',
                  'FileInfoId'
                )
                .modify('active')
                .where('DailyTrackId', row.DailyTrackId)
                .first();
            }

            const attachmentRows = await DailyTrack.query() // added
              .modify('active')
              .where('ReferenceNo', row.ReferenceNo)
              .select('FileInfoId');
            const isattachment = attachmentRows.some(
              (a: any) => a.FileInfoId && String(a.FileInfoId).trim() !== ''
            );

            return {
              SubmissionId: row.SubmissionId,
              ReferenceNo: row.ReferenceNo,
              RequestorName: (employeeData)?`${employeeData.EmployeeId} - ${employeeData.Name}`: '',
              Date: dailyTrackData
                ? formatCreatedDateOnly(dailyTrackData.Date)
                : '',
              FormattedDate: dailyTrackData ? dailyTrackData.Date : '',
              Day: dailyTrackData ? dailyTrackData.Day : '',
              TimeIn: dailyTrackData ? toHHmm(dailyTrackData.UpdateTimeIn) : '',
              TimeOut: dailyTrackData
                ? toHHmm(dailyTrackData.UpdateTimeOut)
                : '',
              Reason: dailyTrackData ? dailyTrackData.Reason : '',
              Justification: dailyTrackData ? dailyTrackData.Justification : '',
              SubmittedBy: (requestorData) ?`${requestorData.EmployeeId} - ${requestorData.Name}`: '',
              SubmittedDate: row.ModifiedDate
                ? formatCreatedDateOnly(row.ModifiedDate)
                : 'N/A',
              ModifiedDateFormat: row.ModifiedDate,
              Ageing: row.ModifiedDate
                ? SubmissionController.calculateAgeing(row.ModifiedDate)
                : 'N/A',
              ApprovalStatus: row.ApprovalStatus,
              RequestType: row.RequestType,
              IsAttachment: isattachment, //added
              FileInfoId:dailyTrackData?.FileInfoId||''
            };
          })
        )
      ).filter((item): item is NonNullable<typeof item> => item !== null);

      res.status(StatusCodes.OK).json({
        status: 'success',
        message: SUCCESS_MESSAGES.SUBMISSION.RETRIEVED,
        statusCode: StatusCodes.OK,
        totalCount: enrichedData.length,
        data: enrichedData,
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
      await submissionReferenceNoSchema.validate(req.query, {
        abortEarly: false,
      });

      const { referenceNo, requestType } = req.query;

      let enrichedData: any;
      let responseData: any[] = []; // Initialize as an empty array

      const submissions = await Submission.query()
        .modify('notDeleted')
        .modify(queryBuilder => {
          if (requestType) {
            queryBuilder.where('RequestType', String(requestType));
          }
        })
        .where('ReferenceNo', String(referenceNo));

      if (submissions) {
        for (const submission of submissions) {
          const [requestor] = await Promise.all([
            getEmployeeById(submission.EmployeeId),
          ]);

          enrichedData = {
            submissionId: submission.SubmissionId,
            referenceNo: submission.ReferenceNo,
            requestorName: `${requestor.EmployeeId} - ${requestor.Name}`,
            requestorId: requestor.EmployeeId,

            approvalStatus: submission.ApprovalStatus,

            ModifiedDate: submission.ModifiedDate
              ? formatCreatedDate(submission.ModifiedDate)
              : 'N/A',
          };

          responseData.push(enrichedData);
        }
        res
          .status(StatusCodes.OK)
          .json(
            successResponse(
              SUCCESS_MESSAGES.SUBMISSION.RETRIEVED,
              responseData,
              StatusCodes.OK
            )
          );
      } else {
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
    } catch (error) {
      next(error);
    }
  }

  public async getOverallSubmissionList(
  req: Request,
  res: Response,
  next: NextFunction
): Promise<void> {
  try {
    const { sortColumn, sortOrder } =
      pageSortHelper(req.query, sortSubmissionListCols);

    const { keyword, approvalStatus } = req.query;
    const employeeId = Number(getLoginEmployeeId(res));

    // -----------------------------
    // Approval Status Filter
    // -----------------------------
    const ALL_STATUSES = [
      'Approved',
      'Rejected',
      'Submitted',
      'Cancelled',
      'Draft',
      'Verified',
    ];

    const statusFilter:any =
      approvalStatus && ALL_STATUSES.includes(approvalStatus as string)
        ? [approvalStatus]
        : ALL_STATUSES;

    // -----------------------------
    // Searchable Columns (string + int)
    // -----------------------------
    const NUMERIC_COLUMNS = [
  'Submission.SubmissionId',
  'Submission.EmployeeId',
  'Submission.RequestBy',
];

const STRING_COLUMNS = [
  'Submission.ReferenceNo',
  'Submission.ApprovalStatus',
  'employee.Name',
  'requestBy.Name',
  'ccn.CostCentreCode',
];

    // -----------------------------
    // Base Query
    // -----------------------------
    const query = Submission.query()
      .select([
        'Submission.SubmissionId',
        'Submission.EmployeeId',
        'Submission.RequestBy',
        'Submission.ReferenceNo',
        'Submission.ModifiedDate',
        'Submission.ApprovalStatus',
        'employee.Name as EmployeeName',
        'requestBy.Name as RequestByName',
        'ccn.CostCentreCode as CostCentreCode',
      ])
      .leftJoin(
        'Employee as employee',
        'Submission.EmployeeId',
        'employee.EmployeeId'
      )
      .leftJoin(
        'Employee as requestBy',
        'Submission.RequestBy',
        'requestBy.EmployeeId'
      )
      .leftJoin(
        'CostCentreNew as ccn',
        'employee.CostCentreCode',
        'ccn.OldCostCentreCode'
      )
      .whereIn('Submission.ApprovalStatus', statusFilter)
      .where('Submission.Status', 'Active')
      .where(builder => {
        builder
          .where('Submission.EmployeeId', employeeId)
          .orWhere('Submission.RequestBy', employeeId);
      });

    // -----------------------------
    // Keyword Search (string + integer)
    // -----------------------------
    if (keyword !== undefined && keyword !== null && keyword !== '') {
      const keywordStr = String(keyword).toLowerCase();
      const isNumeric = !isNaN(Number(keyword));

      query.where(builder => {
        
let isFirst = true;
        if (isNumeric) {
      NUMERIC_COLUMNS.forEach(col => {
        if (isFirst) {
          builder.where(col, Number(keyword));
          isFirst = false;
        } else {
          builder.orWhere(col, Number(keyword));
        }
      });
    }

     STRING_COLUMNS.forEach(col => {
      const condition = `LOWER(CAST(${col} AS NVARCHAR(255))) LIKE ?`;
      const value = `%${keywordStr}%`;

      if (isFirst) {
        builder.whereRaw(condition, [value]);
        isFirst = false;
      } else {
        builder.orWhereRaw(condition, [value]);
      }
    });
      });
    }

    // -----------------------------
    // Sorting
    // -----------------------------
    const submissions = await query.orderBy(sortColumn, sortOrder);

    // -----------------------------
    // Response Mapping
    // -----------------------------
    const result = submissions.map(row => {
      const isSelf = row.EmployeeId === employeeId;

      return {
        SubmissionId: row.SubmissionId,
        Application: 'myTrack',
        requestorId: isSelf ? employeeId : row.RequestBy,
        requestorName: isSelf ? row.EmployeeName : row.RequestByName,
        ReferenceNo: row.ReferenceNo,
        CostAllocation: row.CostCentreCode ?? '',
        UpdatedOn: row.ModifiedDate
          ? formatCreatedDate(row.ModifiedDate)
          : 'N/A',
        Status: row.ApprovalStatus,
      };
    });

    // -----------------------------
    // Final Response
    // -----------------------------
    res.status(StatusCodes.OK).json(
      successResponse(
        SUCCESS_MESSAGES.SUBMISSION.RETRIEVED,
        result,
        StatusCodes.OK,
        result.length
      )
    );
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
      const currentYear = moment().tz('Asia/Kuala_Lumpur').year();
      // Initialize default counts
      const counts = {
        Draft: 0,
        Submitted: 0,
        Verified: 0,
        Approved: 0,
        Rejected: 0,
        Cancelled: 0,
      };

      // Query status counts grouped by ApprovalStatus
      const statusCounts = await Submission.query()
        .modify('notDeleted')
        // .where('EmployeeId', employeeId)
        .where(builder =>
            builder
              .where('EmployeeId', employeeId)
              .orWhere('RequestBy', employeeId)
          )
        .select('ApprovalStatus', Submission.knex().raw('COUNT(*) as Count'))
        .groupBy('ApprovalStatus');

      // Populate counts based on query results
      statusCounts.forEach(
        ({
          ApprovalStatus,
          Count,
        }: {
          ApprovalStatus: string;
          Count: number;
        }) => {
          if (ApprovalStatus in counts) {
            counts[ApprovalStatus as keyof typeof counts] += Count;
          }
        }
      );

      // Fetch all requests in a single query
      const allRequests = await Submission.query()
        .modify('notDeleted')
        // .where('EmployeeId', employeeId);
        .where(builder =>
            builder
              .where('EmployeeId', employeeId)
              .orWhere('RequestBy', employeeId)
          );

      // Prepare final data object
      const data = {
        draftTotalCount: counts.Draft,
        submittedTotalCount: counts.Submitted,
        cancelledTotalCount: counts.Cancelled,
        verifiedTotalCount: counts.Verified,
        approvedTotalCount: counts.Approved,
        rejectedTotalCount: counts.Rejected,
        allTotalCount: allRequests.length,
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

  public async SubmissionDetail(
    req: Request,
    res: Response,
    next: NextFunction
  ): Promise<void> {
    try {
      const { submissionId } = req.query as { submissionId?: string };

      if (!submissionId || isNaN(Number(submissionId))) {
        res.status(StatusCodes.BAD_REQUEST).json({
          message: 'Submission Id is required.',
        });
        return;
      }

      const submission = await Submission.query()
        .modify('notDeleted')
        .findById(Number(submissionId));
      if (!submission) {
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

      // Get DailyTrack data using DailyTrackId from submission
      let dailyTrackData = null;
      let approverFileInfoId = '';
      
      if (submission.DailyTrackId) {
        // First get DailyTrack data
        dailyTrackData = await DailyTrack.query().modify('active')
          .select(
            'Date',
            'Day',
            'DailyTrackId',
            'EmployeeId',
            'Name',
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
            'IsReEntry',
            'IsOvernightRestDay',
            'OvernightTimeIn',
            'OvernightTimeOut',
            'TrackStatus',
            'IsCompleted'
          )
          .where('DailyTrackId', submission.DailyTrackId)
          .first();

        if (dailyTrackData?.EmployeeId) {
          const todoData = await Todo.query().modify('active')
            .select('ApproverFileInfoId', 'DailyTrackId')
            .where('DailyTrackId', dailyTrackData.DailyTrackId)
            .first();

          if (todoData?.ApproverFileInfoId) {
            approverFileInfoId = todoData.ApproverFileInfoId;
          }
        }
      }

      const employeeData = await getEmployeeById(Number(submission.EmployeeId));
      const formattedDate = dailyTrackData?.Date
        ? moment(dailyTrackData.Date).format('D/M/YYYY')
        : '';
      const formattedDated = formattedDate
        ? SubmissionController.formatDate(formattedDate)
        : '';

      const enrichedData = {
        SubmissionId: submission.SubmissionId,
        DailyTrackId: dailyTrackData?.DailyTrackId ?? '',
        ReferenceNo: submission.ReferenceNo,
        EmployeeId: dailyTrackData?.EmployeeId ?? submission.EmployeeId,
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
        CreatedBy: dailyTrackData?.CreatedBy ?? submission.CreatedBy,
        CreatedDate: dailyTrackData?.CreatedDate ?? submission.CreatedDate,
        ModifiedBy: dailyTrackData?.ModifiedBy ?? submission.ModifiedBy,
        ModifiedDate: dailyTrackData?.ModifiedDate ?? submission.ModifiedDate,
        CreatedMonth: dailyTrackData?.CreatedMonth ?? '',
        UpdatedMonth: dailyTrackData?.UpdatedMonth ?? '',
        TAStatus: submission.ApprovalStatus,
        IsCompleted: dailyTrackData?.IsCompleted ?? 0,
        IsActive: submission.Status === 'Active',
        FileInfoId: dailyTrackData?.FileInfoId ?? '', // You may need to fetch this from another table
        RequestorName: `${employeeData.EmployeeId} - ${employeeData.Name}`,
        Id: formattedDated ? `${formattedDated}${employeeData.EmployeeId}` : '',
        IsReEntry: dailyTrackData?.IsReEntry || 0,
        IsOvernightRestDay: dailyTrackData?.IsOvernightRestDay || 0,
        OvernightTimeIn: dailyTrackData?.OvernightTimeIn || '',
        OvernightTimeOut: dailyTrackData?.OvernightTimeOut || '',
        ApproverFileInfoId: approverFileInfoId,
        TrackStatus: dailyTrackData?.TrackStatus || '',
      };

      res
        .status(StatusCodes.OK)
        .json(
          successResponse(
            SUCCESS_MESSAGES.SUBMISSION.RETRIEVED,
            enrichedData,
            StatusCodes.OK
          )
        );
      return;
    } catch (error) {
      next(error);
    }
  }

  public async submissionWorkflow(
    req: Request,
    res: Response,
    next: NextFunction
  ): Promise<void> {
    try {
      const { submissionId } = req.query;
     

      // Fetch workflows from Workflow table
      const workflows = await Workflow.query()
        .modify('notDeleted')
        .where('SubmissionId', Number(submissionId));

      // Fetch ApproveStatusReason from Submission table
      const submission = await Submission.query()
        .select('ApproveStatusReason', 'CreatedDate')
        .where('SubmissionId', Number(submissionId))
        .first();

      // Convert Workflow instances to plain objects and add extra fields
      const formattedWorkflows = await Promise.all(
        workflows.map(async workflow => {
          const employeeIdToUse =
            workflow.WorkflowType === 'Attendance Request'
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
            WorkflowType: SubmissionController.formatWorkflowType(
              workflow.WorkflowType
            ),
            EmployeeName: employeeDetails?.Name || 'Unknown',
            WorkflowComment: workflow.WorkflowComment
              ? workflow.WorkflowComment
              : '',
            WorkflowDate: workflow.WorkflowDate
              ? moment
                  .utc(workflow.WorkflowDate)
                  .local()
                  .format('DD/MM/YYYY hh:mm A')
              : '',
            CreatedDate: SubmissionController.formatToUTC(workflow.CreatedDate),
            ModifiedDate: SubmissionController.formatToUTC(
              workflow.ModifiedDate
            ),
            ApproveStatusReason: workflow?.WorkflowComment || "",
            Ageing: workflow.WorkflowDate
              ? FormToAgeing(submission?.CreatedDate, workflow.WorkflowDate)
              : '',
            WorkflowStatus: workflowStatus, // <- use modified status here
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

  public async submissionDelete(
    req: Request,
    res: Response,
    next: NextFunction
  ): Promise<void> {
    try {
      const { referenceNo } = req.query;

      if (!referenceNo) {
        res.status(StatusCodes.BAD_REQUEST).json({
          message: 'Reference number is required.',
        });
        return; // Add return to prevent further execution if no reference number
      }
      await DailyTrack.query()
      .where('ReferenceNo', referenceNo as string)
      .patch({
        TAStatus: '',
        IsCompleted: 0
      });
      // Delete records concurrently
      await Promise.all([
        Workflow.query()
          .where('ReferenceNo', referenceNo as string)
          .delete(),
        Todo.query()
          .where('ReferenceNo', referenceNo as string)
          .delete(),
        Submission.query()
          .where('ReferenceNo', referenceNo as string)
          .delete(),
      //   UpdatedTimeInOut.query()
      //     .where('ReferenceNo', referenceNo as string)
      //     .delete(),
      ]);

      res
        .status(StatusCodes.OK)
        .json(
          successResponse(
            SUCCESS_MESSAGES.SUBMISSION.REQUESTDELETE,
            [],
            StatusCodes.OK
          )
        );
    } catch (error) {
      next(error);
    }
  }

  public async updateSubmissionStatus(
    req: Request,
    res: Response,
    next: NextFunction
  ): Promise<void> {
    try {
      // Validate the request body
      await submissionListSchema.validate(req.body, { abortEarly: false });

      const { ApprovalStatus, ApprovalStatusReason } = req.body;
      const { id } = req.params;
      const numericId = Number(id);

      if (isNaN(numericId)) {
        res
          .status(StatusCodes.BAD_REQUEST)
          .json(
            errorResponse(
              ERROR_MESSAGES.SUBMISSION.INVALID_ID,
              ERROR_MESSAGES.INVALID,
              StatusCodes.BAD_REQUEST
            )
          );
        return;
      }

      const now = moment()
        .tz('Asia/Kuala_Lumpur')
        .format('YYYY-MM-DD HH:mm:ss');

      const submission = await Submission.query().findById(numericId);

      if (!submission) {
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

      // Update Submission record
      await submission
        .$query()
        .context({ user: res })
        .update({
          ApprovalStatus,
          ApprovalDate: now,
          ModifiedBy: Number(getLoginEmployeeId(res)),
          ApproveStatusReason: String(ApprovalStatusReason) || '',
        });


      // Update Todo record
      await Todo.query()
        .context({ user: res })
        .update({
          ApprovalStatus,
          ApprovalDate: now,
          ModifiedBy: Number(getLoginEmployeeId(res)),
        })
        .where('ReferenceNo', submission.ReferenceNo);

      // Sync ApprovalStatus to DailyTrack TAStatus
      await updateDailyTrackStatusesByRef(
        submission.ReferenceNo,
        ApprovalStatus,
        0,
        req,
        res,
        submission.SubmissionId
      );

      // Prepare workflow entry
      const insertWorkflow = {
        EmployeeId: Number(getLoginEmployeeId(res)),
        ReferenceNo: submission.ReferenceNo,
        WorkflowType: `Attendance ${ApprovalStatus}`,
        WorkflowStatus: ApprovalStatus,
        WorkflowDate: now,
        WorkflowEmployeeId: Number(getLoginEmployeeId(res)),
        SubmissionId: submission.SubmissionId,
      };

      // Handle cancellation notification if needed
      if (ApprovalStatus === 'Cancelled') {
        const approvers = await Workflow.query()
          .where('ReferenceNo', submission.ReferenceNo)
          .where(builder =>
            builder
              .where('WorkflowType', 'like', 'Verifier%')
              .orWhere('WorkflowType', 'Approver')
          );

        for (const approver of approvers) {
          await CancelNotification({
            ReferenceNo: approver.ReferenceNo,
            RequestoEmployeeId: approver.EmployeeId,
            ApproverId: Number(approver.WorkflowEmployeeId),
          });
        }
      }

      // Clean up existing workflow entries
      await Workflow.query()
        .delete()
        .where('ReferenceNo', submission.ReferenceNo)
        .where(builder =>
          builder
            .where('WorkflowType', 'like', 'Verifier%')
            .orWhere('WorkflowType', 'Approver')
        );

      // Add new workflow entry
      await addToWorkflow(insertWorkflow, req, res);

      res
        .status(StatusCodes.OK)
        .json(
          successResponse(
            SUCCESS_MESSAGES.SUBMISSION.REQUESTCANCELLED,
            [],
            StatusCodes.OK
          )
        );
    } catch (error) {
      next(error);
    }
  }

  public async resetToDraft(
    req: Request,
    res: Response,
    next: NextFunction
  ): Promise<void> {
    try {
      await approveRevertDraftSubmissionSchema.validate(req.body, {
        abortEarly: false,
      });

      const { submissionId } = req.body;

      if (!submissionId) {
        res
          .status(StatusCodes.BAD_REQUEST)
          .json(
            errorResponse(
              'Submission Id is required',
              ERROR_MESSAGES.INVALID,
              StatusCodes.BAD_REQUEST
            )
          );
        return;
      }

      const now = moment()
        .tz('Asia/Kuala_Lumpur')
        .format('YYYY-MM-DD HH:mm:ss');
      const employeeId = Number(getLoginEmployeeId(res));

      // Find submission with approved status
      const submission = await Submission.query()
        .modify('notDeleted')
        .where('SubmissionId', submissionId)
        .whereIn('ApprovalStatus', [
          'Approved',
          'Rejected',
          'Verified',
          'Cancelled',
        ])
        .first();

      if (!submission) {
        res
          .status(StatusCodes.NOT_FOUND)
          .json(
            errorResponse(
              'Approved submission not found or already reverted',
              ERROR_MESSAGES.NOT_FOUND,
              StatusCodes.NOT_FOUND
            )
          );
        return;
      }

      // Update Submission record to Draft status
      await submission.$query().context({ user: res }).update({
        ApprovalStatus: 'Draft',
        ApprovalDate: now,
        ModifiedBy: employeeId,
        ModifiedDate: now,
        ApproveStatusReason: '',
      });

    // Update DailyTrack record if DailyTrackId exists
    if (submission.DailyTrackId) {
      await DailyTrack.query()
        .context({ user: res })
        .update({
          TAStatus: 'Draft',
          IsCompleted: 0,
          ModifiedBy: employeeId, // Fixed typo: ModifiedBy → ModifiedBy
          ModifiedDate: now,
        })
        .where('DailyTrackId', submission.DailyTrackId);
    }

    // Delete ALL Todo records for this ReferenceNo (remove the where condition)
    await Todo.query()
      .delete()
      .where('ReferenceNo', submission.ReferenceNo);

    // Delete ALL Workflow records for this ReferenceNo (remove the workflow type filter)
    // await Workflow.query()
    //   .delete()
    //   .where('ReferenceNo', submission.ReferenceNo);

    res.status(StatusCodes.OK).json(
      successResponse(
        'Submission reverted to Draft successfully',
        {
          referenceNo: submission.ReferenceNo,
          approvalStatus: 'Draft',
          approvalDate: now
        },
        StatusCodes.OK
      )
    );

  } catch (error) {
    next(error);
  }
}

  static formatToUTC(value: any): string {
    if (!value) return ''; // Handle null or undefined cases
    const utcDate = moment.utc(value);
    return `${utcDate.format('DD/MM/YYYY')} ${utcDate.format('HH:mm:ss')}`;
  }

  static formatWorkflowType(type: string): string {
    if (type === 'Attendance Request') {
      return 'Requester';
    }
    return type;
  }

  static getStatusFilter(approvalStatus: string): string[] {
    const statusMap: { [key: string]: string[] } = {
      Submitted: ['Submitted'],
      Approved: ['Approved'],
      Rejected: ['Rejected'],
      Cancelled: ['Cancelled'],
    };

    return (
      statusMap[approvalStatus] || [
        'Approved',
        'Rejected',
        'Submitted',
        'Cancelled',
      ]
    );
  }

  static calculateAgeing(modifiedDate: any): number {
    const currentDate = moment().tz('Asia/Kuala_Lumpur');
    const modifiedDateTime = moment(modifiedDate).tz('Asia/Kuala_Lumpur');
    const diffInDays = currentDate.diff(modifiedDateTime, 'days');
    return Math.max(diffInDays, 0); // Ensure ageing is at least 0
  }
  static formatDate = (dateStr: string): string => {
    const [day, month, year] = dateStr
      .split('/')
      .map(num => num.padStart(2, '0'));
    return `${day}${month}${year}`;
  };

  /**
   * Delete a file by its ID and update related DailyTrack records
   */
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
      const affectedTracks = await DailyTrack.query().modify('active')
        .select('DailyTrackId', 'FileInfoId')
        .whereNotNull('FileInfoId')
        .andWhere('FileInfoId', '!=', '')
        .andWhere('FileInfoId', 'like', `%${numericId}%`);

      // Update each affected DailyTrack
      await Promise.all(
        affectedTracks.map(async (track) => {
          if (!track.FileInfoId) return;
          
          const parts = String(track.FileInfoId)
            .split(',')
            .map((p: string) => p.trim())
            .filter((p: string) => p.length > 0 && Number(p) !== numericId);
          
          const newFileInfoId = parts.join(',');
          
          await DailyTrack.query()
            .patch({ FileInfoId: newFileInfoId })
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
}
export default new SubmissionController();
