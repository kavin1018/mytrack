import moment from "moment";

import Daily from "@root/models/daily";
import DailyTrack from "@root/models/dailyTrack";
import { getShiftCached } from "./shifCacheService";

import Employee from "@root/models/employees";
import { getHolidayStatus } from '@root/utils/attendanceStatusHelper';
import { knexDB1 } from "@root/knex";

const EMP_BATCH_SIZE = 200;
const INSERT_BATCH_SIZE = 1000;


const MAX_SQL_PARAMS = 2000;
const COLUMN_COUNT = 23;

const SAFE_BATCH_SIZE = Math.floor(MAX_SQL_PARAMS / COLUMN_COUNT);


interface MigrationParams {
  employeeIds?: string;
  sapdName?: string;
  costCentreCode?: string;
  sftpActive?: string;
  eTypes?: string;
  startDate: string;
  endDate: string;
}

function getTempTableName() {
  return `##DailyTrackTemp_${Date.now()}_${Math.floor(Math.random() * 10000)}`;
}

const formatDate = (date:string) => moment(date).format('YYYY-MM-DD');
const getDayOfWeek = (date:string) => moment(date).format('dddd');
const parseTime = async(t:any) => {
  if (!t || t === 0 || t === "0" || t === "NULL" || t === null || t === undefined) return 0;

  let str = t?String(t).trim():'';

  // If it's a pure number like 800 or 1730, convert to "08:00" or "17:30"
  if (/^\d{3,4}$/.test(str)) {
    str = str.padStart(4, "0");
    str = `${str.slice(0, 2)}:${str.slice(2)}`;
  }

  const m = moment(str, "HH:mm", true);
  return m.isValid() ? Number(m.format("HHmm")) : 0;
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
    let isCompleted:number = 0;
  
    let totalWorkingHours =  null;
    let scheduledWorkingHours =  null;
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
      const shiftWorkingHours = (shiftData)?shiftData.WRK_HRS:0;
        scheduledWorkingHours = (shiftWorkingHours)?Math.round(shiftWorkingHours * 100):0;
  

      

      if (timeIn == 0 && timeOut == 0 && row.SHIFT && publicHolidayValues.includes(row.SHIFT.trim()) ) {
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
      }else if (timeIn == 0 && timeOut == 0 && row.SHIFT && offDayValues.includes(row.SHIFT.trim())) {
        status = "OFF DAY";
        dayStatusId = 8;
         isEnableReason = 1;
        isEnableJustification = 1;
        isEnableAttachment = 1;
        isEnableTimeIn = 1;
        isEnableTimeOut = 1;
      }else if (timeIn == 0 && timeOut == 0 && row.SHIFT && restDayValues.includes(row.SHIFT.trim())) {
        status = "REST";
        dayStatusId = 9;
         isEnableReason = 1;
        isEnableJustification = 1;
        isEnableAttachment = 1;
        isEnableTimeIn = 1;
        isEnableTimeOut = 1;
      }else if ( timeIn != 0 && timeOut != 0 && timeIn > shiftIn && timeOut > shiftOut) {
          status = "Late Comer";
          dayStatusId = 5;
           isEnableReason = 0;
            isEnableJustification = 1;
            isEnableAttachment = 1;
            isEnableTimeIn = 0;
            isEnableTimeOut = 0;
      }else if (timeIn !=0 && timeOut !=0 && timeIn >= shiftIn  && timeOut < shiftOut){
        status = "Early Leaver";
        dayStatusId = 6;
        isEnableReason = 0;
            isEnableJustification = 1;
            isEnableAttachment = 1;
            isEnableTimeIn = 0;
            isEnableTimeOut = 0;
      }else if(timeIn !=0  && timeIn <= shiftIn && timeOut == 0){// Single swipe (only check-in)
        status = "Single Swipe";
        dayStatusId = 7;
        isEnableReason = 1;
            isEnableJustification = 1;
            isEnableAttachment = 1;
            isEnableTimeIn = 0;
            isEnableTimeOut = 1;
      }else if(timeIn == 0 && timeOut !=0 ){
        status = "Single Swipe";
        dayStatusId = 7;
        isEnableReason = 1;
            isEnableJustification = 1;
            isEnableAttachment = 1;
            isEnableTimeIn = 1;
            isEnableTimeOut = 1;
      }else if(timeIn != 0 && timeOut ==0 ){
        status = "Single Swipe";
        dayStatusId = 7;
        isEnableReason = 1;
            isEnableJustification = 1;
            isEnableAttachment = 1;
            isEnableTimeIn = 1;
            isEnableTimeOut = 1;
      }else if(timeIn !=0 && timeOut !=0 &&  totalWorkingHours < scheduledWorkingHours){
        status =  "Insufficient Working Hours";
        dayStatusId = 2;
        isEnableReason = 0;
            isEnableJustification = 1;
            isEnableAttachment = 1;
            isEnableTimeIn = 1;
            isEnableTimeOut = 1;
      }else if(timeIn != 0 && timeOut !=0 && timeIn <= shiftIn && timeOut >= shiftOut){
        status =  "Present";
        // taStatus = "Completed";
        isCompleted = 1;
        dayStatusId = 11;
        isEnableReason = 0;
          isEnableJustification = 0;
          isEnableAttachment = 0;
          isEnableTimeIn = 0;
        isEnableTimeOut = 0;
      }else if(timeIn != 0 && timeOut !=0 && row.SHIFT && publicHolidayValues.includes(row.SHIFT.trim())){
        status =  "Present";
        // taStatus = "Completed";
        isCompleted = 1;
        dayStatusId = 11;
        isEnableReason = 0;
          isEnableJustification = 0;
          isEnableAttachment = 0;
          isEnableTimeIn = 0;
        isEnableTimeOut = 0;
      }else if(timeIn != 0 && timeOut !=0 && row.SHIFT &&  offDayValues.includes(row.SHIFT.trim())){
        status =  "Present";
        // taStatus = "Completed";
        isCompleted = 1;
        dayStatusId = 11;
        isEnableReason = 0;
          isEnableJustification = 0;
          isEnableAttachment = 0;
          isEnableTimeIn = 0;
        isEnableTimeOut = 0;
      }else if(timeIn != 0 && timeOut !=0 && row.SHIFT && restDayValues.includes(row.SHIFT.trim())){
        status =  "Present";
        // taStatus = "Completed";
        isCompleted = 1;
        dayStatusId = 11;
        isEnableReason = 0;
          isEnableJustification = 0;
          isEnableAttachment = 0;
          isEnableTimeIn = 0;
        isEnableTimeOut = 0;
      }else{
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

export async function runDailyMigration(params: MigrationParams) {
  let lastEmployeeId = 0;

  while (true) {
    const employees = await fetchEmployeeBatch(params, lastEmployeeId);

   if (!employees.length) break;

    const { EmployeeId } = employees.at(-1)!;
    lastEmployeeId = EmployeeId;

    await processEmployeeBatch(employees, params);
  }
}


async function fetchEmployeeBatch(
  params: MigrationParams,
  lastEmployeeId: number
):Promise<Employee[]> {
  let query = Employee.query()
    .select([
      "Employee.EmployeeId",
      "Employee.Name",
      "Employee.SAPDName",
      "Employee.SAPDCode",
      "Employee.eType",
      "Employee.sFTPActive",
      "Employee.StaffType",
      "Employee.eGroup",
      "Employee.Grade",
      "ccn.CostCentreCode",
      "ccn.Description as CostCentreName",
    ])
    .leftJoin(
      "CostCentreNew as ccn",
      "Employee.CostCentreCode",
      "ccn.OldCostCentreCode"
    )
    .where("Employee.EmployeeId", ">", lastEmployeeId)
    .orderBy("Employee.EmployeeId")
    .limit(EMP_BATCH_SIZE);

  if (params.sapdName) {
    query.where("Employee.SAPDName", params.sapdName);
  }

  if (params.costCentreCode) {
    query.where("ccn.CostCentreCode", params.costCentreCode);
  }

  if ([0, 1].includes(Number(params.sftpActive))) {
    query.where("Employee.sFTPActive", Number(params.sftpActive));
  }

  if (params.eTypes && params.eTypes !== "All") {
    query.whereIn("Employee.eType", params.eTypes.split(","));
  }

  return query;
}



async function fetchDailyBatch(
  employeeIds: number[],
  startDate: string,
  endDate: string
) {
  return Daily.query()
    .alias("A")
    .select([
      "A.DATE",
      "A.EMP_CODE",
      "A.TIMEIN",
      "A.TIMEOUT",
      "A.REASON",
      "A.SHIFT",
    ])
    .whereBetween("A.DATE", [
      `${startDate} 00:00:00.000`,
      `${endDate} 23:59:59.000`,
    ])
    .whereIn("A.EMP_CODE", employeeIds)
    .orderBy(["A.EMP_CODE", "A.DATE"]);
}

async function processEmployeeBatch(employees: Employee[], params: MigrationParams) {
  const empMap = new Map(
    employees.map((e) => [e.EmployeeId, e])
  );

  const dailyRows = await fetchDailyBatch(
    employees.map((e) => e.EmployeeId),
    params.startDate,
    params.endDate
  );

  const bulkPayload: any[] = [];

  for (const row of dailyRows) {
    const emp = empMap.get(Number(row.EMP_CODE));
    if (!emp) continue;

    const shiftData = await getShiftCached(row.SHIFT, row.DATE);
    const attendance = await fetchAttendanceStatus(
      row,
      moment(row.DATE),
      shiftData
    );

    bulkPayload.push({
      EmployeeId: emp.EmployeeId,
      Name: emp.Name,
      eType: emp.eType,
      StaffType: emp.StaffType || 0,
      sFTPActive: emp.sFTPActive ? 1 : 0,
      Date: formatDate(row.DATE),
      Day: getDayOfWeek(row.DATE),
      ShiftTimeIn: shiftData?.TIMEIN || 0,
      ShiftTimeOut: shiftData?.TIMEOUT || 0,
      Shift: row.SHIFT || "",
      Group: emp.eGroup || "",
      Grade: emp.Grade || "",
      TrackTimeIn: row.TIMEIN || 0,
      TrackTimeOut: row.TIMEOUT || 0,
      TrackStatus: attendance.status,
      TrackedWorkingHours: attendance.trackedWorkingHours || 0,
      ScheduledWorkingHours: attendance.scheduledWorkingHours || 0,
      DayStatusId: attendance.dayStatusId || 0,
      Status: 1,
      SAPDCode: emp.SAPDCode,
      SAPDName: emp.SAPDName,
      CostCentreCode: emp.CostCentreCode,
      CostCentreName: emp.CostCentreName,
    });

    if (bulkPayload.length === INSERT_BATCH_SIZE) {
      await bulkUpsertDailyTrack(bulkPayload);
      bulkPayload.length = 0;
    }
  }

  if (bulkPayload.length) {
    await bulkUpsertDailyTrack(bulkPayload);
  }
}
async function bulkUpsertDailyTrack(rows: any[]) {
  if (!rows.length) return;

  const tempTable = getTempTableName();
  const trx = await knexDB1.transaction();

  try {
    // 1️⃣ Create GLOBAL temp table
    await trx.raw(`
      CREATE TABLE ${tempTable} (
        EmployeeId INT,
        Date DATE,
        Day NVARCHAR(20),
        Name NVARCHAR(255),
        eType NVARCHAR(50),
        StaffType INT,
        sFTPActive BIT,
        ShiftTimeIn INT,
        ShiftTimeOut INT,
        Shift NVARCHAR(50),
        [Group] NVARCHAR(50),
        Grade NVARCHAR(50),
        TrackTimeIn INT,
        TrackTimeOut INT,
        TrackStatus NVARCHAR(MAX),
        TrackedWorkingHours INT,
        ScheduledWorkingHours INT,
        DayStatusId INT,
        Status INT,
        SAPDCode NVARCHAR(50),
        SAPDName NVARCHAR(100),
        CostCentreCode NVARCHAR(50),
        CostCentreName NVARCHAR(100)
      );
    `);

    // 2️⃣ Parameter-safe inserts
    const MAX_SQL_PARAMS = 2000;
    const COLUMN_COUNT = 23;
    const SAFE_BATCH_SIZE = Math.floor(MAX_SQL_PARAMS / COLUMN_COUNT);

    for (let i = 0; i < rows.length; i += SAFE_BATCH_SIZE) {
      const chunk = rows.slice(i, i + SAFE_BATCH_SIZE);

      const valuesSql = chunk
        .map(
          () =>
            `(
              ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?
            )`
        )
        .join(",");

      const bindings = chunk.flatMap((r) => [
        r.EmployeeId,
        r.Date,
        r.Day,
        r.Name,
        r.eType,
        r.StaffType,
        r.sFTPActive,
        r.ShiftTimeIn,
        r.ShiftTimeOut,
        r.Shift,
        r.Group,
        r.Grade,
        r.TrackTimeIn,
        r.TrackTimeOut,
        r.TrackStatus,
        r.TrackedWorkingHours,
        r.ScheduledWorkingHours,
        r.DayStatusId,
        r.Status,
        r.SAPDCode,
        r.SAPDName,
        r.CostCentreCode,
        r.CostCentreName,
      ]);

      await trx.raw(
        `
        INSERT INTO ${tempTable} (
          EmployeeId, Date, Day, Name, eType, StaffType, sFTPActive,
          ShiftTimeIn, ShiftTimeOut, Shift, [Group], Grade,
          TrackTimeIn, TrackTimeOut, TrackStatus,
          TrackedWorkingHours, ScheduledWorkingHours,
          DayStatusId, Status,
          SAPDCode, SAPDName, CostCentreCode, CostCentreName
        )
        VALUES ${valuesSql}
        `,
        bindings
      );
    }

    // 3️⃣ MERGE
    await trx.raw(`
      MERGE DailyTrack AS target
      USING ${tempTable} AS source
      ON target.EmployeeId = source.EmployeeId
         AND target.Date = source.Date
      WHEN MATCHED THEN
        UPDATE SET
          Name = source.Name,
          eType = source.eType,
          StaffType = source.StaffType,
          sFTPActive = source.sFTPActive,
          ShiftTimeIn = source.ShiftTimeIn,
          ShiftTimeOut = source.ShiftTimeOut,
          Shift = source.Shift,
          [Group] = source.[Group],
          Grade = source.Grade,
          TrackTimeIn = source.TrackTimeIn,
          TrackTimeOut = source.TrackTimeOut,
          TrackStatus = source.TrackStatus,
          TrackedWorkingHours = source.TrackedWorkingHours,
          ScheduledWorkingHours = source.ScheduledWorkingHours,
          DayStatusId = source.DayStatusId,
          Status = source.Status,
          SAPDCode = source.SAPDCode,
          SAPDName = source.SAPDName,
          CostCentreCode = source.CostCentreCode,
          CostCentreName = source.CostCentreName
      WHEN NOT MATCHED THEN
        INSERT (
          EmployeeId, Date, Day, Name, eType, StaffType, sFTPActive,
          ShiftTimeIn, ShiftTimeOut, Shift, [Group], Grade,
          TrackTimeIn, TrackTimeOut, TrackStatus,
          TrackedWorkingHours, ScheduledWorkingHours,
          DayStatusId, Status,
          SAPDCode, SAPDName, CostCentreCode, CostCentreName
        )
        VALUES (
          source.EmployeeId, source.Date, source.Day, source.Name,
          source.eType, source.StaffType, source.sFTPActive,
          source.ShiftTimeIn, source.ShiftTimeOut, source.Shift,
          source.[Group], source.Grade,
          source.TrackTimeIn, source.TrackTimeOut, source.TrackStatus,
          source.TrackedWorkingHours, source.ScheduledWorkingHours,
          source.DayStatusId, source.Status,
          source.SAPDCode, source.SAPDName,
          source.CostCentreCode, source.CostCentreName
        );
    `);

    // 4️⃣ Cleanup (important)
    await trx.raw(`DROP TABLE ${tempTable}`);

    await trx.commit();
  } catch (err) {
    await trx.rollback();
    throw err;
  }
}
