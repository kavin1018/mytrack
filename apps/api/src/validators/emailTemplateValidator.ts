import * as yup from 'yup';

export const createEmailTemplateSchema = yup.object().shape({
    TemplateName: yup.string().required('TemplateName is Required'),
    Subject: yup.string().required('Subject is Required'),
    BodyTemplate: yup.string().required('BodyTemplate is Required'),
});
export const updateEmailTemplateSchema = yup.object().shape({
    TemplateName: yup.string().required('TemplateName is Required'),
    Subject: yup.string().required('Subject is Required'),
    BodyTemplate: yup.string().required('BodyTemplate is Required'),
});

