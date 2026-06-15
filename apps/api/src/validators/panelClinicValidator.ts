import * as yup from 'yup';

export const panelClinicSchema = yup.object().shape({
    ClinicName: yup.string().required('Clinic Name is Required'),
    City: yup.string().required('City is Required'),
    State: yup.string().required('State is Required'),
    Pincode: yup.number().required('Pincode is Required'),
    Address: yup.string().required('Address is Required'),
    Latitude: yup.string(),
    Longitude: yup.string(),
});
