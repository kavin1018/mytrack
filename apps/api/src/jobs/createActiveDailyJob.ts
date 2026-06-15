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
import { updateLeaveTrack } from '@root/services/leaveTrackService';
import { syncTravelTrack } from '@root/services/travelTrackService';

const calculateTotalHours = async (timeIn: any, timeOut: any) => {
  const inHours = Math.floor(timeIn / 100);
  const inMinutes = timeIn % 100;

  const outHours = Math.floor(timeOut / 100);
  const outMinutes = timeOut % 100;

  const inDate = new Date();
  inDate.setHours(inHours, inMinutes, 0, 0);

  const outDate = new Date();
  outDate.setHours(outHours, outMinutes, 0, 0);

  // const diffMs = outDate.getTime() - inDate.getTime();
  const diffMs = Math.abs(outDate.getTime() - inDate.getTime());
  const totalMinutes = diffMs / (1000 * 60);

  const hours = Math.floor(totalMinutes / 60);
  const minutes = Math.floor(totalMinutes % 60);

  return hours * 100 + minutes;
}

const formatDate = (date:string) => moment(date).format('YYYY-MM-DD');
const getDayOfWeek = (date:string) => moment(date).format('dddd');
const getShiftData = async (shiftCode:string, date:string) => {
  return await ShiftChild.query()
    .select('SHIFT_CODE', 'TIMEIN', 'TIMEOUT', 'WRK_HRS')
    .where('SHIFT_CODE', shiftCode)
    .where('SHIFT_DAY', String(moment(date).isoWeekday()))
    .first();
};

const parseTime = (t:any) => {
  console.log('t',t);
  if (!t || t === 0 || t === "0" || t === "NULL" || t == null || t === undefined) return 0;
  // if (t == null || t === 0 || t === '0' || t === 'NULL' || t === '') return 0;
  let str = String(t).trim();

  // If it's a pure number like 800 or 1730, convert to "08:00" or "17:30"
  if (/^\d{3,4}$/.test(str)) {
    str = str.padStart(4, "0");
    str = `${str.slice(0, 2)}:${str.slice(2)}`;
  }

  const m = moment(str, "HH:mm", true);
  return m.isValid() ? Number(m.format("HHmm")) : 0;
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
  
    let isComingLate =  0;
    let isGoingEarly =  0;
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

    const leave = await Leave.query()
          .where("EmployeeId", employeeId)
          .where("StartDate", "<=", formattedDate)
          .where("EndDate", ">=", formattedDate)
          .first();
        // console.log(getLeaveData);
        
        if (leave) {
          isLeaveApplied = 1;
          leaveId = leave.LeaveId;
          leaveTypeId = leave.LeaveTypeId;
          const leaveSubmission = await LeaveSubmission.query().where('LeaveId',leave.LeaveId).first();
          await updateLeaveTrack(leave,leaveSubmission);
        }      
  
        const travel = await Travel.query()
          .where("EmployeeId", employeeId)
          .where("StartDate", "<=", formattedDate)
          .where("EndDate", ">=", formattedDate)
          .first();
  
        if (travel) {
          isTravelApplied = 1;
          travelId = travel.TravelId;
          travelTypeId = travel.TravelTypeId;
          const travelTrack = await WorkflowApprover.query().where('ReferenceNo',travel.ReferenceNo as string).first();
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
  
      status = 'Absent';
      dayStatusId = 1;
      isEnableReason = 1;
      isEnableJustification = 1;
      isEnableAttachment = 1;
      isEnableTimeIn = 1;
      isEnableTimeOut = 1;

    // }
  
    const defaultStart = shiftData?.TIMEIN || 0;
    const defaultEnd = shiftData?.TIMEOUT || 0;


    //  Late / Early logic if not already set

      // const shiftIn = (defaultStart)?Number(moment(defaultStart, "HH:mm").format("HHmm")):0;
      // const shiftOut = (defaultEnd)?Number(moment(defaultEnd, "HH:mm").format("HHmm")):0;
      // const timeIn = (row.TIMEIN && row.TIMEIN != 0)?Number(moment(row.TIMEIN, "HH:mm").format("HHmm")):0;
      // const timeOut = (row.TIMEOUT && row.TIMEOUT != 0 )?Number(moment(row.TIMEOUT, "HH:mm").format("HHmm")):0;

      // console.log('defaultStart',defaultStart)
      // console.log('defaultEnd',defaultEnd)
      // console.log('row.TIMEIN',row.TIMEIN)
      // console.log('row.TIMEOUT',row.TIMEOUT)
      const shiftIn = await parseTime(defaultStart);
      const shiftOut = await parseTime(defaultEnd);
      const timeIn = await parseTime(row.TIMEIN);
      const timeOut = await parseTime(row.TIMEOUT);

      console.log('row.SHIFT',row.SHIFT)

      if (timeIn == 0 && timeOut == 0 && row.SHIFT && publicHolidayValues.includes(row.SHIFT.trim()) ) {
        // status = "Public Holiday";
        status = await getHolidayStatus(dateMoment);
        dayStatusId = 10;
        isEnableReason = 1;
        isEnableJustification = 1;
        isEnableAttachment = 1;
        isEnableTimeIn = 1;
        isEnableTimeOut = 1;
      }

      if (timeIn == 0 && timeOut == 0 && row.SHIFT && offDayValues.includes(row.SHIFT.trim())) {
        status = "OFF DAY";
        dayStatusId = 8;
         isEnableReason = 1;
        isEnableJustification = 1;
        isEnableAttachment = 1;
        isEnableTimeIn = 1;
        isEnableTimeOut = 1;
      }
      if (timeIn == 0 && timeOut == 0 && row.SHIFT && restDayValues.includes(row.SHIFT.trim())) {
        status = "REST";
        dayStatusId = 9;
         isEnableReason = 1;
        isEnableJustification = 1;
        isEnableAttachment = 1;
        isEnableTimeIn = 1;
        isEnableTimeOut = 1;
      } 
  
      if ( timeIn != 0 && timeOut != 0 && timeIn > shiftIn && timeOut > shiftOut) {
          isComingLate = 1;
          status = "Late Comer";
          dayStatusId = 5;
           isEnableReason = 0;
            isEnableJustification = 1;
            isEnableAttachment = 1;
            isEnableTimeIn = 0;
            isEnableTimeOut = 0;
      }
       
      if (timeIn !=0 && timeOut !=0 && timeIn >= shiftIn  && timeOut < shiftOut){
        isGoingEarly = 1;
        status = "Early Leaver";
        dayStatusId = 6;
        isEnableReason = 0;
            isEnableJustification = 1;
            isEnableAttachment = 1;
            isEnableTimeIn = 0;
            isEnableTimeOut = 0;
      } 
  
        totalWorkingHours = await calculateTotalHours(row.TIMEIN, row.TIMEOUT);
        const workHours = shiftData?.WRK_HRS || 0;
        scheduledWorkingHours = (workHours)?Math.round(workHours * 100):0;
  
        // Single swipe (only check-in)
       
      if(timeIn !=0  && timeIn <= shiftIn && timeOut == 0){
        status = "Single Swipe";
        dayStatusId = 7;
        isEnableReason = 1;
            isEnableJustification = 1;
            isEnableAttachment = 1;
            isEnableTimeIn = 0;
            isEnableTimeOut = 1;
      }

      if(timeIn == 0 && timeOut !=0 ){
        status = "Single Swipe";
        dayStatusId = 7;
        isEnableReason = 1;
            isEnableJustification = 1;
            isEnableAttachment = 1;
            isEnableTimeIn = 1;
            isEnableTimeOut = 1;
      }

      if(timeIn !=0 && timeOut !=0 &&  totalWorkingHours < scheduledWorkingHours){
        status =  "Insufficient Working Hours";
        dayStatusId = 2;
        isEnableReason = 0;
            isEnableJustification = 1;
            isEnableAttachment = 1;
            isEnableTimeIn = 1;
            isEnableTimeOut = 1;
      }

      if(timeIn != 0 && timeOut !=0 && timeIn <= shiftIn && timeOut >= shiftOut){
        status =  "Present";
        dayStatusId = 11;
        isEnableReason = 0;
          isEnableJustification = 0;
          isEnableAttachment = 0;
          isEnableTimeIn = 0;
        isEnableTimeOut = 0;
      }

      if(timeIn != 0 && timeOut !=0 && row.SHIFT && publicHolidayValues.includes(row.SHIFT.trim())){
        status =  "Present";
        dayStatusId = 11;
        isEnableReason = 0;
          isEnableJustification = 0;
          isEnableAttachment = 0;
          isEnableTimeIn = 0;
        isEnableTimeOut = 0;
      }
  
      if(timeIn != 0 && timeOut !=0 && row.SHIFT && offDayValues.includes(row.SHIFT.trim())){
        status =  "Present";
        dayStatusId = 11;
        isEnableReason = 0;
          isEnableJustification = 0;
          isEnableAttachment = 0;
          isEnableTimeIn = 0;
        isEnableTimeOut = 0;
      }
      
      if(timeIn != 0 && timeOut !=0 && row.SHIFT && restDayValues.includes(row.SHIFT.trim())){
        status =  "Present";
        dayStatusId = 11;
        isEnableReason = 0;
          isEnableJustification = 0;
          isEnableAttachment = 0;
          isEnableTimeIn = 0;
        isEnableTimeOut = 0;
      }

      if(leave){
        if(leave.StartCategory != 3 && leave.ApprovalStatus == 'Approved'){

          const lunchIn = shiftData?.LUNCH_IN || 0;
          const lunchOut = shiftData?.LUNCH_OUT || 0;

          const shiftLunchIn = await parseTime(lunchIn);
          const shiftLunchOut = await parseTime(lunchOut);

          if (shiftLunchIn != 0 && shiftLunchOut != 0){
            
            if(timeIn && timeOut && leave.StartCategory == 1 && timeIn < shiftLunchIn && timeOut < shiftOut){
                  isGoingEarly = 1;
                  status = "Early Leaver";
                  dayStatusId = 6;
                  isEnableReason = 0;
                  isEnableJustification = 1;
                  isEnableAttachment = 1;
                  isEnableTimeIn = 0;
                  isEnableTimeOut = 0;
            }

            if(timeIn && leave.StartCategory == 1 && shiftLunchIn < timeIn){
                isComingLate = 1;
                status = "Late Comer";
                dayStatusId = 5;
                isEnableReason = 0;
                isEnableJustification = 1;
                isEnableAttachment = 1;
                isEnableTimeIn = 0;
                isEnableTimeOut = 0;
            }
            if(timeOut && leave.StartCategory == 2 && shiftLunchOut < timeOut){
                  isGoingEarly = 1;
                  status = "Early Leaver";
                  dayStatusId = 6;
                  isEnableReason = 0;
                  isEnableJustification = 1;
                  isEnableAttachment = 1;
                  isEnableTimeIn = 0;
                  isEnableTimeOut = 0;
            }
            if(timeIn && timeOut && leave.StartCategory == 2 && timeIn < shiftIn && timeOut < shiftLunchOut){
              isGoingEarly = 1;
              status = "Early Leaver";
              dayStatusId = 6;
              isEnableReason = 0;
              isEnableJustification = 1;
              isEnableAttachment = 1;
              isEnableTimeIn = 0;
              isEnableTimeOut = 0;
            }
          }


          
        }
      }
      
    
  
    // // Final UI controls
    // const statusControls = await getStatusControls(status);
  
    return {
      status,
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

(async () => {
  console.log('Update Current Job started at:', moment().tz('Asia/Kuala_Lumpur').format('DD/MM/YYYY HH:mm:ss'));

  try {
    const BATCH_SIZE = 100;
    let offset = 0;
    let hasMore = true;

    const startDate = moment().year(2025).month(0).date(7).format('YYYY-MM-DD'); // Jan 1
    const endDate = moment().year(2025).month(0).date(10).format('YYYY-MM-DD');  // Jul 31
    // const attDate = moment().year(2025).month(0).date(7).format('YYYY-MM-DD');  // Jul 31
    
        const dailyRecords = await Daily.query()
          // .where('EMP_CODE', emp.EmployeeId)
          // .where('DATE',attDate);
          .whereBetween('DATE', [startDate, endDate]);

        if (dailyRecords.length > 0) {
          for (const record of dailyRecords) {
              const emp = await Employee.query()
                .leftJoin('CostCentreNew', 'CostCentreNew.OldCostCentreCode', 'Employee.CostCentreCode')
                .where('EmployeeId',record.EMP_CODE)
                // .whereIn('eExecutive', ['E', 'NE'])
                // .whereIn('eType', ['P', 'C', 'Z'])
                // .where('sFTPActive', 1) // Active Employees Only
                // .orderBy('EmployeeId')
                // .limit(BATCH_SIZE)
                // .offset(offset)
                .select(
                  'Employee.EmployeeId as EmployeeId',
                  'Employee.Name as Name',
                  'Employee.sFTPActive as sFTPActive',
                  'Employee.eType as eType',
                  'Employee.eGroup as eGroup',
                  'Employee.Grade as Grade',
                  'Employee.SAPDCode as SAPDCode',
                  'Employee.SAPDName as SAPDName',
                  'CostCentreNew.CostCentreCode as CostCentreCode',                 
                  'CostCentreNew.Description as CostCentreName',                 
                )
                .first();
              console.log('emp',emp);
              if (!emp) {
                console.log('Employee not found:',record.EMP_CODE);
                continue;
              }
        
              
            const sFTPActive = (emp.sFTPActive) ? 1 :0;

            const formattedDate = formatDate(record.DATE);
            const dayOfWeek = getDayOfWeek(record.DATE);
            const shiftData = await getShiftData(record.SHIFT, record.DATE);

            const defaultStart = shiftData?.TIMEIN || 0;
            const defaultEnd = shiftData?.TIMEOUT || 0;

            const { TIMEIN: timeIn, TIMEOUT: timeOut } = record;
   

            const attendanceStatus = await fetchAttendanceStatus(record, moment(record.DATE), shiftData);
            const {
              status,
              // reason: ReasonStatus,
              // justification: JustificationStatus,
              // attachment: AttachmentStatus,
              scheduledWorkingHours,
              trackedWorkingHours,
              // leaveId,
              // leaveTypeId,
              // travelId,
              // travelTypeId,
              dayStatusId,
              isEnableTimeIn,
              isEnableTimeOut,
              isEnableReason,
              isEnableJustification,
              isEnableAttachment,
            } = attendanceStatus;

            const insertPayload = {
              EmployeeId: emp.EmployeeId,
              Name: emp.Name,
              eType: (emp.eType)?String(emp.eType):'',
              sFTPActive: sFTPActive,
              Date: formattedDate,
              Day: dayOfWeek,
              ShiftTimeIn: Number(defaultStart),
              ShiftTimeOut: Number(defaultEnd),
              Shift: record.SHIFT || '',
              Group: emp.eGroup || '',
              Grade: emp.Grade || '',
              TrackTimeIn: Number(timeIn) || 0,
              TrackTimeOut: Number(timeOut) || 0,
              TrackStatus: status,
              Reason: record.REASON || '',
              Status: 1,
              TrackedWorkingHours: trackedWorkingHours || 0,
              ScheduledWorkingHours: scheduledWorkingHours || 0,
              IsEnableReason: isEnableReason,
              IsEnableAttachment: isEnableAttachment,
              IsEnableJustification: isEnableJustification,
              IsEnableTimeIn: isEnableTimeIn,
              IsEnableTimeOut: isEnableTimeOut,              
              // LeaveId: leaveId || 0,
              // LeaveTypeId: leaveTypeId || 0,
              // TravelId: travelId || 0,
              // TravelTypeId: travelTypeId || 0,
              DayStatusId: dayStatusId || 0,
              TrackDayStatusId: dayStatusId || 0,
              SAPDCode: emp.SAPDCode || '',
              SAPDName: emp.SAPDName || '',
              CostCentreCode: (emp.CostCentreCode)?String(emp.CostCentreCode):'' ,
              CostCentreName: (emp.CostCentreName)?String(emp.CostCentreName):'' ,
            };

            const existingTrack = await DailyTrack.query().modify('active')
              .where('Date', formattedDate)
              .where('EmployeeId', emp.EmployeeId)
              .first();

            if (existingTrack) {
              await existingTrack.$query().patchAndFetch(insertPayload);
              console.log(`Updated: ${emp.EmployeeId} | ${formattedDate}`);
            } else {
              await DailyTrack.query().insert(insertPayload);
              console.log(`Created: ${emp.EmployeeId} | ${formattedDate}`);
            }
            

          
          }
        }else{
          console.log(`No records found for date - ${startDate} - ${endDate}`);
          // console.log(`No records found for date - ${attDate}`);
        }


  } catch (error) {
    console.error('Error running cron job:', error);
    parentPort?.postMessage('error');
  }
})();


