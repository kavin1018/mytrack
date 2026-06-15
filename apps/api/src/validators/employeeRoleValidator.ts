import * as yup from 'yup';

export const employeeRoleSchema = yup.object().shape({
    EmployeeIds: yup.array().required('Employee Ids are Required'),
    RoleId: yup.number().required('Employee Id is Required'),
    DepartmentName: yup.string().required('Department Name is Required'),
});


export const employeeRoleUpdateSchema = yup.object().shape({
    EmployeeId: yup.number().required('Employee Ids are Required'),
    RoleId: yup.number().required('Employee Id is Required'),
    DepartmentName: yup.string().required('Department Name is Required'),
});