import * as yup from 'yup';

export const submissionListSchema = yup.object().shape({
    ApprovalStatus: yup.string().required('Approval Status is Required'),
})

export const submissionReferenceNoSchema = yup.object().shape({
    referenceNo: yup.string().required('Reference No is Required'),
});

export const submissionIdSchema = yup.object().shape({
    SubmissionId: yup.number().required('Submission Id is Required'),
});


export const approveRevertDraftSubmissionSchema = yup.object().shape({
    submissionId: yup.number().required('Submission Id is required'),
});