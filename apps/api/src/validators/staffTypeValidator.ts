import * as yup from 'yup';

export const staffTypeSchema = yup.object().shape({
    Name: yup.string().required('Name is Required'),
    Category: yup.string().required('Category is Required'),
    Details: yup.string().required('Details is Required'),
});
