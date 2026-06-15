import Employee from '@models/employees';
import { Request } from 'express';
import { pageSortHelper } from '@utils/helper';

// Assuming you have a type for sortEmployeesCols
type SortEmployeeCols = string[]; // Define this type properly based on your actual implementation

export const getAllEmployee = async (req: Request): Promise<any> => {
  try {
    const { keyword, costCentreCode } = req.query;

    const sortEmployeesCols: SortEmployeeCols = [
      'Name', 'EmployeeId', 'EmployeeNo', 'Department', 'Designation', 'eType'
    ]; // Add all valid sort columns

    const { pageNumber, perPage, offset, sortColumn, sortOrder } = pageSortHelper(req.query, sortEmployeesCols);

    let columNameToSort: string = 'Employee.EmployeeId'; // Default sort column

    switch (sortColumn) {
      case 'Name':
        columNameToSort = "Employee.Name";
        break;
      case 'EmployeeId':
        columNameToSort = "Employee.EmployeeId";
        break;
      case 'EmployeeNo':
        columNameToSort = "Employee.EmployeeNo";
        break;
      case 'Department':
        columNameToSort = "Employee.Department";
        break;
      case 'Designation':
        columNameToSort = "Employee.Designation";
        break;
      case 'eType':
        columNameToSort = "Employee.eType";
        break;
    }

    let query = Employee.query()
      .distinct('Employee.EmployeeId',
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
        'Employee.SAPDName as Division',
        'Employee.Grade',
        'Employee.SexCode',
        'Employee.DateJoin',
        'Employee.DateEnd',
        'Employee.Address1',
        'Employee.Address2',
        'Employee.Address3',
        'Employee.Address4',
        'Employee.Postcode',
        'Employee.eDOB',
        'Employee.eReliginCode',
        'Employee.eGroup',
        'Employee.eExecutive',
        'Employee.sFTPActive',
      )
      .select(
        Employee.raw("Employee.CostCentreCode + '-' + c.description as Department"),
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
      .modify(queryBuilder => {
        if (keyword) {
          queryBuilder.where(function() {
            this.where('Employee.Name', 'like', `%${keyword}%`).orWhereRaw("CAST(Employee.EmployeeId AS VARCHAR) LIKE ?", [`%${keyword}%`]);
          });
          // queryBuilder.where('Employee.Name', 'like', `%${keyword}%`);
        }
        if (costCentreCode) {
          queryBuilder.where('Employee.CostCentreCode', 'like', `%${costCentreCode}%`);
        }
      })
      .where('Employee.sFTPActive',1)
      .orderBy(columNameToSort, sortOrder);

    const totalItems = await query.resultSize();

    query = query.offset(offset).limit(perPage);

    const employees = await query;

    return { employees, pageNumber, perPage, totalItems };

  } catch (error) {
    throw error;
  }
};
