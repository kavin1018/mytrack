import * as yup from 'yup';

export const hrUserSchema = yup.object().shape({
    EmployeeId: yup.number().required('Employee Id is Required'),
    IsHR: yup.string().required('Is HR is Required'),
    Role: yup.string().required('Role is Required'),
    CreatedBy: yup.number(),
});