import { parentPort } from 'worker_threads';
import moment from 'moment-timezone';
import Employee from '@root/models/employees';
import Daily from '@root/models/daily';
import ShiftChild from '@root/models/shiftChild';
import { getHolidayStatus } from '@root/utils/attendanceStatusHelper';
import DailyTrack from '@root/models/dailyTrack';
import Leave from '@root/models/leaves';
import Travel from '@root/models/travel';
import { WorkflowApprover } from '@root/models/workflowApprover';
import LeaveSubmission from '@root/models/leaveSubmission';
import { updateMigrationLeaveTrack } from '@root/services/leaveTrackService';
import { syncTravelTrack } from '@root/services/travelTrackService';
import UpdatedTimeInOut from '@root/models/updatedTimeInOut';
import { knexDB1 } from '@root/knex';
import TMSHolidayDetails from '@root/models/tmsHolidayDetails';
import LeaveType from '@root/models/leaveTypes';
import TravelType from '@root/models/travelType';

// ---------------------------------------------------------------------------
// Interfaces
// ---------------------------------------------------------------------------

export interface CronMigrationParams {
  startDate: string; // YYYY-MM-DD
  endDate: string;   // YYYY-MM-DD
  eTypes: string[];
}

// ---------------------------------------------------------------------------
// Helpers (identical to migrationJob.ts)
// ---------------------------------------------------------------------------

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

const formatDate = (date: string) => moment(date).format('YYYY-MM-DD');
const getDayOfWeek = (date: string) => moment(date).format('dddd');

const getShiftData = async (shiftCode: string, date: string) => {
  return await ShiftChild.query()
    .select('SHIFT_CODE', 'TIMEIN', 'TIMEOUT', 'WRK_HRS')
    .where('SHIFT_CODE', shiftCode)
    .where('SHIFT_DAY', String(moment(date).isoWeekday()))
    .first();
};

const parseTime = async (t: any): Promise<number> => {
  if (!t || t === 0 || t === '0' || t === 'NULL' || t === null || t === undefined) return 0;

  let str = t ? String(t).trim() : '';

  if (/^\d{3,4}$/.test(str)) {
    str = str.padStart(4, '0');
    str = `${str.slice(0, 2)}:${str.slice(2)}`;
  }

  const m = moment(str, 'HH:mm', true);
  return m.isValid() ? Number(m.format('HHmm')) : 0;
};

// ---------------------------------------------------------------------------
// UTIO (Updated Time In/Out) — identical to migrationJob.ts
// ---------------------------------------------------------------------------

// (getUTIO is now handled in batch)

// ---------------------------------------------------------------------------
// Attendance status — identical to migrationJob.ts (with UTIO enrichment)
// ---------------------------------------------------------------------------

const fetchAttendanceStatus = async (
  row: any,
  dateMoment: moment.Moment,
  shiftData: any,
  context: {
    utioMap: Map<string, any>;
    leaves: any[];
    travels: any[];
    workflowApprovers: Map<string, any>;
    leaveSubmissions: Map<number, any>;
    holidayMap: Map<string, string>;
    leaveTypeMap: Map<number, any>;
    travelTypeMap: Map<number, any>;
    syncContext: {
      leavesToSync: Map<number, any>;
      travelsToSync: Map<string, any>;
    };
  }
) => {
  const formattedDate = dateMoment.format('YYYY-MM-DD');

  const employeeId = Number(row.EMP_CODE);
  if (isNaN(employeeId)) {
    throw new Error(`Invalid EmployeeId in DailyTrack: "${employeeId}"`);
  }

  let status = '';
  let isCompleted = 0;
  let totalWorkingHours: number | null = null;
  let scheduledWorkingHours: number | null = null;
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

  // UTIO enrichment
  const utioKey = `${employeeId}_${formattedDate}`;
  const updateTIO = context.utioMap.get(utioKey);

  // Leave
  const leave = context.leaves.find(l =>
    l.EmployeeId === employeeId &&
    l.StartDate <= formattedDate &&
    l.EndDate >= formattedDate
  );

  if (leave) {
    isLeaveApplied = 1;
    leaveId = leave.LeaveId;
    leaveTypeId = leave.LeaveTypeId;
    // Defer sync until AFTER bulk upsert
    const leaveSubmission = context.leaveSubmissions.get(leave.LeaveId);
    context.syncContext.leavesToSync.set(leave.LeaveId, { leave, leaveSubmission });
  }

  // Travel
  const travel = context.travels.find(t =>
    t.EmployeeId === employeeId &&
    t.StartDate <= formattedDate &&
    t.EndDate >= formattedDate
  );

  if (travel) {
    isTravelApplied = 1;
    travelId = travel.TravelId;
    travelTypeId = travel.TravelTypeId;
    // Defer sync until AFTER bulk upsert
    if (travel.ReferenceNo) {
      const travelTrack = context.workflowApprovers.get(travel.ReferenceNo);
      context.syncContext.travelsToSync.set(travel.ReferenceNo, { travel, travelTrack });
    }
  }

  // Shift value lists
  const publicHolidayValues = [
    'PH', 'PH-SHFT2', 'PH NOON', 'PH-SHFT2-R',
    'PH-NS 8-R', 'PH NS', 'PH-DS SEC', 'PH-R', 'PH-NS SEC', 'PH-NH',
  ];
  const offDayValues = [
    'OFF DAY', 'OD-SHFT1', 'OD-SHFT2', 'OD-R',
    'OD-DS SEC', 'OD-NS 8-R', 'OD-WKA1', 'OFF DAY NS', 'OD-NS SEC',
  ];
  const restDayValues = [
    'RD-WKA3', 'RD-SHFT1', 'RD-SHFT2', 'RD-NS SEC', 'RD-WKA1',
    'REST', 'REST NS', 'RD-R', 'RD-DS SEC', 'REST NOON', 'RD-NS 8-R',
  ];

  const defaultStart = shiftData?.TIMEIN || 0;
  const defaultEnd = shiftData?.TIMEOUT || 0;

  const shiftIn = await parseTime(defaultStart);
  const shiftOut = await parseTime(defaultEnd);
  const timeIn = await parseTime(row.TIMEIN);
  const timeOut = await parseTime(row.TIMEOUT);

  totalWorkingHours = calculateTotalHours(row.TIMEIN, row.TIMEOUT);
  const shiftWorkingHours = shiftData ? shiftData.WRK_HRS : 0;
  scheduledWorkingHours = shiftWorkingHours ? Math.round(shiftWorkingHours * 100) : 0;

  // Status determination — identical to migrationJob.ts
  if (timeIn == 0 && timeOut == 0 && row.SHIFT && publicHolidayValues.includes(row.SHIFT.trim())) {
    status = context.holidayMap.get(formattedDate) || 'Public Holiday';
    dayStatusId = 8;
    isEnableReason = 1; isEnableJustification = 1; isEnableAttachment = 1;
    isEnableTimeIn = 1; isEnableTimeOut = 1;
    isCompleted = 1;
  } else if (timeIn == 0 && timeOut == 0 && row.SHIFT && offDayValues.includes(row.SHIFT.trim())) {
    status = 'OFF DAY';
    dayStatusId = 10;
    isEnableReason = 1; isEnableJustification = 1; isEnableAttachment = 1;
    isEnableTimeIn = 1; isEnableTimeOut = 1;
  } else if (timeIn == 0 && timeOut == 0 && row.SHIFT && restDayValues.includes(row.SHIFT.trim())) {
    status = 'REST';
    dayStatusId = 9;
    isEnableReason = 1; isEnableJustification = 1; isEnableAttachment = 1;
    isEnableTimeIn = 1; isEnableTimeOut = 1;
  } else if (timeIn != 0 && timeOut != 0 && timeIn > shiftIn && timeOut > shiftOut) {
    status = 'Late Comer';
    dayStatusId = 1;
    isEnableReason = 0; isEnableJustification = 1; isEnableAttachment = 1;
    isEnableTimeIn = 0; isEnableTimeOut = 0;
  } else if (timeIn != 0 && timeOut != 0 && timeIn <= shiftIn && timeOut < shiftOut) {
    status = 'Early Leaver';
    dayStatusId = 2;
    isEnableReason = 0; isEnableJustification = 1; isEnableAttachment = 1;
    isEnableTimeIn = 0; isEnableTimeOut = 0;
  } else if (timeIn != 0 && timeIn <= shiftIn && timeOut == 0) {
    status = 'Single Swipe';
    dayStatusId = 11;
    isEnableReason = 1; isEnableJustification = 1; isEnableAttachment = 1;
    isEnableTimeIn = 0; isEnableTimeOut = 1;
  } else if (timeIn == 0 && timeOut != 0) {
    status = 'Single Swipe';
    dayStatusId = 11;
    isEnableReason = 1; isEnableJustification = 1; isEnableAttachment = 1;
    isEnableTimeIn = 1; isEnableTimeOut = 1;
  } else if (timeIn != 0 && timeOut == 0) {
    status = 'Single Swipe';
    dayStatusId = 11;
    isEnableReason = 1; isEnableJustification = 1; isEnableAttachment = 1;
    isEnableTimeIn = 1; isEnableTimeOut = 1;
  } else if (timeIn != 0 && timeOut != 0 && totalWorkingHours < scheduledWorkingHours) {
    status = 'Insufficient Working Hours';
    dayStatusId = 4;
    isEnableReason = 0; isEnableJustification = 1; isEnableAttachment = 1;
    isEnableTimeIn = 1; isEnableTimeOut = 1;
  } else if (timeIn != 0 && timeOut != 0 && timeIn <= shiftIn && timeOut >= shiftOut) {
    status = 'Present';
    isCompleted = 1;
    dayStatusId = 5;
    isEnableReason = 0; isEnableJustification = 0; isEnableAttachment = 0;
    isEnableTimeIn = 0; isEnableTimeOut = 0;
  } else if (timeIn != 0 && timeOut != 0 && row.SHIFT && publicHolidayValues.includes(row.SHIFT.trim())) {
    status = 'Present';
    isCompleted = 1;
    dayStatusId = 5;
    isEnableReason = 0; isEnableJustification = 0; isEnableAttachment = 0;
    isEnableTimeIn = 0; isEnableTimeOut = 0;
  } else if (timeIn != 0 && timeOut != 0 && row.SHIFT && offDayValues.includes(row.SHIFT.trim())) {
    status = 'Present';
    isCompleted = 1;
    dayStatusId = 5;
    isEnableReason = 0; isEnableJustification = 0; isEnableAttachment = 0;
    isEnableTimeIn = 0; isEnableTimeOut = 0;
  } else if (timeIn != 0 && timeOut != 0 && row.SHIFT && restDayValues.includes(row.SHIFT.trim())) {
    status = 'Present';
    isCompleted = 1;
    dayStatusId = 5;
    isEnableReason = 0; isEnableJustification = 0; isEnableAttachment = 0;
    isEnableTimeIn = 0; isEnableTimeOut = 0;
  } else {
    status = 'Absent';
    dayStatusId = 3;
    isEnableReason = 1; isEnableJustification = 1; isEnableAttachment = 1;
    isEnableTimeIn = 1; isEnableTimeOut = 1;
  }

  // UTIO overrides
  let reason = '';
  let justification = '';
  let createdDate = '';
  let updatedDate = '';
  let taStatus = '';
  let trackTimeIn = 0;
  let trackTimeOut = 0;
  let updatedTimeIn = 0;
  let updatedTimeOut = 0;
  let deductionStatus = '';
  let deductionDate = '';
  let deductionUpdatedMonth = '';
  let deductionCreatedMonth = '';
  let paybackStatus = '';
  let paybackUpdatedMonth = '';
  let paybackCreatedMonth = '';
  let ptnaStatus = '';
  let paybackDate = '';

  if (updateTIO) {
    status = updateTIO?.TrackStatus || status;
    reason = updateTIO?.Reason || '';
    createdDate = updateTIO?.CreatedDate || '';
    updatedDate = updateTIO?.UpdatedDate || '';
    justification = updateTIO?.Justification || '';
    taStatus = updateTIO?.TAStatus || '';
    trackTimeIn = updateTIO?.TrackTimeIn ? await parseTime(updateTIO.TrackTimeIn) : timeIn || 0;
    trackTimeOut = updateTIO?.TrackTimeOut ? await parseTime(updateTIO.TrackTimeOut) : timeOut || 0;
    updatedTimeIn = updateTIO?.UpdatedTimeIn ? await parseTime(updateTIO.UpdatedTimeIn) : 0;
    updatedTimeOut = updateTIO?.UpdatedTimeOut ? await parseTime(updateTIO.UpdatedTimeOut) : 0;
    deductionStatus = updateTIO?.DeductionStatus || '';
    deductionDate = updateTIO?.DeductionDate || '';
    deductionUpdatedMonth = updateTIO?.DeductionUpdatedMonth || '';
    deductionCreatedMonth = updateTIO?.DeductionCreatedMonth || '';
    paybackStatus = updateTIO?.PaybackStatus || '';
    paybackDate = updateTIO?.PaybackDate || '';
    paybackCreatedMonth = updateTIO?.PaybackCreatedMonth || '';
    paybackUpdatedMonth = updateTIO?.PaybackUpdatedMonth || '';
    ptnaStatus = updateTIO?.PTNAStatus || '';
  }

  return {
    status,
    isCompleted,
    trackedWorkingHours: totalWorkingHours,
    scheduledWorkingHours,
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
    reason,
    justification,
    createdDate,
    updatedDate,
    taStatus,
    trackTimeIn,
    trackTimeOut,
    updatedTimeIn,
    updatedTimeOut,
    deductionStatus,
    deductionDate,
    deductionUpdatedMonth,
    deductionCreatedMonth,
    paybackStatus,
    paybackUpdatedMonth,
    paybackCreatedMonth,
    paybackDate,
    ptnaStatus,
  };
};

async function bulkUpsertDailyTrack(rows: any[]) {
  if (!rows.length) return;

  const tempTable = `##DailyTrackTemp_${Date.now()}_${Math.floor(Math.random() * 10000)}`;
  const trx = await knexDB1.transaction();

  try {
    await trx.raw(`
      CREATE TABLE ${tempTable} (
        EmployeeId INT, Date DATE, Day NVARCHAR(20), Name NVARCHAR(255), eType NVARCHAR(50),
        StaffType INT, sFTPActive BIT, ShiftTimeIn INT, ShiftTimeOut INT, Shift NVARCHAR(50),
        [Group] NVARCHAR(50), Grade NVARCHAR(50), TrackTimeIn INT, TrackTimeOut INT,
        TrackStatus NVARCHAR(MAX), Status INT, IsCompleted INT, TrackedWorkingHours INT, ScheduledWorkingHours INT,
        IsEnableReason INT, IsEnableAttachment INT, IsEnableJustification INT,
        IsEnableTimeIn INT, IsEnableTimeOut INT, TravelId INT, TravelTypeId INT,
        DayStatusId INT, TrackDayStatusId INT, IncompleteStatusId INT,
        SAPDCode NVARCHAR(50), SAPDName NVARCHAR(100), CostCentreCode NVARCHAR(50), CostCentreName NVARCHAR(100),
        Reason NVARCHAR(MAX), Justification NVARCHAR(MAX), TaStatus NVARCHAR(50),
        UpdateTimeIn INT, UpdateTimeOut INT, DeductionStatus NVARCHAR(50),
        DeductionDate DATE, DeductionSalaryMonth NVARCHAR(50), PaybackStatus NVARCHAR(50),
        PaybackDate DATE, PaybackSalaryMonth NVARCHAR(50)
      );
    `);

    const MAX_SQL_PARAMS = 2000;
    const COLUMN_COUNT = 44;
    const SAFE_BATCH_SIZE = Math.floor(MAX_SQL_PARAMS / COLUMN_COUNT);

    for (let i = 0; i < rows.length; i += SAFE_BATCH_SIZE) {
      const chunk = rows.slice(i, i + SAFE_BATCH_SIZE);
      const valuesSql = chunk.map(() => `(${Array(COLUMN_COUNT).fill('?').join(',')})`).join(',');
      const bindings = chunk.flatMap(r => [
        r.EmployeeId, r.Date, r.Day, r.Name, r.eType, r.StaffType, r.sFTPActive,
        r.ShiftTimeIn, r.ShiftTimeOut, r.Shift, r.Group, r.Grade,
        r.TrackTimeIn, r.TrackTimeOut, r.TrackStatus, r.Status, r.IsCompleted,
        r.TrackedWorkingHours, r.ScheduledWorkingHours,
        r.IsEnableReason, r.IsEnableAttachment, r.IsEnableJustification,
        r.IsEnableTimeIn, r.IsEnableTimeOut, r.TravelId, r.TravelTypeId,
        r.DayStatusId, r.TrackDayStatusId, r.IncompleteStatusId,
        r.SAPDCode, r.SAPDName, r.CostCentreCode, r.CostCentreName,
        r.Reason, r.Justification, r.TaStatus, r.UpdateTimeIn, r.UpdateTimeOut,
        r.DeductionStatus, r.DeductionDate || null, r.DeductionSalaryMonth,
        r.PaybackStatus, r.PaybackDate || null, r.PaybackSalaryMonth
      ]);

      await trx.raw(`
        INSERT INTO ${tempTable} (
          EmployeeId, Date, Day, Name, eType, StaffType, sFTPActive,
          ShiftTimeIn, ShiftTimeOut, Shift, [Group], Grade,
          TrackTimeIn, TrackTimeOut, TrackStatus, Status, IsCompleted,
          TrackedWorkingHours, ScheduledWorkingHours,
          IsEnableReason, IsEnableAttachment, IsEnableJustification,
          IsEnableTimeIn, IsEnableTimeOut, TravelId, TravelTypeId,
          DayStatusId, TrackDayStatusId, IncompleteStatusId,
          SAPDCode, SAPDName, CostCentreCode, CostCentreName,
          Reason, Justification, TaStatus, UpdateTimeIn, UpdateTimeOut,
          DeductionStatus, DeductionDate, DeductionSalaryMonth,
          PaybackStatus, PaybackDate, PaybackSalaryMonth
        ) VALUES ${valuesSql}
      `, bindings);
    }

    await trx.raw(`
      MERGE DailyTrack AS target
      USING ${tempTable} AS source
      ON target.EmployeeId = source.EmployeeId AND target.Date = source.Date
      WHEN MATCHED THEN
        UPDATE SET
          Name = source.Name, eType = source.eType, StaffType = source.StaffType,
          sFTPActive = source.sFTPActive, Day = source.Day,
          ShiftTimeIn = source.ShiftTimeIn, ShiftTimeOut = source.ShiftTimeOut,
          Shift = source.Shift, [Group] = source.[Group], Grade = source.Grade,
          TrackTimeIn = source.TrackTimeIn, TrackTimeOut = source.TrackTimeOut,
          TrackStatus = source.TrackStatus, Status = source.Status, IsCompleted = source.IsCompleted,
          TrackedWorkingHours = source.TrackedWorkingHours, ScheduledWorkingHours = source.ScheduledWorkingHours,
          IsEnableReason = source.IsEnableReason, IsEnableAttachment = source.IsEnableAttachment,
          IsEnableJustification = source.IsEnableJustification, IsEnableTimeIn = source.IsEnableTimeIn,
          IsEnableTimeOut = source.IsEnableTimeOut, TravelId = source.TravelId,
          TravelTypeId = source.TravelTypeId, DayStatusId = source.DayStatusId,
          TrackDayStatusId = source.TrackDayStatusId, IncompleteStatusId = source.IncompleteStatusId,
          SAPDCode = source.SAPDCode, SAPDName = source.SAPDName,
          CostCentreCode = source.CostCentreCode, CostCentreName = source.CostCentreName,
          Reason = source.Reason, Justification = source.Justification, TaStatus = source.TaStatus,
          UpdateTimeIn = source.UpdateTimeIn, UpdateTimeOut = source.UpdateTimeOut,
          DeductionStatus = source.DeductionStatus, DeductionDate = source.DeductionDate,
          DeductionSalaryMonth = source.DeductionSalaryMonth, PaybackStatus = source.PaybackStatus,
          PaybackDate = source.PaybackDate, PaybackSalaryMonth = source.PaybackSalaryMonth
      WHEN NOT MATCHED THEN
        INSERT (
          EmployeeId, Date, Day, Name, eType, StaffType, sFTPActive,
          ShiftTimeIn, ShiftTimeOut, Shift, [Group], Grade,
          TrackTimeIn, TrackTimeOut, TrackStatus, Status, IsCompleted,
          TrackedWorkingHours, ScheduledWorkingHours,
          IsEnableReason, IsEnableAttachment, IsEnableJustification,
          IsEnableTimeIn, IsEnableTimeOut, TravelId, TravelTypeId,
          DayStatusId, TrackDayStatusId, IncompleteStatusId,
          SAPDCode, SAPDName, CostCentreCode, CostCentreName,
          Reason, Justification, TaStatus, UpdateTimeIn, UpdateTimeOut,
          DeductionStatus, DeductionDate, DeductionSalaryMonth,
          PaybackStatus, PaybackDate, PaybackSalaryMonth
        ) VALUES (
          source.EmployeeId, source.Date, source.Day, source.Name, source.eType,
          source.StaffType, source.sFTPActive, source.ShiftTimeIn, source.ShiftTimeOut,
          source.Shift, source.[Group], source.Grade, source.TrackTimeIn, source.TrackTimeOut,
          source.TrackStatus, source.Status, source.IsCompleted, source.TrackedWorkingHours, source.ScheduledWorkingHours,
          source.IsEnableReason, source.IsEnableAttachment, source.IsEnableJustification,
          source.IsEnableTimeIn, source.IsEnableTimeOut, source.TravelId, source.TravelTypeId,
          source.DayStatusId, source.TrackDayStatusId, source.IncompleteStatusId,
          source.SAPDCode, source.SAPDName, source.CostCentreCode, source.CostCentreName,
          source.Reason, source.Justification, source.TaStatus, source.UpdateTimeIn,
          source.UpdateTimeOut, source.DeductionStatus, source.DeductionDate,
          source.DeductionSalaryMonth, source.PaybackStatus, source.PaybackDate,
          source.PaybackSalaryMonth
        );
    `);

    await trx.raw(`DROP TABLE ${tempTable}`);
    await trx.commit();
  } catch (err) {
    await trx.rollback();
    throw err;
  }
}

export async function runCronMigration(params: CronMigrationParams): Promise<void> {
  console.log(
    '[CronMigration] Started at:',
    moment().tz('Asia/Kuala_Lumpur').format('DD/MM/YYYY HH:mm:ss'),
    `| Range: ${params.startDate} → ${params.endDate}`
  );

  const BATCH_SIZE = 200; // Smaller chunks to avoid large MSSQL IN lists and query timeouts
  let offset = 0;
  let hasMore = true;

  const { startDate, endDate, eTypes } = params;
  const today = moment().format('YYYY-MM-DD');

  // --- PRE-FETCH CACHES ---
  const holidayDetails = await TMSHolidayDetails.query()
    .whereBetween('DATE_', [`${startDate} 00:00:00.000`, `${endDate} 23:59:59.000`])
    .timeout(30000);
  const holidayMap = new Map<string, string>();
  holidayDetails.forEach(h => {
    const d = moment(h.DATE_).format('YYYY-MM-DD');
    holidayMap.set(d, `Public Holiday - ${h.TMS_HOLIDAY_DETAILS_DESC || ''}`);
  });

  const leaveTypes = await LeaveType.query().timeout(30000);
  const leaveTypeMap = new Map<number, any>(leaveTypes.map(t => [t.LeaveTypeId, t]));

  const travelTypes = await TravelType.query().timeout(30000);
  const travelTypeMap = new Map<number, any>(travelTypes.map(t => [t.TravelTypeId, t]));

  const processedLeaves = new Set<number>();
  const processedTravels = new Set<string>();

  while (hasMore) {
    const employees = await Employee.query()
      .leftJoin('CostCentreNew', 'CostCentreNew.OldCostCentreCode', 'Employee.CostCentreCode')
      .whereIn('eType', eTypes)
      .whereIn('sFTPActive', [1])
      .where('DateJoin', '<=', today)
      .where('DateEnd', '>=', today)
      .orderBy('EmployeeId')
      .limit(BATCH_SIZE)
      .offset(offset)
      .select(
        'Employee.EmployeeId as EmployeeId',
        'Employee.Name as Name',
        'Employee.sFTPActive as sFTPActive',
        'Employee.DateJoin as DateJoin',
        'Employee.DateEnd as DateEnd',
        'Employee.eType as eType',
        'Employee.StaffType as StaffType',
        'Employee.eGroup as eGroup',
        'Employee.Grade as Grade',
        'Employee.SAPDCode as SAPDCode',
        'Employee.SAPDName as SAPDName',
        'CostCentreNew.CostCentreCode as CostCentreCode',
        'CostCentreNew.Description as CostCentreName'
      ).timeout(30000);

    if (!employees.length) {
      hasMore = false;
      break;
    }

    const employeeIds = employees.map(e => e.EmployeeId);

    // 1️ Fetch all Daily records for this batch
    const allDailyRecords = await Daily.query()
      .select('EMP_CODE', 'DATE', 'SHIFT', 'TIMEIN', 'TIMEOUT', 'REASON')
      .whereIn('EMP_CODE', employeeIds)
      .whereBetween('DATE', [`${startDate} 00:00:00.000`, `${endDate} 23:59:59.000`])
      .where(q => q.whereNotNull('SHIFT').orWhere('SHIFT', ''))
      .timeout(30000);

    const dailyRecordsByEmp = new Map<number, any[]>();
    const shiftCodes = new Set<string>();
    for (const r of allDailyRecords) {
      const empCode = Number(r.EMP_CODE);
      if (!dailyRecordsByEmp.has(empCode)) dailyRecordsByEmp.set(empCode, []);
      dailyRecordsByEmp.get(empCode)!.push(r);
      if (r.SHIFT) shiftCodes.add(r.SHIFT);
    }

    // 2️ Fetch all Shifts for these codes
    const shifts = await ShiftChild.query()
      .whereIn('SHIFT_CODE', Array.from(shiftCodes))
      .timeout(30000);
    const shiftMap = new Map<string, any>();
    shifts.forEach(s => shiftMap.set(`${s.SHIFT_CODE}_${s.SHIFT_DAY}`, s));

    // 3️ Fetch all UTIO for batch
    const utios = await UpdatedTimeInOut.query().alias('A')
      .select([
        'A.EmpNo as EmployeeId', 'A.Date', 'A.Day', 'A.OTimeIn as TrackTimeIn',
        'A.OTimeOut as TrackTimeOut', 'A.Ostatus as TrackStatus',
        'A.UTimeIn as UpdatedTimeIn', 'A.UTimeOut as UpdatedTimeOut',
        UpdatedTimeInOut.raw('[A].[T&A Status]').as('TAStatus'),
        'A.Reason', 'A.Justification', 'A.CreatedBy', 'A.UpdateBy',
        'A.CreatedDate', 'A.UpdatedDAte', 'A.CreatedMonth', 'A.UpdatedMonth', 'A.isRestDay',
        'C.PaymentStatus as DeductionStatus', 'C.ProcessDate as DeductionDate',
        'C.UpdatedMonth as DeductionUpdatedMonth', 'C.CreatedMonth as DeductionCreatedMonth',
        'D.PaymentStatus as PaybackStatus', 'D.ProcessDate as PaybackDate',
        'D.UpdatedMonth as PaybackUpdatedMonth', 'D.CreatedMonth as PaybackCreatedMonth',
        UpdatedTimeInOut.raw('[D].[T&A Status]').as('PTNAStatus'),
      ])
      .innerJoin('tblTNARequest as B', q => q.on('A.EmpNo', '=', 'B.EmployeeNo').andOn('A.Date', '=', 'B.TNADate'))
      .leftJoin('tblDeduction as C', q => q.on('A.EmpNo', '=', 'C.EmployeeID').andOn('A.Date', '=', 'C.Date'))
      .leftJoin('tblFinalPayBack as D', q => q.on('A.EmpNo', '=', 'D.EmployeeID').andOn('A.Date', '=', 'D.Date'))
      .whereIn('A.EmpNo', employeeIds)
      .whereBetween('A.Date', [startDate, endDate])
      .timeout(30000);
    const utioMap = new Map<string, any>();
    utios.forEach(u => utioMap.set(`${u.EmployeeId}_${formatDate(u.Date)}`, u));

    // 4️ Fetch Leaves and Travel for batch
    const leaves = await Leave.query().whereIn('EmployeeId', employeeIds)
      .where('StartDate', '<=', endDate).where('EndDate', '>=', startDate).timeout(30000);
    const travels = await Travel.query().whereIn('EmployeeId', employeeIds)
      .where('StartDate', '<=', endDate).where('EndDate', '>=', startDate).timeout(30000);

    const leaveIds = leaves.map(l => l.LeaveId);
    const leaveSubmissions = new Map<number, any>();
    if (leaveIds.length) {
      const subs = await LeaveSubmission.query().whereIn('LeaveId', leaveIds).timeout(30000);
      subs.forEach(s => leaveSubmissions.set(s.LeaveId, s));
    }

    const travelRefs = travels.map(t => t.ReferenceNo).filter(Boolean) as string[];
    const workflowApprovers = new Map<string, any>();
    if (travelRefs.length) {
      const apps = await WorkflowApprover.query().whereIn('ReferenceNo', travelRefs).timeout(30000);
      apps.forEach(a => workflowApprovers.set(a.ReferenceNo as string, a));
    }

    const syncContext = {
      leavesToSync: new Map<number, any>(),
      travelsToSync: new Map<string, any>(),
    };

    const context = {
      utioMap,
      leaves,
      travels,
      workflowApprovers,
      leaveSubmissions,
      holidayMap,
      leaveTypeMap,
      travelTypeMap,
      syncContext
    };
    const bulkPayload: any[] = [];

    for (const emp of employees) {
      const dailyRecords = dailyRecordsByEmp.get(emp.EmployeeId) || [];
      if (!dailyRecords.length) continue;

      for (const record of dailyRecords) {
        try {
          const recDate = new Date(record.DATE);
          const isBreakContract = !(emp.DateJoin <= recDate && emp.DateEnd >= recDate);

          const formattedDate = formatDate(record.DATE);
          const dayOfWeek = getDayOfWeek(record.DATE);
          const shiftData = shiftMap.get(`${record.SHIFT}_${moment(record.DATE).isoWeekday()}`);

          const defaultStart = shiftData?.TIMEIN || 0;
          const defaultEnd = shiftData?.TIMEOUT || 0;
          const { TIMEIN: timeIn, TIMEOUT: timeOut } = record;

          const attendanceStatus = await fetchAttendanceStatus(
            record,
            moment(record.DATE),
            shiftData,
            context
          );

          bulkPayload.push({
            EmployeeId: emp.EmployeeId,
            Name: emp.Name,
            eType: emp.eType,
            StaffType: emp.StaffType || 0,
            sFTPActive: emp.sFTPActive ? 1 : 0,
            Date: formattedDate,
            Day: dayOfWeek,
            ShiftTimeIn: Number(defaultStart),
            ShiftTimeOut: Number(defaultEnd),
            Shift: record.SHIFT || '',
            Group: emp.eGroup || '',
            Grade: emp.Grade || '',
            TrackTimeIn: attendanceStatus.trackTimeIn || Number(timeIn) || 0,
            TrackTimeOut: attendanceStatus.trackTimeOut || Number(timeOut) || 0,
            TrackStatus: isBreakContract ? 'Break Contract' : attendanceStatus.status,
            Status: 1,
            IsCompleted: attendanceStatus.isCompleted || 0,
            TrackedWorkingHours: attendanceStatus.trackedWorkingHours || 0,
            ScheduledWorkingHours: attendanceStatus.scheduledWorkingHours || 0,
            IsEnableReason: attendanceStatus.isEnableReason,
            IsEnableAttachment: attendanceStatus.isEnableAttachment,
            IsEnableJustification: attendanceStatus.isEnableJustification,
            IsEnableTimeIn: attendanceStatus.isEnableTimeIn,
            IsEnableTimeOut: attendanceStatus.isEnableTimeOut,
            TravelId: attendanceStatus.travelId || 0,
            TravelTypeId: attendanceStatus.travelTypeId || 0,
            DayStatusId: (isBreakContract ? 12 : attendanceStatus.dayStatusId) || 0,
            TrackDayStatusId: (isBreakContract ? 12 : attendanceStatus.dayStatusId) || 0,
            IncompleteStatusId: attendanceStatus.dayStatusId == 1 ? 11 : 0,
            SAPDCode: emp.SAPDCode || '',
            SAPDName: emp.SAPDName || '',
            CostCentreCode: emp.CostCentreCode || '',
            CostCentreName: emp.CostCentreName || '',
            Reason: attendanceStatus.reason || '',
            Justification: attendanceStatus.justification || '',
            TaStatus: attendanceStatus.taStatus || '',
            UpdateTimeIn: attendanceStatus.updatedTimeIn || 0,
            UpdateTimeOut: attendanceStatus.updatedTimeOut || 0,
            DeductionStatus: attendanceStatus.deductionStatus,
            DeductionDate: attendanceStatus.deductionDate || null,
            DeductionSalaryMonth: attendanceStatus.deductionUpdatedMonth || '',
            PaybackStatus: attendanceStatus.paybackStatus || '',
            PaybackDate: attendanceStatus.paybackDate || null,
            PaybackSalaryMonth: attendanceStatus.paybackUpdatedMonth || '',
          });
        } catch (innerErr) {
          console.error(`[CronMigration] Error processing record EmpId=${emp.EmployeeId}:`, innerErr);
        }
      }
    }

    if (bulkPayload.length) {
      await bulkUpsertDailyTrack(bulkPayload);
      console.log(`[CronMigration] Bulk upserted ${bulkPayload.length} records for batch offset ${offset}`);

      // --- BATCH SYNC LEAVES AND TRAVELS ---
      // Perform sync AFTER upsert so DailyTrack records exist
      for (const [lId, { leave, leaveSubmission }] of syncContext.leavesToSync) {
        if (!processedLeaves.has(lId)) {
          await updateMigrationLeaveTrack(leave, leaveSubmission);
          processedLeaves.add(lId);
        }
      }

      for (const [refNo, { travel, travelTrack }] of syncContext.travelsToSync) {
        if (!processedTravels.has(refNo)) {
          await syncTravelTrack(
            {
              EmployeeId: travel.EmployeeId,
              TravelId: travel.TravelId,
              ReferenceNo: travel.ReferenceNo as string,
              TravelTypeId: travel.TravelTypeId,
              StartDate: travel.StartDate as string,
              EndDate: travel.EndDate as string,
              ApprovalStatus: travelTrack?.SubmissionStatus as string,
            },
            null
          );
          processedTravels.add(refNo);
        }
      }
    }

    offset += BATCH_SIZE;
  }

  console.log(
    '[CronMigration] Completed at:',
    moment().tz('Asia/Kuala_Lumpur').format('DD/MM/YYYY HH:mm:ss')
  );
}

