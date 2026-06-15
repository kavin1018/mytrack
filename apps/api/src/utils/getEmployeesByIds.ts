import Employee from '../models/employees';


export const getEmployeesByIds = async (ids: any): Promise<any> => {
  if (!ids) {
    throw new Error("Invalid Id");
  }

  try {
    const employees = await Employee.query()
      .select(
        'Employee.EmployeeId',
        'Employee.EmployeeNo',
        'Employee.Name',
        'Employee.NTAccount',
        'Employee.Email',
        'Employee.DesignationCode',
        'Employee.DepartmentCode',
        'Employee.CostCentreCode',
        'Employee.eType',
        'Employee.eMStatus',
        'Employee.Status',
        'b.Description1 as Designation',
        Employee.raw("Employee.CostCentreCode + '-' + c.description as Department"),
        'Employee.SAPDName as Division',
        'Employee.Grade',
        'Employee.sGrade',
        'Employee.Guid',
        Employee.raw(`CASE
          WHEN Employee.eType = 'P' THEN 'Permanent'
          WHEN Employee.eType = 'Z' THEN 'Direct Hired (Contract)'
          WHEN Employee.eType = 'C' THEN 'MSO'
          ELSE 'N/A'
        END as [Employee Type]`)
      )
      .leftJoin('CodeDetail as b', join => {
        join.on('Employee.DesignationCode', '=', 'b.Code')
          .andOn('b.CodeCategory', '=', Employee.raw('?', ['cdde']) as any);
      })
      // .leftJoin('CostCentre as c', 'Employee.CostCentreCode', 'c.CostCentreCode')
      .leftJoin('CostCentreNew as c', 'Employee.CostCentreCode', 'c.OldCostCentreCode')
      .whereIn('Employee.EmployeeId', ids);
      

    if (!employees) {
      return [];
    }

    return employees;

  } catch (error) {
    throw error;
  }
};