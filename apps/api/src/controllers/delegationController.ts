import { Request, Response, NextFunction  } from 'express';
import { successResponse, errorResponse, getResponse } from '@utils/responseHandler';
import { SUCCESS_MESSAGES,ERROR_MESSAGES } from '@utils/messages';
import { StatusCodes } from "@utils/statusCodes";
import Delegation from '@models/delegation';
import moment, { defineLocale } from 'moment-timezone';
import Employee from '@root/models/employees';

import Todo from '@root/models/todos';
import Workflow from '@root/models/workflow';
import CostCentreNew from '@root/models/costCentreNew';
import serverConfig from '@root/config';
const appId = serverConfig.DELEGATION_APP_ID;

class DelegationController {
    public async getDelegations(req: Request, res: Response, next: NextFunction): Promise<void> {
        try {
            const { employeeId } = req.query;
            const numericEmployeeId = Number(employeeId);


            let query =  Delegation.query().where('AppId',appId);
                if(numericEmployeeId){
                    query = query.where('EmployeeId',numericEmployeeId)
                }
            const delegations = await query;
            
            res.status(StatusCodes.OK).json(
                successResponse(
                SUCCESS_MESSAGES.MASTER.RETRIEVED,
                delegations,
                StatusCodes.OK
            )
        );
        } catch (error) {
            next(error);
        }
    }

    public async createDelegations(req: Request, res: Response, next: NextFunction): Promise<void> {
        try {
            const {employeeIds} = req.body;
            if(!employeeIds){
                res.status(StatusCodes.BAD_REQUEST).json(
                    errorResponse(
                        ERROR_MESSAGES.DELEGATION.MISSING_PARAMS,
                        ERROR_MESSAGES.BAD_REQUEST,
                        StatusCodes.BAD_REQUEST
                    )
                );
                return;
            }

          

            const arrayEmployeeIds = employeeIds;
           
            console.log('arrayEmployeeIds',arrayEmployeeIds);
             const now = moment().tz('Asia/Kuala_Lumpur').format('YYYY-MM-DD HH:mm:ss');
                    const currentDate =  moment().utc().format('YYYY-MM-DD HH:mm:ss');
                    console.log('Assign Delegation To Job started at:', moment().tz('Asia/Kuala_Lumpur').format('DD/MM/YYYY HH:mm:ss'));       
            
                     // Fetch employees in bulk
                            const employeeDelegations = await Delegation.query()
                                .where('AppId',appId)
                                .whereIn('EmployeeId',arrayEmployeeIds)
                                .whereNull('CostAllocationName')
                                .whereNull('ReferenceNo')
                                .orderBy('Id','asc')       
                            
                            if (employeeDelegations.length === 0) {
                                console.log('No active employees found.');
                                
                            }   
            
                            if(employeeDelegations){
                                for(const delegation of employeeDelegations){
                                    
                                    const periodStartAt = moment
                                                .utc(delegation.PeriodStartAt)
                                                .tz('Asia/Kuala_Lumpur')
                                                .format('YYYY-MM-DD HH:mm:ss');

                                    const periodEndAt = moment
                                                .utc(delegation.PeriodEndAt)
                                                .tz('Asia/Kuala_Lumpur')
                                                .format('YYYY-MM-DD HH:mm:ss');
                                        // const periodStartAt = moment(delegation.PeriodStartAt).utc().format('YYYY-MM-DD HH:mm:ss')
                                        // const periodEndAt = moment(delegation.PeriodEndAt).utc().format('YYYY-MM-DD HH:mm:ss')

                                        console.log('periodStartAt',periodStartAt);
                                        console.log('periodEndAt',periodEndAt);
                                        
                                        const delegationStatus = (delegation.Active)?1:0;
                                        if(periodStartAt <= currentDate && currentDate <= periodEndAt ){
                                                console.log('delegation In progress:',delegation.Id)
                                                const todos = await Todo.query().modify('active')
                                                                        .where('ApprovalStatus','Pending')
                                                                        .where('ApproverEmployeeId',delegation.EmployeeId)
                                                if(todos){
                                                    for(const todo of todos){
            
                                                        if(delegation.DelegatedTo != todo.DelegatedTo || delegation.Id != todo.DelegationId || delegationStatus != todo.DelegationStatus){
                                                            await todo.$query().patch({
                                                                DelegatedTo  : delegation.DelegatedTo,
                                                                DelegationId : delegation.Id,
                                                                DelegationStatus : delegationStatus,
                                                                ModifiedDate: now,
                                                            });
            
                                                             const workflow = await Workflow.query().where('WorkflowEmployeeId',delegation.EmployeeId)
                                                                                                .where('ReferenceNo',delegation.ReferenceNo).patch({
                                                                                                    DelegatedTo: delegation.DelegatedTo,
                                                                                                    DelegationId: delegation.Id,
                                                                                                    DelegationStatus: delegationStatus,                                                                                                    
                                                                                                });
                                                        }else{
                                                            console.log('already upto date: TodoId: ',todo.TodoId);
                                                        }
                                                        
                                                    }
                                                }else{
                                                    console.log('no records found for reference no: ',delegation.ReferenceNo);
                                                }
            
                                            }else{
                                                console.log('delegation Expired:',delegation.Id);
                                                 const todos = await Todo.query().modify('active')
                                                                        .where('ApprovalStatus','Pending')
                                                                        .where('ApproverEmployeeId',delegation.EmployeeId)
                                                if(todos){
                                                    for(const todo of todos){
                                                        if(delegation.DelegatedTo != todo.DelegatedTo || delegation.Id != todo.DelegationId || delegationStatus != todo.DelegationStatus){
                                                            await todo.$query().patch({
                                                                // DelegatedTo  : delegation.DelegatedTo,
                                                                // DelegationId : delegation.Id,
                                                                DelegationStatus : 0,//In active
                                                                ModifiedDate: now,
                                                            })
                                                        }else{
                                                            console.log('already upto date: TodoId: ',todo.TodoId);
                                                        }
            
                                                        const workflow = await Workflow.query().where('WorkflowEmployeeId',delegation.EmployeeId)
                                                                                                .where('ReferenceNo',delegation.ReferenceNo).patch({
                                                                                                    DelegatedTo: delegation.DelegatedTo,
                                                                                                    DelegationId: delegation.Id,
                                                                                                    DelegationStatus: delegationStatus,
                                                                                                });
                                                        
                                                    }
                                                }else{
                                                    console.log('no records found for reference no: ',delegation.ReferenceNo);
                                                }
                                            }
                                        }
                            }
            
                            //By Cost Allocation Name
                            const costDelegations = await Delegation.query()
                                .where('AppId',appId)
                                .whereIn('EmployeeId',arrayEmployeeIds)
                                .whereNotNull('CostAllocationName')
                                .orderBy('Id','asc')           
                    
                            console.log('2.costDelegations',costDelegations.length)
                            
                            if (costDelegations.length === 0) {
                                console.log('No active costDelegations employees found.');
                                // parentPort?.postMessage('done');
                                // return;
                            } 
            
                            if(costDelegations){
                                for(const delegation of costDelegations){
                                        // const periodStartAt = moment(delegation.PeriodStartAt).utc().format('YYYY-MM-DD HH:mm:ss')
                                        // const periodEndAt = moment(delegation.PeriodEndAt).utc().format('YYYY-MM-DD HH:mm:ss')
                                        const periodStartAt = moment
                                            .utc(delegation.PeriodStartAt)
                                            .tz('Asia/Kuala_Lumpur')
                                            .format('YYYY-MM-DD HH:mm:ss');

                                        const periodEndAt = moment
                                            .utc(delegation.PeriodEndAt)
                                            .tz('Asia/Kuala_Lumpur')
                                            .format('YYYY-MM-DD HH:mm:ss');
            
                                        const delegationStatus = (delegation.Active)?1:0;
            
                                        const targetCode = delegation.CostAllocationName; // e.g. '0546CHUC01'

                                        // 1) Get the row with current + old codes (adjust table if you actually use CostCentreNew)
                                        const cc = await CostCentreNew.query()
                                        .select('CostCentreCode', 'OldCostCentreCode')
                                        .findOne({ CostCentreCode: targetCode });
                
                                        if (!cc) {
                                            console.log('Cost Allocation Not Found');
                                        }else{
                
                                            const employees = await Employee.query().where('CostCentreCode',cc.OldCostCentreCode)
                                                                                     .where('sFTPActive',1)

                                                                                     
                                            // const employees = await Employee.query().where('CostCentreCode',delegation.CostAllocationName)
                                            //                                         .where('sFTPActive',1)
                                            const employeeIds = employees.map(e => e.EmployeeId);
                                            if (employeeIds.length === 0) {
                                                console.log('skip if no employees found for Delegation with CostCentraName');
                                                   continue; // skip if no employees found
                                                }
            
                                            if(periodStartAt <= currentDate && currentDate <= periodEndAt ){
                                                console.log('delegation In progress:',delegation.Id);
                                                 const todos = await Todo.query().modify('active')
                                                                                .where('ApprovalStatus','Pending')
                                                                                .where('ApproverEmployeeId',delegation.EmployeeId)
                                                                                .whereIn('EmployeeId',employeeIds)
                                                if(todos){
                                                    for(const todo of todos){
                                                        if(delegation.DelegatedTo != todo.DelegatedTo || delegation.Id != todo.DelegationId || delegationStatus != todo.DelegationStatus){
                                                            await todo.$query().patch({
                                                                DelegatedTo  : delegation.DelegatedTo,
                                                                DelegationId : delegation.Id,
                                                                DelegationStatus : 0,//In active
                                                                ModifiedDate: now,
                                                            })
                                                        }else{
                                                            console.log('already upto date: TodoId: ',todo.TodoId);
                                                        }
                                                        const workflow = await Workflow.query().where('WorkflowEmployeeId',delegation.EmployeeId)
                                                                                                .where('ReferenceNo',delegation.ReferenceNo).patch({
                                                                                                    DelegatedTo: delegation.DelegatedTo,
                                                                                                    DelegationId: delegation.Id,
                                                                                                    DelegationStatus: delegationStatus,
                                                                                                });
                                                    }
                                                }else{
                                                    console.log('no records found for reference no: ',delegation.ReferenceNo);
                                                }
                                            }else{
                                                console.log('delegation Expired:',delegation.Id)
                                                const todos = await Todo.query().modify('active')
                                                                        .where('ApprovalStatus','Pending')
                                                                        .where('ApproverEmployeeId',delegation.EmployeeId)
                                                                        .whereIn('EmployeeId',employeeIds)
                                                if(todos){
                                                    for(const todo of todos){
            
                                                        if(delegation.DelegatedTo != todo.DelegatedTo || delegation.Id != todo.DelegationId || delegationStatus != todo.DelegationStatus){
                                                            await todo.$query().patch({
                                                                DelegatedTo  : delegation.DelegatedTo,
                                                                DelegationId : delegation.Id,
                                                                DelegationStatus : delegationStatus,
                                                                ModifiedDate: now,
                                                            })
                                                        }else{
                                                            console.log('already upto date: TodoId: ',todo.TodoId);
                                                        }
                                                        
                                                        const workflow = await Workflow.query().where('WorkflowEmployeeId',delegation.EmployeeId)
                                                                                                .where('ReferenceNo',delegation.ReferenceNo).patch({
                                                                                                    DelegatedTo: delegation.DelegatedTo,
                                                                                                    DelegationId: delegation.Id,
                                                                                                    DelegationStatus: delegationStatus,
                                                                                                });
            
                                                    }
                                                }else{
                                                    console.log('no records found for reference no: ',delegation.ReferenceNo);
                                                }
                                            }
                                        }
                                    }
                            }
            
                             //By ReferenceNo
                            const refDelegations = await Delegation.query()
                                .where('AppId',appId)
                                .whereIn('EmployeeId',arrayEmployeeIds)
                                .whereNotNull('ReferenceNo')
                                .orderBy('Id','asc')
                            console.log('3.refDelegations',refDelegations.length)
                            
                    
                            
                            if (refDelegations.length === 0) {
                                console.log('No active refDelegations employees found.');
                                // parentPort?.postMessage('done');
                                // return;
                            }   
            
                            if(refDelegations){
                                for(const delegation of refDelegations){
                                        // const periodStartAt = moment(delegation.PeriodStartAt).utc().format('YYYY-MM-DD HH:mm:ss')
                                        // const periodEndAt = moment(delegation.PeriodEndAt).utc().format('YYYY-MM-DD HH:mm:ss')

                                        const periodStartAt = moment
                                            .utc(delegation.PeriodStartAt)
                                            .tz('Asia/Kuala_Lumpur')
                                            .format('YYYY-MM-DD HH:mm:ss');

                                        const periodEndAt = moment
                                            .utc(delegation.PeriodEndAt)
                                            .tz('Asia/Kuala_Lumpur')
                                            .format('YYYY-MM-DD HH:mm:ss');
            
                                        const delegationStatus = (delegation.Active)?1:0;
                                        if(periodStartAt <= currentDate && currentDate <= periodEndAt ){
                                                    console.log('delegation In progress:',delegation.Id)
                                                    const todos = await Todo.query().modify('active')
                                                                            .where('ApprovalStatus','Pending')
                                                                            .where('ApproverEmployeeId',delegation.EmployeeId)
                                                                            .where('ReferenceNo',delegation.ReferenceNo)
                                                    if(todos){
                                                        for(const todo of todos){
            
                                                            if(delegation.DelegatedTo != todo.DelegatedTo || delegation.Id != todo.DelegationId || delegationStatus != todo.DelegationStatus){
                                                                await todo.$query().patch({
                                                                    DelegatedTo  : delegation.DelegatedTo,
                                                                    DelegationId : delegation.Id,
                                                                    DelegationStatus : delegationStatus,
                                                                    ModifiedDate: now,
                                                                })
                                                            }else{
                                                                console.log('already upto date: TodoId: ',todo.TodoId);
                                                            }
                                                            
                                                            const workflow = await Workflow.query().where('WorkflowEmployeeId',delegation.EmployeeId)
                                                                                                .where('ReferenceNo',delegation.ReferenceNo).patch({
                                                                                                    DelegatedTo: delegation.DelegatedTo,
                                                                                                    DelegationId: delegation.Id,
                                                                                                    DelegationStatus: delegationStatus,
                                                                                                });
            
                                                        }
                                                    }else{
                                                        console.log('no records found for reference no: ',delegation.ReferenceNo);
                                                    }
                                                }else{                            
            
                                                    console.log('delegation Not Started or Expired:',delegation.EmployeeId);
                                                    const todos = await Todo.query().modify('active')
                                                                            .where('ApprovalStatus','Pending')
                                                                            .where('ApproverEmployeeId',delegation.EmployeeId)
                                                                            .where('ReferenceNo',delegation.ReferenceNo)
                                                    if(todos){
                                                        for(const todo of todos){
                                                            if(delegation.DelegatedTo != todo.DelegatedTo || delegation.Id != todo.DelegationId || delegationStatus != todo.DelegationStatus){
                                                                await todo.$query().patch({
                                                                    DelegatedTo  : delegation.DelegatedTo,
                                                                    DelegationId : delegation.Id,
                                                                    DelegationStatus : 0,//In active
                                                                    ModifiedDate: now,
                                                                })
                                                            }else{
                                                                console.log('already upto date: TodoId: ',todo.TodoId);
                                                            }
                                                            
                                                            const workflow = await Workflow.query().where('WorkflowEmployeeId',delegation.EmployeeId)
                                                                                                .where('ReferenceNo',delegation.ReferenceNo).patch({
                                                                                                    DelegatedTo: delegation.DelegatedTo,
                                                                                                    DelegationId: delegation.Id,
                                                                                                    DelegationStatus: delegationStatus,
                                                                                                });
            
                                                        }
                                                    }else{
                                                        console.log('no records found for reference no: ',delegation.ReferenceNo);
                                                    }
                                                
                                                }
                                }
                            }

        } catch (error) {
            next(error);
        }
    }

}

export default new DelegationController();