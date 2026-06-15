import * as yup from 'yup';

export const publicHolidaySchema = yup.object().shape({
    Date: yup.string().required('Date is Required'),
    Details: yup.string().required('Details is Required'),
    Group: yup.string().required('Group is Required'),
    Replacement: yup.string().required('Replacement are Required'),
});
