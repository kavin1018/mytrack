import * as yup from 'yup';

export const groupSchema = yup.object().shape({
    GroupName: yup.string().required('Group Name is Required'),
    // Grades: yup.string().required('Grades are Required'),
    // GradeIds: yup.string().required('Grade Ids are Required'),
    CreatedBy: yup.number(),
});