import { employeeType } from "@root/constants";

export const getStaffTypes = (staffTypeCodes: string): string => {
  if (!staffTypeCodes) return '';
  
  return staffTypeCodes.split(',')
    .filter(code => code in employeeType)
    .map(code => 
      employeeType[code as keyof typeof employeeType]
    ).join(', ');
};