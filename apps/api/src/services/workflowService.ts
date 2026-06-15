
import { addToWorkflow } from '@root/utils/addToWorkflow';
import { getCurrentApprovers } from '@root/utils/getApprover';
import moment from 'moment';
import { getLoginEmployeeId } from '@root/utils/helper';
import Workflow from '@root/models/workflow';
import { NotificationToApprover } from '@root/utils/sendNotification';
import { getDelegationByEmployeeId } from './delegationService';
import { getEmployeeById } from '@root/utils/getEmployeebyId';

export const generateWorkflow = async (workflow: any, req: any, res: any): Promise<any> => {
  if (!workflow) {
    throw new Error("Invalid Workflow");
  }

  try {

    const now = moment().tz('Asia/Kuala_Lumpur').format('YYYY-MM-DD HH:mm:ss');

    const submitWorkflow = {
      ...workflow,
      WorkflowType: "Attendance Request",
      WorkflowEmployeeId: workflow.EmployeeId,
      WorkflowStatus: "Submitted",
      WorkflowDate: now,
      CurrentStatus: 'Completed'
    }

    // console.log("submitWorkflow",submitWorkflow)
    const workflowInfo = await addToWorkflow(submitWorkflow, req, res);

    const approvers = await getCurrentApprovers(workflow.EmployeeId);
    const employee = await getEmployeeById(workflow.EmployeeId);
    if (approvers.length > 0) {
      const lastApproverIndex = approvers.length - 1; // Get the index of the last approver
      for (let i = 0; i < approvers.length; i++) {
        const approver = approvers[i];
        const isLast = i === lastApproverIndex;
        const isFirst = i === 0;

        const workflowType = isLast ? 'Approver' : `Verifier ${i + 1}`;
        const workflowStatus = isFirst ? 'Pending' : '';
        const delegation = await getDelegationByEmployeeId(approver.employeeId, workflow.ReferenceNo, employee);

        let delegatedTo: number = 0;
        let delegationStatus: number = 0;
        let delegationId: number = 0;
        if (delegation) {
          delegatedTo = (delegation.DelegatedTo) ? delegation.DelegatedTo : 0;
          delegationStatus = (delegation.Active) ? 1 : 0;
          delegationId = (delegation.Id) ? delegation.Id : 0;
          // workflowType = isLast ? `Delegated To Approver ` : `Delegated To Verifier ${i + 1}`;
        }
        const approverWorkflow = {
          ...workflow,
          WorkflowStatus: workflowStatus,
          WorkflowType: workflowType,
          WorkflowEmployeeId: Number(approver.employeeId),
          WorkflowDate: '',
          CurrentStatus: 'Pending',
          WorkflowComment: '',
          DelegatedTo: delegatedTo,
          DelegationStatus: delegationStatus,
          DelegationId: delegationId,
        };

        await addToWorkflow(approverWorkflow, req, res);
      }

    }

  } catch (error) {
    throw error;
  }
};

// export const updateWorkflowStatus = async (workflowId:number,workflowStatus:string,req:any,res:any): Promise<any> => {
//     const now = moment().tz('Asia/Kuala_Lumpur').format('YYYY-MM-DD HH:mm:ss');

//     const workflowInfo = {
//       WorkflowStatus: workflowStatus,
//       WorkflowDate: now,
//       ModifiedBy: Number(getLoginEmployeeId(res)),
//     };

//     await Workflow.query().context({ user: res }).update(workflowInfo).where('WorkflowId', workflowId);
// };

export const updateWorkflowStatus = async (workflowId: number, workflowStatus: string, req: any, res: any, todoId: number = 0, workflowEmpId: number = 0, workflowComment: string = '', isUpdatedByDelegatedTo: number = 0): Promise<any> => {
  const now = moment().tz('Asia/Kuala_Lumpur').format('YYYY-MM-DD HH:mm:ss');

  let currentStatus: string;

  if (workflowStatus == 'Pending') {
    currentStatus = 'Pending';
  } else {
    currentStatus = 'Completed';
  }

  const workflowInfo: Record<string, any> = {
    WorkflowStatus: workflowStatus,
    WorkflowDate: currentStatus == 'Pending' ? '' : now,
    ModifiedBy: Number(getLoginEmployeeId(res)),
    CurrentStatus: currentStatus,
  };

  if (workflowEmpId && workflowEmpId != 0) {
    workflowInfo.WorkflowEmployeeId = workflowEmpId;
  }

  if (isUpdatedByDelegatedTo && isUpdatedByDelegatedTo != 0) {
    workflowInfo.IsUpdatedByDelegatedTo = isUpdatedByDelegatedTo;
  }
  if (todoId && todoId != 0) {
    workflowInfo.TodoId = todoId;
  }

  if (workflowComment && workflowComment != '') {
    workflowInfo.WorkflowComment = workflowComment;
  }

  console.log("workflowInfo", workflowInfo)
  const workflow = await Workflow.query().context({ user: res }).updateAndFetchById(workflowId, workflowInfo);
  return workflow;
};

export const checkRejectedOrCancelledApprovals = async (leaveId: number): Promise<number> => {
  return await Workflow.query()
    .where('LeaveId', leaveId)
    .whereIn('CurrentStatus', ['Rejected', 'Cancelled'])
    .resultSize();
};

export const getPendingWorkflow = async (referenceNo: any) => {
  return await Workflow.query()
    .where('CurrentStatus', 'Pending')
    .where('ReferenceNo', referenceNo)
    .first();
};