import { Request, Response, NextFunction  } from 'express';
import Employee from '@models/employees';

import { successResponse,errorResponse,getResponse } from '@utils/responseHandler';
import { SUCCESS_MESSAGES,ERROR_MESSAGES } from '@utils/messages';
import { StatusCodes } from "@utils/statusCodes";
import axios from 'axios';
import CodeDetail from '@root/models/codeDetails';
import { pageSortHelper } from "@utils/helper";
import { employeeType, sortEmployeesCols } from '@constants';
import { getEmployeeById } from '@utils/getEmployeebyId';
import Approver from '@root/models/approvers';
import { DatabaseOptimizer } from '@root/utils/databaseOptimizer';
import CostCentreNew from '@root/models/costCentresNew';


// Utility function to fetch the URL from env
const getSAPUrl = (): string => {
  const url = process.env.AZURE_WEBSITE_SAP || '';
  if (!url) throw new Error("DLL URL not found");
  return url;
};


// Utility to build payload for the external API call
const buildPayload = (id: number) => ({
  clsApps: process.env.CLSAPPS || 'IPC_A',
  clsDBValue1: process.env.CLSDBVALUE1 || "",
  clsDBValue2: process.env.CLSDBVALUE2 || "",
  clsChargeTo: process.env.CLSCHARGETO || "Overhead",
  clsChargeCC: process.env.CLSCHARGECC || "ABF",
  clsJobNo: process.env.CLSJOBNO || "",
  clsStaffID: id,
  clsDiscipline: process.env.CLSDISCIPLINE || "",
  cSpecificApps: process.env.CSPECIFICAPPS || "",
  clsNValue2: process.env.CLSNVALUE2 || "",
  myActiveCon: process.env.MYACTIVECON || "SQLEAPPS",
  myActiveConV: process.env.MYACTIVECONV || "MHB01VSQLP08",
});

// Utility to handle approver logic
const handleApprovers = (approvers: any[]): any[] => {
  const validApprovers = approvers.filter(approver => approver.employeeId);
  if (validApprovers.length === 0) {
    throw new Error('No valid approver found');
  }
  return validApprovers; // Return first three valid approvers if necessary
};

class EmployeeController {

  public async getAllEmployees(req: Request, res: Response, next: NextFunction): Promise<void> {
    try {

    const { keyword, costCentreCode, sapdCode, eTypes ,staffTypes, sapdName , sFTPActive} = req.query;    



    let gradeNames: string[] | undefined;
    
        

    const { pageNumber, perPage, offset,  sortColumn, sortOrder} = pageSortHelper(req.query, sortEmployeesCols );
    // Get exclude data
    const excludeData = await DatabaseOptimizer.getExcludeData();
    const excludeStaffIds = excludeData.staff.map(es => es.EmployeeId);
    const excludeGroupNames = excludeData.groups.map(eg => eg.Type).filter(Boolean);
    const excludeGradeNames = excludeData.grades.map(eg => eg.Type).filter(Boolean);

    let columNameToSort:string = '';

    switch (sortColumn){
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
      default:
        columNameToSort = "Employee.EmployeeId";
        break;      
    }     

      var query = Employee.query()
          .distinct('Employee.EmployeeId',
                    'Employee.EmployeeNo',
                    'Employee.Name',
                    'Employee.NTAccount',
                    'Employee.Email',
                    'Employee.DesignationCode',
                    'Employee.DepartmentCode',
                    'Employee.eGroup',
                    'Employee.eType',
                    'Employee.eMStatus',
                    'Employee.Status',
                    'b.Description1 as Designation',
                    'Employee.SAPDName as Division',
                    'Employee.Grade',
                    'Employee.SAPDCode as sapdCode',
                    'c.CostCentreCode as CostCentreCode'
          )
          .select(Employee.raw("c.CostCentreCode + '-' + c.description as Department"),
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
          .modify(queryBuilder => {
            
            if (keyword) {
              queryBuilder.where(function() {
                this.where('Employee.Name', 'like', `%${keyword}%`).orWhere('Employee.EmployeeId','like', `%${keyword}%`);
              });
              // queryBuilder.where('Employee.Name', 'like', `%${keyword}%`);
            }
            // if (costCentreCode) {
            //   queryBuilder.where('Employee.CostCentreCode', 'like', `%${costCentreCode}%`);
            // }

            let costCentreCodes: string[] = [];

            if(costCentreCode){
              if (typeof costCentreCode === 'string') {
                costCentreCodes = costCentreCode.split(',').map((type) => type.trim());
              } else if (Array.isArray(costCentreCode)) {
                costCentreCodes = costCentreCode as string[];
              }
            }


            if(costCentreCodes.length > 0){
            queryBuilder.whereIn('c.CostCentreCode', costCentreCodes);
            }
            if (sapdCode) {
              queryBuilder.where('Employee.SAPDCode', 'like', `%${sapdCode}%`);
            }
            if (sapdName) {
              queryBuilder.where('Employee.SAPDName', 'like', `%${sapdName}%`);
            }
            if (sFTPActive) {
              	queryBuilder.where('Employee.sFTPActive', Number(sFTPActive));
            }else{
              queryBuilder.whereIn('Employee.sFTPActive', [0,1])
            }
            if (eTypes) {
              let employeeTypes: string[] = [];
              if (typeof eTypes === 'string') {
                employeeTypes = eTypes.split(',').map((type) => type.trim());
              } else if (Array.isArray(eTypes)) {
                employeeTypes = eTypes as string[];
              }
              
              if (employeeTypes.length > 0) {
                queryBuilder.whereIn('Employee.eType', employeeTypes);
              }
            }
            if(staffTypes){
              let staffTypesInfo: string[] = [];
              if (typeof staffTypes === 'string') {
                staffTypesInfo = staffTypes.split(',').map((type) => type.trim());
              } else if (Array.isArray(staffTypes)) {
                staffTypesInfo = staffTypes as string[];
              }
              
              if (staffTypesInfo.length > 0) {
                queryBuilder.whereIn('Employee.StaffType', staffTypesInfo);
              }
            }
          })
          
          .orderBy(columNameToSort,sortOrder);
     
      const totalItems = await query.resultSize();

      query = query.offset(offset).limit(perPage);

      const employees = await query;
   
      // Add isExclude field to each employee
      const enrichedEmployees = employees.map((employee: any) => {
        const isExcludedStaff = excludeStaffIds.includes(employee.EmployeeId);
        const isExcludedGroup = excludeGroupNames.includes(employee.eGroup);
        const isExcludedGrade = excludeGradeNames.includes(employee.Grade);
        const IsExcluded = isExcludedStaff || isExcludedGroup || isExcludedGrade;
        return {
          ...employee,
          IsExcluded,
        };
      });
      // Prepare the response
      res.status(StatusCodes.OK).json(
        getResponse(
          SUCCESS_MESSAGES.EMPLOYEE.RETRIEVED,
          enrichedEmployees,
          StatusCodes.OK,
          pageNumber,
          perPage,
          totalItems,
          keyword,
          sortColumn,
          sortOrder
        )
      );

     
    } catch (error) {
      next(error);
    }
  }

  public async getEmployeeById(req: Request, res: Response, next: NextFunction): Promise<void> {
    try {

      const { id } = req.params;
    
      const employeeInfo = await getEmployeeById(Number(id));
    
      // Prepare the response
      res.status(StatusCodes.OK).json(
        successResponse(
          SUCCESS_MESSAGES.EMPLOYEE.RETRIEVED,
          employeeInfo,
          StatusCodes.OK
        )
      );

     
    } catch (error) {
      next(error);
    }
  }

  public async getEmployeesDivision(req: Request, res: Response, next: NextFunction): Promise<void> {
    try {
      // const Status = Number(req.query.Status);
      const { costCentreCode } = req.query;

      let costCentreCodes: string[] = [];
      if (typeof costCentreCode === 'string') {
        costCentreCodes = costCentreCode.split(',').map((id) => id.trim());
      } else if (Array.isArray(costCentreCode)) {
        costCentreCodes = costCentreCode as string[];
      }

       const costCentres = await CostCentreNew.query().select('OldCostCentreCode').whereIn('CostCentreCode',costCentreCodes);

       const oldCostCentreCodeArray = costCentres.map(cc => cc.OldCostCentreCode);
      let query  =  Employee.query()
        .where('SFTPActive', 1)
      .whereNotNull('SAPDName')
      .whereNotNull('SAPDCode')
      .where('SAPDName', '!=', '')
      .where('SAPDCode', '!=', '')
      .groupBy('SAPDName')
      .select('SAPDName')
      // .min('SAPDCode as SAPDCode'); // Takes the minimum SAPDCode for each SAPDName

      if(costCentreCodes.length >0){
        query =query.whereIn('CostCentreCode',oldCostCentreCodeArray);
      }
      const divisions = await query

    res.status(StatusCodes.OK).json(
      successResponse(
        SUCCESS_MESSAGES.EMPLOYEE.RETRIEVED,
        divisions,
        StatusCodes.OK
      )
    );
  } catch (error) {
    next(error);
  }
}

  public async getEmployeesDepartment(req: Request, res: Response, next: NextFunction): Promise<void> {
    try {
      const { DivisionName,  CompanyId, StaffType } = req.query;
      const Status = Number(req.query.Status);

      if(!Status){
          res.status(StatusCodes.BAD_REQUEST).json(
            errorResponse(
              'Status Required',
              ERROR_MESSAGES.INVALID,
              StatusCodes.BAD_REQUEST
            )
          );
          return;
      }
      // Parse CompanyId into an array of IDs
      let companyIds: string[] = [];
      if (typeof CompanyId === 'string') {
        companyIds = CompanyId.split(',').map((id) => id.trim());
      } else if (Array.isArray(CompanyId)) {
        companyIds = CompanyId as string[];
      }
  
      // Parse StaffType into an array if provided
      let staffTypes: string[] = [];
      if (typeof StaffType === 'string') {
        staffTypes = StaffType.split(',').map((type) => type.trim());
      } else if (Array.isArray(StaffType)) {
        staffTypes = StaffType as string[];
      }
  
      // Start building the query
      const queryBuilder = Employee.query()
        .select([
          'c.CostCentreCode',
          Employee.raw("c.CostCentreCode + '-' + c.Description as Department"),
        ])
        // .join('CostCentre', 'Employee.CostCentreCode', 'CostCentre.CostCentreCode')
        .join('CostCentreNew as c', 'Employee.CostCentreCode', 'c.OldCostCentreCode')
        .where('Employee.sFTPActive', Status) // Filter for SFTPActive = 1
        .groupBy(['c.CostCentreCode', 'c.Description']);
  
      // Apply filters if DivisionName or SAPDName are provided
      if (DivisionName) {
        const divisionNames =
          typeof DivisionName === 'string' ? DivisionName.split(',').map((d) => d.trim()) : [];
        queryBuilder.whereIn('Employee.SAPDName', divisionNames);
      }
  
  
      // Apply filters for CompanyId
      if (companyIds.length > 0 && !companyIds.includes('1')) {
        queryBuilder.whereIn('Employee.Company', companyIds);
      }
  
      // Apply filters for StaffType
      const defaultStaffTypes = ['1', '2', '3', '6', '7', '8'];
      if (staffTypes.length > 0) {
        queryBuilder.whereIn('Employee.StaffType', staffTypes);
      } else {
        queryBuilder.whereIn('Employee.StaffType', defaultStaffTypes);
      }
  
      // Execute the query
      const query = await queryBuilder;
  
      // Prepare the response
      res.status(StatusCodes.OK).json(
        successResponse(
          SUCCESS_MESSAGES.EMPLOYEE.RETRIEVED,
          query,
          StatusCodes.OK
        )
      );
    } catch (error) {
      next(error);
    }
  }

public async getExcludedEmployees(req: Request, res: Response, next: NextFunction): Promise<void> {
  try {

  const { keyword, costCentreCode } = req.query;    



  let gradeNames: string[] | undefined;
  
  const { pageNumber, perPage, offset,  sortColumn, sortOrder} = pageSortHelper(req.query, sortEmployeesCols );
  let columNameToSort:string = '';

  switch (sortColumn){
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
    default:
      columNameToSort = "Employee.EmployeeId";
      break;      
  }     

    var query = Employee.query()
        .distinct('Employee.EmployeeId',
                  'Employee.EmployeeNo',
                  'Employee.Name',
                  'Employee.NTAccount',
                  'Employee.Email',
                  'Employee.DesignationCode',
                  'Employee.DepartmentCode',
                  'c.CostCentreCode as CostCentreCode',
                  'Employee.eType',
                  'Employee.eMStatus',
                  'Employee.Status',
                  'b.Description1 as Designation',
                  'Employee.SAPDName as Division',
                  'Employee.Grade',
        )
        .select(Employee.raw("c.CostCentreCode + '-' + c.Description as Department"),
                Employee.raw(`CASE 
                          WHEN Employee.eType = 'P' THEN 'Permanent' 
                          WHEN Employee.eType = 'Z' THEN 'Direct Hired (Contract)' 
                          ELSE 'N/A' 
                        END as [Employee Type]`)
        )
        .leftJoin('CodeDetail as b', join => {
          join.on('Employee.DesignationCode', '=', 'b.Code')
            .andOn('b.CodeCategory', '=', Employee.raw('?', ['cdde']) as any);
        })
        .leftJoin('CostCentreNew as c', 'Employee.CostCentreCode', 'c.OldCostCentreCode')
        .modify(queryBuilder => {
          if (keyword) {
            queryBuilder.where(function() {
              this.where('Employee.Name', 'like', `%${keyword}%`).orWhere('Employee.EmployeeId','like', `%${keyword}%`);
            });
            // queryBuilder.where('Employee.Name', 'like', `%${keyword}%`);
          }
          if (costCentreCode) {
            queryBuilder.where('c.CostCentreCode', 'like', `%${costCentreCode}%`);
          }
        })
        .where('Employee.sFTPActive', 1)
        .whereIn('Employee.eType', ['P', 'Z'])
        .orderBy(columNameToSort,sortOrder);
   
    const totalItems = await query.resultSize();

    query = query.offset(offset).limit(perPage);

    const employees = await query;
 
    // Prepare the response
    res.status(StatusCodes.OK).json(
      getResponse(
        SUCCESS_MESSAGES.EMPLOYEE.RETRIEVED,
        employees,
        StatusCodes.OK,
        pageNumber,
        perPage,
        totalItems,
        keyword,
        sortColumn,
        sortOrder
      )
    );

   
  } catch (error) {
    next(error);
  }
}
  

}

export default new EmployeeController();