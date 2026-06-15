import Daily from "@root/models/daily";
import DailyTrack from "@root/models/dailyTrack";
import Employee from "@root/models/employees";
import Leave from "@root/models/leaves";
import LeaveSubmission from "@root/models/leaveSubmission";
import ShiftChild from "@root/models/shiftChild";
import TMSHolidayDetails from "@root/models/tmsHolidayDetails";
import Travel from "@root/models/travel";
import { WorkflowApprover } from "@root/models/workflowApprover";
import { getCalendar, getCalendarCode } from "@root/services/leaveService";
import { updateLeaveTrack } from "@root/services/leaveTrackService";
import { syncTravelTrack } from "@root/services/travelTrackService";
import { getHolidayStatus } from "@root/utils/attendanceStatusHelper";
import moment from "moment";
import { parentPort } from "worker_threads";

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
  };

  const getShiftData = async (shiftCode:string, date:string) => {
    return await ShiftChild.query()
      .select('SHIFT_CODE', 'TIMEIN', 'TIMEOUT', 'WRK_HRS')
      .where('SHIFT_CODE', shiftCode)
      .where('SHIFT_DAY', String(moment(date).isoWeekday()))
      .first();
  };

const parseTime = async(t:any) => {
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

const publicHolidayValues = [
    "PH",
    "PH-SHFT2",
    "PH NOON",
    "PH-SHFT1-R",
    "PH-SHFT2-R",
    "PH-NS 8-R",
    "PH NS",
    "PH-DS SEC",
    "PH-R",
    "PH-NS SEC",
    "PH-NH",
    "PH-WKA1",
    
  ];

  const offDayValues = [
    "OFF",
    "OFF DAY",
    "OD-SHFT1",
    "OD-SHFT2",
    "OD-R",
    "OD-DS SEC",
    "OD-NS 8-R",
    "OD-WKA1",
    "OFF DAY NS",
    "OD-NS SEC",
    "SAT OFF",
    "OFF NOON",
    "OD-WKA3",
    "OD-NS 8-R",
    "OD-WKA2",
    "O",
    "OD-NHG",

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
    "RD-WKA2",
    "RD-SHFT2-R",
    "R",
    "R-NS 7",
    "R-DS 7",
    "RD-WKA3",
    "DS 8 - R",
    "DS 7 - R",
    "NS 7 - R",
    "NS 8 - R"
  ];


const getDayOfWeek = (date:string) => moment(date).format('dddd');

(async () => {
    console.log('Update Current Job started at:', moment().tz('Asia/Kuala_Lumpur').format('DD/MM/YYYY HH:mm:ss'));
  
    try {
        
      const BATCH_SIZE = 100;
      let offset = 0;
      let hasMore = true;
      const MALAYSIA_TZ = 'Asia/Kuala_Lumpur';

      const year = 2025;
    const month = 1;
    const day = 8;

      const attDate = moment().year(year).month(month - 1).date(day).format('YYYY-MM-DD'); // Jan 1
    //   const startDate = moment().year(2025).month(3).date(1).format('YYYY-MM-DD'); // Jan 1
    //   const endDate = moment().year(2025).month(6).date(30).format('YYYY-MM-DD');  // Jul 31
  
    while (hasMore) {
        const employees = await Employee.query()
          .join('CostCentreNew', 'CostCentreNew.OldCostCentreCode', 'Employee.CostCentreCode')
          .whereIn('eExecutive', ['E', 'NE'])
          .whereIn('eType', ['P', 'C', 'Z'])
          .whereIn('sFTPActive', [0,1]) // Active Employees Only
          .orderBy('EmployeeId')
          .limit(BATCH_SIZE)
          .offset(offset)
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
                  );
  
        if (!employees.length) {
            hasMore = false;
            break;
        }

        if(employees.length > 0){
            for (const emp of employees) {

            const calendarCode = await getCalendarCode(emp.EmployeeId);
            if (!calendarCode) {
                continue;
            }

            const calendar = await getCalendar(year,month,calendarCode);

            
            let dayStatus: string | undefined;
            if (calendar) {
                dayStatus = calendar[`D${day}`];
              

            console.log('dayStatus',dayStatus);
            const dailyRecord = await Daily.query()
            .where('EMP_CODE', emp.EmployeeId)
            .where('DATE',attDate).first();

            if(dailyRecord){
                let status = '';
                let dateMoment = moment(dailyRecord.DATE);
                const dayOfWeek = getDayOfWeek(dailyRecord.DATE);
                let isComingLate =  0;
                let isGoingEarly =  0;
                let totalWorkingHours =  0;
                let scheduledWorkingHours =  0;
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
                const formattedDate = dateMoment.format("YYYY-MM-DD");

                const leave = await Leave.query()
                    .where("EmployeeId", dailyRecord.EMP_CODE)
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
                    .where("EmployeeId", dailyRecord.EMP_CODE)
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
                        EmployeeId: Number(dailyRecord.EMP_CODE),
                        TravelId: travel.TravelId,
                        ReferenceNo: travel.ReferenceNo as string,
                        TravelTypeId: travel.TravelTypeId,
                        StartDate: travel.StartDate as string,
                        EndDate: travel.EndDate as string,
                        ApprovalStatus: travelTrack?.SubmissionStatus as string
                    }, null); 

                    }


                    status = 'Absent';
                    dayStatusId = 1;
                    isEnableReason = 1;
                    isEnableJustification = 1;
                    isEnableAttachment = 1;
                    isEnableTimeIn = 1;
                    isEnableTimeOut = 1;

      
                const shiftData = await getShiftData(dailyRecord.SHIFT, dailyRecord.DATE);

                const defaultStart = shiftData?.TIMEIN || 0;
                const defaultEnd = shiftData?.TIMEOUT || 0;
                const shiftIn = await parseTime(defaultStart);
                const shiftOut = await parseTime(defaultEnd);

                const timeIn = await parseTime(dailyRecord.TIMEIN);
                const timeOut = await parseTime(dailyRecord.TIMEOUT);
                totalWorkingHours = await calculateTotalHours(timeIn, timeOut);
                if (timeIn == 0 && timeOut == 0 && publicHolidayValues.includes(dayStatus) ) {
                    // status = "Public Holiday";
                    status = await getHolidayStatus(dateMoment);
                    dayStatusId = 10;
                    isEnableReason = 1;
                    isEnableJustification = 1;
                    isEnableAttachment = 1;
                    isEnableTimeIn = 1;
                    isEnableTimeOut = 1;
                  }
                  

                  if (timeIn == 0 && timeOut == 0 && offDayValues.includes(dayStatus)) {
                    status = "OFF DAY";
                    dayStatusId = 8;
                     isEnableReason = 1;
                    isEnableJustification = 1;
                    isEnableAttachment = 1;
                    isEnableTimeIn = 1;
                    isEnableTimeOut = 1;
                  }

                  if (timeIn == 0 && timeOut == 0 && restDayValues.includes(dayStatus)) {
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
            
                  
                  const workHours: number = Number(shiftData?.WRK_HRS) || 0;
                  scheduledWorkingHours = Math.round(workHours * 100);
            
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

                if(timeIn != 0 && timeOut !=0 && publicHolidayValues.includes(dayStatus)){
                    status =  "Present";
                    dayStatusId = 11;
                    isEnableReason = 0;
                      isEnableJustification = 0;
                      isEnableAttachment = 0;
                      isEnableTimeIn = 0;
                    isEnableTimeOut = 0;
                  }



                if(timeIn != 0 && timeOut !=0 && offDayValues.includes(dayStatus)){
                    status =  "Present";
                    dayStatusId = 11;
                    isEnableReason = 0;
                      isEnableJustification = 0;
                      isEnableAttachment = 0;
                      isEnableTimeIn = 0;
                    isEnableTimeOut = 0;
                  }
                  
                  if(timeIn != 0 && timeOut !=0 && restDayValues.includes(dayStatus)){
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
      

                  const insertPayload = {
                    EmployeeId: emp.EmployeeId,
                    Name: emp.Name,
                    eType: (emp.eType)?String(emp.eType):'',
                    sFTPActive: Number(emp.sFTPActive),
                    Date: formattedDate,
                    Day: dayOfWeek,
                    ShiftTimeIn: Number(defaultStart),
                    ShiftTimeOut: Number(defaultEnd),
                    Shift: dailyRecord.SHIFT || '',
                    Group: emp.eGroup || '',
                    Grade: emp.Grade || '',
                    TrackTimeIn: Number(timeIn) || 0,
                    TrackTimeOut: Number(timeOut) || 0,
                    TrackStatus: status,
                    Reason: dailyRecord.REASON || '',
                    Status: 1,
                    TrackedWorkingHours: totalWorkingHours || 0,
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
                  

            }else{
                const dayOfWeek = getDayOfWeek(attDate);             
                
               
               

                if(publicHolidayValues.includes(dayStatus)){

                    const holidayDetail = await TMSHolidayDetails.query()
                        .select("TMS_HOLIDAY_DETAILS_DESC")
                        .where("DATE_", attDate)
                        .first();

                    const status =  `Public Holiday - ${holidayDetail?.TMS_HOLIDAY_DETAILS_DESC}` || "Public Holiday";


                    let dayStatusId = 10;
                    let  isEnableReason = 1;
                    let  isEnableJustification = 1;
                    let  isEnableAttachment = 1;
                    let  isEnableTimeIn = 1;
                    let  isEnableTimeOut = 1;

                    const insertPayload = {
                        EmployeeId: emp.EmployeeId,
                        Name: emp.Name,
                        eType: (emp.eType)?String(emp.eType):'',
                        sFTPActive: Number(emp.sFTPActive),
                        Date: attDate,
                        Day: dayOfWeek,
                        ShiftTimeIn: 0,
                        ShiftTimeOut: 0,
                        Shift: dayStatus,
                        Group: emp.eGroup || '',
                        Grade: emp.Grade || '',
                        TrackTimeIn: 0,
                        TrackTimeOut: 0,
                        TrackStatus: status,
                        Reason: '',
                        Status: 1,
                        TrackedWorkingHours:  0,
                        ScheduledWorkingHours:  0,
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
                        .where('Date', attDate)
                        .where('EmployeeId', emp.EmployeeId)
                        .first();
          
                      if (existingTrack) {
                        await existingTrack.$query().patchAndFetch(insertPayload);
                        console.log(`Updated: ${emp.EmployeeId} | ${attDate}`);
                      } else {
                        await DailyTrack.query().insert(insertPayload);
                        console.log(`Created: ${emp.EmployeeId} | ${attDate}`);
                      }
                      
                }

                if(offDayValues.includes(dayStatus)){
                    let status = "OFF DAY";
                    let dayStatusId = 8;
                    let isEnableReason = 1;
                    let isEnableJustification = 1;
                    let isEnableAttachment = 1;
                    let isEnableTimeIn = 1;
                    let isEnableTimeOut = 1;

                    const insertPayload = {
                        EmployeeId: emp.EmployeeId,
                        Name: emp.Name,
                        eType: (emp.eType)?String(emp.eType):'',
                        sFTPActive: Number(emp.sFTPActive),
                        Date: attDate,
                        Day: dayOfWeek,
                        ShiftTimeIn: 0,
                        ShiftTimeOut: 0,
                        Shift: dayStatus,
                        Group: emp.eGroup || '',
                        Grade: emp.Grade || '',
                        TrackTimeIn: 0,
                        TrackTimeOut: 0,
                        TrackStatus: status,
                        Reason: '',
                        Status: 1,
                        TrackedWorkingHours:  0,
                        ScheduledWorkingHours:  0,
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
                        .where('Date', attDate)
                        .where('EmployeeId', emp.EmployeeId)
                        .first();
          
                      if (existingTrack) {
                        await existingTrack.$query().patchAndFetch(insertPayload);
                        console.log(`Updated: ${emp.EmployeeId} | ${attDate}`);
                      } else {
                        await DailyTrack.query().insert(insertPayload);
                        console.log(`Created: ${emp.EmployeeId} | ${attDate}`);
                      }
                      
                }

                if(restDayValues.includes(dayStatus)){
                    let status = "REST";
                    let dayStatusId = 9;
                    let  isEnableReason = 1;
                    let isEnableJustification = 1;
                    let isEnableAttachment = 1;
                    let isEnableTimeIn = 1;
                    let isEnableTimeOut = 1;

                    const insertPayload = {
                        EmployeeId: emp.EmployeeId,
                        Name: emp.Name,
                        eType: (emp.eType)?String(emp.eType):'',
                        sFTPActive: Number(emp.sFTPActive),
                        Date: attDate,
                        Day: dayOfWeek,
                        ShiftTimeIn: 0,
                        ShiftTimeOut: 0,
                        Shift: dayStatus,
                        Group: emp.eGroup || '',
                        Grade: emp.Grade || '',
                        TrackTimeIn: 0,
                        TrackTimeOut: 0,
                        TrackStatus: status,
                        Reason: '',
                        Status: 1,
                        TrackedWorkingHours:  0,
                        ScheduledWorkingHours:  0,
                        IsSingleSwipe:  0,
                        IsInSufficientHours: 0,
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
                        .where('Date', attDate)
                        .where('EmployeeId', emp.EmployeeId)
                        .first();
          
                      if (existingTrack) {
                        await existingTrack.$query().patchAndFetch(insertPayload);
                        console.log(`Updated: ${emp.EmployeeId} | ${attDate}`);
                      } else {
                        await DailyTrack.query().insert(insertPayload);
                        console.log(`Created: ${emp.EmployeeId} | ${attDate}`);
                      }


                }

                console.log("Recods not found in Daily Table:")
            }

                

            console.log('calendar',calendar);

            
            } else {
                // Handle missing calendar (e.g., log, throw error, or set default)
                console.warn('Calendar not found');
                dayStatus = undefined;
          }
        
        }
    }else{
        console.log('No Employees found')
    }
        offset += BATCH_SIZE;
}
      
    } catch (error) {
      console.error('Error running cron job:', error);
      parentPort?.postMessage('error');
    }
  })();
