import * as yup from 'yup';

export const leaveTypeSchema = yup.object().shape({
    Name: yup.string().required('Name is Required'),
    Gender: yup.string().required('Gender is Required'),
    Religions: yup.string().required('Religions are Required'),
});
