import * as yup from 'yup';

export const subLeaveGroupSchema = yup.object().shape({
    LeaveTypeId: yup.number().required('Leave Type Id is Required'),
    Name: yup.string().required('Name is Required'),
});
