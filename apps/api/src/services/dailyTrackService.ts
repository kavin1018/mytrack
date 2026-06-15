import DailyTrack from '@root/models/dailyTrack';
import moment from 'moment';
import { getLoginEmployeeId } from '@root/utils/helper';
import { number, string } from 'yup';

/**
 * Helper function to map TAStatus to ApprovalStatusCode
 */
export const getTAStatusCode = (taStatus: string): number => {
  const statusMap: { [key: string]: number } = {
    'Incomplete': 101,
    'Pending': 102,
    'Rejected': 103,
    'Approved': 104,
    'Cancelled': 105
  };
  return statusMap[taStatus] || 101; // Default to Incomplete
};

export const getDailyTrackById = async (dailyTrackId:number): Promise<any> => {
    try{
        const dailyTrack = await DailyTrack.query().findById(dailyTrackId);
        return dailyTrack;
    } catch (error) {
        throw error;
    }
};

export const updateDailyTrackStatusesByRef = async (
    referenceNo: string,
    taStatus: string,
    isCompleted: number,
    req: any,
    res: any,
    submissionId?: number,
  ) => {
    const now = moment().tz('Asia/Kuala_Lumpur').format('YYYY-MM-DD HH:mm:ss');
    const updateData: any = {
      TAStatus: taStatus,
      IsCompleted: isCompleted,
      ApprovalStatusCode: getTAStatusCode(taStatus),
      ApprovedDate: now,
      ModifiedBy: Number(getLoginEmployeeId(res)),
      ModifiedDate: now,
    };
    if ( submissionId ) {
      updateData.SubmissionId = submissionId;
    }
    await DailyTrack.query()
      .context({ user: res })
      .patch(updateData)
      .where('ReferenceNo', referenceNo);
  };