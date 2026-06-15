import { parentPort } from 'worker_threads';
import moment from 'moment-timezone';
import Employee from '../models/employees';
import Approver from '../models/approvers';
import axios from 'axios';
import { getApproverByEmployeeId } from '../services/approverService';

// Constants
const BATCH_SIZE = 50; // Process employees in batches
const CONFIG = {
    SAP_URL: process.env.AZURE_WEBSITE_SAP || '',
    PAYLOAD: {
        clsApps: process.env.CLSAPPS || 'IPC_A',
        clsChargeTo: process.env.CLSCHARGETO || "Overhead",
        clsChargeCC: process.env.CLSCHARGECC || "ABF",
        myActiveCon: process.env.MYACTIVECON || "SQLEAPPS",
        myActiveConV: process.env.MYACTIVECONV || "MHB01VSQLP08"
    }
};
const now = moment().tz('Asia/Kuala_Lumpur').format('YYYY-MM-DD HH:mm:ss');

async function processEmployeeBatch(employees: any[]) {
    const approverRecords = [];
    
    for (const emp of employees) {
        try {
            const existApprover = await getApproverByEmployeeId(emp.EmployeeId);
            if(!existApprover){
                const approvers = await getDLLApproverByEmployeeId(emp.EmployeeId);
                if (Array.isArray(approvers)) {
                    const approverIds = approvers.map(a => a?.employeeId ?? 0);
                    const record:any = {
                        EmployeeId: emp.EmployeeId,
                        ApproverEmployeeIds: approverIds.join(','),
                        Status: 'Active',
                        CreatedDate: now,
                        ModifiedDate: now,
                    };
                    if (approverIds.length === 1) {
                        record.Verifier1EmployeeId =  0;
                        record.Verifier2EmployeeId =  0;
                        record.Verifier3EmployeeId =  0;
                        record.ApproverEmployeeId = Number.isNaN(approverIds[0]) ? 0 : Number(approverIds[0]);
                    } else if (approverIds.length === 2) {
                        record.Verifier2EmployeeId =  0;
                        record.Verifier3EmployeeId =  0;
                        record.Verifier1EmployeeId = Number.isNaN(approverIds[0]) ? 0 : Number(approverIds[0]);
                        record.ApproverEmployeeId = Number.isNaN(approverIds[1]) ? 0 : Number(approverIds[1]);

                    } else if (approverIds.length === 3) {
                        record.Verifier3EmployeeId =  0;
                        record.Verifier1EmployeeId = Number.isNaN(approverIds[0]) ? 0 : Number(approverIds[0]);
                        record.Verifier2EmployeeId = Number.isNaN(approverIds[1]) ? 0 : Number(approverIds[1]);
                        record.ApproverEmployeeId = Number.isNaN(approverIds[2]) ? 0 : Number(approverIds[2]);

                    } else if (approverIds.length === 4) {
                        record.Verifier1EmployeeId = Number.isNaN(approverIds[0]) ? 0 : Number(approverIds[0]);
                        record.Verifier2EmployeeId = Number.isNaN(approverIds[1]) ? 0 : Number(approverIds[1]);
                        record.Verifier3EmployeeId = Number.isNaN(approverIds[2]) ? 0 : Number(approverIds[2]);
                        record.ApproverEmployeeId = Number.isNaN(approverIds[3]) ? 0 : Number(approverIds[3]);

                    } else {
                        record.Verifier1EmployeeId =  0;
                        record.Verifier2EmployeeId =  0;
                        record.Verifier3EmployeeId =  0;
                        record.ApproverEmployeeId =  0;
                        console.log('Unexpected number of approvers:', approverIds);
                    }
                
                    approverRecords.push(record);
                } else {
                    console.log('Approvers not in array format:', approvers);
                }
                // if (Array.isArray(approvers) && approvers.length > 0) {                            
                //     approverRecords.push({
                //         EmployeeId: emp.EmployeeId,
                //         ApproverEmployeeIds: approvers.map(a => a.employeeId).join(','),
                //         Status: 'Active',
                //         CreatedDate: now,
                //         ModifiedDate: now,
                //     });
                // }else{
                //     console.log('approvers not in array format',approvers);
                // }
            }else{
                console.log('approvers already exist',existApprover);
            }
        } catch (error) {
            console.error(`Error processing employee ${emp.EmployeeId}:`, error);
        }
    }

    if (approverRecords.length > 0) {
        await Approver.query().insert(approverRecords);
    }
}

async function getDLLApproverByEmployeeId(employeeId: number) {
    if (!CONFIG.SAP_URL) throw new Error("SAP URL not configured");

    try {
        const response = await axios.post(CONFIG.SAP_URL, {
            ...CONFIG.PAYLOAD,
            clsStaffID: employeeId
        });

        return handleApprovers(response.data.approvers);
    } catch (error) {
        console.error(`Failed to fetch approvers for employee ${employeeId}:`, error);
        return null;
    }
}

function handleApprovers(approvers: any[]): any[] {
    if (!Array.isArray(approvers)) return [];
    
    const validApprovers = approvers
        .filter(approver => approver?.employeeId)
        .slice(0, 2);

    return validApprovers.length ? validApprovers : [];
}

async function main() {
    console.log('Assign approver Job started at:', 
        moment().tz('Asia/Kuala_Lumpur').format('DD/MM/YYYY HH:mm:ss'));

    try {
        // Get eligible employees
        const employees = await Employee.query()
            // .whereRaw("CAST(Employee.EmployeeId AS VARCHAR) LIKE ?", [`2%`])
            .where('sFTPActive', 1)
            // .where('eExecutive', 'E')
            .whereIn('eType', ['P', 'C', 'Z']);

        if (employees.length === 0) {
            console.log('No active employees found.');
            return;
        }

        // Process in batches
        for (let i = 0; i < employees.length; i += BATCH_SIZE) {
            const batch = employees.slice(i, i + BATCH_SIZE);
            await processEmployeeBatch(batch);
            console.log(`Processed batch ${i / BATCH_SIZE + 1}`);
        }

        console.log('Job completed successfully');
        parentPort?.postMessage('success');

    } catch (error) {
        console.error('Job failed:', error);
        parentPort?.postMessage('error');
    }
}

// Start the job
main();
  