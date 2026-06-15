import LeaveType from '@models/leaveTypes';


export const getLeaveTypeById = async (id: number): Promise<any> => {
  if (isNaN(id)) {
    throw new Error("Invalid Id");
  }

  try {
    const leaveType = await LeaveType.query().findById(id);
    return leaveType;     

  } catch (error) {
    throw error;
  }
};