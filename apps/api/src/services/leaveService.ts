import CalendarTMSPattern from "@root/models/calendarTMSPattern";
import Staff from "@root/models/staffs";
import { getLoginEmployeeId } from "@root/utils/helper";
import moment from "moment";


  export async function getCalendar(year: number, month: number, calendarCode: string ){   
  
    const result = await CalendarTMSPattern.query()
                              .where("CALENDAR_YEAR",year)
                              .where("CALENDAR_MONTH", month)
                              .where('CALENDAR_CODE', calendarCode)
                              .first();

    return result;
  }

  export async function getCalendarCode(employeeId: number){   
    const employee = await Staff.query()
                              .select("CALENDAR_CODE")
                              .where("EMP_CODE",employeeId)
                              .first();

    return employee?.CALENDAR_CODE;
  }
  
  // Malaysia Time Zone
  const MALAYSIA_TZ = "Asia/Kuala_Lumpur";
  
  // Function to calculate leave days
  // export async function calculateLeaveDays(startDate: moment.Moment, endDate: moment.Moment, calendars: any[]) {
  //   let validLeaveDays = 0;
  
  //   while (startDate.isSameOrBefore(endDate, "day")) {
  //     const year = startDate.year();
  //     const month = startDate.month() + 1; // 0-based index in moment.js
  //     const dayIndex = startDate.date();
  
  //     // Find correct month's calendar
  //     const calendar = calendars.find((c) => c.CALENDAR_YEAR === year && c.CALENDAR_MONTH === month);
  
  //     if (calendar) {
  //       const dayKey = `D${dayIndex}`;
  //       const dayType = calendar[dayKey];
  
  //       if (dayType !== "off day" && dayType !== "ph" && dayType !== "rest") {
  //         validLeaveDays++;
  //       }
  //     }
  
  //     startDate.add(1, "day"); // Move to next day
  //   }
  
  //   return validLeaveDays;
  // }
  

  export async function calculateLeaveDays(
    startDate: moment.Moment,
    endDate: moment.Moment,
    startCategory: number | 0,
    endCategory: number | 0,
    calendars: any[],
    includes: any
  ) {
    let totalLeaveDays = 0;

    // Destructure `includes` for better readability
  const { includePublicHoliday, includeOffDay, includeRestDay } = includes;

  // Use a Set for better lookup performance
  const excludedPrefixes = new Set<string>();

  // Dynamically add prefixes based on `includes`
  if (!includePublicHoliday || includePublicHoliday == 0) excludedPrefixes.add("ph");
  if (!includeOffDay || includeOffDay == 0) excludedPrefixes.add("off").add("od");
  if (!includeRestDay || includeRestDay == 0) excludedPrefixes.add("rest").add("rd");


  
    let currentDate = startDate.clone();
  
    while (currentDate.isSameOrBefore(endDate, "day")) {
      const year = currentDate.year();
      const month = currentDate.month() + 1;
      const dayIndex = currentDate.date();
  
      // Find the relevant month's calendar
      const calendar = calendars.find((c) => c.CALENDAR_YEAR === year && c.CALENDAR_MONTH === month);
  
      if (calendar) {
        const dayKey = `D${dayIndex}`;
        const dayType = calendar[dayKey]?.toLowerCase().trim(); // Normalize
  

        if (!Array.from(excludedPrefixes).some((prefix) => dayType.startsWith(prefix))) {
          let leaveValue = 1; // Default full day
  
          // Handle first and last day based on leave category
          if (currentDate.isSame(startDate, "day")) {
            if(startCategory){
              leaveValue = startCategory === 3 ? 1 : 0.5; // Whole day = 1, Half-day = 0.5
            }
          } else if (currentDate.isSame(endDate, "day")) {
            if(endCategory){
              leaveValue = endCategory === 3 ? 1 : 0.5;
            }
          }
  
          totalLeaveDays += leaveValue;

        }
        // // Exclude off days, public holidays, etc.
        // if (!excludedDays.has(dayType)) {
        //   let leaveValue = 1; // Default full day
  
        //   // Handle first and last day based on leave category
        //   if (currentDate.isSame(startDate, "day")) {
        //     if(startCategory){
        //       leaveValue = startCategory === 3 ? 1 : 0.5; // Whole day = 1, Half-day = 0.5
        //     }
        //   } else if (currentDate.isSame(endDate, "day")) {
        //     if(endCategory){
        //       leaveValue = endCategory === 3 ? 1 : 0.5;
        //     }
        //   }
  
        //   totalLeaveDays += leaveValue;
        // }
      }
  
      currentDate.add(1, "day"); // Move to next day
    }
  
    return totalLeaveDays;
  }
  
  
  
  