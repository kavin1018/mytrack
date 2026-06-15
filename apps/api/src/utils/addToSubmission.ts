import Submission from '@models/submissions';


export const addToSubmission = async (input: any, req:any, res:any): Promise<any> => {

    try{
        const submission = await Submission.query().context({user: res}).insert({
            EmployeeId: input.EmployeeId ? input.EmployeeId: 0,
            ReferenceNo: input.ReferenceNo ? input.ReferenceNo: "N/A",
            ApproverTypeId: input.ApproverTypeId ? input.ApproverTypeId: 0,
            ApproverEmployeeId: input.ApproverEmployeeId ? input.ApproverEmployeeId: 0,
            ApproveStatusReason: input.ApproveStatusReason ? input.ApproveStatusReason : "N/A",
            ApprovalStatus: input.ApprovalStatus ? input.ApprovalStatus: "N/A",
            RequestType: input.RequestType ? input.RequestType : "N/A",
            ApprovalDate: input.ApprovalDate ? input.ApprovalDate: "N/A",
            RequestBy: input.RequestBy ? input.RequestBy: 0,
            DailyTrackId:input.DailyTrackId ? input.DailyTrackId: 0,
        });
        if (!submission) {
            return {};
          }
      
          return submission;

    }catch(error){
        throw error;
    }
}

export const updateToSubmission = async (input: any, req: any, res: any,ReferenceNo:any): Promise<any> => {
    try {
      const data = {
        EmployeeId: input.EmployeeId ?? 0,
        LeaveId: input.LeaveId ?? 0,
        ApproverTypeId: input.ApproverTypeId ?? 0,
        ApproverEmployeeId: input.ApproverEmployeeId ?? 0,
        ApproveStatusReason: input.ApproveStatusReason ?? "N/A",
        ApprovalStatus: input.ApprovalStatus ?? "N/A",
        RequestType: input.RequestType ?? "N/A",
        ApprovalDate: input.ApprovalDate ?? "N/A",
        RequestBy: input.RequestBy ?? 0,
        DailyTrackId:input.DailyTrackId ? input.DailyTrackId: 0,
      };
  
      const [updatedSubmission] = await Submission.query()
        .context({ user: res })
        .patch(data)
        .where('ReferenceNo', ReferenceNo as string)
        .returning('*');
  
      return updatedSubmission || {};
    } catch (error) {
      throw error;
    }
  };
  
  