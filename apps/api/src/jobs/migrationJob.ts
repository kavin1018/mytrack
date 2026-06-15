import { parentPort } from 'worker_threads';
import moment from 'moment-timezone';
import Employee from '@root/models/employees';
import Daily from '@root/models/daily';
import ShiftChild from '@root/models/shiftChild';
import { getEmployeeById } from '@root/utils/getEmployeebyId';
import { getHolidayStatus, getStatusControls } from '@root/utils/attendanceStatusHelper';
import DailyTrack from '@root/models/dailyTrack';
import Leave from '@root/models/leaves';
import Travel from '@root/models/travel';
import LeaveType from '@root/models/leaveTypes';
import TravelType from '@root/models/travelType';
import { WorkflowApprover } from '@root/models/workflowApprover';
import LeaveSubmission from '@root/models/leaveSubmission';
import { updateLeaveTrack, updateMigrationLeaveTrack } from '@root/services/leaveTrackService';
import { syncTravelTrack } from '@root/services/travelTrackService';
import IncompleteStatus from '@root/models/IncompleteStatus';
import UpdatedTimeInOut from '@root/models/updatedTimeInOut';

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



const getUTIO = async (empCode: number, date: string) => {
  // Placeholder for actual UTIO fetching logic
  console.log('empCode', empCode);
  const updateTIO = await UpdatedTimeInOut.query()
    .alias('A')
    .select([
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
      'A.isRestDay as IsRestDay',
      'C.PaymentStatus as DeductionStatus',
      'C.ProcessDate as DeductionDate',
      'C.UpdatedMonth as DeductionUpdatedMonth',
      'C.CreatedMonth as DeductionCreatedMonth',
      'C.UpdatedBy as DeductionUpdatedBy',
      'C.UpdatedDate as DeductionUpdatedDate',
      'D.PaymentStatus as PaybackStatus',
      'D.ProcessDate as PaybackDate',
      'D.UpdatedMonth as PaybackUpdatedMonth',
      'D.CreatedMonth as PaybackCreatedMonth',
      'D.CreateDate as PaybackCreatedDate',
      'D.CreatedBy as PaybackCreatedBy',
      UpdatedTimeInOut.raw('[D].[T&A Status]').as('PTNAStatus'),

    ])
    .innerJoin('tblTNARequest as B', function () {
      this.on('A.EmpNo', '=', 'B.EmployeeNo')
        .andOn('A.Date', '=', 'B.TNADate');
    })
    .leftJoin('tblDeduction as C', function () {
      this.on('A.EmpNo', '=', 'C.EmployeeID')
        .andOn('A.Date', '=', 'C.Date');
    })
    .leftJoin('tblFinalPayBack as D', function () {
      this.on('A.EmpNo', '=', 'D.EmployeeID')
        .andOn('A.Date', '=', 'D.Date');
    })
    .where('A.Date', date)
    .andWhere('A.EmpNo', empCode)
    .first();
  return updateTIO;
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


  const updateTIO = await getUTIO(Number(row.EMP_CODE), formattedDate);
  console.log('updateTIO', updateTIO);

  const leave = await Leave.query()
    .select('LeaveId', 'LeaveTypeId', 'EmployeeId', 'SubLeaveTypeId',
      'SubLeaveGroupId', 'LeaveSummaryId', 'LeaveAllocationId',
      'LeaveEntitlementId', 'TotalDays', 'StartCategory', 'EndCategory',
      'ApprovalStatus', 'ReferenceNumber', 'StartDate', 'EndDate')
    .where("EmployeeId", employeeId)
    .where("StartDate", "<=", formattedDate)
    .where("EndDate", ">=", formattedDate)
    .first();
  // console.log(getLeaveData);

  if (leave) {
    isLeaveApplied = 1;
    leaveId = leave.LeaveId;
    leaveTypeId = leave.LeaveTypeId;
    const leaveSubmission = await LeaveSubmission.query().where('LeaveId', leave.LeaveId).first();
    await updateMigrationLeaveTrack(leave, leaveSubmission);
  }

  const travel = await Travel.query()
    .select('TravelId', 'TravelTypeId', 'ReferenceNo', 'StartDate', 'EndDate')
    .where("EmployeeId", employeeId)
    .where("StartDate", "<=", formattedDate)
    .where("EndDate", ">=", formattedDate)
    .first();

  if (travel) {
    isTravelApplied = 1;
    travelId = travel.TravelId;
    travelTypeId = travel.TravelTypeId;
    const travelTrack = await WorkflowApprover.query().select('SubmissionStatus').where('ReferenceNo', travel.ReferenceNo as string).first();
    //await updateTravelTrack(travel,travelTrack);
    await syncTravelTrack({
      EmployeeId: employeeId,
      TravelId: travel.TravelId,
      ReferenceNo: travel.ReferenceNo as string,
      TravelTypeId: travel.TravelTypeId,
      StartDate: travel.StartDate as string,
      EndDate: travel.EndDate as string,
      ApprovalStatus: travelTrack?.SubmissionStatus as string
    }, null);

  }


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
    dayStatusId = 8;
    isEnableReason = 1;
    isEnableJustification = 1;
    isEnableAttachment = 1;
    isEnableTimeIn = 1;
    isEnableTimeOut = 1;
    // taStatus = 'Completed';
    isCompleted = 1;
  } else if (timeIn == 0 && timeOut == 0 && row.SHIFT && offDayValues.includes(row.SHIFT.trim())) {
    status = "OFF DAY";
    dayStatusId = 10;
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
    dayStatusId = 1;
    isEnableReason = 0;
    isEnableJustification = 1;
    isEnableAttachment = 1;
    isEnableTimeIn = 0;
    isEnableTimeOut = 0;
    // }else if (timeIn !=0 && timeOut !=0 && timeIn >= shiftIn  && timeOut < shiftOut){
  } else if (timeIn != 0 && timeOut != 0 && timeIn <= shiftIn && timeOut < shiftOut) {
    status = "Early Leaver";
    dayStatusId = 2;
    isEnableReason = 0;
    isEnableJustification = 1;
    isEnableAttachment = 1;
    isEnableTimeIn = 0;
    isEnableTimeOut = 0;
  } else if (timeIn != 0 && timeIn <= shiftIn && timeOut == 0) {// Single swipe (only check-in)
    status = "Single Swipe";
    dayStatusId = 11;
    isEnableReason = 1;
    isEnableJustification = 1;
    isEnableAttachment = 1;
    isEnableTimeIn = 0;
    isEnableTimeOut = 1;
  } else if (timeIn == 0 && timeOut != 0) {
    status = "Single Swipe";
    dayStatusId = 11;
    isEnableReason = 1;
    isEnableJustification = 1;
    isEnableAttachment = 1;
    isEnableTimeIn = 1;
    isEnableTimeOut = 1;
  } else if (timeIn != 0 && timeOut == 0) {
    status = "Single Swipe";
    dayStatusId = 11;
    isEnableReason = 1;
    isEnableJustification = 1;
    isEnableAttachment = 1;
    isEnableTimeIn = 1;
    isEnableTimeOut = 1;
  } else if (timeIn != 0 && timeOut != 0 && totalWorkingHours < scheduledWorkingHours) {
    status = "Insufficient Working Hours";
    dayStatusId = 4;
    isEnableReason = 0;
    isEnableJustification = 1;
    isEnableAttachment = 1;
    isEnableTimeIn = 1;
    isEnableTimeOut = 1;
  } else if (timeIn != 0 && timeOut != 0 && timeIn <= shiftIn && timeOut >= shiftOut) {
    status = "Present";
    // taStatus = "Completed";
    isCompleted = 1;
    dayStatusId = 5;
    isEnableReason = 0;
    isEnableJustification = 0;
    isEnableAttachment = 0;
    isEnableTimeIn = 0;
    isEnableTimeOut = 0;
  } else if (timeIn != 0 && timeOut != 0 && row.SHIFT && publicHolidayValues.includes(row.SHIFT.trim())) {
    status = "Present";
    // taStatus = "Completed";
    isCompleted = 1;
    dayStatusId = 5;
    isEnableReason = 0;
    isEnableJustification = 0;
    isEnableAttachment = 0;
    isEnableTimeIn = 0;
    isEnableTimeOut = 0;
  } else if (timeIn != 0 && timeOut != 0 && row.SHIFT && offDayValues.includes(row.SHIFT.trim())) {
    status = "Present";
    // taStatus = "Completed";
    isCompleted = 1;
    dayStatusId = 5;
    isEnableReason = 0;
    isEnableJustification = 0;
    isEnableAttachment = 0;
    isEnableTimeIn = 0;
    isEnableTimeOut = 0;
  } else if (timeIn != 0 && timeOut != 0 && row.SHIFT && restDayValues.includes(row.SHIFT.trim())) {
    status = "Present";
    // taStatus = "Completed";
    isCompleted = 1;
    dayStatusId = 5;
    isEnableReason = 0;
    isEnableJustification = 0;
    isEnableAttachment = 0;
    isEnableTimeIn = 0;
    isEnableTimeOut = 0;
  } else {
    status = 'Absent';
    dayStatusId = 3;
    isEnableReason = 1;
    isEnableJustification = 1;
    isEnableAttachment = 1;
    isEnableTimeIn = 1;
    isEnableTimeOut = 1;
  }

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
    trackTimeIn = updateTIO?.TrackTimeIn ? await parseTime(updateTIO?.TrackTimeIn) : Number(timeIn) || 0;
    trackTimeOut = updateTIO?.TrackTimeOut ? await parseTime(updateTIO?.TrackTimeOut) : Number(timeOut) || 0;
    updatedTimeIn = updateTIO?.UpdatedTimeIn ? await parseTime(updateTIO?.UpdatedTimeIn) : 0;
    updatedTimeOut = updateTIO?.UpdatedTimeOut ? await parseTime(updateTIO?.UpdatedTimeOut) : 0;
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
    ptnaStatus
  };
}

(async () => {
  console.log('Update Current Job started at:', moment().tz('Asia/Kuala_Lumpur').format('DD/MM/YYYY HH:mm:ss'));

  try {
    const BATCH_SIZE = 100;
    let offset = 0;
    let hasMore = true;

    // const startDate = moment().year(2026).month(2).date(1).format('YYYY-MM-DD'); // Jan 1

    // const endDate = moment().year(2026).month(2).date(31).format('YYYY-MM-DD');  // Jul 31


    // const yesterdayDate = moment().tz('Asia/Kuala_Lumpur').subtract(1, 'day').startOf('day').format('YYYY-MM-DD');
    const yesterdayDate = moment().subtract(1, 'day').startOf('day').format('YYYY-MM-DD');

    // const today = moment().tz('Asia/Kuala_Lumpur').format('YYYY-MM-DD');
    const today = moment().format('YYYY-MM-DD');

    while (hasMore) {
      const employees = await Employee.query()
        .leftJoin('CostCentreNew', 'CostCentreNew.OldCostCentreCode', 'Employee.CostCentreCode')
        // .where('Employee.EmployeeId', 262506)
        // .whereIn('eExecutive', ['E', 'NE'])
        .whereIn('eType', ['P', 'C', 'Z'])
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
          'CostCentreNew.Description as CostCentreName',
        );

      console.log('employees.length', employees.length);
      if (!employees.length) {
        hasMore = false;
        break;
      }

      for (const emp of employees) {
        const sFTPActive = (emp.sFTPActive) ? 1 : 0;
        const dailyRecords = await Daily.query()
          .select('EMP_CODE', 'DATE', 'SHIFT', 'TIMEIN', 'TIMEOUT', 'REASON')
          .where('EMP_CODE', emp.EmployeeId)
          .where('DATE', yesterdayDate)
          .where(query => (
            query.whereNotNull('SHIFT').orWhere('SHIFT', '')
          )
          );

        if (!dailyRecords.length) {
          console.log(`No records found for ${emp.EmployeeId}`);
          continue;
        }

        for (const record of dailyRecords) {
          try {

            const recDate = new Date(record.DATE);
            let isBreakContract = false;
            // Compare Date objects
            if (!(emp.DateJoin <= recDate && emp.DateEnd >= recDate)) {
              //continue; // skip if not in range
              isBreakContract = true;
            }

            const formattedDate = formatDate(record.DATE);
            const dayOfWeek = getDayOfWeek(record.DATE);
            const shiftData = await getShiftData(record.SHIFT, record.DATE);

            const defaultStart = shiftData?.TIMEIN || 0;
            const defaultEnd = shiftData?.TIMEOUT || 0;

            const { TIMEIN: timeIn, TIMEOUT: timeOut } = record;


            const attendanceStatus = await fetchAttendanceStatus(record, moment(record.DATE), shiftData);
            const {
              status,
              isCompleted,
              // reason: ReasonStatus,
              // justification: JustificationStatus,
              // attachment: AttachmentStatus,
              scheduledWorkingHours,
              trackedWorkingHours,
              // leaveId,
              // leaveTypeId,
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
              ptnaStatus
            } = attendanceStatus;

            const insertPayload = {
              EmployeeId: emp.EmployeeId,
              Name: emp.Name,
              eType: emp.eType,
              StaffType: (emp.StaffType) ? emp.StaffType : 0,
              sFTPActive: sFTPActive,
              Date: formattedDate,
              Day: dayOfWeek,
              ShiftTimeIn: Number(defaultStart),
              ShiftTimeOut: Number(defaultEnd),
              Shift: record.SHIFT || '',
              Group: emp.eGroup || '',
              Grade: emp.Grade || '',
              TrackTimeIn: trackTimeIn ? trackTimeIn : Number(timeIn) || 0,
              TrackTimeOut: trackTimeOut ? trackTimeOut : Number(timeOut) || 0,
              TrackStatus: isBreakContract ? 'Break Contract' : status,
              Status: 1,
              IsCompleted: isCompleted || 0,
              TrackedWorkingHours: trackedWorkingHours || 0,
              ScheduledWorkingHours: scheduledWorkingHours || 0,
              IsEnableReason: isEnableReason,
              IsEnableAttachment: isEnableAttachment,
              IsEnableJustification: isEnableJustification,
              IsEnableTimeIn: isEnableTimeIn,
              IsEnableTimeOut: isEnableTimeOut,
              // LeaveId: leaveId || 0,
              // LeaveTypeId: leaveTypeId || 0,
              TravelId: travelId || 0,
              TravelTypeId: travelTypeId || 0,
              DayStatusId: (isBreakContract ? 12 : dayStatusId) || 0,
              TrackDayStatusId: (isBreakContract ? 12 : dayStatusId) || 0,
              IncompleteStatusId: (dayStatusId == 1) ? 11 : 0,
              SAPDCode: emp.SAPDCode || '',
              SAPDName: emp.SAPDName || '',
              CostCentreCode: emp.CostCentreCode || '',
              CostCentreName: emp.CostCentreName || '',
              Reason: reason || '',
              Justification: justification || '',
              // CreatedDate: createdDate || '',
              // ModifiedDate: updatedDate || '',
              TaStatus: taStatus || '',
              UpdateTimeIn: updatedTimeIn || 0,
              UpdateTimeOut: updatedTimeOut || 0,
              DeductionStatus: deductionStatus,
              DeductionDate: deductionDate || null,
              DeductionSalaryMonth: deductionUpdatedMonth || '',
              // DeductionCreatedMonth: deductionCreatedMonth || '',
              PaybackStatus: paybackStatus || '',
              PaybackDate: paybackDate || null,
              PaybackSalaryMonth: paybackUpdatedMonth || '',
              // PaybackCreatedMonth: paybackCreatedMonth || '',
              //PtnaStatus: ptnaStatus || ''
            };

            console.log('insertPayload', insertPayload);
            const existingTrack = await DailyTrack.query()
              .where('Date', formattedDate)
              .where('EmployeeId', emp.EmployeeId)
              .first();

            if (existingTrack) {
              const updated = await existingTrack.$query().patchAndFetch(insertPayload);
              console.log(`Updated: ${emp.EmployeeId} | ${formattedDate}`);
            } else {
              const inserted = await DailyTrack.query().insert(insertPayload);
              console.log(`Created: ${emp.EmployeeId} | ${formattedDate}`);
            }

          } catch (innerErr) {
            console.error(`Error processing daily record for ${emp.EmployeeId}:`, innerErr);
          }
        }
      }

      offset += BATCH_SIZE;
    }
  } catch (error) {
    console.error('Error running cron job:', error);
    parentPort?.postMessage('error');
    process.exit(0);
  }
})();


