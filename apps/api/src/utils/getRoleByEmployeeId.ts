import HRUser from '@root/models/hrUsers';

export const getRoleByEmployeeId = async (id: number): Promise<any> => {
  if (isNaN(id)) {
    throw new Error("Invalid Id");
  }

  try {

    let role:string;

    const hrUser = await HRUser.query().modify('notDeleted').where('EmployeeId',id).first();
    if(hrUser){
      role = "HR";
    }else {
      
        role = "User";
    }

    
    return role;

  } catch (error) {
    throw error;
  }
};