import Workflow from '@models/workflow';
import moment from 'moment';


export const addToWorkflow = async (input: any, req: any,res:any): Promise<any> => {

    try{ 
        
        const now = moment().tz('Asia/Kuala_Lumpur').format('YYYY-MM-DD HH:mm:ss');
        const workflow = await Workflow.query().context({user: res}).insert({
            EmployeeId: input.EmployeeId ? input.EmployeeId : 0,
            ReferenceNo: input.ReferenceNo ? input.ReferenceNo : "",
            WorkflowType: input.WorkflowType ? input.WorkflowType : "",
            WorkflowEmployeeId: input.WorkflowEmployeeId ? input.WorkflowEmployeeId : 0,
            WorkflowDate: input.WorkflowDate ? input.WorkflowDate : '',
            WorkflowStatus: input.WorkflowStatus ? input.WorkflowStatus : "",
            TodoId: input.TodoId ? input.TodoId : 0,
            SubmissionId: input.SubmissionId ? input.SubmissionId : 0,
            CurrentStatus: input.CurrentStatus ? input.CurrentStatus : '',
            WorkflowComment: input.WorkflowComment ? input.WorkflowComment : '',
            DelegatedTo: input.DelegatedTo ? input.DelegatedTo : 0,
            DelegationStatus: input.DelegationStatus ? Number(input.DelegationStatus) : 0,
            DelegationId: input.DelegationId ? input.DelegationId : 0,
            IsUpdatedByDelegatedTo: input.IsUpdatedByDelegatedTo ? input.IsUpdatedByDelegatedTo : 0,
        });
        if (!workflow) {
            return {};
          }
      
          return workflow;

    }catch(error){
        throw error;
    }
}