import * as yup from 'yup';

export const roleSchema = yup.object().shape({
    Name: yup.string().required('Name is Required'),
});