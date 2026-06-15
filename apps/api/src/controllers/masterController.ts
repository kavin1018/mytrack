import { Request, Response, NextFunction  } from 'express';
import { successResponse } from '@utils/responseHandler';
import { SUCCESS_MESSAGES } from '@utils/messages';
import { StatusCodes } from "@utils/statusCodes";

import Employee from '@root/models/employees';
import {getLoginEmployeeId } from '@root/utils/helper';
import LeaveType from '@root/models/leaveTypes';
import TravelType from '@root/models/travelType';
import StaffType from '@root/models/staffTypes';
import { dpStaffTypes } from '@root/constants';

class MasterController {

    public async getAllMasters(req: Request, res: Response, next: NextFunction): Promise<void> {
        try {
            const EmployeeId =  Number(getLoginEmployeeId(res));
            // Reusable function for querying distinct field values
            // const employeeIds = await AppAccess();

            const fetchDistinctValues = (field: string) => 
                Employee.query()
                    .where('sFTPActive', 1)
                    .whereNotNull(field)
                    .andWhere(field, '!=', '')
                    // .where(builder => {
                    //     employeeIds.forEach(id => {
                    //       builder.orWhere('Employee.EmployeeId', 'like', `${id}%`);
                    //     });
                    //   })
                    .distinct(field);
    
            // Parallelize queries using Promise.all for better performance
            const [
                gradeInfosRaw,
                groupInfos,
                leaveTypes,
                //travelTypes,
                staffTypes
            ] = await Promise.all([
                fetchDistinctValues('Grade'),
                fetchDistinctValues('eGroup'),
                LeaveType.query().modify('notDeleted').modify('active').select('LeaveTypeId', 'Name'),
                //TravelType.query().modify('notDeleted').modify('active').select('TravelTypeId', 'Type'),
                StaffType.query().modify('notDeleted').modify('active').select('StaffTypeId','Name','Category','Details')
            ]);

            const leaveTypesWithType = leaveTypes.map((leavetype: any) => ({ ...leavetype, RequestType: 'Leave' }));
            //const travelTypesWithType = travelTypes.map((traveltype: any) => ({ ...traveltype, RequestType: 'Travel' }));

            const displayByCode: Record<string, string> = {};
            for (const st of staffTypes) {
                const code = (st.Name || '').trim(); 
                if (!code) continue;

                const baseDetail = (st.Details || '').replace(/\s*\(.*?\)\s*/g, '').trim() || st.Details || '';

                if (!(code in displayByCode)) {
                    displayByCode[code] = baseDetail || code;
                }
            }

            const employeeTypeInfos = [
                { All: 'All' },
                ...Object.entries(displayByCode).map(([k, v]) => ({ [k]: v }))
            ];
    
            // Static information objects - no need to query if these are constant values
            const allMasters = {
                gradeInfos:[...gradeInfosRaw],
                groupInfos,
                leaveTypes: leaveTypesWithType,
                //travelTypes: travelTypesWithType,
                employeeTypeInfos,
                staffTypes: dpStaffTypes
            };
    
            // Send the response with the master data
            res.status(StatusCodes.OK).json(
                successResponse(SUCCESS_MESSAGES.MASTER.RETRIEVED, allMasters, StatusCodes.OK)
            );
        } catch (error) {
            next(error);
        }
    }
    
}

export default new MasterController();