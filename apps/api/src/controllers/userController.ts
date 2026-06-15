import { Request, Response, NextFunction  } from 'express';
import { successResponse, errorResponse } from '@utils/responseHandler';
import { SUCCESS_MESSAGES,ERROR_MESSAGES } from '@utils/messages';
import { StatusCodes } from "@utils/statusCodes";
import HRUser from "@models/hrUsers";

import { getEmployeeById } from '@root/utils/getEmployeebyId';
import { getLoginEmployeeId } from '@root/utils/helper';
import EmployeeRole from '@root/models/employeeRoles';

class UserController {

    public async getLoginUser(req: Request, res: Response, next: NextFunction): Promise<void> {
    try {
      const employeeId = getLoginEmployeeId(res);
      console.log('employeeId',employeeId)
      const numericId = Number(employeeId);
      if(isNaN(numericId)){ // if(v.isInteger(id)){  // if(v.isNumber(id)){

        res.status(StatusCodes.INVALID_PARAMS).json(
          errorResponse(
            ERROR_MESSAGES.INVALID,
            ERROR_MESSAGES.INVALID,
            StatusCodes.INVALID_PARAMS
          ));
          return;
      }
    let Role:string = '';
  


      const employee = await getEmployeeById(numericId)

      const employeeRole = await EmployeeRole.query().modify('active').where('EmployeeId',numericId)
                        .withGraphFetched('[Role.RolePermission.Permission.Module]')
                        .modifyGraph('Role', 'notDeleted')
                        .modifyGraph('Role.RolePermission', 'notDeleted')
                        .modifyGraph('Role.RolePermission.Permission', 'notDeleted')
                        .modifyGraph('Role.RolePermission.Permission.Module', 'notDeleted')
                        .first();
      // const employeeRole = await EmployeeRole.query().modify('active').where('EmployeeId',numericId).withGraphFetched('[RolePermission.Permission.Module]').first();
      // const employeeRole = await EmployeeRole.query().modify('notDeleted').where('EmployeeId',numericId).withGraphFetched('[RolePermission.Permission.Module]');
      // const viewAs = await ViewAs.query().modify('notDeleted').where('EmployeeId',numericId);

      if(employeeRole && employeeRole.IsHR == 1 ){
        Role = "HR";
      }else if(employeeRole && employeeRole.IsApprover == 1 ){
        Role = "Approver";
      }else if(employeeRole && employeeRole.IsApprover == 0 &&  employeeRole.IsHR == 0){
        Role = "Viewer";
      }else {   
        Role = "User";
      }

      const userInfo = {...employee, Role, EmployeeRole: employeeRole };
      // const userInfo = {...employee, Role,viewAs:viewAs,RoleandPermission:employeeRole};

        res.status(StatusCodes.OK).json(
          successResponse(
            SUCCESS_MESSAGES.USERTYPE.RETRIEVED,
            userInfo,
            StatusCodes.OK
          ));
      
    } catch (error) {
      next(error);
    }
  }

  public async getUserById(req: Request, res: Response, next: NextFunction): Promise<void> {
    try {
      const { id } = req.params;
      const numericId = Number(id);
      if(isNaN(numericId)){ // if(v.isInteger(id)){  // if(v.isNumber(id)){

        res.status(StatusCodes.INVALID_PARAMS).json(
          errorResponse(
            ERROR_MESSAGES.INVALID,
            ERROR_MESSAGES.INVALID,
            StatusCodes.INVALID_PARAMS
          ));
          return;
      }
    let Role:string = '';
      // const hrUser = await HRUser.query().modify('notDeleted').where('EmployeeId',numericId).first();
      // if(hrUser){
      //   Role = "HR";
      // }else {
        
      //   Role = "User";

      // }

      const employee = await getEmployeeById(numericId)
      

      const employeeRole = await EmployeeRole.query().modify('active').where('EmployeeId',numericId)
                        .withGraphFetched('[Role.RolePermission.Permission.Module]')
                        .modifyGraph('Role', 'notDeleted')
                        .modifyGraph('Role.RolePermission', 'notDeleted')
                        .modifyGraph('Role.RolePermission.Permission', 'notDeleted')
                        .modifyGraph('Role.RolePermission.Permission.Module', 'notDeleted')
                        .first();
      // const employeeRole = await EmployeeRole.query().modify('active').where('EmployeeId',numericId).withGraphFetched('[RolePermission.Permission.Module]').first();
      // const employeeRole = await EmployeeRole.query().modify('notDeleted').where('EmployeeId',numericId).withGraphFetched('[RolePermission.Permission.Module]');
      // const viewAs = await ViewAs.query().modify('notDeleted').where('EmployeeId',numericId);

      if(employeeRole && employeeRole.IsHR == 1 ){
        Role = "HR";
      }else if(employeeRole && employeeRole.IsApprover == 1 ){
        Role = "Approver";
      }else if(employeeRole && employeeRole.IsApprover == 0 &&  employeeRole.IsHR == 0){
        Role = "Viewer";
      }else {   
        Role = "User";
      }

      const userInfo = {...employee, Role, EmployeeRole: employeeRole };



        res.status(StatusCodes.OK).json(
          successResponse(
            SUCCESS_MESSAGES.USERTYPE.RETRIEVED,
            userInfo,
            StatusCodes.OK
          ));
      
    } catch (error) {
      next(error);
    }
  }
}

export default new UserController();