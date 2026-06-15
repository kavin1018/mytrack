import { Request, Response, NextFunction } from 'express';
import { successResponse, errorResponse, getResponse } from '@utils/responseHandler';
import { SUCCESS_MESSAGES, ERROR_MESSAGES } from '@utils/messages';
import { StatusCodes } from "@utils/statusCodes";
import { getEmployeeById } from '@utils/getEmployeebyId';
import moment from 'moment-timezone';
import Migration from '@root/models/migrations';
import UpdatedTimeInOut from '@root/models/updatedTimeInOut';
import Employee from '@root/models/employees';
import { sortMigrationCols } from '@root/constants';
import { getLoginEmployeeId, pageSortHelper } from '@root/utils/helper';
import Deduction from '@root/models/deduction';
import Daily from '@root/models/daily';
import ShiftChild from '@root/models/shiftChild';
import { getHolidayStatus } from '@root/utils/attendanceStatusHelper';
import DailyTrack from '@root/models/dailyTrack';
import { runDailyMigration } from '@root/services/dailyMigrationService';
import { runCronMigration } from '@root/services/cronMigrationService';


const EMPLOYEE_CHUNK_SIZE = 100;   // safe
const INSERT_CHUNK_SIZE = 100;

const formatDate = (date: string) => moment(date).format('YYYY-MM-DD');
const getDayOfWeek = (date: string) => moment(date).format('dddd');
const getShiftData = async (shiftCode: string, date: string) => {
  return await ShiftChild.query()
    .select('SHIFT_CODE', 'TIMEIN', 'TIMEOUT', 'WRK_HRS')
    .where('SHIFT_CODE', shiftCode)
    .where('SHIFT_DAY', String(moment(date).isoWeekday()))
    .first();
};

function calculateTotalHours(timeIn: any, timeOut: any): number {
  const inHours = Math.floor(timeIn / 100);
  const inMinutes = timeIn % 100;

  const outHours = Math.floor(timeOut / 100);
  const outMinutes = timeOut % 100;

  const inDate = new Date();
  inDate.setHours(inHours, inMinutes, 0, 0);

  const outDate = new Date();
  outDate.setHours(outHours, outMinutes, 0, 0);

  const diffMs = outDate.getTime() - inDate.getTime();
  const totalMinutes = diffMs / (1000 * 60);

  const hours = Math.floor(totalMinutes / 60);
  const minutes = Math.floor(totalMinutes % 60);

  return hours * 100 + minutes;
}

const parseTime = async (t: any) => {
  if (!t || t === 0 || t === "0" || t === "NULL" || t === null || t === undefined) return 0;

  let str = t ? String(t).trim() : '';

  // If it's a pure number like 800 or 1730, convert to "08:00" or "17:30"
  if (/^\d{3,4}$/.test(str)) {
    str = str.padStart(4, "0");
    str = `${str.slice(0, 2)}:${str.slice(2)}`;
  }

  const m = moment(str, "HH:mm", true);
  return m.isValid() ? Number(m.format("HHmm")) : 0;
};

function getDateList(start: string, end: string): string[] {
  const dates: string[] = [];
  let current = moment(start);
  const last = moment(end);

  while (current.isSameOrBefore(last, 'day')) {
    dates.push(current.format('YYYY-MM-DD'));
    current.add(1, 'day');
  }
  return dates;
};


const fetchAttendanceStatus = async (row: any,
  dateMoment: moment.Moment,
  shiftData: any) => {
  const formattedDate = dateMoment.format("YYYY-MM-DD");

  const employeeId = Number(row.EMP_CODE);
  if (isNaN(employeeId)) {
    throw new Error(`Invalid EmployeeId in DailyTrack: "${employeeId}"`);
  }

  // Default values from row
  let status = '';
  // let taStatus:string = 'InCompleted';
  let isCompleted: number = 0;

  let totalWorkingHours = null;
  let scheduledWorkingHours = null;
  let isLeaveApplied = 0;
  let leaveId = 0;
  let leaveTypeId = 0;
  let isTravelApplied = 0;
  let travelId = 0;
  let travelTypeId = 0;
  let dayStatusId = 0;
  let isEnableReason = 0;
  let isEnableJustification = 0;
  let isEnableAttachment = 0;
  let isEnableTimeIn = 0;
  let isEnableTimeOut = 0;

  const publicHolidayValues = [
    "PH",
    "PH-SHFT2",
    "PH NOON",
    "PH-SHFT2-R",
    "PH-NS 8-R",
    "PH NS",
    "PH-DS SEC",
    "PH-R",
    "PH-NS SEC",
    "PH-NH",
  ];

  const offDayValues = [
    "OFF DAY",
    "OD-SHFT1",
    "OD-SHFT2",
    "OD-R",
    "OD-DS SEC",
    "OD-NS 8-R",
    "OD-WKA1",
    "OFF DAY NS",
    "OD-NS SEC"
  ];

  const restDayValues = [
    "RD-WKA3",
    "RD-SHFT1",
    "RD-SHFT2",
    "RD-NS SEC",
    "RD-WKA1",
    "REST",
    "REST NS",
    "RD-R",
    "RD-DS SEC",
    "REST NOON",
    "RD-NS 8-R",

  ];


  const defaultStart = shiftData?.TIMEIN || 0;
  const defaultEnd = shiftData?.TIMEOUT || 0;



  const shiftIn = await parseTime(defaultStart);
  const shiftOut = await parseTime(defaultEnd);
  const timeIn = await parseTime(row.TIMEIN);
  const timeOut = await parseTime(row.TIMEOUT);

  totalWorkingHours = calculateTotalHours(row.TIMEIN, row.TIMEOUT);
  const shiftWorkingHours = (shiftData) ? shiftData.WRK_HRS : 0;
  scheduledWorkingHours = (shiftWorkingHours) ? Math.round(shiftWorkingHours * 100) : 0;




  if (timeIn == 0 && timeOut == 0 && row.SHIFT && publicHolidayValues.includes(row.SHIFT.trim())) {
    // status = "Public Holiday";
    status = await getHolidayStatus(dateMoment);
    dayStatusId = 10;
    isEnableReason = 1;
    isEnableJustification = 1;
    isEnableAttachment = 1;
    isEnableTimeIn = 1;
    isEnableTimeOut = 1;
    // taStatus = 'Completed';
    isCompleted = 1;
  } else if (timeIn == 0 && timeOut == 0 && row.SHIFT && offDayValues.includes(row.SHIFT.trim())) {
    status = "OFF DAY";
    dayStatusId = 8;
    isEnableReason = 1;
    isEnableJustification = 1;
    isEnableAttachment = 1;
    isEnableTimeIn = 1;
    isEnableTimeOut = 1;
  } else if (timeIn == 0 && timeOut == 0 && row.SHIFT && restDayValues.includes(row.SHIFT.trim())) {
    status = "REST";
    dayStatusId = 9;
    isEnableReason = 1;
    isEnableJustification = 1;
    isEnableAttachment = 1;
    isEnableTimeIn = 1;
    isEnableTimeOut = 1;
  } else if (timeIn != 0 && timeOut != 0 && timeIn > shiftIn && timeOut > shiftOut) {
    status = "Late Comer";
    dayStatusId = 5;
    isEnableReason = 0;
    isEnableJustification = 1;
    isEnableAttachment = 1;
    isEnableTimeIn = 0;
    isEnableTimeOut = 0;
  } else if (timeIn != 0 && timeOut != 0 && timeIn >= shiftIn && timeOut < shiftOut) {
    status = "Early Leaver";
    dayStatusId = 6;
    isEnableReason = 0;
    isEnableJustification = 1;
    isEnableAttachment = 1;
    isEnableTimeIn = 0;
    isEnableTimeOut = 0;
  } else if (timeIn != 0 && timeIn <= shiftIn && timeOut == 0) {// Single swipe (only check-in)
    status = "Single Swipe";
    dayStatusId = 7;
    isEnableReason = 1;
    isEnableJustification = 1;
    isEnableAttachment = 1;
    isEnableTimeIn = 0;
    isEnableTimeOut = 1;
  } else if (timeIn == 0 && timeOut != 0) {
    status = "Single Swipe";
    dayStatusId = 7;
    isEnableReason = 1;
    isEnableJustification = 1;
    isEnableAttachment = 1;
    isEnableTimeIn = 1;
    isEnableTimeOut = 1;
  } else if (timeIn != 0 && timeOut == 0) {
    status = "Single Swipe";
    dayStatusId = 7;
    isEnableReason = 1;
    isEnableJustification = 1;
    isEnableAttachment = 1;
    isEnableTimeIn = 1;
    isEnableTimeOut = 1;
  } else if (timeIn != 0 && timeOut != 0 && totalWorkingHours < scheduledWorkingHours) {
    status = "Insufficient Working Hours";
    dayStatusId = 2;
    isEnableReason = 0;
    isEnableJustification = 1;
    isEnableAttachment = 1;
    isEnableTimeIn = 1;
    isEnableTimeOut = 1;
  } else if (timeIn != 0 && timeOut != 0 && timeIn <= shiftIn && timeOut >= shiftOut) {
    status = "Present";
    // taStatus = "Completed";
    isCompleted = 1;
    dayStatusId = 11;
    isEnableReason = 0;
    isEnableJustification = 0;
    isEnableAttachment = 0;
    isEnableTimeIn = 0;
    isEnableTimeOut = 0;
  } else if (timeIn != 0 && timeOut != 0 && row.SHIFT && publicHolidayValues.includes(row.SHIFT.trim())) {
    status = "Present";
    // taStatus = "Completed";
    isCompleted = 1;
    dayStatusId = 11;
    isEnableReason = 0;
    isEnableJustification = 0;
    isEnableAttachment = 0;
    isEnableTimeIn = 0;
    isEnableTimeOut = 0;
  } else if (timeIn != 0 && timeOut != 0 && row.SHIFT && offDayValues.includes(row.SHIFT.trim())) {
    status = "Present";
    // taStatus = "Completed";
    isCompleted = 1;
    dayStatusId = 11;
    isEnableReason = 0;
    isEnableJustification = 0;
    isEnableAttachment = 0;
    isEnableTimeIn = 0;
    isEnableTimeOut = 0;
  } else if (timeIn != 0 && timeOut != 0 && row.SHIFT && restDayValues.includes(row.SHIFT.trim())) {
    status = "Present";
    // taStatus = "Completed";
    isCompleted = 1;
    dayStatusId = 11;
    isEnableReason = 0;
    isEnableJustification = 0;
    isEnableAttachment = 0;
    isEnableTimeIn = 0;
    isEnableTimeOut = 0;
  } else {
    status = 'Absent';
    dayStatusId = 1;
    isEnableReason = 1;
    isEnableJustification = 1;
    isEnableAttachment = 1;
    isEnableTimeIn = 1;
    isEnableTimeOut = 1;
  }



  // // Final UI controls
  // const statusControls = await getStatusControls(status);

  return {
    status,
    // taStatus,
    isCompleted,
    // reason: statusControls.reason,
    // justification: statusControls.justification,
    // attachment: statusControls.attachment,
    trackedWorkingHours: totalWorkingHours,
    scheduledWorkingHours: scheduledWorkingHours,
    leaveId,
    leaveTypeId,
    travelId,
    travelTypeId,
    dayStatusId,
    isEnableTimeIn,
    isEnableTimeOut,
    isEnableReason,
    isEnableJustification,
    isEnableAttachment,
  };
}


class MigrationController {

  public async getAllMigration(req: Request, res: Response, next: NextFunction): Promise<void> {
    try {

      const { type } = req.query;

      if (!type) {
        res.status(StatusCodes.BAD_REQUEST).json(
          errorResponse(
            ERROR_MESSAGES.REQUIRED,
            "type is required",
            StatusCodes.BAD_REQUEST
          )
        );

      }

      const migrations = await Migration.query()
        .where('Status', 1)
        .where('Type', Number(type))
        .orderBy('CreatedDate', 'desc');



      // Format records with employee details
      const data = migrations.map((record, index) => ({
        ...record,
        CreatedDateFormat: migrations[index]?.CreatedDate,
        ModifiedDateFormat: migrations[index]?.ModifiedDate,
      }));
      res.status(StatusCodes.OK).json({
        status: "success",
        message: SUCCESS_MESSAGES.DAILY.RETRIEVED,
        statusCode: StatusCodes.OK,
        totalCount: data.length,
        data: data
      });

    } catch (error) {

      next(error);

    }
  }

  public async getAllGeneratedDailyData(
    req: Request,
    res: Response,
    next: NextFunction
  ): Promise<void> {
    try {
      const {
        employeeIds,
        sapdName,
        costCentreCode,
        sftpActive,
        eTypes,
        startDate,
        endDate,
        keyword
      } = req.query as {
        employeeIds?: string;
        sapdName?: string;
        costCentreCode?: string;
        sftpActive?: string;
        eTypes?: string;
        startDate?: string;
        endDate?: string;
        keyword?: string;

      };

      // Get pagination and sorting parameters
      const { pageNumber, perPage, offset, sortColumn, sortOrder } = pageSortHelper(req.query, sortMigrationCols);

      const MAX_SQL_PARAMS = 2000; //  SQL Server hard limit protection

      if (!startDate || !endDate) {
        res.status(StatusCodes.BAD_REQUEST).json(
          errorResponse(ERROR_MESSAGES.REQUIRED, "startDate and endDate are required", StatusCodes.BAD_REQUEST)
        );
        return;
      }

      /* -------------------------------------------------------
         STEP 1: COLLECT EMPLOYEE FILTER IDS (IN MEMORY)
      ------------------------------------------------------- */

      let finalEmployeeIds: number[] | undefined;

      const intersect = (a: number[], b: number[]) =>
        a.filter(id => b.includes(id));

      // 1️ employeeIds from request
      if (employeeIds) {
        const parsedIds = MigrationController.parseArrayFilter(employeeIds);
        finalEmployeeIds = parsedIds
          .map((id: string) => Number(id))
          .filter((id: number) => Number.isFinite(id));
      }

      // 2️ SAPD Name filter
      if (sapdName) {


        const sapdEmployees = await Employee.query()
          .select('Employee.EmployeeId')
          .where('Employee.SAPDName', sapdName);

        const sapdEmployeeIds = sapdEmployees.map(e => Number(e.EmployeeId));



        finalEmployeeIds = finalEmployeeIds
          ? intersect(finalEmployeeIds, sapdEmployeeIds)
          : sapdEmployeeIds;
      }

      // 3️ Cost Centre filter
      if (costCentreCode) {


        const ccnEmployees = await Employee.query()
          .select('Employee.EmployeeId')
          .innerJoin(
            'CostCentreNew as ccn',
            'Employee.CostCentreCode',
            'ccn.OldCostCentreCode'
          )
          .where('ccn.CostCentreCode', costCentreCode);

        const ccnEmployeeIds = ccnEmployees.map(e => Number(e.EmployeeId));



        finalEmployeeIds = finalEmployeeIds
          ? intersect(finalEmployeeIds, ccnEmployeeIds)
          : ccnEmployeeIds;
      }

      // 4 sFTPActive filter
      if ([0, 1].includes(Number(sftpActive))) {
        const sftpEmployees = await Employee.query()
          .select('Employee.EmployeeId')
          .where('Employee.sFTPActive', Number(sftpActive));

        const sftpEmployeeIds = sftpEmployees.map(e => Number(e.EmployeeId));



        finalEmployeeIds = finalEmployeeIds
          ? intersect(finalEmployeeIds, sftpEmployeeIds)
          : sftpEmployeeIds;
      }

      if (eTypes) {

        let eTypesArr: string[] = [];
        if (typeof eTypes === 'string') {
          eTypesArr = eTypes.split(',').map((id) => id.trim());
        } else if (Array.isArray(eTypes)) {
          eTypesArr = eTypes as string[];
        }

        const eTypeEmployees = await Employee.query()
          .select('Employee.EmployeeId')
          .whereIn('Employee.eType', eTypesArr);

        const eTypeEmployeeIds = eTypeEmployees.map(e => Number(e.EmployeeId));



        finalEmployeeIds = finalEmployeeIds
          ? intersect(finalEmployeeIds, eTypeEmployeeIds)
          : eTypeEmployeeIds;
      }

      //  CRITICAL FIX: PROTECT SQL SERVER PARAMETER LIMIT
      if (finalEmployeeIds && finalEmployeeIds.length > MAX_SQL_PARAMS) {
        finalEmployeeIds = finalEmployeeIds.slice(0, MAX_SQL_PARAMS);
      }

      /* -------------------------------------------------------
         STEP 2: MAIN QUERY
      ------------------------------------------------------- */

      let query = Daily.query()
        .alias('A')
        .select([
          'A.DATE',
          'A.EMP_CODE as EMP_CODE',
          'A.EMP_CODE as EmployeeId',
          'A.TIMEIN as TimeIn',
          'A.TIMEOUT as TimeOut',
          'A.REASON as Reason',
          'A.SHIFT',

        ])
        // .whereBetween('DATE', [startDate, endDate])
        .whereBetween('A.DATE', [startDate + ' 00:00:00.000', endDate + ' 23:59:59.000']);


      /* -------------------------------------------------------
         STEP 3: APPLY SINGLE SAFE WHERE IN
      ------------------------------------------------------- */

      if (finalEmployeeIds) {
        query.whereIn('A.EMP_CODE', finalEmployeeIds);
      }



      /* -------------------------------------------------------
         STEP 4: FETCH TRACKING DATA
      ------------------------------------------------------- */

      // Apply sorting
      query = query.orderBy('A.EMP_CODE', sortOrder);

      query = query.offset(offset).limit(perPage);

      const results = await query;


      if (results.length === 0) {
        res.status(StatusCodes.OK).json({
          status: 'success',
          message: SUCCESS_MESSAGES.DAILY.RETRIEVED,
          statusCode: StatusCodes.OK,
          totalCount: 0,
          data: []
        });
        return;
      }

      /* -------------------------------------------------------
         STEP 5: FETCH EMPLOYEE DETAILS
      ------------------------------------------------------- */

      const arrEmployeeIds = [...new Set(results.map(r => Number(r.EMP_CODE)))];

      const employees = await Employee.query()
        .select([
          'Employee.EmployeeId',
          'Employee.Name',
          'Employee.SAPDName',
          'Employee.SAPDCode',
          'Employee.eType',
          'Employee.sFTPActive',
          'ccn.CostCentreCode',
          'ccn.Description as CostCentreName',
          'Employee.DateJoin as DateJoin',
          'Employee.DateEnd as DateEnd',
          'Employee.StaffType as StaffType',
          'Employee.eGroup as eGroup',
          'Employee.Grade as Grade'
        ])
        .leftJoin(
          'CostCentreNew as ccn',
          'Employee.CostCentreCode',
          'ccn.OldCostCentreCode'
        )
        .whereIn('Employee.EmployeeId', arrEmployeeIds);

      const employeeMap = new Map<number, any>(
        employees.map(e => [Number(e.EmployeeId), e])
      );

      /* -------------------------------------------------------
         STEP 6: ENRICH RESULTS
      ------------------------------------------------------- */
      const enrichedResults: any[] = [];
      for (const r of results) {
        const emp = employeeMap.get(Number(r.EmployeeId));
        const formattedDate = formatDate(r.DATE);
        const dayOfWeek = getDayOfWeek(r.DATE);
        const shiftData = await getShiftData(r.SHIFT, r.DATE);
        // console.log('shiftData',shiftData)
        const defaultStart = shiftData?.TIMEIN || 0;
        const defaultEnd = shiftData?.TIMEOUT || 0;

        // const { TIMEIN: timeIn, TIMEOUT: timeOut } = r;
        // console.log('r',r);


        const attendanceStatus = await fetchAttendanceStatus(r, moment(r.DATE), shiftData);

        console.log('attendanceStatus', attendanceStatus);
        const {
          status,
          // reason: ReasonStatus,
          // justification: JustificationStatus,
          // attachment: AttachmentStatus,
          scheduledWorkingHours,
          trackedWorkingHours,
          dayStatusId,
          isEnableTimeIn,
          isEnableTimeOut,
          isEnableReason,
          isEnableJustification,
          isEnableAttachment,
        } = attendanceStatus;

        enrichedResults.push({
          // ...r,
          date: formattedDate,
          employeeId: Number(r.EMP_CODE),
          shift: r.SHIFT || '',
          trackTimeIn: r.TIMEIN || '',
          trackTimeOut: r.TIMEOUT || '',
          reason: r.REASON || '',
          scheduledWorkingHours,
          trackedWorkingHours,
          isEnableTimeIn,
          isEnableTimeOut,
          isEnableReason,
          isEnableJustification,
          isEnableAttachment,
          dayOfWeek,
          shiftTimeIn: defaultStart,
          shiftTimeOut: defaultEnd,
          trackStatus: status,
          dayStatusId: dayStatusId,
          sapdCode: emp?.SAPDCode || null,
          sapdName: emp?.SAPDName || null,
          name: emp?.Name || null,
          costCentreCode: emp?.CostCentreCode || null,
          costCentreName: emp?.CostCentreName || null,
          eType: emp?.eType || null,
          sFTPActive: emp?.sFTPActive ? ((emp?.sFTPActive == 1) ? 1 : 0) : null,
          group: emp?.eGroup || '',
          grade: emp?.Grade || '',
          trackDayStatusId: dayStatusId || 0,
          incompleteStatusId: (dayStatusId == 1) ? 11 : 0,
        });
      }

      /* -------------------------------------------------------
         STEP 7: RESPONSE
      ------------------------------------------------------- */

      res.status(StatusCodes.OK).json(
        getResponse(
          'Daily Migration retrieved successfully',
          enrichedResults,
          StatusCodes.OK,
          pageNumber,
          perPage,
          enrichedResults.length,
          keyword,
          sortColumn,
          sortOrder
        )
      );



    } catch (error) {
      next(error);
    }
  }


  public async createAllGeneratedDailyData(
    req: Request,
    res: Response,
    next: NextFunction
  ): Promise<void> {
    try {
      const {
        employeeIds,
        sapdName,
        costCentreCode,
        sftpActive,
        eTypes,
        startDate,
        endDate,
      } = req.body;

      if (!startDate || !endDate) {
        res.status(StatusCodes.BAD_REQUEST).json({
          message: "startDate and endDate are required",
        });
        return;
      }

      await runDailyMigration({
        employeeIds,
        sapdName,
        costCentreCode,
        sftpActive,
        eTypes,
        startDate,
        endDate,
      });

      res.status(StatusCodes.OK).json({
        message: "Daily data migrated successfully",
      });
    } catch (err) {
      next(err);
    }
  }

  public async runCronMigrationByDateRange(
    req: Request,
    res: Response,
    next: NextFunction
  ): Promise<void> {
    try {
      const { startDate, endDate, eType } = req.body as {
        startDate?: string;
        endDate?: string;
        eType?: any;
      };

      // --- Validation ---
      const eTypes = MigrationController.parseArrayFilter(eType);

      if (!startDate || !endDate || eTypes.length === 0) {
        res.status(StatusCodes.BAD_REQUEST).json(
          errorResponse(
            ERROR_MESSAGES.REQUIRED,
            'startDate, endDate, and eType (multiselect string or array) are required',
            StatusCodes.BAD_REQUEST
          )
        );
        return;
      }

      const DATE_REGEX = /^\d{4}-\d{2}-\d{2}$/;
      if (!DATE_REGEX.test(startDate) || !DATE_REGEX.test(endDate)) {
        res.status(StatusCodes.BAD_REQUEST).json(
          errorResponse(
            ERROR_MESSAGES.BAD_REQUEST,
            'startDate and endDate must be in YYYY-MM-DD format',
            StatusCodes.BAD_REQUEST
          )
        );
        return;
      }

      if (moment(endDate).isBefore(moment(startDate))) {
        res.status(StatusCodes.BAD_REQUEST).json(
          errorResponse(
            ERROR_MESSAGES.BAD_REQUEST,
            'endDate must be greater than or equal to startDate',
            StatusCodes.BAD_REQUEST
          )
        );
        return;
      }

      // --- Run the cron migration logic ---
      await runCronMigration({ startDate, endDate, eTypes });

      res.status(StatusCodes.OK).json({
        status: 'success',
        statusCode: StatusCodes.OK,
        message: `Daily data migration completed successfully for ${startDate} to ${endDate} (eTypes: ${eTypes.join(', ')})`,
      });
    } catch (err) {
      next(err);
    }
  }

  // public async createAllGeneratedDailyData(
  //   req: Request,
  //   res: Response,
  //   next: NextFunction
  // ): Promise<void> {
  // try {

  //   const numericLoginEmployeeId = Number(getLoginEmployeeId(res));
  //   const {      
  //     employeeIds,
  //     sapdName,
  //     costCentreCode,
  //     sftpActive,
  //     eTypes,
  //     startDate,
  //     endDate,
  //     keyword
  //   } = req.body as { 
  //                       employeeIds?: string; 
  //                       sapdName?:string; 
  //                       costCentreCode?:string; 
  //                       sftpActive?:string; 
  //                       eTypes?:string; 
  //                       startDate?: string; 
  //                       endDate?: string; 
  //                       keyword?: string;
  //                     };

  //   // Get pagination and sorting parameters


  //   const MAX_SQL_PARAMS = 2000; //  SQL Server hard limit protection

  //    if (!startDate || !endDate) {
  //       res.status(StatusCodes.BAD_REQUEST).json(
  //         errorResponse(ERROR_MESSAGES.REQUIRED, "startDate and endDate are required", StatusCodes.BAD_REQUEST)
  //       );
  //       return;
  //     }

  //     const queryMigrationLog = Migration.query()
  //                             .where('Type', 1)
  //                             .where('StartDate','>=', startDate)
  //                             .where('EndDate', '<=', endDate)
  //                             .where('SAPDName', String(sapdName))
  //                             .where('CostCentreCode', String(costCentreCode))
  //                             .where('sFTPActive', Number(sftpActive))

  //                              const migration = await queryMigrationLog
  //                             .where('Status',1)                              
  //                             .first(); 


  //       if(migration){
  //           res.status(StatusCodes.BAD_REQUEST).json(
  //             errorResponse(
  //               ERROR_MESSAGES.BAD_REQUEST,
  //               "Migration already performed for the given criteria", 
  //               StatusCodes.BAD_REQUEST
  //             )
  //           );
  //         return;
  //       }

  //   let employeeQuery = Employee.query()
  //     .select([
  //       'Employee.EmployeeId',
  //       'Employee.Name',
  //       'Employee.SAPDName',
  //       'Employee.SAPDCode',
  //       'Employee.eType',
  //       'Employee.sFTPActive',
  //       'ccn.CostCentreCode',
  //       'ccn.Description as CostCentreName',
  //       'Employee.DateJoin as DateJoin',
  //       'Employee.DateEnd as DateEnd',
  //       'Employee.StaffType as StaffType',
  //       'Employee.eGroup as eGroup',
  //       'Employee.Grade as Grade'           
  //     ])
  //     .leftJoin(
  //       'CostCentreNew as ccn',
  //       'Employee.CostCentreCode',
  //       'ccn.OldCostCentreCode'
  //     )

  //     if(employeeIds && employeeIds !== 'All'){
  //        const employeeIdArray = employeeIds
  //           .split(',')
  //           .map(id => id.trim())
  //           .filter(id => id && id !== 'undefined' && id !== 'null');

  //         employeeQuery = employeeQuery.whereIn('Employee.EmployeeId', employeeIdArray);
  //     }

  //     if (eTypes && eTypes !== 'All') {
  //       const eTypeArray = eTypes
  //           .split(',')
  //           .map(id => id.trim())
  //           .filter(id => id && id !== 'undefined' && id !== 'null');

  //         employeeQuery = employeeQuery.whereIn('Employee.eType', eTypeArray);
  //   }


  //   // 2️ SAPD Name filter
  //   if (sapdName && sapdName !== 'undefined') {
  //       employeeQuery = employeeQuery.where('Employee.SAPDName', String(sapdName));     
  //   }

  //   // 3️ Cost Centre filter
  //   if (costCentreCode) {      
  //     employeeQuery = employeeQuery.where('ccn.CostCentreCode', String(costCentreCode));     

  //   }

  //   // 4 sFTPActive filter
  //   if ([0, 1].includes(Number(sftpActive))) {
  //     employeeQuery = employeeQuery.where('Employee.sFTPActive', Number(sftpActive));
  //   }

  //   const employees = await employeeQuery;


  //   if(employees.length === 0){
  //       res.status(StatusCodes.BAD_REQUEST).json(
  //         errorResponse(
  //           ERROR_MESSAGES.BAD_REQUEST,
  //           "No employees found for the given criteria", 
  //           StatusCodes.BAD_REQUEST
  //         )
  //       );
  //     return;
  //   }


  //   /* -------------------------------------------------------
  //      STEP 2: MAIN QUERY
  //   ------------------------------------------------------- */


  //   for (const emp of employees) {


  //   let query = Daily.query()
  //     .alias('A')
  //     .select([
  //       'A.DATE',
  //       'A.EMP_CODE as EMP_CODE',
  //       'A.EMP_CODE as EmployeeId',
  //       'A.TIMEIN as TimeIn',
  //       'A.TIMEOUT as TimeOut',
  //       'A.REASON as Reason',
  //       'A.SHIFT',

  //     ])      
  //     // .whereBetween('DATE', [startDate, endDate])
  //     .whereBetween('A.DATE', [startDate+' 00:00:00.000', endDate+' 23:59:59.000'])   
  //     .where('A.EMP_CODE', emp.EmployeeId);
  //   /* -------------------------------------------------------
  //      STEP 4: FETCH TRACKING DATA
  //   ------------------------------------------------------- */

  // // Apply sorting
  //   query = query.orderBy('A.EMP_CODE', 'DESC');


  //   const results = await query;  


  //   /* -------------------------------------------------------
  //      STEP 6: ENRICH RESULTS
  //   ------------------------------------------------------- */

  //     if (results.length !== 0) {
  //   for (const r of results) {

  //     const sFTPActive = (emp.sFTPActive) ? 1 :0;
  //     const formattedDate = formatDate(r.DATE);
  //     const dayOfWeek = getDayOfWeek(r.DATE);
  //     const shiftData = await getShiftData(r.SHIFT, r.DATE);
  //     // console.log('shiftData',shiftData)
  //     const defaultStart = shiftData?.TIMEIN || 0;
  //     const defaultEnd = shiftData?.TIMEOUT || 0;

  //     const { TIMEIN: timeIn, TIMEOUT: timeOut } = r;
  //     // console.log('r',r);


  //     const attendanceStatus = await fetchAttendanceStatus(r, moment(r.DATE), shiftData);

  //     const {
  //             status,
  //             // reason: ReasonStatus,
  //             // justification: JustificationStatus,
  //             // attachment: AttachmentStatus,
  //             scheduledWorkingHours,
  //             trackedWorkingHours,             
  //             dayStatusId,
  //             isEnableTimeIn,
  //             isEnableTimeOut,
  //             isEnableReason,
  //             isEnableJustification,
  //             isEnableAttachment,
  //           } = attendanceStatus;

  //           const insertPayload = {
  //                         EmployeeId: emp.EmployeeId,
  //                         Name: emp.Name,
  //                         eType: emp.eType,
  //                         StaffType: (emp.StaffType)?emp.StaffType:0,
  //                         sFTPActive: sFTPActive,
  //                         Date: formattedDate,
  //                         Day: dayOfWeek,
  //                         ShiftTimeIn: Number(defaultStart),
  //                         ShiftTimeOut: Number(defaultEnd),
  //                         Shift: r.SHIFT || '',
  //                         Group: emp.eGroup || '',
  //                         Grade: emp.Grade || '',
  //                         TrackTimeIn: Number(timeIn) || 0,
  //                         TrackTimeOut: Number(timeOut) || 0,
  //                         TrackStatus: status,
  //                         Status: 1,
  //                         TrackedWorkingHours: trackedWorkingHours || 0,
  //                         ScheduledWorkingHours: scheduledWorkingHours || 0,
  //                         IsEnableReason: isEnableReason,
  //                         IsEnableAttachment: isEnableAttachment,
  //                         IsEnableJustification: isEnableJustification,
  //                         IsEnableTimeIn: isEnableTimeIn,
  //                         IsEnableTimeOut: isEnableTimeOut,              
  //                         // LeaveId: leaveId || 0,
  //                         // LeaveTypeId: leaveTypeId || 0,
  //                         // TravelId: travelId || 0,
  //                         // TravelTypeId: travelTypeId || 0,
  //                         DayStatusId: dayStatusId || 0,
  //                         TrackDayStatusId: dayStatusId || 0,
  //                         IncompleteStatusId: (dayStatusId == 1)?11:0,
  //                         SAPDCode: emp.SAPDCode || '',
  //                         SAPDName: emp.SAPDName || '',
  //                         CostCentreCode: emp.CostCentreCode || '',
  //                         CostCentreName: emp.CostCentreName || '',
  //                       };

  //                       const existingTrack = await DailyTrack.query()
  //                         .where('Date', formattedDate)
  //                         .where('EmployeeId', emp.EmployeeId)
  //                         .first();

  //                       if (existingTrack) {
  //                         const updated = await existingTrack.$query().patchAndFetch(insertPayload);
  //                         console.log(`Updated: ${emp.EmployeeId} | ${formattedDate}`);
  //                       } else {
  //                         const inserted = await DailyTrack.query().insert(insertPayload);
  //                         console.log(`Created: ${emp.EmployeeId} | ${formattedDate}`);
  //                       }


  //     }
  //   }
  // }


  //   const insertMigrationLog = {
  //                         Type: 1,
  //                         EmployeeIds: (employeeIds)?String(employeeIds):'All',
  //                         SAPDName: (sapdName)?String(sapdName):'All',
  //                         CostCentreCode: (costCentreCode)?String(costCentreCode):'All',
  //                         sFTPActive: (sftpActive)?Number(sftpActive):0,
  //                         eTypes: (eTypes)?String(eTypes):'All',
  //                         StartDate: startDate || '',
  //                         EndDate: endDate || '',
  //                         Status: 1,
  //                         CreatedBy: numericLoginEmployeeId,
  //                         CreatedDate: moment().format('YYYY-MM-DD HH:mm:ss'),
  //                         ModifiedBy: numericLoginEmployeeId,
  //                         ModifiedDate: moment().format('YYYY-MM-DD HH:mm:ss'),
  //                       };


  //       const migrationLog = await Migration.query().insert(insertMigrationLog);


  //   /* -------------------------------------------------------
  //      STEP 7: RESPONSE
  //   ------------------------------------------------------- */

  //   res.status(StatusCodes.OK).json(
  //       successResponse(
  //         'Daily Data Migrated successfully',
  //         null,
  //         StatusCodes.OK         
  //       )
  //     );



  // } catch (error) {
  //   next(error);
  // }
  // }


  // public async createAllGeneratedDailyData(
  //   req: Request,
  //   res: Response,
  //   next: NextFunction
  // ): Promise<void> {
  //   try {
  //     const numericLoginEmployeeId = Number(getLoginEmployeeId(res));

  //     const {
  //       employeeIds,
  //       sapdName,
  //       costCentreCode,
  //       sftpActive,
  //       eTypes,
  //       startDate,
  //       endDate
  //     } = req.body;

  //     if (!startDate || !endDate) {
  //       res.status(400).json({ message: 'startDate and endDate are required' });
  //       return;
  //     }

  //     /* -------------------------------------------------------
  //        STEP 1: FETCH EMPLOYEES (ONCE)
  //     ------------------------------------------------------- */

  //     let employeeQuery = Employee.query()
  //       .select([
  //         'Employee.EmployeeId',
  //         'Employee.Name',
  //         'Employee.eType',
  //         'Employee.StaffType',
  //         'Employee.SAPDCode',
  //         'Employee.SAPDName',
  //         'Employee.sFTPActive',
  //         'Employee.eGroup',
  //         'Employee.Grade',
  //         'ccn.CostCentreCode',
  //         'ccn.Description as CostCentreName',
  //       ])
  //       .leftJoin(
  //         'CostCentreNew as ccn',
  //         'Employee.CostCentreCode',
  //         'ccn.OldCostCentreCode'
  //       );

  //     if (employeeIds && employeeIds !== 'All') {
  //       employeeQuery.whereIn(
  //         'Employee.EmployeeId',
  //         employeeIds.split(',').map((id: string) => id.trim())
  //       );
  //     }

  //     if (eTypes && eTypes !== 'All') {
  //       employeeQuery.whereIn(
  //         'Employee.eType',
  //         eTypes.split(',').map((e: string) => e.trim())
  //       );
  //     }

  //     if (sapdName) employeeQuery.where('Employee.SAPDName', sapdName);
  //     if (costCentreCode) employeeQuery.where('ccn.CostCentreCode', costCentreCode);
  //     if ([0, 1].includes(Number(sftpActive))) {
  //       employeeQuery.where('Employee.sFTPActive', Number(sftpActive));
  //     }

  //     const employees = await employeeQuery;

  //     if (!employees.length) {
  //       res.status(400).json({ message: 'No employees found' });
  //       return;
  //     }

  //     // Map for O(1) lookup
  //     const employeeMap = new Map<string, any>();
  //     employees.forEach(e => employeeMap.set(String(e.EmployeeId).trim(), e));

  //     const employeeIdsList = employees.map(e => e.EmployeeId);
  //     /* -------------------------------------------------------
  //        STEP 2: DATE-BASED PROCESSING
  //     ------------------------------------------------------- */

  //     const dates = getDateList(startDate, endDate);


  //       for (const date of dates) {

  //         for (let i = 0; i < employeeIdsList.length; i += EMPLOYEE_CHUNK_SIZE) {
  //           const empChunk = employeeIdsList.slice(i, i + EMPLOYEE_CHUNK_SIZE);
  //           const dailyRows = await Daily.query()
  //             .alias('A')
  //             .select([
  //               'A.DATE',
  //               'A.EMP_CODE as EmployeeId',
  //               'A.EMP_CODE as EMP_CODE',
  //               'A.TIMEIN',
  //               'A.TIMEOUT',
  //               'A.REASON',
  //               'A.SHIFT',
  //             ])
  //             .where('A.DATE', '>=', `${date} 00:00:00.000`)
  //             .where('A.DATE', '<=', `${date} 23:59:59.999`)
  //             .whereIn('A.EMP_CODE', empChunk);
  //           // console.log('dailyRows',dailyRows.length);
  //           if (!dailyRows.length) continue;

  //           const formattedDate = date;
  //           const inserts: any[] = [];
  //           const updates: any[] = [];

  //           // Preload existing tracks
  //           const existingTracks = await DailyTrack.query()
  //             .where('Date', formattedDate)
  //             .whereIn('EmployeeId', empChunk);

  //           const trackMap = new Map(
  //             existingTracks.map(t => [`${t.EmployeeId}_${formattedDate}`, t])
  //           );

  //           //  console.log('trackMap',trackMap);
  //           for (const r of dailyRows) {
  //             const emp = employeeMap.get(String(r.EmployeeId).trim());
  //             // console.log('emp',emp);
  //             if (!emp) continue;
  //             console.log('emp',emp.EmployeeId);
  //             console.log('Date',r.DATE);
  //             const shiftData = await getShiftData(r.SHIFT, r.DATE);
  //             const attendance = await fetchAttendanceStatus(
  //               r,
  //               moment(r.DATE),
  //               shiftData
  //             );

  //             const payload = {
  //               EmployeeId: emp.EmployeeId,
  //               Name: emp.Name,
  //               eType: emp.eType,
  //               StaffType: emp.StaffType || 0,
  //               sFTPActive: emp.sFTPActive ? 1 : 0,
  //               Date: formattedDate,
  //               Shift: r.SHIFT || '',
  //               TrackTimeIn: Number(r.TIMEIN) || 0,
  //               TrackTimeOut: Number(r.TIMEOUT) || 0,
  //               TrackStatus: attendance.status,
  //               TrackedWorkingHours: attendance.trackedWorkingHours || 0,
  //               ScheduledWorkingHours: attendance.scheduledWorkingHours || 0,
  //               DayStatusId: attendance.dayStatusId || 0,
  //               Status: 1,
  //             };

  //             const key = `${emp.EmployeeId}_${formattedDate}`;
  //             // console.log('key',key);
  //             if (trackMap.has(key)) {
  //               updates.push({ DailyTrackId: trackMap.get(key)?.DailyTrackId, payload });
  //             } else {
  //               inserts.push(payload);
  //             }
  //           }

  //           // Bulk insert
  //           for (let k = 0; k < inserts.length; k += INSERT_CHUNK_SIZE) {
  //             await DailyTrack.query().insert(
  //               inserts.slice(k, k + INSERT_CHUNK_SIZE)
  //             );
  //           }

  //           // Updates
  //           for (const u of updates) {
  //             await DailyTrack.query()
  //               .where('DailyTrackId', u.DailyTrackId)
  //               .patch(u.payload);
  //           }
  //         }
  //       }

  //       /* -------------------------------------------------------
  //          STEP 3: MIGRATION LOG
  //       ------------------------------------------------------- */

  //       await Migration.query().insert({
  //         Type: 1,
  //         EmployeeIds: employeeIds || 'All',
  //         SAPDName: sapdName || 'All',
  //         CostCentreCode: costCentreCode || 'All',
  //         sFTPActive: sftpActive || 0,
  //         eTypes: eTypes || 'All',
  //         StartDate: startDate,
  //         EndDate: endDate,
  //         Status: 1,
  //         CreatedBy: numericLoginEmployeeId,
  //         CreatedDate: moment().format('YYYY-MM-DD HH:mm:ss'),
  //       });


  //     res.status(200).json({
  //       message: 'Daily Data Migrated successfully'
  //     });

  //   } catch (error) {
  //     next(error);
  //   }
  // }



  public async getAllGeneratedUTIOData(
    req: Request,
    res: Response,
    next: NextFunction
  ): Promise<void> {
    try {
      const {
        employeeIds,
        sapdName,
        costCentreCode,
        sftpActive,
        eTypes,
        taStatus,
        startDate,
        endDate,
        keyword
      } = req.query as {
        employeeIds?: string;
        sapdName?: string;
        costCentreCode?: string;
        sftpActive?: string;
        eTypes?: string;
        taStatus?: string;
        startDate?: string;
        endDate?: string;
        keyword?: string;
      };

      // Get pagination and sorting parameters
      const { pageNumber, perPage, offset, sortColumn, sortOrder } = pageSortHelper(req.query, sortMigrationCols);

      const MAX_SQL_PARAMS = 2000; //  SQL Server hard limit protection

      if (!startDate || !endDate) {
        res.status(StatusCodes.BAD_REQUEST).json(
          errorResponse(ERROR_MESSAGES.REQUIRED, "startDate and endDate are required", StatusCodes.BAD_REQUEST)
        );
        return;
      }


      const start = moment(startDate, 'YYYY-MM-DD', true);
      const end = moment(endDate, 'YYYY-MM-DD', true);

      /* -------------------------------------------------------
        STEP 1: COLLECT EMPLOYEE FILTER IDS (IN MEMORY)
      ------------------------------------------------------- */

      let finalEmployeeIds: number[] | undefined;

      const intersect = (a: number[], b: number[]) =>
        a.filter(id => b.includes(id));

      // 1️ employeeIds from request
      if (employeeIds) {
        const parsedIds = MigrationController.parseArrayFilter(employeeIds);
        finalEmployeeIds = parsedIds
          .map((id: string) => Number(id))
          .filter((id: number) => Number.isFinite(id));
      }

      // 2️ SAPD Name filter
      if (sapdName) {

        const sapdEmployees = await Employee.query()
          .select('Employee.EmployeeId')
          .where('Employee.SAPDName', String(sapdName));

        const sapdEmployeeIds = sapdEmployees.map(e => Number(e.EmployeeId));

        if (sapdEmployeeIds.length === 0) {
          res.status(StatusCodes.OK).json({
            status: 'success',
            message: SUCCESS_MESSAGES.DAILY.RETRIEVED,
            statusCode: StatusCodes.OK,
            totalCount: 0,
            data: []
          });
          return;
        }

        finalEmployeeIds = finalEmployeeIds
          ? intersect(finalEmployeeIds, sapdEmployeeIds)
          : sapdEmployeeIds;
      }

      // 3️ Cost Centre filter
      if (costCentreCode) {


        const ccnEmployees = await Employee.query()
          .select('Employee.EmployeeId')
          .innerJoin(
            'CostCentreNew as ccn',
            'Employee.CostCentreCode',
            'ccn.OldCostCentreCode'
          )
          .where('ccn.CostCentreCode', costCentreCode);

        const ccnEmployeeIds = ccnEmployees.map(e => Number(e.EmployeeId));

        if (ccnEmployeeIds.length === 0) {
          res.status(StatusCodes.OK).json({
            status: 'success',
            message: SUCCESS_MESSAGES.DAILY.RETRIEVED,
            statusCode: StatusCodes.OK,
            totalCount: 0,
            data: []
          });
          return;
        }

        finalEmployeeIds = finalEmployeeIds
          ? intersect(finalEmployeeIds, ccnEmployeeIds)
          : ccnEmployeeIds;
      }

      // 4 sFTPActive filter
      if ([0, 1].includes(Number(sftpActive))) {
        const sftpEmployees = await Employee.query()
          .select('Employee.EmployeeId')
          .where('Employee.sFTPActive', Number(sftpActive));

        const sftpEmployeeIds = sftpEmployees.map(e => Number(e.EmployeeId));

        if (sftpEmployeeIds.length === 0) {
          res.status(StatusCodes.OK).json({
            status: 'success',
            message: SUCCESS_MESSAGES.DAILY.RETRIEVED,
            statusCode: StatusCodes.OK,
            totalCount: 0,
            data: []
          });
          return;
        }

        finalEmployeeIds = finalEmployeeIds
          ? intersect(finalEmployeeIds, sftpEmployeeIds)
          : sftpEmployeeIds;
      }

      if (eTypes) {
        let eTypesArr: string[] = [];
        if (typeof eTypes === 'string') {
          eTypesArr = eTypes.split(',').map((id) => id.trim());
        } else if (Array.isArray(eTypes)) {
          eTypesArr = eTypes as string[];
        }

        const eTypeEmployees = await Employee.query()
          .select('Employee.EmployeeId')
          .whereIn('Employee.eType', eTypesArr);

        const eTypeEmployeeIds = eTypeEmployees.map(e => Number(e.EmployeeId));

        if (eTypeEmployeeIds.length === 0) {
          res.status(StatusCodes.OK).json({
            status: 'success',
            message: SUCCESS_MESSAGES.DAILY.RETRIEVED,
            statusCode: StatusCodes.OK,
            totalCount: 0,
            data: []
          });
          return;
        }

        finalEmployeeIds = finalEmployeeIds
          ? intersect(finalEmployeeIds, eTypeEmployeeIds)
          : eTypeEmployeeIds;
      }

      //  FINAL EMPTY CHECK
      if (finalEmployeeIds && finalEmployeeIds.length === 0) {
        res.status(StatusCodes.OK).json({
          status: 'success',
          message: SUCCESS_MESSAGES.DAILY.RETRIEVED,
          statusCode: StatusCodes.OK,
          totalCount: 0,
          data: []
        });
        return;
      }

      //  CRITICAL FIX: PROTECT SQL SERVER PARAMETER LIMIT
      if (finalEmployeeIds && finalEmployeeIds.length > MAX_SQL_PARAMS) {
        finalEmployeeIds = finalEmployeeIds.slice(0, MAX_SQL_PARAMS);
      }

      /* -------------------------------------------------------
        STEP 2: MAIN QUERY
      ------------------------------------------------------- */

      let query = UpdatedTimeInOut.query()
        .alias('A')
        .select([
          UpdatedTimeInOut.raw(`'Tracking'`).as('SourceType'),
          'A.SNO as SNO',
          'A.EmpNo as EmployeeId',
          'A.Date as Date',
          'A.Day as Day',
          'A.OTimeIn as TrackTimeIn',
          'A.OTimeOut as TrackTimeOut',
          'A.Ostatus as TrackStatus',
          'A.UTimeIn as UpdatedTimeIn',
          'A.UTimeOut as UpdatedTimeOut',
          UpdatedTimeInOut.raw('[A].[T&A Status]').as('TAStatus'),
          'A.Reason as Reason',
          'A.Justification as Justification',
          'A.CreatedBy as CreatedBy',
          'A.UpdateBy as UpdatedBy',
          'A.CreatedDate as CreatedDate',
          'A.UpdatedDAte as UpdatedDate',
          'A.CreatedMonth as CreatedMonth',
          'A.UpdatedMonth as UpdatedMonth',
          'A.isRestDay as IsRestDay'
        ])
        .innerJoin('tblTNARequest as B', function () {
          this.on('A.EmpNo', '=', 'B.EmployeeNo')
            .andOn('A.Date', '=', 'B.TNADate');
        })
        .whereBetween('A.Date', [start.format('YYYY-MM-DD'), end.format('YYYY-MM-DD')]);


      /* -------------------------------------------------------
        STEP 3: APPLY SINGLE SAFE WHERE IN
      ------------------------------------------------------- */

      if (finalEmployeeIds) {
        query.whereIn('A.EmpNo', finalEmployeeIds);
      }

      if (taStatus) {
        query.whereRaw('[A].[T&A Status] = ?', [String(taStatus)]);
      }

      /* -------------------------------------------------------
        STEP 4: FETCH TRACKING DATA
      ------------------------------------------------------- */

      // Apply sorting
      query = query.orderBy('A.SNO', sortOrder);

      query = query.offset(offset).limit(perPage);

      const results = await query;


      if (results.length === 0) {
        res.status(StatusCodes.OK).json({
          status: 'success',
          message: SUCCESS_MESSAGES.DAILY.RETRIEVED,
          statusCode: StatusCodes.OK,
          totalCount: 0,
          data: []
        });
        return;
      }

      /* -------------------------------------------------------
        STEP 5: FETCH EMPLOYEE DETAILS
      ------------------------------------------------------- */

      const arrEmployeeIds = [...new Set(results.map(r => Number(r.EmployeeId)))];

      const employees = await Employee.query()
        .select([
          'Employee.EmployeeId',
          'Employee.Name',
          'Employee.SAPDName',
          'Employee.SAPDCode',
          'Employee.eType',
          'Employee.sFTPActive',
          'ccn.CostCentreCode',
          'ccn.Description as CostCentreName',
          'Employee.DateJoin as DateJoin',
          'Employee.DateEnd as DateEnd',
          'Employee.StaffType as StaffType',
          'Employee.eGroup as eGroup',
          'Employee.Grade as Grade'
        ])
        .innerJoin(
          'CostCentreNew as ccn',
          'Employee.CostCentreCode',
          'ccn.OldCostCentreCode'
        )
        .whereIn('Employee.EmployeeId', arrEmployeeIds);

      const employeeMap = new Map<number, any>(
        employees.map(e => [Number(e.EmployeeId), e])
      );

      /* -------------------------------------------------------
        STEP 6: ENRICH RESULTS
      ------------------------------------------------------- */

      const enrichedResults = results.map(r => {
        const emp = employeeMap.get(Number(r.EmployeeId));
        return {
          // ...r,
          sourceType: 'Tracking',
          sno: Number(r.SNO),
          employeeId: Number(r.EmployeeId),
          date: formatDate(r.Date),
          day: r.Day || '',
          reason: r.Reason || '',
          Justification: r.Justification || '',
          CreatedMonth: r.CreatedMonth || '',
          UpdatedMonth: r.UpdatedMonth || '',
          isRestDay: r.IsRestDay || 0,
          sapdCode: emp?.SAPDCode || null,
          sapdName: emp?.SAPDName || null,
          name: emp?.Name || null,
          costCentreCode: emp?.CostCentreCode || null,
          costCentreName: emp?.CostCentreName || null,
          eType: emp?.eType || null,
          sFTPActive: emp?.sFTPActive ? ((emp?.sFTPActive == 1) ? 1 : 0) : null,
          group: emp?.eGroup || '',
          grade: emp?.Grade || ''
        };
      });

      /* -------------------------------------------------------
        STEP 7: RESPONSE
      ------------------------------------------------------- */

      res.status(StatusCodes.OK).json(
        getResponse(
          'Migration retrieved successfully',
          enrichedResults,
          StatusCodes.OK,
          pageNumber,
          perPage,
          enrichedResults.length,
          keyword,
          sortColumn,
          sortOrder
        )
      );



    } catch (error) {
      next(error);
    }
  }


  public async createAllGeneratedUTIOData(req: Request, res: Response, next: NextFunction): Promise<void> {
    try {

      const {
        employeeIds,
        sapdName,
        costCentreCode,
        sftpActive,
        eTypes,
        taStatus,
        startDate,
        endDate,
        keyword
      } = req.query as {
        employeeIds?: string;
        sapdName?: string;
        costCentreCode?: string;
        sftpActive?: string;
        eTypes?: string;
        taStatus?: string;
        startDate?: string;
        endDate?: string;
        keyword?: string;
      };

      // Get pagination and sorting parameters
      const { pageNumber, perPage, offset, sortColumn, sortOrder } = pageSortHelper(req.query, sortMigrationCols);

      const MAX_SQL_PARAMS = 2000; //  SQL Server hard limit protection

      if (!startDate || !endDate) {
        res.status(StatusCodes.BAD_REQUEST).json(
          errorResponse(ERROR_MESSAGES.REQUIRED, "startDate and endDate are required", StatusCodes.BAD_REQUEST)
        );
        return;
      }


      const start = moment(startDate, 'YYYY-MM-DD', true);
      const end = moment(endDate, 'YYYY-MM-DD', true);

      /* -------------------------------------------------------
        STEP 1: COLLECT EMPLOYEE FILTER IDS (IN MEMORY)
      ------------------------------------------------------- */

      let finalEmployeeIds: number[] | undefined;

      const intersect = (a: number[], b: number[]) =>
        a.filter(id => b.includes(id));

      // 1️ employeeIds from request
      if (employeeIds) {
        const parsedIds = MigrationController.parseArrayFilter(employeeIds);
        finalEmployeeIds = parsedIds
          .map((id: string) => Number(id))
          .filter((id: number) => Number.isFinite(id));
      }

      // 2️ SAPD Name filter
      if (sapdName) {

        const sapdEmployees = await Employee.query()
          .select('Employee.EmployeeId')
          .where('Employee.SAPDName', String(sapdName));

        const sapdEmployeeIds = sapdEmployees.map(e => Number(e.EmployeeId));

        if (sapdEmployeeIds.length === 0) {
          res.status(StatusCodes.OK).json({
            status: 'success',
            message: SUCCESS_MESSAGES.DAILY.RETRIEVED,
            statusCode: StatusCodes.OK,
            totalCount: 0,
            data: []
          });
          return;
        }

        finalEmployeeIds = finalEmployeeIds
          ? intersect(finalEmployeeIds, sapdEmployeeIds)
          : sapdEmployeeIds;
      }

      // 3️ Cost Centre filter
      if (costCentreCode) {


        const ccnEmployees = await Employee.query()
          .select('Employee.EmployeeId')
          .innerJoin(
            'CostCentreNew as ccn',
            'Employee.CostCentreCode',
            'ccn.OldCostCentreCode'
          )
          .where('ccn.CostCentreCode', costCentreCode);

        const ccnEmployeeIds = ccnEmployees.map(e => Number(e.EmployeeId));

        if (ccnEmployeeIds.length === 0) {
          res.status(StatusCodes.OK).json({
            status: 'success',
            message: SUCCESS_MESSAGES.DAILY.RETRIEVED,
            statusCode: StatusCodes.OK,
            totalCount: 0,
            data: []
          });
          return;
        }

        finalEmployeeIds = finalEmployeeIds
          ? intersect(finalEmployeeIds, ccnEmployeeIds)
          : ccnEmployeeIds;
      }

      // 4 sFTPActive filter
      if ([0, 1].includes(Number(sftpActive))) {
        const sftpEmployees = await Employee.query()
          .select('Employee.EmployeeId')
          .where('Employee.sFTPActive', Number(sftpActive));

        const sftpEmployeeIds = sftpEmployees.map(e => Number(e.EmployeeId));

        if (sftpEmployeeIds.length === 0) {
          res.status(StatusCodes.OK).json({
            status: 'success',
            message: SUCCESS_MESSAGES.DAILY.RETRIEVED,
            statusCode: StatusCodes.OK,
            totalCount: 0,
            data: []
          });
          return;
        }

        finalEmployeeIds = finalEmployeeIds
          ? intersect(finalEmployeeIds, sftpEmployeeIds)
          : sftpEmployeeIds;
      }

      if (eTypes) {
        let eTypesArr: string[] = [];
        if (typeof eTypes === 'string') {
          eTypesArr = eTypes.split(',').map((id) => id.trim());
        } else if (Array.isArray(eTypes)) {
          eTypesArr = eTypes as string[];
        }

        const eTypeEmployees = await Employee.query()
          .select('Employee.EmployeeId')
          .whereIn('Employee.eType', eTypesArr);

        const eTypeEmployeeIds = eTypeEmployees.map(e => Number(e.EmployeeId));

        if (eTypeEmployeeIds.length === 0) {
          res.status(StatusCodes.OK).json({
            status: 'success',
            message: SUCCESS_MESSAGES.DAILY.RETRIEVED,
            statusCode: StatusCodes.OK,
            totalCount: 0,
            data: []
          });
          return;
        }

        finalEmployeeIds = finalEmployeeIds
          ? intersect(finalEmployeeIds, eTypeEmployeeIds)
          : eTypeEmployeeIds;
      }

      //  FINAL EMPTY CHECK
      if (finalEmployeeIds && finalEmployeeIds.length === 0) {
        res.status(StatusCodes.OK).json({
          status: 'success',
          message: SUCCESS_MESSAGES.DAILY.RETRIEVED,
          statusCode: StatusCodes.OK,
          totalCount: 0,
          data: []
        });
        return;
      }

      //  CRITICAL FIX: PROTECT SQL SERVER PARAMETER LIMIT
      if (finalEmployeeIds && finalEmployeeIds.length > MAX_SQL_PARAMS) {
        finalEmployeeIds = finalEmployeeIds.slice(0, MAX_SQL_PARAMS);
      }

      /* -------------------------------------------------------
        STEP 2: MAIN QUERY
      ------------------------------------------------------- */

      let query = UpdatedTimeInOut.query()
        .alias('A')
        .select([
          UpdatedTimeInOut.raw(`'Tracking'`).as('SourceType'),
          'A.SNO as SNO',
          'A.EmpNo as EmployeeId',
          'A.Date as Date',
          'A.Day as Day',
          'A.OTimeIn as TrackTimeIn',
          'A.OTimeOut as TrackTimeOut',
          'A.Ostatus as TrackStatus',
          'A.UTimeIn as UpdatedTimeIn',
          'A.UTimeOut as UpdatedTimeOut',
          UpdatedTimeInOut.raw('[A].[T&A Status]').as('TAStatus'),
          'A.Reason as Reason',
          'A.Justification as Justification',
          'A.CreatedBy as CreatedBy',
          'A.UpdateBy as UpdatedBy',
          'A.CreatedDate as CreatedDate',
          'A.UpdatedDAte as UpdatedDate',
          'A.CreatedMonth as CreatedMonth',
          'A.UpdatedMonth as UpdatedMonth',
          'A.isRestDay as IsRestDay'
        ])
        .innerJoin('tblTNARequest as B', function () {
          this.on('A.EmpNo', '=', 'B.EmployeeNo')
            .andOn('A.Date', '=', 'B.TNADate');
        })
        .whereBetween('A.Date', [start.format('YYYY-MM-DD'), end.format('YYYY-MM-DD')]);


      /* -------------------------------------------------------
        STEP 3: APPLY SINGLE SAFE WHERE IN
      ------------------------------------------------------- */

      if (finalEmployeeIds) {
        query.whereIn('A.EmpNo', finalEmployeeIds);
      }

      if (taStatus) {
        query.whereRaw('[A].[T&A Status] = ?', [String(taStatus)]);
      }

      /* -------------------------------------------------------
        STEP 4: FETCH TRACKING DATA
      ------------------------------------------------------- */

      // Apply sorting
      query = query.orderBy('A.SNO', sortOrder);

      query = query.offset(offset).limit(perPage);

      const results = await query;


      if (results.length === 0) {
        res.status(StatusCodes.OK).json({
          status: 'success',
          message: SUCCESS_MESSAGES.DAILY.RETRIEVED,
          statusCode: StatusCodes.OK,
          totalCount: 0,
          data: []
        });
        return;
      }



      /* -------------------------------------------------------
        STEP 6: ENRICH RESULTS
      ------------------------------------------------------- */

      for (const r of results) {
        const formattedDate = formatDate(r.Date);

        const updatePayload = {
          UpdateTimeIn: Number(r.UTimeIn) || 0,
          UpdateTimeOut: Number(r.UTimeOut) || 0,
          Reason: r.Reason || '',
          Justification: r.Justification || '',
          UpdatedBy: r.UpdateBy || 0,
          UpdatedDate: moment().format('YYYY-MM-DD HH:mm:ss'),
        };

        const existingTrack = await DailyTrack.query()
          .where('Date', formattedDate)
          .where('EmployeeId', r.EmployeeId)
          .first();

        if (existingTrack) {
          const updated = await existingTrack.$query().patchAndFetch(updatePayload);
          console.log(`Updated: ${r.EmployeeId} | ${formattedDate}`);
        }

      }

      res.status(StatusCodes.CREATED).json({
        status: "success",
        message: SUCCESS_MESSAGES.DAILY.CREATED,
        statusCode: StatusCodes.CREATED,
        data: null
      });

    } catch (error) {

      next(error);

    }
  }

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

}



export default new MigrationController();