import { triggerMail } from "./email";
import { getEmployeeById } from "./getEmployeebyId";


interface NotificationData {
  [key: string]: any;
}
const EmailURL = process.env.HOST;

export const NotificationToRequestor = async (data: NotificationData): Promise<void> => {
  const { referenceNumber } = data;
  const RequestoEmployeeId = parseInt(data.RequestoEmployeeId, 10)
  const requestorCommonDetails = await getEmployeeById(RequestoEmployeeId);
  // Common data for requestor
  const requestorData = {
    Name: requestorCommonDetails.Name,
    RequestorName: requestorCommonDetails.Name,
    SubmissionId: data.SubmissionId,
    URL: `https://${EmailURL}/mytrack/user/submissions/SubmitView?SubmissionId=${data.SubmissionId}`,
  };
  await triggerMail('Submission Notification To Requestor', RequestoEmployeeId, requestorData);
};

export const NotificationToApprover = async (data: NotificationData): Promise<void> => {
  const { referenceNumber, todoId } = data;
  const RequestoEmployeeId = parseInt(data.RequestoEmployeeId, 10)
  const requestorCommonDetails = await getEmployeeById(RequestoEmployeeId);
  const ApproverEmployeeId = parseInt(data.ApproverId, 10)
  const ApproverCommonDetails = await getEmployeeById(ApproverEmployeeId);
  // console.log(referenceNumber)
  // console.log(ApproverCommonDetails.Name)
  // console.log(requestorCommonDetails.Name)

  // Common data for requestor
  const requestorData = {
    Name: ApproverCommonDetails.Name,
    ApproverName: ApproverCommonDetails.Name,
    RequestorName: requestorCommonDetails.Name,
    ReferenceNo: referenceNumber,
    URL: `https://${EmailURL}/mytrack/user/todolist/view?TodoId=${todoId}`,
  };
  await triggerMail('Submission Notification To Approver', ApproverEmployeeId, requestorData);
};

export const CancelNotification = async (data: NotificationData): Promise<void> => {
  const { ReferenceNo } = data;

  const requestorDetails = await getEmployeeById(data.RequestoEmployeeId);
  const approverDetails = await getEmployeeById(data.ApproverId);

  const CancelledData = {
    ReferenceNo: ReferenceNo,
    ApproverName: approverDetails.Name,
    RequestorName: requestorDetails.Name,
  };
  await triggerMail('Cancelled Notification', data.ApproverId, CancelledData);
};


export const ApprovalNotification = async (data: NotificationData): Promise<void> => {
  const { ReferenceNo } = data;
  const RequestorEmployeeId = parseInt(data.RequestoEmployeeId, 10)
  const RequestorDetails = await getEmployeeById(RequestorEmployeeId);
  const ApproverEmployeeId = parseInt(data.ApproverId, 10)
  const ApproverDetails = await getEmployeeById(ApproverEmployeeId);

  // Common data for requestor
  const templateData = {
    ReferenceNo: ReferenceNo,
    RequestorName: RequestorDetails.Name,
    ApproverName: ApproverDetails.Name,
  };
  await triggerMail('Approval Notification', RequestorEmployeeId, templateData);
};
export const RejectedNotification = async (data: NotificationData): Promise<void> => {
  const { ReferenceNo } = data.ReferenceNo;
  const RequestorEmployeeId = parseInt(data.RequestoEmployeeId, 10)
  const RequestorDetails = await getEmployeeById(RequestorEmployeeId);
  const ApproverEmployeeId = parseInt(data.ApproverId, 10)
  const ApproverDetails = await getEmployeeById(ApproverEmployeeId);

  // Common data for requestor
  const templateData = {
    ReferenceNo: ReferenceNo,
    RequestorName: RequestorDetails.Name,
    ApproverName: ApproverDetails.Name,
  };
  await triggerMail('Rejection Notification', RequestorEmployeeId, templateData);
};

export const LastWeekIncompleteAttendanceNotification = async (data: NotificationData): Promise<void> => {
  // const {ReferenceNo} = data.ReferenceNo;
  // const RequestorEmployeeId = parseInt(data.RequestoEmployeeId, 10)
  // const RequestorDetails = await getEmployeeById(RequestorEmployeeId);
  // const ApproverEmployeeId = parseInt(data.ApproverId, 10)
  // const ApproverDetails = await getEmployeeById(ApproverEmployeeId);

  // Common data for requestor
  const templateData = {
    EmployeeId: data.EmployeeId,
    tableData: data.TableData,
    tableHtml: data.tableHtml,
    employeeName: data.employeeName,
    RequestorName: data.employeeName,
    startDate: data.startDate,
    endDate: data.endDate
  };
  // const ccEmails = data.ccEmail ? [data.ccEmail] : [];
  // await triggerMail('Weekly Incomplete Attendance', data.EmployeeId, templateData, ccEmails);
  await triggerMail('Weekly Incomplete Attendance', data.EmployeeId, templateData);
};


export const IncompleteApprovalNotification = async (data: NotificationData): Promise<void> => {
  // Common data for requestor
  const templateData = {
    ApproverName: data.ApproverName || '',
    tableData: data.TableData,
    tableHtml: data.tableHtml,
    ActionButtons: data.ActionButtons || '',
  };
  console.log('templateData', templateData);
  await triggerMail('Incomplete Approval Mail', data.EmployeeId, templateData);
};


