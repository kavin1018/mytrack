import Todo from '@root/models/todos';
import { NotificationToApprover } from './sendNotification';


export const addToTodo = async (input: any, req:any, res:any): Promise<any> => {
  try{


    const todo = await Todo.query().context({user: res}).insert({
      EmployeeId: input.EmployeeId ? input.EmployeeId: 0,
      LeaveId: input.LeaveId ? input.LeaveId: 0,
      ReferenceNo: input.ReferenceNo ? input.ReferenceNo: "N/A",
      ApproverEmployeeId: input.ApproverEmployeeId ? input.ApproverEmployeeId: 0,
      ApproveStatusReason: input.ApproveStatusReason ? input.ApproveStatusReason : "N/A",
      ApprovalStatus: input.ApprovalStatus ? input.ApprovalStatus: "Pending",
      RequestType: input.RequestType ? input.RequestType : "N/A",
      ApprovalDate: input.ApprovalDate ? input.ApprovalDate: "N/A",
      ChangeApproverRequestId : input.ChangeApproverRequestId ? input.ChangeApproverRequestId : 0,
      RequestBy: input.RequestBy ? input.RequestBy: 0,
      WorkflowId: input.WorkflowId ? input.WorkflowId: 0,
      DailyTrackId: input.DailyTrackId ? input.DailyTrackId : 0, // was DailTrackId
      DelegatedTo: input.DelegatedTo ? input.DelegatedTo : 0,
      DelegationStatus: input.DelegationStatus ? input.DelegationStatus : 0,
      DelegationId: input.DelegationId ? input.DelegationId : 0,
      IsUpdatedByDelegatedTo: input.IsUpdatedByDelegatedTo ? input.IsUpdatedByDelegatedTo : 0,
    });

   

    if (!todo || !todo.TodoId) {
      throw new Error('Todo insert returned no id');
    }
    //   console.log("todo",todo)
    await NotificationToApprover({
      referenceNumber: input.ReferenceNo,
      RequestoEmployeeId: input.EmployeeId,
      ApproverId: Number(input.ApproverEmployeeId),
      todoId: todo.TodoId,
    });
    return todo;
  }catch(error){
    console.error('[addToTodo] insert failed:', error);
    throw error;
  }
};
