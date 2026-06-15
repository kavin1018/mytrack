import Approver from "../models/approvers";



export const getApproverByEmployeeId = async (employeeId: number) => {
    return await Approver.query()
    .findOne({ EmployeeId: employeeId });
};