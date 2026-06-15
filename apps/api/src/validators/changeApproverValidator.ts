import * as yup from 'yup';

export const updateChangeApproverSchema = yup.object().shape({
    referenceNo: yup.string().required('referenceNo is Required'),
    EmployeeId: yup.number().required('Employee Id is Required'),
    Status: yup.string().required('Status is Required'),
});
export const addChangeApproverSchema = yup.object().shape({
   EmployeeId: yup.number().required('Employee Id is Required'),
});
export const statusChangeApproverSchema = yup.object().shape({
    Status: yup.string().required('Status is Required'),
});
export const EmployeeIdChangeApproverSchema = yup.object().shape({
    EmployeeId: yup.string().required('Employee Id is Required'),
});
