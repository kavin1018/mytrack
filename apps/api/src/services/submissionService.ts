
import Submission from "@root/models/submissions";
import { getLoginEmployeeId } from "@root/utils/helper";
import moment from "moment";


export const updateSubmissionStatus = async (ReferenceNo: any, approvalStatus: string, approvalStatusReason: string, req: any,res: any ) => {
    const now = moment().tz('Asia/Kuala_Lumpur').format('YYYY-MM-DD HH:mm:ss');
    try {
      await Submission.query().context({ user: res }).update({
        ApprovalStatus: approvalStatus,
        ApproveStatusReason: approvalStatusReason,
        ApprovalDate: now,
        ModifiedBy: Number(getLoginEmployeeId(res))
      }).where({
        'ReferenceNo': ReferenceNo,
      });

    } catch (error) {
      throw new Error('Error updating submission status');
    }
  };