import Daily from '@root/models/daily';
import UpdatedTimeInOut from '@root/models/updatedTimeInOut';


export const getDailyById = async (EmployeeId: any,Date: any): Promise<any> => {


  console.log('Date',Date);
  try {
    const daily = await Daily.query().where('EMP_CODE',EmployeeId).where('DATE',Date).first();
    return daily;     

  } catch (error) {
    throw error;
  }
};
export const getUpdatedTimeInOutById = async (id: number): Promise<any> => {
  if (isNaN(id)) {
    throw new Error("Invalid Id");
  }

  try {
    const row = await UpdatedTimeInOut.query().findById(id);
    return row;     

  } catch (error) {
    throw error;
  }
};
export const getUpdatedTimeInOutCount = async (ReferenceNo: any): Promise<any> => {
 

  try {
    const row = await UpdatedTimeInOut.query().where('ReferenceNo',ReferenceNo);
    return row.length;     

  } catch (error) {
    throw error;
  }
};
export const getUpdatedTimeInOutByReference = async (ReferenceNo: any): Promise<any> => {
 

  try {
    const row = await UpdatedTimeInOut.query().where('ReferenceNo',ReferenceNo).first();
    return row;     

  } catch (error) {
    throw error;
  }
};