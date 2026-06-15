import * as yup from 'yup';

export const leaveSchema = yup.object().shape({
    // ReferenceNumber: yup.string().required('Reference number is required'),
    LeaveTypeId: yup.number().required('Leave Type Id is Required'),
    // SubLeaveTypeId: yup.number(),
    SubLeaveGroupId: yup.number(),
    LeaveEntitlementId: yup.number().required('Leave Entitlement Id is Required'),
    LeaveSummaryId: yup.number().required('Leave Entitlement Id is Required'),
    StartDate: yup.string().required('Start Date of the Leave is Required'),
    EndDate: yup.string().required('End Date of the Leave is Required'),
    // LeaveCategory: yup.string().required('Leave Category is Required'),
    StartCategory: yup.string().required('Start Category is Required'),
    EndCategory: yup.string(),
    Reason: yup.string().required('Reason is Required'),
    Address: yup.string(),
    // PanelClinicId: yup.string(),
    // PanelClinicName: yup.string(),
    RequestLetterPath: yup.string(),
    ApprovalStatus: yup.string().required('ApprovalStatus is Required'),
    IsBehalf: yup.string(),
});
