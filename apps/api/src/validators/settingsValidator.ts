import * as yup from 'yup';

export const AddressTypeSchema = yup.object().shape({
    Name: yup.string().required('Name is required'),
});


export const ChildrenRelationShipSchema = yup.object().shape({
    Name: yup.string().required('Name is required'),
});

export const ChildrenStatusSchema = yup.object().shape({
    Name: yup.string().required('Name is required'),
});

export const ChildrenTaxReliefSchema = yup.object().shape({
    Name: yup.string().required('Name is required'),
});


export const SpouseRelationShipSchema = yup.object().shape({
    Name: yup.string().required('Name is required'),
});


export const SpouseStatusSchema = yup.object().shape({
    Name: yup.string().required('Name is required'),
});

export const SpouseWorkingStatusSchema = yup.object().shape({
    Name: yup.string().required('Name is required'),
});



export const IncompleteStatusSchema = yup.object().shape({
    IncompleteStatus: yup.string().required('IncompleteStatus is required'),
    Reason: yup.string().nullable(),
    Justification: yup.string().nullable(),
    IsAttachment: yup.number().transform((v, o) => (o === '' || o == null ? undefined : Number(o))),
});


export const WorkLocationCategorySchema = yup.object().shape({
    Name: yup.string().required('Name is required'),
});


export const GiftRelationshipSchema = yup.object().shape({
    Name: yup.string().required('Name is required'),
});

export const EmergencyContactRelationshipSchema = yup.object().shape({
    Name: yup.string().required('Name is required'),
});

export const EductionLevelSchema = yup.object().shape({
    Name: yup.string().required('Name is required'),
});

export const contentVersionSchema = yup.object().shape({
    Name: yup.string().required('Name is required'),
    DeclarationTypeId: yup.number().required('DeclarationType Id is required'),
});

export const MMHECompanySchema = yup.object().shape({
    Name: yup.string().required('Name is required'),
});
export const CountrySchema = yup.object().shape({
    Name: yup.string().required('Name is required'),
});
export const StateSchema = yup.object().shape({
    Name: yup.string().required('Name is required'),
});
export const ShirtSizeSchema = yup.object().shape({
    Name: yup.string().required('Name is required'),
});
export const BankSchema = yup.object().shape({
    Name: yup.string().required('Name is required'),
});
export const ApproverSchema = yup.object().shape({
    RequestType: yup.string().required('RequestType is required'),
    Department: yup.string().required('Department is required'),
    // Remarks: yup.string().required('Remarks is required'),
});


