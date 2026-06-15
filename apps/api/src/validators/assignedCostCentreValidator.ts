import * as yup from 'yup';

export const assignedCostCentreSchema = yup.object().shape({
    EmployeeId: yup.string().required('TemplateName is Required'),
    CostCentreCodes: yup.string().required('Subject is Required'),
});
