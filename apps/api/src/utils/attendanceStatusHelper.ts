import moment from "moment";
import TMSHolidayDetails from "@root/models/tmsHolidayDetails";
import shiftChild from "@root/models/shiftChild";
import SettingDayStatus from "@root/models/settingDayStatus";
import { stringify } from "querystring";
import Travel from "@root/models/travel";
import TravelType from "@root/models/travelType";
import { WorkflowApprover } from "@root/models/workflowApprover";
import Leave from "@root/models/leaves";
import LeaveType from "@root/models/leaveTypes";

interface AttendanceStatusResult {
  [key: string]: any;
}
interface StatusControlResult {
  [key: string]: any;
}

export async function determineAttendanceStatus(
  row: any,
  dateMoment: moment.Moment,
): Promise<AttendanceStatusResult> {
  const formattedDate = dateMoment.format("YYYY-MM-DD");

  // ✅ Safe EmployeeId extraction
  let rawEmpCode = '';

  if(row?.EMP_CODE){
    rawEmpCode = row.EMP_CODE;
  }else{
    rawEmpCode = row.EmployeeId;
  }
  const employeeId = parseInt(String(rawEmpCode || "").trim(), 10);
  if (isNaN(employeeId)) {
    throw new Error(`Invalid EmployeeId in DailyTrack: "${rawEmpCode}"`);
  }

  // Default values from row
  let status = '';

  let isComingLate = row.IsComingLateWithSchedule || 0;
  let isGoingEarly = row.IsGoingEarlyWithSchedule || 0;
  let totalWorkingHours = row.TrackedWorkingHours || null;
  let scheduledWorkingHours = row.ScheduledWorkingHours || null;
  // let isLeaveApplied = 0;
  // let leaveId = 0;
  // let leaveTypeId = 0;
  // let isTravelApplied = 0;
  // let travelId = 0;
  // let travelTypeId = 0;


  // const getLeaveData = await Leave.query()
  //       .where("EmployeeId", employeeId)
  //       .where("StartDate", "<=", formattedDate)
  //       .where("EndDate", ">=", formattedDate)
  //       .first();
  //     // console.log(getLeaveData);
      
  //     if (getLeaveData) {
  //       isLeaveApplied = 1;
  //       // leaveId = getLeaveData.LeaveId;
  //       // leaveTypeId = getLeaveData.LeaveTypeId;
  //     }      

  //     const getTravelData = await Travel.query()
  //       .where("EmployeeId", employeeId)
  //       .where("StartDate", "<=", formattedDate)
  //       .where("EndDate", ">=", formattedDate)
  //       .first();

  //     if (getTravelData) {
  //       isTravelApplied = 1;
  //       // travelId = getTravelData.TravelId;
  //       // travelTypeId = getTravelData.TravelTypeId;

  //     }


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

  // ✅ Public holiday / off / rest day check directly from DailyTrack
  if (publicHolidayValues.includes(row.Shift)) {
    // status = "Public Holiday";
    status = await getHolidayStatus(dateMoment);
  } else if (offDayValues.includes(row.Shift)) {
    status = "OFF DAY";
  } else if (restDayValues.includes(row.Shift)) {
    status = "REST";
  } 
  

  // ✅ Late / Early logic if not already set
  if (row.ShiftTimeIn && row.ShiftTimeOut && row.TrackTimeIn && row.TrackTimeOut) {
    const shiftIn = Number(moment(row.ShiftTimeIn, "HH:mm").format("HHmm"));
    const shiftOut = Number(moment(row.ShiftTimeOut, "HH:mm").format("HHmm"));
    const timeIn = Number(moment(row.TrackTimeIn, "HH:mm").format("HHmm"));
    const timeOut = Number(moment(row.TrackTimeOut, "HH:mm").format("HHmm"));

    if (!isComingLate && timeIn > shiftIn) {
      isComingLate = 1;
       status = "Late Comer";
     
    }
     
    if (!isGoingEarly && timeOut < shiftOut){
      isGoingEarly = 1;
      status = "Early Leaver";
    } 

    if (!totalWorkingHours) {
      totalWorkingHours = calculateTotalHours(row.TrackTimeIn, row.TrackTimeOut);
    }
    if (!scheduledWorkingHours) {
      scheduledWorkingHours = calculateTotalHours(row.ShiftTimeIn, row.ShiftTimeOut);
    }

      // Single swipe (only check-in)
    if ((!row.TrackTimeIn && row.TrackTimeOut) || (row.TrackTimeIn && !row.TrackTimeOut)){
      status = "Single Swipe";
    }

    if(row.TrackTimeIn && row.TrackTimeOut && (isComingLate || isGoingEarly) && totalWorkingHours < 3) {
      status =  "Insufficient Working Hours";
    }

  }

  // Final UI controls
  const statusControls = await getStatusControls(status);

  return {
    status,
    reason: statusControls.reason,
    justification: statusControls.justification,
    attachment: statusControls.attachment,
    // isComingLateWithSchedule: isComingLate,
    // isGoingEarlyWithSchedule: isGoingEarly,
    // trackedWorkingHours: totalWorkingHours,
    // scheduledWorkingHours: scheduledWorkingHours,
    // leaveId,
    // leaveTypeId,
    // travelId,
    // travelTypeId,
  };
}


async function getHolidayStatus(dateMoment: moment.Moment): Promise<string> {
  const formattedToday = dateMoment.format("YYYY-MM-DD 00:00:00.000");

  const holidayDetail = await TMSHolidayDetails.query()
    .select("TMS_HOLIDAY_DETAILS_DESC")
    .where("DATE_", formattedToday)
    .first();

  return (
    `Public Holiday - ${holidayDetail?.TMS_HOLIDAY_DETAILS_DESC}` ||
    "Public Holiday"
  );
}


async function calculateWorkingDayStatus(
  row: any,
  shiftData: any,
  todayDate: any,
  shift: any
): Promise<string> {
  const scheduleIn = shiftData.TIMEIN;
  const scheduleOut = shiftData.TIMEOUT;
  const checkIn = row.TIMEIN;
  const checkOut = row.TIMEOUT;

  // Short-circuit checks
  if (!checkIn && checkOut) return "Single Swipe";
  if (checkIn && !checkOut && checkIn <= scheduleIn) return "Single Swipe";

  const isComingLate = checkIn && checkIn > scheduleIn;
  const isGoingEarly = checkOut && checkOut < scheduleOut;

  // Calculate working hours once
  const totalWorked = calculateTotalHours(checkIn, checkOut);
  const scheduledHours = calculateTotalHours(scheduleIn, scheduleOut);

  // 1. Perfect attendance
  if (checkIn && checkOut && checkIn <= scheduleIn && checkOut >= scheduleOut) {
    return "Present";
  }

  // 2. Late Comer
  if (checkIn && checkOut && isComingLate && checkOut >= scheduleOut) {
    return "Late Comer";
  }

  // 3. Early Leaver
  if (checkIn && checkOut && !isComingLate && isGoingEarly) {
    return "Early Leaver";
  }

  // 4. Insufficient Working Hours - less than 3 hours
  if (checkIn && checkOut && (isComingLate || isGoingEarly) && totalWorked < 3) {
    return "Insufficient Working Hours";
  }

  // 5. Scheduled hours not met
  if (
    checkIn && checkOut &&
    (isComingLate || isGoingEarly) &&
    totalWorked < scheduledHours
  ) {
    return "Insufficient Working Hours";
  }

  // 6. Default fallback
  return "Present";
}


// async function getStatusControls(status: string): Promise<StatusControlResult> {
//   let reason = "Enable";
//   let justification = "Enable";
//   let attachment = "Enable";

//   try {
//     if (status !== "Present") {
//       // Normalize status for DB lookup
//       let finalStatus = status;

//       if (status === "OFF DAY") finalStatus = "Off Day";
//       else if (status === "REST") finalStatus = "Rest Day";
//       else if (status.includes("Travel")) finalStatus = "Travel";
//       else if (status.includes("Leave")) finalStatus = "Leave";
//       else if (status.includes("Public Holiday")) finalStatus = "Public Holiday";

//       const settingDayStatus = await SettingDayStatus.query()
//         .where("DayStatus", String(finalStatus))
//         .select("Reason", "Justification", "IsAttachment");

//       if (settingDayStatus && settingDayStatus.length > 0) {
//         const reasons = settingDayStatus
//           .map((item) => item.Reason)
//           .filter((r) => r && r.trim() !== "");
//         reason = reasons.join(",") || reason;
//       }
//     }

//     // Static overrides based on status
//     if (status === "Present" ) {
//       reason = "Disable";
//       justification = "Disable";
//       attachment = "Disable";
//     }

//     if (["Late Comer", "Early Leaver", "Single Swipe", "Insufficient Working Hours", "Absent"].includes(status) ) 
//     {
//       attachment = "Mandatory";
//     }

//     if (status.includes("Travel")) {
//       justification = "Disable";
//       attachment = "Mandatory";
//     }

//   } catch (error) {
//     console.error("Error fetching SettingDayStatus:", error);
//   }

//   return { reason, justification, attachment };
// }

async function getStatusControls(status: string): Promise<StatusControlResult> {
  // Default values
  let reason = "Enable";
  let justification = "Enable";
  let attachment = "Enable";

  try {
    // Normalize status for DB lookup
    const normalizedStatus = (() => {
      if (status === "OFF DAY") return "Off Day";
      if (status === "REST") return "Rest Day";
      if (status.includes("Travel")) return "Travel";
      if (status.includes("Leave")) return "Leave";
      if (status.includes("Public Holiday")) return "Public Holiday";
      return status;
    })();

    // // Only fetch from DB if not Present
    // if (status !== "Present") {
    //   const settingRows = await SettingDayStatus.query()
    //     .where("DayStatus", normalizedStatus)
    //     .select("Reason", "Justification", "IsAttachment");

    //   const reasons = settingRows
    //     .map((r) => r.Reason)
    //     .filter((r) => r?.trim());

    //   if (reasons.length) {
    //     reason = reasons.join(",");
    //   }
    // }

    // Overrides (static logic based on known statuses)
    const mandatoryAttachmentStatuses = [
      "Late Comer",
      "Early Leaver",
      "Single Swipe",
      "Insufficient Working Hours",
      "Absent"
    ];

    if (status === "Present") {
      reason = "Disable";
      justification = "Disable";
      attachment = "Disable";
    } else if (mandatoryAttachmentStatuses.includes(status)) {
      attachment = "Mandatory";
    }

    if (status.includes("Travel")) {
      justification = "Disable";
      attachment = "Mandatory";
    }

  } catch (error) {
    console.error("Error in getStatusControls:", error);
    // fallback: leave default "Enable" values
  }

  return { reason, justification, attachment };
}


// Export individual functions for flexibility
export { getHolidayStatus, calculateWorkingDayStatus, getStatusControls };

// function calculateTotalHours(timeIn: any, timeOut: any): number {
//   const diffMs = new Date(timeOut).getTime() - new Date(timeIn).getTime();
//   return diffMs / (1000 * 60 * 60); // convert ms to hours
// }

// function calculateTotalHours(timeIn: any, timeOut: any): number {
//   const inHours = Math.floor(timeIn / 100);
//   const inMinutes = timeIn % 100;

//   const outHours = Math.floor(timeOut / 100);
//   const outMinutes = timeOut % 100;

//   const inDate = new Date();
//   inDate.setHours(inHours, inMinutes, 0, 0);

//   const outDate = new Date();
//   outDate.setHours(outHours, outMinutes, 0, 0);

//   const diffMs = outDate.getTime() - inDate.getTime();
//   return diffMs / (1000 * 60 * 60); // convert ms to hours
// }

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
