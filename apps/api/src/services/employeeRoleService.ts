
import EmployeeRole from '@root/models/employeeRoles';
import { getEmployeeById } from '@root/utils/getEmployeebyId';

import { getLoginEmployeeId } from '@root/utils/helper';
import moment from 'moment-timezone';


// Add a simple in-memory cache
const roleCache = new Map<number, any>();
const CACHE_TTL = 5 * 60 * 1000; // 5 minutes in milliseconds
// const CACHE_TTL = 1 * 60 * 1000; // 5 minutes in milliseconds



export const getEmployeeRoleById = async (employeeId: number) => {
    // Check cache first
    const cacheKey = employeeId;
    const cachedRole = roleCache.get(cacheKey);
    
    if (cachedRole && cachedRole.timestamp > Date.now() - CACHE_TTL) {
        return cachedRole.data;
    }
    
    // If not in cache or expired, fetch from database
    const role = await EmployeeRole.query()
        .findOne({ EmployeeId: employeeId, Status: 'Active' });
    
    // Store in cache
    if (role) {
        roleCache.set(cacheKey, {
            data: role,
            timestamp: Date.now()
        });
    }
    
    return role;
};


// export const getEmployeeRoleById = async (employeeId: number) => {
//     return await EmployeeRole.query()
//     .findOne({ EmployeeId: employeeId, Status : 'Active' });
// };

export const getHrEmployees = async (employeeId:number) => {

    console.log('employeeId',employeeId)
    const employee = await getEmployeeById(employeeId);
    const costCentreCode = employee ? employee.CostCentreCode : '';
    console.log('costCentreCode',costCentreCode)
    if(costCentreCode){

        const hrEmployees = await EmployeeRole.query()
        .modify('active')
        .where('IsHR', 1)
        .where(qb => {
            qb.whereRaw("(',' + CONVERT(VARCHAR(MAX), CostCentreCodes) + ',') LIKE ?", [`,${costCentreCode},`])
              .orWhereRaw("CONVERT(VARCHAR(MAX), CostCentreCodes) = 'All'");
        });
                                            
        console.log('hrEmployees',hrEmployees)

        return hrEmployees;
        
    }else{
        const hrEmployees = await EmployeeRole.query()
                                    .modify('active')
                                    .where('IsHR',1)
                                    .where('CostCentreCodes','All')
        console.log('hrEmployees',hrEmployees)

        return hrEmployees;
    }
};

export const getApproverEmployees = async (employeeId:number) => {
    const employee = await getEmployeeById(employeeId);
    const costCentreCode = employee ? employee.CostCentreCode : '';
    console.log('costCentreCode',costCentreCode)

    if(costCentreCode){
        const approverEmployees = await EmployeeRole.query()
        .modify('active')
        .where('IsApprover', 1)
        .where(qb => {
            qb.whereRaw("(',' + CONVERT(VARCHAR(MAX), CostCentreCodes) + ',') LIKE ?", [`,${costCentreCode},`])
              .orWhereRaw("CONVERT(VARCHAR(MAX), CostCentreCodes) = 'All'");
        });

        console.log('approverEmployees1',approverEmployees)

        return approverEmployees;
        
    }else{
        const approverEmployees = await EmployeeRole.query()
                                    .modify('active')
                                    .where('IsApprover',1)
                                    .where('CostCentreCodes','All');
                                    
                                   
    console.log('approverEmployees2',approverEmployees)

        return approverEmployees;
    }


    
};