
import Employee from '../models/employees';
import moment, { defineLocale } from 'moment-timezone';
import { parentPort } from 'worker_threads';
import Delegation from '@root/models/delegation';
import Todo from '@root/models/todos';
import Workflow from '@root/models/workflow';
import CostCentreNew from '@root/models/costCentreNew';

(async () => {
    try {
        const now = moment().tz('Asia/Kuala_Lumpur').format('YYYY-MM-DD HH:mm:ss');
        const currentDate =  moment().utc().format('YYYY-MM-DD HH:mm:ss');
        console.log('Assign Delegation To Job started at:', moment().tz('Asia/Kuala_Lumpur').format('DD/MM/YYYY HH:mm:ss'));       

         // Fetch employees in bulk
                const delegations = await Delegation.query()
                    .where('appId','eTA')
                    .whereNull('CostAllocationName')
                    .whereNull('ReferenceNo')
                    .orderBy('Id','asc')       
                
                if (delegations.length === 0) {
                    console.log('No active employees found.');
                    // parentPort?.postMessage('done');
                    // return;
                }   

                if(delegations){
                    for(const delegation of delegations){
                        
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
                                    if(todos){
                                        for(const todo of todos){

                                            if(delegation.DelegatedTo != todo.DelegatedTo || delegation.Id != todo.DelegationId || delegationStatus != todo.DelegationStatus){
                                                await todo.$query().patch({
                                                    DelegatedTo  : (delegation.DelegatedTo) ? Number(delegation.DelegatedTo):0,
                                                    DelegationId : (delegation.Id)?Number(delegation.Id):0,
                                                    DelegationStatus : (delegationStatus)?Number(delegationStatus):0,
                                                    ModifiedDate: now,
                                                });

                                                 
                                            }else{
                                                console.log('already upto date: TodoId: ',todo.TodoId);
                                            }

                                            const workflow = await Workflow.query().where('WorkflowEmployeeId',todo.ApproverEmployeeId)
                                                                                    .where('ReferenceNo',todo.ReferenceNo).patch({
                                                                                        DelegatedTo: (delegation.DelegatedTo)?Number(delegation.DelegatedTo):0,
                                                                                        DelegationId: (delegation.Id)?Number(delegation.Id):0,
                                                                                        DelegationStatus: delegationStatus,
                                                                                    });
                                            
                                        }
                                    }else{
                                        console.log('no records found for reference no: ',delegation.ReferenceNo);
                                    }

                                }else{
                                    console.log('delegation Expired:',delegation.Id);
                                     const todos = await Todo.query().modify('active')
                                                            // .where('ApprovalStatus','Pending')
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

                                            const workflow = await Workflow.query().where('WorkflowEmployeeId',todo.ApproverEmployeeId)
                                                                                    .where('ReferenceNo',todo.ReferenceNo).patch({
                                                                                        DelegatedTo: (delegation.DelegatedTo)?delegation.DelegatedTo:0,
                                                                                        DelegationId: (delegation.Id)?delegation.Id:0,
                                                                                        DelegationStatus: delegationStatus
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
                    .where('appId','eTA')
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
                                    console.log('delegation In Progress:',delegation.Id);
                                     const todos = await Todo.query().modify('active')
                                                                    .where('ApprovalStatus','Pending')
                                                                    .where('ApproverEmployeeId',delegation.EmployeeId)
                                                                    .whereIn('EmployeeId',employeeIds)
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
                                            const workflow = await Workflow.query().where('WorkflowEmployeeId',todo.ApproverEmployeeId)
                                                                                    .where('ReferenceNo',todo.ReferenceNo).patch({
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
                                            
                                            const workflow = await Workflow.query().where('WorkflowEmployeeId',todo.ApproverEmployeeId)
                                                                                    .where('ReferenceNo',todo.ReferenceNo).patch({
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
                    .where('appId','eTA')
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
                                                
                                                const workflow = await Workflow.query().where('WorkflowEmployeeId',todo.ApproverEmployeeId)
                                                                                    .where('ReferenceNo',todo.ReferenceNo).patch({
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
                                                        // DelegatedTo  : delegation.DelegatedTo,
                                                        // DelegationId : delegation.Id,
                                                        DelegationStatus : 0,//In active
                                                        ModifiedDate: now,
                                                    })
                                                }else{
                                                    console.log('already upto date: TodoId: ',todo.TodoId);
                                                }
                                                
                                                const workflow = await Workflow.query().where('WorkflowEmployeeId',todo.ApproverEmployeeId)
                                                                                    .where('ReferenceNo',todo.ReferenceNo).patch({
                                                                                        DelegatedTo: (delegation.DelegatedTo)?delegation.DelegatedTo:0,
                                                                                        DelegationId: (delegation.Id)?Number(delegation.Id):0,
                                                                                        DelegationStatus: (delegationStatus)?Number(delegationStatus):0,
                                                                                    });

                                            }
                                        }else{
                                            console.log('no records found for reference no: ',delegation.ReferenceNo);
                                        }
                                    
                                    }
                    }
                }

        } catch (error) {
                console.error('Error running cron job:', error);
                parentPort?.postMessage('error');
         }
    
    })();
