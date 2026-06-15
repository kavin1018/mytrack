import { Request, Response, NextFunction } from 'express';
import {
  errorResponse,
  getResponse,
  successResponse,
} from '@utils/responseHandler';
import { SUCCESS_MESSAGES, ERROR_MESSAGES } from '@utils/messages';
import { StatusCodes } from '@utils/statusCodes';
import { getCurrentApprovers } from '@utils/getApprover';

import {
  getLoginEmployeeId,
  getNewReferenceNo,
  pageSortHelper,
  searchAcrossAllKeys,
} from '@utils/helper';
import {
  getEmployeeById,
  getEmployeeByIdwithDateJoin,
} from '@root/utils/getEmployeebyId';
import Daily from '@root/models/daily';
import moment from 'moment';
import { azureStorageService } from '@root/utils/azurestorage';
import FileInfo from '@root/models/FileInfo';
import { getDailyById } from '@root/utils/getbyId';
import UpdatedTimeInOut from '@root/models/updatedTimeInOut';
import {
  generateWorkflow,
  getPendingWorkflow,
  updateWorkflowStatus,
} from '@root/services/workflowService';
import { addToSubmission } from '@root/utils/addToSubmission';
import { addToTodo } from '@root/utils/addToTodo';
import Submission from '@root/models/submissions';

import { NotificationToRequestor } from '@root/utils/sendNotification';
import { string } from 'yup';
import SettingDayStatus from '@root/models/settingDayStatus';
import { determineAttendanceStatus } from '@root/utils/attendanceStatusHelper';
import Todo from '@root/models/todos';
import Workflow from '@root/models/workflow';
import Employee from '@root/models/employees';

import CostCentreNew from '@root/models/costCentresNew';
import CostCentre from '@root/models/costCentres';
import DayStatus from '@root/models/dayStatus';
import ExcludeStaff from '@root/models/excludeStaff';
import Group from '@root/models/groups';
import ExcludeGroup from '@root/models/excludeGroup';
import ExcludeGrade from '@root/models/excludeGrade';
import DailyTrack from '@root/models/dailyTrack';
import { getDailyTrackById, updateDailyTrackStatusesByRef, getTAStatusCode } from '@root/services/dailyTrackService';
import IncompleteStatus from '@root/models/IncompleteStatus';
import LeaveTrack from '@root/models/leaveTrack';
import TravelTrack from '@root/models/travelTrack';
import { leaveCategories } from '@root/constants';

interface InsertData {
  [key: string]: any;
}

class DailyController {


  //Updated getDailyList method - using SQL queries for counting
  public async getDailyList(
    req: Request,
    res: Response,
    next: NextFunction
  ): Promise<void> {
    try {
      const {
        keyword,
        employeeIds,
        StartDate,
        EndDate,
        dayStatusId,
        IsExcludePOR, // Changed from IsIncludePOR to IsExcludePOR
      } = req.query;

      // Get employee ID
      let numericEmployeeIds: number[] = [];
      if (employeeIds) {
        // Convert single ID to array or split comma-separated string
        numericEmployeeIds = Array.isArray(employeeIds)
          ? employeeIds.map(id => Number(id))
          : String(employeeIds).split(',').map(id => Number(id.trim()));
      } else {
        // If no employee ID provided, use the logged-in user's ID
        numericEmployeeIds = [Number(getLoginEmployeeId(res))];
      }

      // Pagination & sorting helper
      const { pageNumber, perPage, offset, sortColumn, sortOrder } = pageSortHelper(req.query, ['Date', 'ShiftTimeIn', 'ShiftTimeOut']);


      let query = DailyTrack.query().modify('active').withGraphFetched('[LeaveTrack,TravelTrack,IncompleteStatus]')



      if (numericEmployeeIds.length > 0) {
        query = query.whereIn('EmployeeId', numericEmployeeIds);
      }
      if (StartDate && EndDate) {
        query = query.whereBetween('Date', [
          StartDate as string,
          EndDate as string,
        ]);
      }
      if (dayStatusId) {
        const numericDayStatusId = Number(dayStatusId);

        if (numericDayStatusId == 7) {
          let leaveQuery = LeaveTrack.query().modify('active').select("DailyTrackId").whereIn('EmployeeId', numericEmployeeIds);
          if (StartDate && EndDate) {
            leaveQuery = leaveQuery.whereBetween('Date', [StartDate as string, EndDate as string]);
          }
          const leaveTrack = await leaveQuery;
          const dailyTrackIds = leaveTrack.map((e) => e.DailyTrackId);

          query = query.whereIn('DailyTrackId', dailyTrackIds)
        }
        else if (numericDayStatusId == 6) {
          let travelQuery = TravelTrack.query().modify('active').select("DailyTrackId").whereIn('EmployeeId', numericEmployeeIds);
          if (StartDate && EndDate) {
            travelQuery = travelQuery.whereBetween('Date', [StartDate as string, EndDate as string]);
          }
          const travelTrack = await travelQuery;
          const dailyTrackIds = travelTrack.map((e) => e.DailyTrackId);

          query = query.whereIn('DailyTrackId', dailyTrackIds)
        }

        if (![6, 7].includes(numericDayStatusId)) {
          query = query.where('DayStatusId', numericDayStatusId)
        }

      } else {

        // Apply date filter FIRST to limit the dataset early
        // if (StartDate && EndDate) {
        //   query = query.whereBetween('Date', [
        //     StartDate as string,
        //     EndDate as string,
        //   ]);
        // }
        let excludedIds = IsExcludePOR ? [8, 9, 10] : [];
        if (excludedIds.length > 0) {
          query = query.whereNotIn('DayStatusId', excludedIds);
        }

      }


      if (keyword) {
        query = query.where(qb => {
          qb.where('Remarks', 'like', `%${keyword}%`).orWhere(
            'Status',
            'like',
            `%${keyword}%`
          );
        });
      }

      query = query.orderBy(sortColumn || 'Date', sortOrder || 'asc');

      // Get total count first
      const totalRecords = await query.clone().resultSize();

      const dailyRecords = await query.offset(offset).limit(perPage);

      // if (totalRecords === 0) {
      //   res.status(StatusCodes.OK).json({
      //     status: 'success',
      //     message:  `No DailyTrack records found for EmployeeId ${employeeId}`,
      //     statusCode: StatusCodes.OK,
      //   });        
      // }

      // Calculate status counts for ALL records in the date range
      const statusCounts = await DailyController.calculateStatusCounts(
        numericEmployeeIds,
        StartDate as string,
        EndDate as string
      );

      // Process each record for display (simplified since filtering is done at DB level)
      const processedRecords = await Promise.all(dailyRecords ?
        dailyRecords.map(
          row =>
            DailyController.processRecord(row) // Pass null for Type since it's already filtered
        ) : []
      );

      const filteredResponse = processedRecords.filter(Boolean);

      const finalResponse = {
        count: statusCounts,
        data: filteredResponse,
      };

      res
        .status(StatusCodes.OK)
        .json(
          getResponse(
            SUCCESS_MESSAGES.DAILY.RETRIEVED,
            finalResponse,
            StatusCodes.OK,
            pageNumber,
            perPage,
            totalRecords,
            keyword as string,
            sortColumn,
            sortOrder
          )
        );
    } catch (error) {
      console.error('Error in getDailyList:', error);
      next(error);
    }
  }

  // // Updated getDailyList method - using SQL queries for counting
  // public async getDailyList(
  //   req: Request,
  //   res: Response,
  //   next: NextFunction
  // ): Promise<void> {
  //   try {
  //     const {
  //       keyword,
  //       EmployeeId,
  //       StartDate,
  //       EndDate,
  //       Type,
  //       IsExcludePOR, // Changed from IsIncludePOR to IsExcludePOR
  //       IsEarlyLeave,
  //       IsSingleSwipe,
  //       IsLateComer,
  //       IsInSufficientHours,
  //     } = req.query;

  //     // Get employee ID
  //     const employeeId = Number(EmployeeId)
  //       ? parseInt(EmployeeId as string, 10)
  //       : Number(getLoginEmployeeId(res));
  //     console.log('employeeId', employeeId);

  //     // Pagination & sorting helper
  //     const { pageNumber, perPage, offset, sortColumn, sortOrder } =
  //       pageSortHelper(req.query, ['ShiftTimeIn', 'ShiftTimeOut']);

  //     // Build one main query with all filters
  //     let query = DailyTrack.query().where('EmployeeId', employeeId);

  //     // Apply date filter FIRST to limit the dataset early
  //     if (StartDate && EndDate) {
  //       query = query.whereBetween('Date', [
  //         StartDate as string,
  //         EndDate as string,
  //       ]);
  //     }


  //     if (keyword) {
  //       query = query.where(qb => {
  //         qb.where('Remarks', 'like', `%${keyword}%`).orWhere(
  //           'Status',
  //           'like',
  //           `%${keyword}%`
  //         );
  //       });
  //     }



  //      if(IsEarlyLeave){
  //       query = query.where('IsGoingEarlyWithSchedule', 1);
  //      }

  //      if(IsSingleSwipe){
  //       query = query.where('IsSingleSwipe', 1);
  //      }

  //      if(IsLateComer){
  //       query = query.where('IsComingLateWithSchedule', 1);
  //      }

  //      if(IsInSufficientHours){
  //       query = query.where('IsInSufficientHours', 1)
  //     }

  //     query = query.orderBy(sortColumn || 'Date', sortOrder || 'asc');

  //     // Get total count first
  //     const totalRecords = await query.clone().resultSize();

  //     const dailyRecords = await query.offset(offset).limit(perPage);
  //     console.log('dailyRecords',dailyRecords);

  //     if (totalRecords === 0) {
  //       res.status(StatusCodes.OK).json({
  //         status: 'success',
  //         message: Type
  //           ? `No DailyTrack records found for EmployeeId ${employeeId} with Type ${Type}`
  //           : `No DailyTrack records found for EmployeeId ${employeeId}`,
  //         statusCode: StatusCodes.OK,
  //       });
  //       return;
  //     }

  //     // Calculate status counts for ALL records in the date range
  //     const statusCounts = await DailyController.calculateStatusCounts(
  //       employeeId,
  //       StartDate as string,
  //       EndDate as string
  //     );


  //     const filteredResponse = processedRecords.filter(Boolean);

  //     const finalResponse = {
  //       count: statusCounts,
  //       data: filteredResponse,
  //     };

  //     res
  //       .status(StatusCodes.OK)
  //       .json(
  //         getResponse(
  //           SUCCESS_MESSAGES.DAILY.RETRIEVED,
  //           finalResponse,
  //           StatusCodes.OK,
  //           pageNumber,
  //           perPage,
  //           totalRecords,
  //           keyword as string,
  //           sortColumn,
  //           sortOrder
  //         )
  //       );
  //   } catch (error) {
  //     console.error('Error in getDailyList:', error);
  //     next(error);
  //   }
  // }

  public async getReasonvalue(
    req: Request,
    res: Response,
    next: NextFunction
  ): Promise<void> {
    try {
      const { Reason, DayStatus: dayStatusQuery } = req.query;

      // Validate inputs
      if (!Reason || typeof Reason !== 'string') {
        res
          .status(StatusCodes.BAD_REQUEST)
          .json(
            errorResponse(
              'Reason query parameter is required and must be a string.',
              ERROR_MESSAGES.INVALID,
              StatusCodes.BAD_REQUEST
            )
          );
        return;
      }

      if (!dayStatusQuery || typeof dayStatusQuery !== 'string') {
        res
          .status(StatusCodes.BAD_REQUEST)
          .json(
            errorResponse(
              'DayStatus query parameter is required and must be a string.',
              ERROR_MESSAGES.INVALID,
              StatusCodes.BAD_REQUEST
            )
          );
        return;
      }

      // Query the database with both filters
      const dayStatusRecords = await IncompleteStatus.query()
        .modify('notDeleted')
        // .where('DayStatus', dayStatusQuery)
        .andWhere('Reason', Reason);

      // Send response
      res
        .status(StatusCodes.OK)
        .json(
          successResponse(
            SUCCESS_MESSAGES.DAYSTATUS.RETRIEVED,
            dayStatusRecords,
            StatusCodes.OK
          )
        );
    } catch (error) {
      next(error);
    }
  }

  public async updateDailyAttendance(
    req: Request,
    res: Response,
    next: NextFunction
  ): Promise<void> {
    try {
      const files = req.files as { [key: string]: Express.Multer.File[] };
      const requestorData = JSON.parse(req.body.Data);
      const submissionStatus = req.body.SubmissionStatus;

      let numericEmployeeIds: number[] = [];
      let RequestBy;

      const requestBy = Number(getLoginEmployeeId(res));
      if (req.body.IsBehalf == 1) {
        // Handle multi-select: accept array or comma-separated string
        if (Array.isArray(req.body.BehalfEmployeeIds)) {
          numericEmployeeIds = req.body.BehalfEmployeeIds.map((id: any) => Number(id));
        } else if (typeof req.body.BehalfEmployeeIds === 'string' && req.body.BehalfEmployeeIds.includes(',')) {
          numericEmployeeIds = req.body.BehalfEmployeeIds.split(',').map((id: string) => Number(id.trim()));
        } else {
          numericEmployeeIds = [Number(req.body.BehalfEmployeeIds)];
        }
        RequestBy = requestBy;
      } else {
        numericEmployeeIds = [Number(getLoginEmployeeId(res))];
        RequestBy = numericEmployeeIds[0];
      }

      for (const element of requestorData) {
        // First get the DailyTrack info to check the EmployeeId
        const dailyTrackInfo = await getDailyTrackById(element.DailyTrackId);

        // Only process employees that match the DailyTrack's EmployeeId
        const validEmployeeIds = numericEmployeeIds.filter(id => id === dailyTrackInfo?.EmployeeId);

        if (validEmployeeIds.length === 0) {
          console.log(`No matching employee found for DailyTrackId: ${element.DailyTrackId}`);
          continue;
        }

        for (const numericEmployeeId of validEmployeeIds) {
          console.log('Processing employee ID:', numericEmployeeId, 'for DailyTrackId:', element.DailyTrackId);
          let referenceNo: string;

          // Check existing submission for this DailyTrackId to avoid duplicates
          const existingSubmission = await Submission.query()
            .modify('notDeleted')
            .where('DailyTrackId', element.DailyTrackId)
            .whereIn('ApprovalStatus', ['Draft', 'Submitted'])
            .first();

          if (existingSubmission) {
            referenceNo = existingSubmission.ReferenceNo;
          } else if (req.body.ReferenceNo && req.body.ReferenceNo.trim() !== '') {
            referenceNo = req.body.ReferenceNo;
          } else {
            referenceNo = await getNewReferenceNo('TA');
          }


          const dailyTrackInfo = await getDailyTrackById(element.DailyTrackId);

          const employeeDetails = await getEmployeeById(numericEmployeeId);

          if (dailyTrackInfo) {
            const [
              getDepartment,
              getCostCenterData,
              //getExcludeStaff,
              //getExcludeGroup,
              //getExcludeGrade,
            ] = await Promise.all([
              CostCentreNew.query()
                .where('OldCostCentreCode', employeeDetails.CostCentreCode)
                .first(),
              CostCentre.query()
                .where('CostCentreCode', employeeDetails.CostCentreCode)
                .first(),
              // ExcludeStaff.query()
              //   .modify('active')
              //   .where('EmployeeId', Number(dailyTrackInfo.EmployeeId))
              //   .first(),
              // ExcludeGroup.query()
              //   .modify('active')
              //   .where('Type', employeeDetails.eGroup)
              //   .first(),
              // ExcludeGrade.query()
              //   .modify('active')
              //   .where('Type', employeeDetails.Grade)
              //   .first(),
            ]);

            const getDayStatus = await IncompleteStatus.query()
              .where('Reason', element.Reason)
              .first();

            // if (!getExcludeStaff && !getExcludeGroup && !getExcludeGrade) {
            const existingDailyTrack = await DailyTrack.query()
              .select('DeductionStatus')
              .modify('active')
              .where('DailyTrackId', element.DailyTrackId)
              .first();

            const deductionStatusValue = (existingDailyTrack?.DeductionStatus === 'Deducted')
              ? 'Deducted'
              : 'Pending';
            const taStatusValue = submissionStatus === 'Submitted' ? 'Pending' : 'Draft';
            const insertData: InsertData = {
              ReferenceNo: referenceNo,
              UpdateTimeIn: DailyController.parseTimeToNumber(
                element.UpdateTimeIn
              ),
              UpdateTimeOut: DailyController.parseTimeToNumber(
                element.UpdateTimeOut
              ),
              Reason: element.Reason,
              Justification: element.Justification, // Convert to number
              TAstatus: taStatusValue, // Changed from "T&A Status" to TAstatus
              ApprovalStatusCode: getTAStatusCode(taStatusValue),
              DeductionStatus: deductionStatusValue,
              CreatedBy: Number(employeeDetails?.EmployeeId),
              ModifiedBy: Number(employeeDetails?.EmployeeId),
              IsSalaryDeduction: (getDayStatus && getDayStatus.IsSalaryDeduction) ? getDayStatus.IsSalaryDeduction : 0,
              //new
              IsReEntry: element.IsReEntry !== undefined ? Number(element.IsReEntry) : 0,
              IsOvernightRestDay: element.IsOvernightRestDay !== undefined ? Number(element.IsOvernightRestDay) : 0,
              OvernightTimeIn: element.OvernightTimeIn || null,
              OvernightTimeOut: element.OvernightTimeOut || null,
            };



            //  Handle attachments (same logic as before)
            if (req.files) {
              const dailyTrackId = element.DailyTrackId;
              const uploadedFilesArray = req.files as Express.Multer.File[];
              const uploadedFiles = uploadedFilesArray.filter(file => file.fieldname === `File[${dailyTrackId}]`);

              const fileUrls: {
                type: string;
                url: string;
                filename: string;
                DailyTrackId: number;
              }[] = [];
              if (uploadedFiles.length > 0) {
                const uploadResults =
                  await azureStorageService.uploadMultipleImages(uploadedFiles);
                uploadResults.forEach(({ url, filename }) => {
                  fileUrls.push({ type: 'Attachment', url, filename, DailyTrackId: dailyTrackId });
                });
              }

              const attachmentIds: number[] = [];
              for (const fileUpload of fileUrls) {
                const fileInfoData: any = {
                  AttachementPath: fileUpload.url,
                  FileName: fileUpload.filename,
                  DailyTrackId: dailyTrackId,
                };
                const newFileInfoRecord = await FileInfo.query()
                  .context({ user: res })
                  .insert(fileInfoData);
                if (fileUpload.type === 'Attachment') {
                  attachmentIds.push(newFileInfoRecord.FileInfoId);
                }
              }

              if (element.existingAttachmentIds) {
                const parsedExistingAttachmentIds =
                  element.existingAttachmentIds.split(',').map(Number);
                attachmentIds.push(...parsedExistingAttachmentIds);
              }
              if (attachmentIds.length > 0) {
                insertData.FileInfoId = attachmentIds.join(',');
              }
            }
            const dailyTrack = await DailyTrack.query()
              .context({ user: res })
              .updateAndFetchById(element.DailyTrackId, insertData);

            // Add or reuse submission entry
            let submission;
            if (existingSubmission) {
              // Update the existing submission to reflect the new status/details
              await existingSubmission
                .$query()
                .context({ user: res })
                .patch({
                  EmployeeId: numericEmployeeId,
                  ApprovalStatus: submissionStatus,
                  ReferenceNo: referenceNo,
                  RequestType: 'Attendance',
                  RequestBy: RequestBy,
                  DailyTrackId: dailyTrack.DailyTrackId,
                });
              submission = await Submission.query()
                .findById(existingSubmission.SubmissionId);
            } else {
              const insertSubmission = {
                EmployeeId: numericEmployeeId,
                ApprovalStatus: submissionStatus,
                ReferenceNo: referenceNo,
                RequestType: 'Attendance',
                RequestBy: RequestBy,
                DailyTrackId: dailyTrack.DailyTrackId,
              };
              submission = await addToSubmission(insertSubmission, req, res);
            }

            // Sync ApprovalStatus to DailyTrack TAStatus using existing service
            await updateDailyTrackStatusesByRef(
              referenceNo,
              submissionStatus,
              0,
              req,
              res,
              submission.SubmissionId
            );

            // Workflow + Deduction logic (unchanged)
            if (submissionStatus === 'Submitted') {
              const workflowInfo = {
                ReferenceNo: referenceNo,
                EmployeeId: numericEmployeeId,
                SubmissionId: submission.SubmissionId,
                WorkflowComment: '',
              };
              const createdWorkflow = await generateWorkflow(
                workflowInfo,
                req,
                res
              );
              const pendingWorkflow = await getPendingWorkflow(referenceNo);

              if (pendingWorkflow) {
                const todoData = {
                  ReferenceNo: referenceNo,
                  EmployeeId: numericEmployeeId,
                  ApproverEmployeeId: Number(
                    pendingWorkflow.WorkflowEmployeeId
                  ),
                  ApprovalStatus: pendingWorkflow.WorkflowStatus,
                  RequestType: 'Attendance',
                  RequestBy: RequestBy,
                  WorkflowId: pendingWorkflow.WorkflowId,
                  DailyTrackId: dailyTrack.DailyTrackId,
                  DelegatedTo: pendingWorkflow.DelegatedTo,
                  DelegationStatus: pendingWorkflow.DelegationStatus,
                  DelegationId: pendingWorkflow.DelegationId,
                };
                // await addToTodo(todoData, req, res);
                const todo = await addToTodo(todoData, req, res);//.
                if (todo?.TodoId) {
                  await updateWorkflowStatus(
                    pendingWorkflow.WorkflowId,
                    pendingWorkflow.WorkflowStatus,
                    req,
                    res,
                    todo.TodoId
                  );
                }
              }
            }

            await NotificationToRequestor({
              SubmissionId: submission.SubmissionId,
              RequestoEmployeeId: numericEmployeeId,
            });
          } else {

            //     console.log(
            //       'Employee Under ExcludeStaff or Exclude Group or ExcludeGrade'
            //     );

            //     res.status(StatusCodes.OK).json({
            //       status: 'success',
            //       message: "Employee Under ExcludeStaff or Exclude Group or ExcludeGrade",
            //       statusCode: StatusCodes.OK,
            //     });

            //   }
            // } else {
            console.log('Daily Track Info Not Found');
            res.status(StatusCodes.OK).json({
              status: 'success',
              message: "Daily Track Info Not Found",
              statusCode: StatusCodes.OK,
            });
          }
        }
      }

      res.status(StatusCodes.OK).json({
        status: 'success',
        message: SUCCESS_MESSAGES.DAILY.UPDATED,
        statusCode: StatusCodes.OK,
      });

    } catch (error) {
      next(error);
      console.log('error', error);
    }
  }

  static async processRecord(
    row: any
  ) {
    const formattedDate = moment(row.Date).format('D/M/YYYY');
    const dayOfWeek = moment(row.Date).format('dddd');
    // Get attendance status
    // const attendanceStatus = await determineAttendanceStatus(
    //   row,
    //   moment(row.Date),
    // );
    // let {
    //   status,
    //   reason: Reason,
    //   justification: Justification,
    //   attachment: Attachment,
    // } = attendanceStatus;

    // Handle Public Holiday
    // if ((row.Shift || '').startsWith('PH')) {
    //   status = 'PublicHoliday';
    // }


    let EnableReasonValue = false;
    // Filter by Type using TrackStatus from database
    if (row.IsEnableReason === 1 || row.TrackStatus !== 'Present') {
      EnableReasonValue = true;
    }

    let EnableAttachmentValue = false;
    if (row.IsEnableAttachment === 1 || row.TrackStatus !== 'Present') {
      EnableAttachmentValue = true;
    }

    // Fetch SubmissionId from Submission table based on DailyTrackId
    let submissionId = 0;
    try {
      const submission = await Submission.query()
        .select('SubmissionId')
        .where('DailyTrackId', row.DailyTrackId)
        .modify('notDeleted')
        .orderBy('SubmissionId', 'desc')
        .first();

      submissionId = submission?.SubmissionId || 0;
    } catch (error) {
      console.error('Error fetching SubmissionId for DailyTrackId:', row.DailyTrackId, error);
    }



    return {
      DailyTrackId: row.DailyTrackId,
      EmployeeId: row.EmployeeId.toString(),
      Date: formattedDate,
      Day: dayOfWeek,
      Shift: (row.Shift).trim() || '',
      Group: row.Group || '',
      TimeIn: row.TrackTimeIn ? DailyController.formatTime(row.TrackTimeIn) : '00:00',
      TimeOut: row.TrackTimeOut ? DailyController.formatTime(row.TrackTimeOut) : '00:00',
      ScheduleTimeIn: (row.ShiftTimeIn) ? DailyController.formatTime(row.ShiftTimeIn) : '00:00',
      ScheduleTimeOut: (row.ShiftTimeOut) ? DailyController.formatTime(row.ShiftTimeOut) : '00:00',
      Status: row.TrackStatus, // Use the modified status
      TrackStatus: row.TrackStatus || '',
      Reason: EnableReasonValue ? 'Enable' : 'Disable',
      Justification: row.IsEnableJustification ? 'Enable' : 'Disable',
      Attachment: EnableAttachmentValue ? 'Enable' : 'Disable',
      TrackReason: (row.Reason || '').trim(),
      TrackJustification: (row.Justification || '').trim(),
      DeductionStatus: row.DeductionStatus || '',
      PayBackStatus: row.PayBackStatus || '',
      DayStatusId: row.DayStatusId || 0,
      FileInfoId: row.FileInfoId || '',
      LeaveTrack: (row.LeaveTrack || []).map((leave: any) => ({
        ...leave,
        StartCategoryLabel: leaveCategories[leave?.StartCategory] || '',
        EndCategoryLabel: leaveCategories[leave?.EndCategory] || '',
      })),
      TravelTrack: row.TravelTrack || [],
      SubmissionId: submissionId,
      //new
      IsReEntry: row.IsReEntry || 0,
      IsOvernightRestDay: row.IsOvernightRestDay || 0,
      OvernightTimeIn: row.OvernightTimeIn || '',
      OvernightTimeOut: row.OvernightTimeOut || '',
      ReferenceNo: row.ReferenceNo || '',
      IncompleteStatusId: (row.IncompleteStatusId) ? row.IncompleteStatusId : 0,
      IncompleteStatusReason: (row.IncompleteStatusId) ? row.IncompleteStatus?.Reason : '',
      TAStatus: row.TAStatus ? row.TAStatus : '',
      IsCompleted: row.IsCompleted ? row.IsCompleted : 0
    };
  }

  static async calculateStatusCounts(
    employeeIds: number[],
    startDate?: string,
    endDate?: string
  ) {
    const dateCondition =
      startDate && endDate
        ? `AND Date BETWEEN '${startDate}' AND '${endDate}'`
        : '';

    const leaveDateCondition =
      startDate && endDate
        ? `AND d.Date BETWEEN '${startDate}' AND '${endDate}'`
        : '';

    const travelDateCondition =
      startDate && endDate
        ? `AND d.Date BETWEEN '${startDate}' AND '${endDate}'`
        : '';

    const employeeCondition = employeeIds.length > 0
      ? `EmployeeId IN (${employeeIds.join(',')})`
      : '1=1';
    const queries = [
      `SELECT COUNT(*) as count FROM DailyTrack WHERE Status=1 AND DayStatusId = 5 AND ${employeeCondition} ${dateCondition}`,
      `SELECT COUNT(*) as count FROM DailyTrack WHERE Status=1 AND DayStatusId = 3 AND ${employeeCondition} ${dateCondition}`,
      `SELECT COUNT(DISTINCT d.DailyTrackId) AS count FROM DailyTrack d JOIN LeaveTrack l ON l.DailyTrackId = d.DailyTrackId WHERE d.Status = 1 AND l.Status = 1 AND d.${employeeCondition} ${leaveDateCondition}`,
      `SELECT COUNT(DISTINCT d.DailyTrackId) AS count FROM DailyTrack d JOIN TravelTrack t ON t.DailyTrackId = d.DailyTrackId WHERE d.Status = 1 AND t.Status = 1 AND d.${employeeCondition} ${travelDateCondition}`,
      `SELECT COUNT(*) as count FROM DailyTrack WHERE Status=1 AND DayStatusId = 2 AND ${employeeCondition} ${dateCondition}`,
      `SELECT COUNT(*) as count FROM DailyTrack WHERE Status=1 AND DayStatusId = 11 AND ${employeeCondition} ${dateCondition}`,
      `SELECT COUNT(*) as count FROM DailyTrack WHERE Status=1 AND DayStatusId = 1 AND ${employeeCondition} ${dateCondition}`,
      `SELECT COUNT(*) as count FROM DailyTrack WHERE Status=1 AND DayStatusId = 4 AND ${employeeCondition} ${dateCondition}`,
      `SELECT COUNT(*) as count FROM DailyTrack WHERE Status=1 AND DayStatusId = 8 AND ${employeeCondition} ${dateCondition}`,
      `SELECT COUNT(*) as count FROM DailyTrack WHERE Status=1 AND DayStatusId = 10 AND ${employeeCondition} ${dateCondition}`,
      `SELECT COUNT(*) as count FROM DailyTrack WHERE Status=1 AND DayStatusId = 9 AND ${employeeCondition} ${dateCondition}`,
    ];

    const results = await Promise.all(
      queries.map(query => DailyTrack.knex().raw(query))
    );

    return {
      Present: Number(results[0][0]?.count || 0),
      Absent: Number(results[1][0]?.count || 0),
      Leave: Number(results[2][0]?.count || 0),
      Travel: Number(results[3][0]?.count || 0),
      EarlyLeaver: Number(results[4][0]?.count || 0),
      SingleSwipe: Number(results[5][0]?.count || 0),
      LateComer: Number(results[6][0]?.count || 0),
      InsufficientHours: Number(results[7][0]?.count || 0),
      PublicHoliday: Number(results[8][0]?.count || 0),
      OffDay: Number(results[9][0]?.count || 0),
      RestDay: Number(results[10][0]?.count || 0),
    };
  }

  static formatTime = (value: any) => {
    // console.log("time",time)
    if (typeof value === 'string' && value.includes(':')) {
      // Value is like '07:43'
      return moment(value, 'HH:mm').format('h:mm A'); // → '7:43 AM'
    }

    // Handle raw numbers like 743
    let timeStr = value.toString().padStart(4, '0');
    return `${timeStr.slice(0, 2)}:${timeStr.slice(2, 4)}`;
  };

  static numberFormatTime = (value: any) => {
    // console.log("time",time)
    if (typeof value === 'string' && value.includes(':')) {
      // Value is like '07:43'
      return moment(value, 'HH:mm').format('hmm'); // → '7:43 AM'
    }

    // Handle raw numbers like 743
    let timeStr = value.toString().padStart(4, '0');
    return `${timeStr.slice(0, 2)}${timeStr.slice(2, 4)}`;
  };

  static parseTimeToNumber = (
    time: string | number | null | undefined
  ): number => {
    if (!time) return 0;

    if (typeof time === 'number') return time;

    const parts = String(time).split(':');
    if (parts.length !== 2) return 0;

    const [h = NaN, m = NaN] = parts.map(Number); // defaults prevent undefined
    if (isNaN(h) || isNaN(m)) return 0;

    return h * 100 + m;
  };
  static formatDateTime = (date: any, time: any) => {
    // console.log("time",time)
    if (time) {
      const timeStr = time.toString().padStart(4, '0'); // e.g., 741 -> '0741'
      const hours = parseInt(timeStr.slice(0, 2), 10);
      const minutes = parseInt(timeStr.slice(2), 10);
      return `${hours}:${minutes.toString().padStart(2, '0')}`;
    }
  };

  static parseAndCombineDateTime(dateStr: string, timeVal: any) {
    if (!dateStr || !timeVal) return null;

    // Ensure time string is in HH:mm format
    let timeStr = timeVal.toString();
    if (/^\d{3,4}$/.test(timeStr)) {
      timeStr = timeStr.padStart(4, '0');
      timeStr = `${timeStr.slice(0, 2)}:${timeStr.slice(2, 4)}`;
    }

    // Combine date and time into full datetime string
    const datePart = moment(dateStr).format('YYYY-MM-DD');
    const dateTimeStr = `${datePart}T${timeStr}`;

    const combined = moment(dateTimeStr, moment.ISO_8601);
    return combined.isValid() ? combined : null;
  }

  static calculateTotalHours(timeIn: any, timeOut: any): number {
    const diffMs = new Date(timeOut).getTime() - new Date(timeIn).getTime();
    return diffMs / (1000 * 60 * 60); // convert ms to hours
  }

  static countPublicHolidays = (data: any[]): number => {
    // console.log("data",data)
    if (!Array.isArray(data)) return 0;

    const matchPrefixes = ['Public Holiday', 'OFF DAY', 'REST'];

    return data.filter(
      item =>
        typeof item?.Status === 'string' &&
        matchPrefixes.some(prefix => item.Status.startsWith(prefix))
    ).length;
  };

  static formatDate = (dateStr: string): string => {
    const [day, month, year] = dateStr
      .split('/')
      .map(num => num.padStart(2, '0'));
    return `${day}${month}${year}`;
  };
}
export default new DailyController();
