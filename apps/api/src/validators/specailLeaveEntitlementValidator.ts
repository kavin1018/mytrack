import * as yup from 'yup';

export const specialLeaveEntitlementSchema = yup.object().shape({
    EmployeeId: yup.string().required('Employee Id is Required'),
    LeaveTypeId: yup.string().required('Leave Type Id is Required'),
    SubLeaveTypeId: yup.string().required('Sub Leave Type Id is Required'),
    SubLeaveGroupId: yup.string().required('Sub Leave Group Id is Required'),
    // DayType: yup.string().required('Day Type is Required'),
    TotalDays: yup.string().required('Total Days is Required'),
    // ApprovalWorkflow: yup.string().required('Approval Workflow is Required'),
    IsAttachmentRequired: yup.string().required('IsAttachmentRequired is Required'),
});
