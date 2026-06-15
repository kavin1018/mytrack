import StaffType from '../models/staffTypes';


export const getStaffTypeByIds = async (ids: any): Promise<any> => {
    
   
  if (!ids) {
    throw new Error("Invalid Ids");
  }

  try {
    const arrayStaffIds = ids.split(","); 
    
    const staffTypes = await StaffType.query().select('Details').whereIn('StaffTypeId',arrayStaffIds);
   // Extract the 'Details' values and join them into a single string
    const staffTypeString = staffTypes.map((staff) => staff.Details).join(", ");

    console.log(staffTypeString); // Outputs a comma-separated string of all 'Details' values  
    return staffTypeString;

  } catch (error) {
    throw error;
  }
};


export const getStaffTypeById = async (id: any): Promise<any> => {
    
   
  if (!id) {
    throw new Error("Invalid Id");
  }

  try {
    
    
    const staffType = await StaffType.query().findById(id);

    return staffType;

  } catch (error) {
    throw error;
  }
};