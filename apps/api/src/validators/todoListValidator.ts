import * as yup from 'yup';

export const todoListSchema = yup.object().shape({
    ApprovalStatus: yup.string().required('Approval Status is Required'),
    ApproveStatusReason: yup.string(),
    // ModifiedBy: yup.number(),
})


export const todoListBulkSchema = yup.object().shape({
    ApprovalStatus: yup.string().required('Approval Status is Required'),
    ApproveStatusReason: yup.string(),
    TodoIds: yup.string().required('todo ids are Required'),
})

export const toDoIdSchema = yup.object().shape({
    TodoId: yup.number().required('Todo Id is Required'),
});
