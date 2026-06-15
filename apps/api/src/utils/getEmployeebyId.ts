import Employee from '@models/employees';
import { dateOfJoinFormat } from './dateOfJoinFormat';
import { religion } from '@root/constants';
import { calculateServicePeriod, getCurrentGroupForEmployee, getMaritalStatusByKey, getReligionByKey } from './helper';
import moment from 'moment';
// Add a simple in-memory cache
const employeeCache = new Map<number, any>();
const EMPLOYEE_CACHE_TTL = 10 * 60 * 1000; // 10 minutes in milliseconds
// const EMPLOYEE_CACHE_TTL = 1 * 60 * 1000; // 10 minutes in milliseconds

export const getEmployeeById = async (id: number): Promise<any> => {
  if (isNaN(id)) {
    throw new Error("Invalid Id");
  }

  try {
    const employee = await Employee.query()
      .select(
        'Employee.EmployeeId',
        'Employee.EmployeeNo',
        'Employee.Name',
        'Employee.NTAccount',
        'Employee.Email',
        'Employee.DesignationCode',
        'Employee.DepartmentCode',
        'Employee.eType',
        'Employee.eMStatus',
        'Employee.Status',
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
        'Employee.SAPDCode',
        'b.Description1 as Designation',
        'c.CostCentreCode as CostCentreCode',
        Employee.raw("c.CostCentreCode + '-' + c.description as Department"),
        'Employee.SAPDName as Division',
        'Employee.Grade',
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
      .leftJoin('CostCentreNew as c', 'Employee.CostCentreCode', 'c.OldCostCentreCode')
      // .leftJoin('CostCentre as c', 'Employee.CostCentreCode', 'c.CostCentreCode')
      .where('Employee.EmployeeId', id)
      .first();

    if (!employee) {
      return [];
    }

    let dateOfJoin;
    if(employee.DateJoin){
      dateOfJoin = dateOfJoinFormat(employee.DateJoin);
    }else{
      dateOfJoin = "";
    }
    
    let religion:any;
    if(employee.eReliginCode){
      religion = getReligionByKey(employee.eReliginCode);
    }else{
      religion = "";
    }
     
    let maritalStatus:any;
    if(employee.eMStatus){
      maritalStatus = getMaritalStatusByKey(employee.eMStatus);
    }else{
      maritalStatus = "";
    }
    
    let totalService:any;
    if(employee.DateJoin && employee.DateEnd){
      totalService = calculateServicePeriod(employee.DateJoin,employee.DateEnd);
    }else{
      totalService = '';
    }
    
    let currentGroup:any;
    if(employee.EmployeeId){
      currentGroup = await getCurrentGroupForEmployee(employee.EmployeeId);
    }else{
      currentGroup = "";
    }
     
    const employeeInfo = {
      ...employee,
      dateOfJoin,
      religion,
      maritalStatus,
      totalService,
      currentGroup,
    }

    return employeeInfo;

  } catch (error) {
    throw error;
  }
};

export const getEmployeeByDivision = async (Division: any): Promise<any> => {


  try {
    const employee = await Employee.query()
      .select('Employee.EmployeeId')
      .where('Employee.SAPDName', Division)
      .where('Employee.sFTPActive', 1);

    if (!employee) {
      return [];
    }

   

    return employee;

  } catch (error) {
    throw error;
  }
};
export const getEmployeeByCostCenter = async (CostCenter: any): Promise<any> => {


  try {
    const employee = await Employee.query()
      .select(
        'Employee.EmployeeId')
      .leftJoin('CostCentreNew as c', 'Employee.CostCentreCode', 'c.OldCostCentreCode')
      // .leftJoin('CostCentre as c', 'Employee.CostCentreCode', 'c.CostCentreCode')
      .where('Employee.sFTPActive', 1)
      // .where('Employee.CostCentreCode', CostCenter);
      .where('c.CostCentreCode', CostCenter);

    if (!employee) {
      return [];
    }

   

    return employee;

  } catch (error) {
    throw error;
  }
};

export const getEmployeeByIdwithDateJoin = async (
  id: number,
  StartDate: any,
  EndDate: any
): Promise<any> => {
  if (isNaN(id)) {
    throw new Error("Invalid Id");
  }

  
  
  

  try {
    const employee = await Employee.query()
      .select(
        'Employee.EmployeeId',
        'Employee.EmployeeNo',
        'Employee.Name',
        'Employee.NTAccount',
        'Employee.Email',
        'Employee.DesignationCode',
        'Employee.DepartmentCode',
        'Employee.eType',
        'Employee.eMStatus',
        'Employee.Status',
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
        'Employee.SAPDCode',
        'b.Description1 as Designation',
        Employee.raw("c.CostCentreCode + '-' + c.description as Department"),
        'c.CostCentreCode as CostCentreCode',
        'Employee.SAPDName as Division',
        'Employee.Grade',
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
      .where('Employee.EmployeeId', id)
      .first();

    // console.log('Employee Data:', employee);

    // Check if employee exists
    if (!employee) {
      return [];
    }

    // Check if employee left the company during the specified period
  if (employee.DateEnd) {
    const employeeDateEnd = moment(employee.DateEnd).format('YYYY-MM-DD');
    const endDateOnly = moment(EndDate).format('YYYY-MM-DD');
    
    // If employee left on or before the end date, exclude them
    if (employeeDateEnd <= endDateOnly) {
      return [];
    }
  }
    // Process employee data
    const dateOfJoin = employee.DateJoin ? dateOfJoinFormat(employee.DateJoin) : "";
    const religion = employee.eReliginCode ? getReligionByKey(employee.eReliginCode) : "";
    const maritalStatus = employee.eMStatus ? getMaritalStatusByKey(employee.eMStatus) : "";
    const totalService = (employee.DateJoin && employee.DateEnd)
      ? calculateServicePeriod(employee.DateJoin, employee.DateEnd)
      : '';
    const currentGroup = employee.EmployeeId
      ? await getCurrentGroupForEmployee(employee.EmployeeId)
      : "";

    return {
      ...employee,
      dateOfJoin,
      religion,
      maritalStatus,
      totalService,
      currentGroup,
    };

  } catch (error) {
    console.error('Error in getEmployeeByIdwithDateJoin:', error);
    throw error;
  }
};


export const getEmployeeInfoById = async (id: number): Promise<any> => {
  if (!id) {
    throw new Error("Invalid Id");
  }

  try {
    // Check cache first
    const cacheKey = id;
    const cachedEmployee = employeeCache.get(cacheKey);
    
    if (cachedEmployee && cachedEmployee.timestamp > Date.now() - EMPLOYEE_CACHE_TTL) {
        return cachedEmployee.data;
    }
    
    const employee = await Employee.query()
      .select(
        'Employee.EmployeeId',
        'Employee.EmployeeNo',
        'Employee.Name',
        'Employee.Email',
        'c.description as CostCentre',
        'Employee.DesignationCode',
        'Employee.DepartmentCode',
        'Employee.eType',
        'Employee.eMStatus',
        'Employee.eExecutive',
        'Employee.Status',
        'b.Description1 as Designation',
        Employee.raw("c.CostCentreCode + '-' + c.Description as Department"),
        'c.CostCentreCode as CostCentreCode',
        'c.description as CostCentre',
        'Employee.SAPDName as Division',
        'Employee.Grade',
        'Employee.sGrade',
        'Employee.SAPDCode',
        'Employee.SAPDName',
        'Employee.Guid',
        'Employee.sFTPActive',
        'Employee.StaffType',
        'Employee.NTAccount',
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
      .leftJoin('CostCentreNew as c', 'Employee.CostCentreCode', 'c.OldCostCentreCode')
      .where('Employee.EmployeeId', id)
      .first();



    if (!employee) {
      return [];
    }
    
    // Store in cache
    employeeCache.set(cacheKey, {
        data: employee,
        timestamp: Date.now()
    });

    return employee;

  } catch (error) {
    throw error;
  }
};
