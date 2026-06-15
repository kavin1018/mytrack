import moment from "moment";

// Assuming `getEmployeeById` is defined elsewhere and imported here
import { getEmployeeById } from '@utils/getEmployeebyId';

export const fetchAndFormatRecords = async (
  records: any[],
  dateFormat = "DD/MM/YYYY"
) => {
  // Fetch employee details for 'CreatedBy' and 'ModifiedBy'
  const modifiedByEmployees = await Promise.all(
    records.map(record => getEmployeeById(record.ModifiedBy))
  );
  const createdByEmployees = await Promise.all(
    records.map(record => getEmployeeById(record.CreatedBy))
  );

  // Construct the response with formatted data and employee names
  return records.map((record, index) => ({
    ...record,
    ModifiedBy: modifiedByEmployees[index]?.Name || 'N/A',
    CreatedBy: createdByEmployees[index]?.Name || 'N/A',
    ...(record.ConfirmationLetterFormatId !== undefined && {
      ConfirmationLetterFormat: record.ConfirmationLetterFormatId === 1 ? "Hard Copy" : "Soft Copy",
    }),
    ...(record.StartDate !== undefined && {
        StartDate: moment(record.StartDate, "YYYY-MM-DD").format(dateFormat),
        EndDate: moment(record.EndDate, "YYYY-MM-DD").format(dateFormat),
    }),
    ...(record.FirstLoginDate !== undefined && {
        FirstLoginDate: formatToUTC(record.FirstLoginDate),
        LastLoginDate: formatToUTC(record.LastLoginDate),
    }),
    ...(record.CreatedDate !== undefined && {
        CreatedDate: moment(record.CreatedDate, "YYYY-MM-DD").format(dateFormat),
        ModifiedDate: moment(record.ModifiedDate, "YYYY-MM-DD").format(dateFormat),
         CreatedDateFormat: record.CreatedDate,
         ModifiedDateFormat: record.ModifiedDate
    }),
    ...(record.CreatedOn !== undefined && {
        CreatedOn: moment(record.CreatedOn, "YYYY-MM-DD").format(dateFormat),
        ModifiedOn: moment(record.ModifiedOn, "YYYY-MM-DD").format(dateFormat),
    }),
    ...(record.ApprovalDate !== undefined && {
        ApprovalDate: record.ApprovalDate? moment(record.ApprovalDate, "YYYY-MM-DD").utc().format(dateFormat) : null,
    }),
    ...(record.SubmissionDate !== undefined && {
        SubmissionDate: record.SubmissionDate? moment(record.SubmissionDate, "YYYY-MM-DD").format(dateFormat) : null,
    }),
    ...(record.BroadcastDate !== undefined && {
        BroadcastDate: record.BroadcastDate? moment(record.BroadcastDate, "YYYY-MM-DD").format(dateFormat) : null,
        BroadcastTime: record.BroadcastTime ? moment(record.BroadcastTime).utc().format("HH:mm:ss") : null,
      }),
  }));
};
function formatToUTC(value: any): string {
  const utcDate = moment.utc(value);
  return `${utcDate.format('DD/MM/YYYY')} ${utcDate.format('HH:mm:ss')}`;
}