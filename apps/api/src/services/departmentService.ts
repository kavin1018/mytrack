



import CostCentreNew from '@root/models/costCentreNew';
import EmployeeRole from '@root/models/employeeRoles';


export const getDepartmentByCostCentreCode = async (costCentreCode: string) => {
        return await CostCentreNew.query().where('OldCostCentreCode', costCentreCode)
                                        .first();
};

