import { Request, Response, NextFunction  } from 'express';
import {  getResponse, successResponse } from '@utils/responseHandler';
import { SUCCESS_MESSAGES } from '@utils/messages';
import { StatusCodes } from "@utils/statusCodes";
import {  getLoginEmployeeId, pageSortHelper, searchAcrossAllKeys } from '@utils/helper';
import DailyTrack from '@root/models/dailyTrack';
import Employee from '@root/models/employees';
import CostCentreNew from '@root/models/costCentresNew';
import { formatCreatedDateOnly, toHHmm } from '@root/utils/dateformat';
import Leave from '@root/models/leaves';
import Travel from '@root/models/travel';

import { getEmployeeById } from '@root/utils/getEmployeebyId';
import { WorkflowApprover } from '@root/models/workflowApprover';
import Submission from '@root/models/submissions';
import LeaveTrack from '@root/models/leaveTrack';
import TravelTrack from '@root/models/travelTrack';
import { leaveCategories } from '@root/constants';
import moment from 'moment';
import { DatabaseOptimizer } from '@root/utils/databaseOptimizer';
import { chunk } from 'lodash';
import IncompleteStatus from '@root/models/IncompleteStatus';



class ReportUserController {

  public async getattendanceuser(req:Request,res:Response,next:NextFunction):Promise<void>{
    try {
      let sapdCodes: string[] = [];
      if (req.query.sapdName) {
        const sapdName = req.query.sapdName.toString();
        const sapdRecords = await Employee.query()
          .distinct('SAPDName', 'SAPDCode')
          .where('SAPDName', sapdName);
          
        sapdCodes = Array.from(new Set(sapdRecords.map(record => record.SAPDCode)));
      }

            const {
        pageNumber,
        perPage,
        offset,
        sortColumn,
        sortOrder
      } = pageSortHelper(req.query, ['Date']);

      const filters = {
        keyword: req.query.keyword?.toString(),
        sapdCodes: sapdCodes,
        costCentreCode: req.query.costCentreCode?.toString(),
        sFTPActive: req.query.sFTPActive ? Number(req.query.sFTPActive) : undefined,
        eTypes: ReportUserController.parseArrayFilter(req.query.eTypes),
        leaveTypeIds: ReportUserController.parseArrayFilter(req.query.leaveTypeIds),
        travelTypeIds: ReportUserController.parseArrayFilter(req.query.travelTypeIds),
        leaveApprovalStatus: req.query.leaveApprovalStatus?.toString(),
        travelApprovalStatus: req.query.travelApprovalStatus?.toString(),
        taStatus: ReportUserController.parseArrayFilter(req.query.taStatus),
        isCompleted: req.query.isCompleted ? Number(req.query.isCompleted) : undefined,
        employeeIds: ReportUserController.parseArrayFilter(req.query.employeeIds),
        dayStatusId: ReportUserController.parseArrayFilter(req.query.dayStatusId),        
        isExcludePOR: req.query.isExcludePOR ? Number(req.query.isExcludePOR):0,
        startDate: req.query.startDate?.toString() || moment().subtract(30, 'days').format('YYYY-MM-DD'),
        endDate: req.query.endDate?.toString() || moment().format('YYYY-MM-DD'),
        deductedPayrollPeriodId: req.query.deductedPayrollPeriodId ? Number(req.query.deductedPayrollPeriodId) :0,
        paybackPayrollPeriodId: req.query.paybackPayrollPeriodId ? Number(req.query.paybackPayrollPeriodId) :0
      };

      console.log('filters', filters);

      /** -------------------------------------
       *  2️⃣ Parallel prefetch of related IDs
       *  ------------------------------------ */
      const [
        leaveTrackIds,
        travelTrackIds,
        leaveApprovalIds,
        travelApprovalIds,
        allLeaveTrackRows,
        allTravelTrackRows
      ] = await Promise.all([
        filters.leaveTypeIds.length > 0
          ? LeaveTrack.query()
              .select('DailyTrackId')
              .modify('active')
              .whereIn('LeaveTypeId', filters.leaveTypeIds)
            .modify((builder) => {
              if (filters.leaveApprovalStatus) {
                builder.where('ApprovalStatus', filters.leaveApprovalStatus === 'Pending' ? 'Submitted' : filters.leaveApprovalStatus);
              } else {
                builder.whereIn('ApprovalStatus', ['Submitted', 'Verified', 'Approved']);
              }
            })
              .whereBetween('Date', [filters.startDate, filters.endDate])
          : [],
        filters.travelTypeIds.length > 0
          ? TravelTrack.query()
              .select('DailyTrackId')
              .modify('active')
              .whereIn('TravelTypeId', filters.travelTypeIds)
            .modify((builder) => {
              if (filters.travelApprovalStatus) {
                builder.where('ApprovalStatus', filters.travelApprovalStatus === 'Pending' ? 'Submitted' : filters.travelApprovalStatus);
              } else {
                builder.whereIn('ApprovalStatus', ['Submitted', 'Verified', 'Approved']);
              }
            })
              .whereBetween('Date', [filters.startDate, filters.endDate])
          : [],
        (filters.leaveApprovalStatus && filters.leaveTypeIds.length === 0)
          ? LeaveTrack.query()
              .select('DailyTrackId')
              .modify('active')
              .where('ApprovalStatus', filters.leaveApprovalStatus === 'Pending' ? 'Submitted' : filters.leaveApprovalStatus)
              .whereBetween('Date', [filters.startDate, filters.endDate])
          : Promise.resolve([]),
        filters.travelApprovalStatus
          ? TravelTrack.query()
              .select('DailyTrackId')
              .modify('active')
              .where('ApprovalStatus', filters.travelApprovalStatus === 'Pending' ? 'Submitted' : filters.travelApprovalStatus)
              .whereBetween('Date', [filters.startDate, filters.endDate])
          : Promise.resolve([]),
        LeaveTrack.query().modify('active').select('DailyTrackId').whereIn('ApprovalStatus', ['Submitted', 'Verified', 'Approved']).whereBetween('Date', [filters.startDate, filters.endDate]),
        TravelTrack.query().modify('active').select('DailyTrackId').whereIn('ApprovalStatus', ['Submitted', 'Verified', 'Approved']).whereBetween('Date', [filters.startDate, filters.endDate]),
      ]);

      const leaveIds = leaveTrackIds.map((e) => e.DailyTrackId);
      const travelIds = travelTrackIds.map((e) => e.DailyTrackId);
      const leaveApprovalTrackIds = leaveApprovalIds.map((e) => e.DailyTrackId);
      const travelApprovalTrackIds = travelApprovalIds.map((e) => e.DailyTrackId);
      const allLeaveIds = allLeaveTrackRows.map(e => e.DailyTrackId);
      const allTravelIds = allTravelTrackRows.map(e => e.DailyTrackId);
      
      // If leaveApprovalStatus filter is provided but no matching records found, return empty result
      if (filters.leaveApprovalStatus && filters.leaveTypeIds.length === 0 && leaveApprovalTrackIds.length === 0) {
        res.status(StatusCodes.OK).json(successResponse('Attendance Retrieved Successfully', [], StatusCodes.OK));
        return;
      }

      // If travelApprovalStatus filter is provided but no matching records found, return empty result
      if (filters.travelApprovalStatus && filters.travelTypeIds.length === 0 && travelApprovalTrackIds.length === 0) {
        res.status(StatusCodes.OK).json(successResponse('Attendance Retrieved Successfully', [], StatusCodes.OK));
        return;
      }

      /** -------------------------------------
       *  3️⃣ Base DailyTrack query
       *  ------------------------------------ */
      let query = DailyTrack.query()
        .select([
          'DailyTrack.DailyTrackId',
          'DailyTrack.EmployeeId',
          'DailyTrack.Name',
          'DailyTrack.Group',
          'DailyTrack.Grade',
          'DailyTrack.Date',
          'DailyTrack.Day',
          'DailyTrack.DayStatusId',
          'DailyTrack.Reason',
          'DailyTrack.TAStatus',
          'DailyTrack.IsCompleted',
          'DailyTrack.Shift',
          'DailyTrack.DeductionStatus',
          'DailyTrack.DeductionSalaryMonth',
          'DailyTrack.DeductionDate',
          'DailyTrack.PaybackStatus',
          'DailyTrack.PaybackSalaryMonth',
          'DailyTrack.PaybackDate',
          'DailyTrack.CreatedBy',
          'DailyTrack.ModifiedBy',
          'DailyTrack.CreatedDate',
          'DailyTrack.ModifiedDate',
          'DailyTrack.CostCentreCode as CostCentreCode',
          'DailyTrack.CostCentreName as CostCentreName',
          'DailyTrack.SAPDName as Division',
          'DailyTrack.eType',
          'DailyTrack.SAPDCode',
          'DailyTrack.sFTPActive',
          'DailyTrack.ShiftTimeIn',
          'DailyTrack.ShiftTimeOut',
          'DailyTrack.TrackTimeIn',
          'DailyTrack.TrackTimeOut',
          'DailyTrack.TrackStatus',
          'DailyTrack.UpdateTimeIn',
          'DailyTrack.UpdateTimeOut',
          'DailyTrack.Justification',
          'DailyTrack.TrackedWorkingHours',
          'DailyTrack.ScheduledWorkingHours',
          'DailyTrack.ReferenceNo',
          'DailyTrack.ApprovedDate',
          'DailyTrack.SubmissionId',
          'DailyTrack.DeductedPayrollPeriodId',
          'DailyTrack.PaybackPayrollPeriodId',
        ])
        .where('DailyTrack.Status', 1)
        .whereBetween('DailyTrack.Date', [filters.startDate, filters.endDate])
        .withGraphFetched('[LeaveTrack(selectLeaveFields), TravelTrack(selectTravelFields), DeductedPayrollPeriod, PaybackPayrollPeriod, IncompleteStatus]')
        .modifiers({
          selectLeaveFields(builder) {
            builder.select('DailyTrackId', 'LeaveId', 'LeaveTypeId', 'LeaveTypeName', 'ApprovalStatus', 'Date', 'ReferenceNo', 'StartCategory', 'EndCategory', 'SubmissionId')
              .modify('active')
              .whereIn('ApprovalStatus', ['Submitted', 'Verified', 'Approved']);

            if (filters.leaveApprovalStatus) {
              builder.where(
                'ApprovalStatus',
                filters.leaveApprovalStatus === 'Pending'
                  ? 'Submitted'
                  : filters.leaveApprovalStatus
              );
            }
          },
          selectTravelFields(builder) {
            builder.select('DailyTrackId', 'TravelId', 'TravelTypeId', 'TravelTypeName', 'SubmissionId', 'ApprovalStatus', 'Date', 'ReferenceNo')
              .modify('active')
              .whereIn('ApprovalStatus', ['Submitted', 'Verified', 'Approved']);

            if (filters.travelApprovalStatus) {
              builder.where(
                'ApprovalStatus',
                filters.travelApprovalStatus === 'Pending'
                  ? 'Submitted'
                  : filters.travelApprovalStatus
              );
            }
          },
        });

      /** -------------------------------------
       *  4️⃣ Apply dynamic filters
       *  ------------------------------------ */
      if (filters.sapdCodes.length > 0) query.whereIn('DailyTrack.SAPDCode', filters.sapdCodes);
      if (filters.costCentreCode) query.where('DailyTrack.CostCentreCode', filters.costCentreCode);
      if (filters.sFTPActive !== undefined) query.where('DailyTrack.sFTPActive', filters.sFTPActive);
      if (filters.isCompleted !== undefined) query.where('DailyTrack.IsCompleted', filters.isCompleted);
      if (filters.eTypes.length > 0) query.whereIn('DailyTrack.eType', filters.eTypes);
      if (filters.taStatus.length > 0) query.whereIn('DailyTrack.TAStatus', filters.taStatus.map(status => status === 'Pending' ? 'Submitted' : status));
      if (filters.deductedPayrollPeriodId != 0) query.where('DailyTrack.DeductedPayrollPeriodId', filters.deductedPayrollPeriodId);
      if (filters.paybackPayrollPeriodId != 0) query.where('DailyTrack.PaybackPayrollPeriodId', filters.paybackPayrollPeriodId);


      // Combine all DailyTrackId filters
      const combinedIds = [...leaveIds, ...travelIds, ...leaveApprovalTrackIds, ...travelApprovalTrackIds];
      

      if (combinedIds.length != 0) {
        const chunkSize = 1000;
        const idChunks = chunk(combinedIds, chunkSize);
        query.where(qb => {
          idChunks.forEach(ids => qb.orWhereIn('DailyTrack.DailyTrackId', ids));
        });
      }


      // Handle DayStatusId logic
      if (filters.dayStatusId && filters.dayStatusId.length > 0) {
        // Convert to array if it's not already one
        const statusIds = Array.isArray(filters.dayStatusId) 
          ? filters.dayStatusId.map(id => String(id))
          : [String(filters.dayStatusId)];
          
        // Handle special cases for leave (7) and travel (6) statuses
        if (statusIds.includes('7')) {
          query.whereIn('DailyTrack.DailyTrackId', leaveIds.length > 0 ? leaveIds : allLeaveIds);
        } else if (statusIds.includes('6')) {
          query.whereIn('DailyTrack.DailyTrackId', travelIds.length > 0 ? travelIds : allTravelIds);
        } else {
          // Filter out special statuses (7 and 6) and convert to numbers
          const regularStatusIds = statusIds
            .filter(id => !['7', '6'].includes(id))
            .map(id => Number(id));
            
          if (regularStatusIds.length > 0) {
            query.whereIn('DailyTrack.DayStatusId', regularStatusIds);
          }
        }
      } else if (filters.isExcludePOR) {
        query.whereNotIn('DailyTrack.DayStatusId', [8, 9, 10]);
      }

      // Employee filtering with exclusion
      const excludeData = await DatabaseOptimizer.getExcludeData();
      const excludeIds = excludeData.staff.map((e: any) => e.EmployeeId);
      if (filters.employeeIds.length > 0) query.whereIn('DailyTrack.EmployeeId', filters.employeeIds);
      if (excludeIds.length > 0) query.whereNotIn('DailyTrack.EmployeeId', excludeIds);

      /** -------------------------------------
       *  5️⃣ Execute query
       *  ------------------------------------ */
      query.orderBy(['DailyTrack.Date', 'DailyTrack.EmployeeId']);
      const records = await query.offset(offset).limit(perPage);
      const totalRecords = await query.clone().resultSize();

      if (!records.length) {
         res.status(StatusCodes.OK).json(successResponse('Attendance Retrieved Successfully', [], StatusCodes.OK));
         return
      }

      /** -------------------------------------
       *  6️⃣ Enrich data (lightweight)
       *  ------------------------------------ */
      const enrichedData = records.map((row: any) => ({
        DailyTrackId: row.DailyTrackId,
        EmployeeId: row.EmployeeId,
        Name: row.Name,
        Department: `${row.CostCentreCode || ''} - ${row.CostCentreName || ''}`,
        Division: row.Division || '',
        Group: row.Group || '',
        EType: row.eType || '',
        Grade: row.Grade || '',
        Date: row.Date,
        FormattedDate: moment(row.Date).format('DD/MM/YYYY'),
        Day: row.Day || '',
        DayStatusId: row.DayStatusId || '',
        TrackStatus: row.TrackStatus || '',
        TrackTimeIn: ReportUserController.formatTime(row.TrackTimeIn) || '0.00',
        TrackTimeOut: ReportUserController.formatTime(row.TrackTimeOut) || '0.00',
        TrackedWorkingHours: ReportUserController.formatTime(row.TrackedWorkingHours) || '0.00',
        UpdatedTimeIn: ReportUserController.formatTime(row.UpdateTimeIn) || '0.00',
        UpdatedTimeOut: ReportUserController.formatTime(row.UpdateTimeOut) || '0.00',
        Justification: row.Justification || '',
        sFTPActive: row.sFTPActive? 1 :0,
        IsCompleted: row.IsCompleted? 1 :0,
        Reason: (row.Reason || '').trim(),
        TAstatus: row.TAStatus || '',
        DeductionStatus: row.DeductionStatus || 'Pending',
        Shift: (row.Shift || '').trim(),
        DeductionSalaryMonth: row.DeductionDate ? moment(row.DeductionDate).format('MMMM') : '',
        DeductionYear: row.DeductionDate ? moment(row.DeductionDate).year() : null,
        PaybackSalaryMonth: row.PaybackDate ? moment(row.PaybackDate).format('MMMM') : '',
        PaybackYear: row.PaybackDate ? moment(row.PaybackDate).year() : null,
        DeductionDate: row.DeductionDate ? row.DeductionDate : '',
        PaybackDate: row.PaybackDate ? row.PaybackDate : '',
        LeaveTrack: row.LeaveTrack || [],
        TravelTrack: row.TravelTrack || [],
        ApprovedDate: row.ApprovedDate || '',
        SubmissionId: row.SubmissionId || '',
        ReferenceNo: row.ReferenceNo || '',
        DeductedPayrollPeriod: row.DeductedPayrollPeriod || {},
        PaybackPayrollPeriod: row.PaybackPayrollPeriod || {},
        PaybackPayrollPeriodId: row.PaybackPayrollPeriodId || 0,
        DeductedPayrollPeriodId: row.DeductedPayrollPeriodId || 0,
        IncompleteStatusInfo: row.IncompleteStatus || {}, 
      }));

      /** -------------------------------------
       *  7️⃣ Send success response
       *  ------------------------------------ */
      //  res
      //   .status(StatusCodes.OK)
      //   .json(successResponse('Attendance Retrieved Successfully', enrichedData, StatusCodes.OK, enrichedData.length));
      //   return

      res.status(StatusCodes.OK).json(getResponse(
        SUCCESS_MESSAGES.DAILY.RETRIEVED,
        enrichedData,
        StatusCodes.OK,
        pageNumber,
        perPage,
        totalRecords,
        filters.keyword,
        sortColumn,
        sortOrder
      ));

    } catch (error) {
      next(error);
    }
  }


  public async getdeductionpaybackuser(req: Request, res: Response, next: NextFunction): Promise<void> {
  try {

    let sapdCodes: string[] = [];
    if (req.query.sapdName) {
      const sapdName = req.query.sapdName.toString();
      const sapdRecords = await Employee.query()
        .distinct('SAPDName', 'SAPDCode')
        .where('SAPDName', sapdName);
        
      sapdCodes = Array.from(new Set(sapdRecords.map(record => record.SAPDCode)));
    }


    const filters ={
             reportType: req.query.reportType?req.query.reportType:'',
             startDate: req.query.startDate?.toString() || moment().subtract(30, 'days').format('YYYY-MM-DD'),
             endDate: req.query.endDate?.toString() || moment().format('YYYY-MM-DD'),
             sapdCodes: sapdCodes,
             costCentreCode: req.query.costCentreCode?.toString(),
             taStatus: (req.query.taStatus) ? req.query.taStatus?.toString():'',
             isCompleted: (req.query.isCompleted) ? Number(req.query.isCompleted) : undefined,
             employeeIds: (req.query.employeeIds)?ReportUserController.parseArrayFilter(req.query.employeeIds):[],
          }

          console.log('filters',filters);
      // Optional: filter by provided employeeIds (match getattendance parsing)
            const providedEmployeeIds: number[] = Array.isArray(filters.employeeIds)
              ? ReportUserController.parseArrayFilter(filters.employeeIds)
                  .map(v => Number(String(v).trim()))
              : [];
        
            console.log('providedEmployeeIds',providedEmployeeIds);
         // Build a base query per chunk to avoid SQL Server 2100-parameter limit
              const buildDailyTrackQuery = (idsChunk: number[]) => {
                let query = DailyTrack.query()
                  .select(
                    'DailyTrack.EmployeeId',
                    'DailyTrack.Name',
                    'DailyTrack.Date',
                    'DailyTrack.Day',
                    'DailyTrack.TrackTimeIn',
                    'DailyTrack.TrackTimeOut',
                    'DailyTrack.TAStatus',
                    'DailyTrack.IsCompleted',
                    'DailyTrack.TrackStatus',
                    'DailyTrack.DayStatusId',
                    'DailyTrack.SAPDCode',
                    'DailyTrack.CostCentreCode',
                    'DailyTrack.CostCentreName',
                    'DailyTrack.SAPDName as Division',
                    'DailyTrack.eType',
                    'DailyTrack.DeductionStatus',
                    'DailyTrack.PaybackStatus',
                    'DailyTrack.PaybackPayrollPeriodId',
                    'DailyTrack.DeductedPayrollPeriodId',
                    'DailyTrack.DeductionDate',
                    'DailyTrack.PaybackDate',
                    'DailyTrack.ReferenceNo',
                  )
                  .withGraphFetched('[IncompleteStatus,LeaveTrack,TravelTrack,DeductedPayrollPeriod, PaybackPayrollPeriod]')
                  .where('DailyTrack.Status',1)
                  .whereBetween('DailyTrack.Date', [filters.startDate, filters.endDate]);
        
                if (idsChunk.length > 0) query.whereIn('DailyTrack.EmployeeId', idsChunk);
                if (filters.sapdCodes.length > 0) query.whereIn('DailyTrack.SAPDCode', filters.sapdCodes);
                if (filters.costCentreCode) query.where('DailyTrack.CostCentreCode', filters.costCentreCode);
                if (filters.taStatus) query.where('DailyTrack.TAStatus', filters.taStatus);
                if (filters.isCompleted !== undefined) query.where('DailyTrack.IsCompleted', filters.isCompleted);
                if (filters.reportType == 'Deducted'){
                  query.where('DailyTrack.DeductionStatus', 'Deducted');
                }else if(filters.reportType == 'Paid'){
                  query.where('DailyTrack.PaybackStatus', 'Paid');
                }
                return query;
              };

          const PARAM_LIMIT = 2000;
          let records: any[] = [];
          if (providedEmployeeIds.length <= PARAM_LIMIT) {
            records = await buildDailyTrackQuery(providedEmployeeIds)
              .orderBy(['DailyTrack.Date', 'DailyTrack.EmployeeId']);
          } else {
            const idChunks = chunk(providedEmployeeIds, 1000);
            const chunkResults = await Promise.all(idChunks.map(ids => buildDailyTrackQuery(ids)));
            records = chunkResults.flat();
          }

          const data = records.map((row: any) => {
                  return {
                    EmployeeId: row.EmployeeId,
                    Name: row.Name,
                    Date: row.Date ? formatCreatedDateOnly(row.Date) : '',
                    FormattedDate: row.Date || '',
                    Day: row.Day || '',
                    IncompleteStatusReason: (row.IncompleteDayStatusId) ? row.IncompleteStatus.Reason : '',
                    IncompleteStatusId: (row.IncompleteDayStatusId) ? row.IncompleteDayStatusId : 0,
                    DayStatus: row.TrackStatus || '',
                    TAstatus: row.TAStatus || '',
                    IsCompleted: row.IsCompleted || 0,
                    TrackStatus: row.TrackStatus || '',
                    DayStatusId: row.DayStatusId || '',
                    Division: row.Division || '',
                    CostCentre: `${row.CostCentreCode || ''} - ${row.CostCentreName || ''}`,
                    eType: row.eType || '',
                    reportType: filters.reportType,
                    DeductionStatus: (row.DeductionStatus)?row.DeductionStatus:'',
                    PaybackStatus: (row.PaybackStatus)?row.PaybackStatus:'',
                    DeductionSalaryMonth: row.DeductionDate ? moment(row.DeductionDate).format('MMMM') : '',
                    PayBackSalaryMonth: row.PaybackDate ? moment(row.PaybackDate).format('MMMM') : '',
                    DeductionDate: row.DeductionDate ? row.DeductionDate : '',
                    DeductionYear: row.DeductionDate ? moment(row.DeductionDate).year() : 0,
                    PaybackDate: row.PaybackDate ? row.PaybackDate : '',
                    PaybackYear: row.PaybackDate ? moment(row.PaybackDate).year() : 0,
                    ReferenceNo: row.ReferenceNo ? row.ReferenceNo  : '', 
                    IncompleteStatusInfo: row.IncompleteStatus ? row.IncompleteStatus:{},
                    LeaveTrackInfo: row.LeaveTrack ? row.LeaveTrack : [],
                    TravelTrackInfo: row.TravelTrack ? row.TravelTrack : [],
                    DeductedPayrollPeriodInfo: row.DeductedPayrollPeriod ? row.DeductedPayrollPeriod :[],
                    PaybackPayrollPeriodInfo : row.PaybackPayrollPeriod ? row.PaybackPayrollPeriod : []
                  };
                });

    // ----------------------------
    // Pagination
    // ----------------------------
    const totalRecords = data.length;

    // ----------------------------
    // Final Response
    // ----------------------------
      res.status(StatusCodes.OK).json({
        status: "success",
        message: SUCCESS_MESSAGES.DAILY.RETRIEVED,
        statusCode: StatusCodes.OK,
        totalCount: totalRecords,
        data: data
      });

  } catch (error) {
    next(error);
  }
}

  static getHourDifference(start?: string, end?: string): string {
    if (!start || !end) return '';

    // Parse time strings - handle both "HH:MM" and "H:MM" formats
    const parseTime = (timeStr: string) => {
      const parts = timeStr.split(':');
      if (parts.length !== 2) {
        throw new Error(`Invalid time format: ${timeStr}`);
      }
      
      const hourStr = parts[0]!;  // Non-null assertion since we checked length
      const minuteStr = parts[1]!; // Non-null assertion since we checked length
      const hour = parseInt(hourStr, 10);
      const minute = parseInt(minuteStr, 10);
      
      if (isNaN(hour) || isNaN(minute)) {
        throw new Error(`Invalid time format: ${timeStr}`);
      }
      
      return { hour, minute };
    };

    const startTime = parseTime(start);
    const endTime = parseTime(end);

    // Create Date objects for calculation
    const startDate = new Date(2000, 0, 1, startTime.hour, startTime.minute);
    let endDate = new Date(2000, 0, 1, endTime.hour, endTime.minute);

    // Handle overnight case (end time is next day)
    if (endDate <= startDate) {
      endDate = new Date(2000, 0, 2, endTime.hour, endTime.minute);
    }

    // Calculate difference in milliseconds
    const diffMs = endDate.getTime() - startDate.getTime();
    
    // Convert to total minutes
    const totalMinutes = Math.floor(diffMs / (1000 * 60));
    
    // Extract hours and minutes
    const hours = Math.floor(totalMinutes / 60);
    const minutes = totalMinutes % 60;

    return `${hours.toString().padStart(2, '0')}:${minutes.toString().padStart(2, '0')}`;
  }

  // Helper method to parse array filters
  private static parseArrayFilter(value: any): string[] {
    if (typeof value === 'string') {
      return value.split(',')
        .map(item => item.trim())
        .filter(item => item.length > 0);
    } else if (Array.isArray(value)) {
      return value.map(item => item.toString().trim())
        .filter(item => item.length > 0);
    }
    return [];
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
}
export default new ReportUserController();