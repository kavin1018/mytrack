import * as yup from 'yup';

export const approverRequestSchema = yup.object().shape({
    EmployeeId: yup.string().required('EmployeeId is Required'),
    FirstVerifierEmployeeId: yup.string().required('First Verifier EmployeeId is Required'),
    SecondVerifierEmployeeId: yup.string().required('Second Verifier EmployeeId is Required'),
    ApproverEmployeeId: yup.string().required('Approver EmployeeId is Required'),
    ApprovalStatus: yup.string(),
});
