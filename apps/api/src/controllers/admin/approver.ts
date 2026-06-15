import { Request, Response, NextFunction  } from 'express';
import { successResponse,errorResponse,getResponse } from '@utils/responseHandler';
import { SUCCESS_MESSAGES,ERROR_MESSAGES } from '@utils/messages';
import { StatusCodes } from "@utils/statusCodes";
import { getCurrentApprovers } from '@utils/getApprover';

import { getLoginEmployeeId, pageSortHelper } from '@utils/helper';
import { sortEmployeesCols } from '@root/constants';
import Employee from '@root/models/employees';


class ApproverController {

      public async getAllApprover(req: Request, res: Response, next: NextFunction): Promise<void> {
        try {
           
            const { employeeId } = req.query;
      
             const numericEmployeeId = Number(employeeId);
            
            if (isNaN(numericEmployeeId)) {
              res.status(StatusCodes.BAD_REQUEST).json(
                errorResponse(
                  ERROR_MESSAGES.EMPLOYEE.INVALID_ID,
                  ERROR_MESSAGES.INVALID,
                  StatusCodes.BAD_REQUEST
                )
              );
              return;
            }        
           
            const approvers = await getCurrentApprovers(numericEmployeeId);
      
            if(approvers){
              res.status(StatusCodes.OK).json(
                successResponse(
                  SUCCESS_MESSAGES.APPROVER.RETRIEVEDCURRENTDATA,
                  approvers,
                  StatusCodes.OK
                )
              );  
                  
              }else{
                res.status(StatusCodes.NOT_FOUND).json(
                  errorResponse(
                    ERROR_MESSAGES.APPROVER.NOT_FOUND,
                    ERROR_MESSAGES.NOT_FOUND,
                    StatusCodes.NOT_FOUND
                  )
                );
                return;
              }        
            
          } catch (error) {
            next(error);
          }
      }

      public async getEmployeesHavingNoApprover(req: Request, res: Response, next: NextFunction): Promise<void> {
        try{

    
          const { employeeId, keyword, division, costCentreCode } = req.query;

          const { pageNumber, perPage, offset,  sortColumn, sortOrder} = pageSortHelper(req.query, sortEmployeesCols);
    
          

          const baseQuery =  Employee.query()
  .select(
    'Employee.*',
    'Employee.SAPDName as Division',
          'c.Description1 as Designation',
          'd.CostCentreCode as newCostCentreCode'
  )
                                          .rightJoin('Approver as b', 'Employee.EmployeeId', 'b.EmployeeId')
        .leftJoin('CostCentreNew as d', 'Employee.CostCentreCode', 'd.OldCostCentreCode')
  .leftJoin('CodeDetail as c', join => {
    join.on('Employee.DesignationCode', '=', 'c.Code')
      .andOn('c.CodeCategory', '=', Employee.raw('?', ['cdde']) as any);
  })
                                          .where("Employee.eExecutive","E")
                                          .where('Employee.sFTPActive', 1)
                                          .whereRaw("CAST(Employee.EmployeeId AS VARCHAR) LIKE ?", [`2%`])
                                          .whereIn('Employee.eType', ['P', 'C', 'Z'])
                                          .where((builder) => {
                                            builder.whereNull('b.ApproverEmployeeIds')
                                                   .orWhereRaw("LTRIM(RTRIM(b.ApproverEmployeeIds)) = ''")                                                   
                                                   .orWhere("b.Status","Deleted")
                                                  //  .orWhereRaw("b.ApproverEmployeeIds NOT LIKE '%,%'");
                                          })
                                         
          const query = baseQuery
                            .modify(builder => {
                                if (employeeId) builder.where('Employee.EmployeeId', Number(employeeId));
                                if (division) builder.where('Employee.Division', String(division));
          if (costCentreCode) builder.where('d.CostCentreCode', String(costCentreCode));
                                
                                if (typeof keyword === 'string' && keyword.trim()) {
                                    const searchTerm = keyword.trim();
      builder.where(function(this: any) {
                                        if (!isNaN(Number(searchTerm))) {
                                            this.where('Employee.EmployeeId', Number(searchTerm));
                                        } else {
                                            const loweredTerm = `%${searchTerm.toLowerCase()}%`;
                                            // Only search on non-aggregated columns
                                            this.whereRaw('LOWER(Employee.Name) LIKE ?', [loweredTerm])
                                                .orWhereRaw('LOWER(Employee.Grade) LIKE ?', [loweredTerm])
                                                //.orWhereRaw('LOWER(Employee.Department) LIKE ?', [loweredTerm])
                                                //.orWhereRaw('LOWER(Employee.CostCentre) LIKE ?', [loweredTerm])
                                                //.orWhereRaw('LOWER(Employee.Division) LIKE ?', [loweredTerm])
                                                .orWhereRaw('LOWER(Employee.SAPDName) LIKE ?', [loweredTerm])
                                                .orWhereRaw('LOWER(Employee.SAPDCode) LIKE ?', [loweredTerm])
                                               
                                        }
                                    });
                                }
                            });
                
          const [totalItems, employees] = await Promise.all([
              query.clone().resultSize(),
              query.orderBy(sortColumn, sortOrder)
                  .offset(offset)
                  .limit(perPage)
          ]);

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
        return;
          
        }catch(error){
          next(error)
        }
      }


}
export default new ApproverController();