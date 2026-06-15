import * as yup from 'yup';

export const subLeaveTypeSchema = yup.object().shape({
    LeaveTypeId: yup.number().required('Name is Required'),
    Name: yup.string().required('Name is Required')
});
