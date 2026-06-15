// utils/dateformate.ts

// export const formatCreatedDate = (createdDate: Date): string => {
//     // Get the components of the date
//     const day = String(createdDate.getDate()).padStart(2, '0');
//     const month = String(createdDate.getMonth() + 1).padStart(2, '0'); // Adding 1 because months are zero-based
//     const year = createdDate.getFullYear();
//     const hours = String(createdDate.getHours()).padStart(2, '0');
//     const minutes = String(createdDate.getMinutes()).padStart(2, '0');
//     const seconds = String(createdDate.getSeconds()).padStart(2, '0');

//     // Create the formatted date string
//     const formattedDate = `${month}-${day}-${year} ${hours}:${minutes}:${seconds}`;

//     return formattedDate;
// };

export const publicHolidayFormat = (holidayDate: string): string => {

    if(!holidayDate){
        return "";
    }
    // Split the date string and reverse the order of components
    const parts = holidayDate.split('-');
    if (parts.length !== 3) {
        return holidayDate;
    }
    
    // Rearrange from YYYY-MM-DD to DD/MM/YYYY
    return `${parts[2]}/${parts[1]}/${parts[0]}`;
      // return holidayDate.replace(/-/g, '/');
};


export const formatCreatedDate = (createdDate: any): string => {
  const d = createdDate instanceof Date ? createdDate : new Date(createdDate);
  if (isNaN(d.getTime())) {
    return 'Invalid Date';
  }
  const year = d.getFullYear();
  const month = String(d.getMonth() + 1).padStart(2, '0');
  const day = String(d.getDate()).padStart(2, '0');

  let hours = d.getHours();
  const minutes = String(d.getMinutes()).padStart(2, '0');
  const period = hours >= 12 ? 'PM' : 'AM';

  hours = hours % 12 || 12; // Convert to 12-hour format, and handle midnight (0 should be 12)

  // return `${day}/${month}/${year}`;
  return `${day}/${month}/${year} @ ${hours}:${minutes} ${period}`;
};
export const formatCreatedDateOnly = (createdDate: any): string => {
  const d = createdDate instanceof Date ? createdDate : new Date(createdDate);
  if (isNaN(d.getTime())) {
    return 'Invalid Date';
  }
  const year = d.getFullYear();
  const month = String(d.getMonth() + 1).padStart(2, '0');
  const day = String(d.getDate()).padStart(2, '0');

  let hours = d.getHours();
  const minutes = String(d.getMinutes()).padStart(2, '0');
  const period = hours >= 12 ? 'PM' : 'AM';

  hours = hours % 12 || 12; // Convert to 12-hour format, and handle midnight (0 should be 12)

  // return `${day}/${month}/${year}`;
  return `${day}/${month}/${year}`;
};
export const dateMonthYear = (date: any): string => {
    const d = date instanceof Date ? date : new Date(date);
    if (isNaN(d.getTime())) {
      return 'Invalid Date';
    }
    const year = d.getFullYear();
    const month = String(d.getMonth() + 1).padStart(2, '0');
    const day = String(d.getDate()).padStart(2, '0');

    return `${day}/${month}/${year}`;
};
export const toHHmm = (value: number | string | null | undefined): string => {
  if (value === null || value === undefined) return '';
  const s = String(value);
  if (s.includes(':')) return s; // already HH:mm
  const timeStr = s.padStart(4, '0');
  return `${timeStr.slice(0, 2)}:${timeStr.slice(2, 4)}`;
};

export const formatTime =(date: Date | string): string =>{
  // Ensure we are working with a Date object
  const parsedDate = new Date(date);

  // Extract hours and minutes
  let hours = parsedDate.getHours();
  const minutes = parsedDate.getMinutes();

  // Determine AM or PM
  const period = hours >= 12 ? 'PM' : 'AM';

  // Convert hours to 12-hour format
  hours = hours % 12 || 12; // Convert '0' hour to '12'

  // Format minutes with leading zero if necessary
  const formattedMinutes = minutes.toString().padStart(2, '0');

  // Construct the time string
  return `${hours}.${formattedMinutes} ${period}`;
}