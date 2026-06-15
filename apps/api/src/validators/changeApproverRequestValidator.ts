import * as yup from 'yup';

export const changeApproverRequestSchema = yup.object().shape({
   EmployeeId: yup.number().required('Employee Id is Required'),
   ApproverEmployeeId: yup.number().required('Approver Employee Id is Required'),
});