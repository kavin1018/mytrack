import { Request, Response, NextFunction  } from 'express';
import Role from '@root/models/roles';
import RolePermission from '@root/models/rolePermissions';
import { successResponse, errorResponse, getResponse } from '@utils/responseHandler';
import { SUCCESS_MESSAGES,ERROR_MESSAGES } from '@utils/messages';
import { StatusCodes } from "@utils/statusCodes";
import { getLoginEmployeeId, pageSortHelper } from "@utils/helper";
import { getEmployeeById } from '@utils/getEmployeebyId';
import { sortRoleCols } from '@root/constants';
import { searchAcrossAllKeys } from '../../utils/searchUtils';
import { roleSchema } from '@root/validators/roleValidator';
import moment from 'moment';
import { fetchAndFormatRecords  } from "../../utils/formatRecords";
import EmployeeRole from '@root/models/employeeRoles';
import { Transaction } from 'objection';
import { employeeRoleSchema } from '@root/validators/employeeRoleValidator';
import { formatCreatedDate } from '@root/utils/dateformat';

interface RoleData {
  [key: string]: any;
}
interface RolePermissionData {
  [key: string]: any;
}

class RoleController {

  public async getAllRole(req: Request, res: Response, next: NextFunction): Promise<void> {
    try {
      
  
    
      const roleRecords = await Role.query()
        .modify('notDeleted')
        .withGraphFetched('[RolePermission(notDeleted), EmployeeRole(notDeleted).[employee],createdByEmployee,modifiedByEmployee]');  

      // Calculate total items after filtering
      const totalRecords = roleRecords.length;
  
      
  
      const processedRecords = roleRecords.map(role => {
      const employeeRoles = Array.isArray(role.EmployeeRole) ? role.EmployeeRole : [];

      const employeeCount = employeeRoles.length;
      const employeeIds = employeeRoles.map(er => er.EmployeeId);

      const employeeDetails = employeeRoles.map(er => {
        const emp = er.employee;
        return emp ? `${emp.EmployeeId} - ${emp.Name}` : `${er.EmployeeId} - N/A`;
      });

      const permissionCount = role.RolePermission?.length || 0;

      return {
        ...role,
        CreatedBy: role.CreatedBy ? role.createdByEmployee?.Name : 'N/A',
        ModifiedBy: role.ModifiedBy ? role.modifiedByEmployee?.Name : 'N/A',
        CreatedDateFormat: formatCreatedDate(role.CreatedDate),
        ModifiedDateFormat: formatCreatedDate(role.ModifiedDate),
        EmployeeIds: employeeIds.join(','),
        Employees: employeeDetails.join(', ') || 'N/A',
        EmployeeCounts: employeeCount,
        PermissionCounts: permissionCount,
      };
    });
      
      // Send the response
      res.status(StatusCodes.OK).json(
        successResponse(
          SUCCESS_MESSAGES.ROLE.RETRIEVED,
          processedRecords,
          StatusCodes.OK,         
          totalRecords,        
        )
      );
    } catch (error) {
      next(error);
    }
  }

  // public async getAllRole(req: Request, res: Response, next: NextFunction): Promise<void> {
  //   try {
  //     const { keyword } = req.query;
  
  //     // Extract pagination and sorting parameters from the query
  //     const { pageNumber, perPage, offset, sortColumn, sortOrder } = pageSortHelper(req.query, sortRoleCols);
  
  //     // Fetch roles with their permissions and employee roles in a single query
  //     const RoleRecords = await Role.query()
  //       .modify('notDeleted')
  //       .withGraphFetched('[RolePermission(notDeleted), EmployeeRole(notDeleted)]')
  //       .orderBy(sortColumn, sortOrder);
  
  //     // Format records with employee details
  //     let formattedRecords = await fetchAndFormatRecords(RoleRecords);
  
  //     // Filter formatted records based on the keyword, if provided
  //     if (keyword && typeof keyword === 'string') {
  //       formattedRecords = searchAcrossAllKeys(RoleRecords, keyword);
  //     }
  
  //     // Calculate total items after filtering
  //     const totalRecords = formattedRecords.length;
  
  //     // Apply pagination to the filtered records
  //     const paginatedRecords = formattedRecords.slice(offset, offset + perPage);
  
  //     // Collect all unique employee IDs from all roles
  //     const allEmployeeIds = new Set<number>();
  //     paginatedRecords.forEach(record => {
  //       if (record.EmployeeRole) {
  //         record.EmployeeRole.forEach((er: any) => {
  //           allEmployeeIds.add(er.EmployeeId);
  //         });
  //       }
  //     });
      
  //     // Fetch all employee details in a single batch
  //     const employeeDetailsMap = new Map<number, any>();
  //     await Promise.all(
  //       Array.from(allEmployeeIds).map(async (employeeId) => {
  //         const employee = await getEmployeeById(employeeId);
  //         if (employee) {
  //           employeeDetailsMap.set(employeeId, employee);
  //         }
  //       })
  //     );
      
  //     // Process employee details from EmployeeRole table
  //     const processedRecords = paginatedRecords.map(row => {
  //       // Get employee roles for this role
  //       const employeeRoles = row.EmployeeRole || [];
        
  //       // Count employees
  //       const employeeCount = employeeRoles.length;
        
  //       // Extract employee IDs
  //       const employeeIds = employeeRoles.map((er: any) => er.EmployeeId);
        
  //       // Get employee details from the map
  //       const employeeDetails = employeeRoles.map((er: any) => {
  //         const employee = employeeDetailsMap.get(er.EmployeeId);
  //         return employee ? `${employee.EmployeeId} - ${employee.Name}` : `${er.EmployeeId} - N/A`;
  //       });
        
  //       // Count permissions
  //       const permissionCount = row.RolePermission ? row.RolePermission.length : 0;
        
  //       return {
  //         ...row,
  //         CreatedDateFormat: formatCreatedDate(row.CreatedDate),
  //         ModifiedDateFormat: formatCreatedDate(row.ModifiedDate),
  //         EmployeeIds: employeeIds.join(','),
  //         Employees: employeeDetails.join(', ') || 'N/A',
  //         EmployeeCounts: employeeCount,
  //         PermissionCounts: permissionCount
  //       };
  //     });
  
  //     // Send the response
  //     res.status(StatusCodes.OK).json(
  //       getResponse(
  //         SUCCESS_MESSAGES.ROLE.RETRIEVED,
  //         processedRecords,
  //         StatusCodes.OK,
  //         pageNumber,
  //         perPage,
  //         totalRecords,
  //         keyword,
  //         sortColumn,
  //         sortOrder
  //       )
  //     );
  //   } catch (error) {
  //     next(error);
  //   }
  // }
  
  public async getRoleById(req: Request, res: Response, next: NextFunction): Promise<void> {
    try {
      const { id } = req.params;
      const numericId = Number(id);
      if(!numericId){
        res.status(StatusCodes.INVALID_REQUEST).json(
          errorResponse(
            ERROR_MESSAGES.ROLE.REQUIRED_ID,
            ERROR_MESSAGES.REQUIRED,
            StatusCodes.INVALID_REQUEST
          ));
          return;
      }
      if(isNaN(numericId)){
        res.status(StatusCodes.INVALID_PARAMS).json(
          errorResponse(
            ERROR_MESSAGES.ROLE.INVALID_ID,
            ERROR_MESSAGES.INVALID,
            StatusCodes.INVALID_PARAMS
          ));
          return;
      }
      
      // Fetch role with permissions and employee roles in a single query
      const role = await Role.query()
        .modify('active')
        .findById(numericId)
        .withGraphFetched('[RolePermission(notDeleted).Permission(notDeleted), EmployeeRole(notDeleted)]');
        
      if (!role) {
        res.status(StatusCodes.NOT_FOUND).json(
          errorResponse(
            ERROR_MESSAGES.ROLE.NOT_FOUND,
            ERROR_MESSAGES.NOT_FOUND,
            StatusCodes.NOT_FOUND
          ));
          return;
      } else {
        // Get employee roles
        const employeeRoles = (role as any).EmployeeRole && Array.isArray((role as any).EmployeeRole) 
          ? (role as any).EmployeeRole 
          : [];
        
        // Extract employee IDs
        const employeeIds = employeeRoles.map((er: any) => er.EmployeeId);
        console.log('employeeIds',employeeIds)
        // Fetch employee details in a single batch
        const employeeDetailsMap = new Map<number, any>();
        if (employeeIds.length > 0) {
          await Promise.all(
            employeeIds.map(async (employeeId: number) => {

              console.log('employeeId',employeeId);
              const employee = await getEmployeeById(employeeId);
              if (employee) {
                employeeDetailsMap.set(employeeId, employee);
              }
            })
          );
        }
        
        // Format employee details
        const employeeInfos = employeeRoles.map((er: any) => {
          const employee = employeeDetailsMap.get(er.EmployeeId);
          return employee ? `${employee.EmployeeId} - ${employee.Name}` : `${er.EmployeeId} - N/A`;
        });
        
        // Prepare response with employee details
        const roleInfo = {
          ...role, 
          employees: employeeInfos.length > 0 ? employeeInfos : [],
          EmployeeIds: employeeIds.length > 0 ? employeeIds.join(',') : ''
        };
        
        res.status(StatusCodes.OK).json(
          successResponse(
            SUCCESS_MESSAGES.ROLE.RETRIEVED,
            roleInfo,
            StatusCodes.OK
          ));
      }
    } catch (error) {
      next(error);
    }
  }

  static async checkRoleIfExists(data: any, excludeId: string = '') {
    let existingRoleQuery = Role.query()
        .where('Name', data.Name)
        .modify('active');

    // Exclude the given ID if provided
    if (excludeId) {
        existingRoleQuery.whereNot('RoleId', Number(excludeId));
    }

    // Fetch the first matching Role entry
    const existingRole = await existingRoleQuery.first();

    // Return true if an existing Role was found, otherwise false
    return !!existingRole;
  }

  static async checkEmployeeRoleIfExists(employeeIds: any, excludeId: string = '') {
    let existingEmployeeRoleQuery = EmployeeRole.query().modify('active')
                                                .whereIn('EmployeeId',employeeIds).first();
        
    // Exclude the given ID if provided
    if (excludeId) {
      existingEmployeeRoleQuery.whereNot('RoleId', Number(excludeId));
    }

    // Fetch the first matching Role entry
    const existingEmployeeRole = await existingEmployeeRoleQuery.first();

    // Return true if an existing Role was found, otherwise false
    return !!existingEmployeeRole;
  }

  public async createRole(req: Request, res: Response, next: NextFunction): Promise<void> {
    let transaction: Transaction | null = null;
  
    try {
  
      // Parse and format the request data
      const RoleData: RoleData = {
        Name: req.body.Name,
        Description: req.body.Description,
      };
  
      // Validate the formatted data
      await roleSchema.validate(RoleData, { abortEarly: false });
  
      // Check if Role already exists
      const RoleExists = await RoleController.checkRoleIfExists(RoleData);
      if (RoleExists) {
        res.status(StatusCodes.CONFLICT).json(
          errorResponse(
            ERROR_MESSAGES.ROLE.DUPLICATE,
            ERROR_MESSAGES.DUPLICATE,
            StatusCodes.CONFLICT
          )
        );
        return;
      }
  
      // Start a transaction for atomicity
      transaction = await Role.startTransaction();
  
      // Create a new Role entry
      const newRole = await Role.query(transaction)
        .context({ user: res })
        .insert(RoleData);
  
      // Commit the transaction
      await transaction.commit();
  
      // Respond with success
      res.status(StatusCodes.CREATED).json(
        successResponse(
          SUCCESS_MESSAGES.ROLE.CREATED,
          newRole,
          StatusCodes.CREATED
        )
      );
    } catch (error) {
      // Rollback the transaction on error
      if (transaction) await transaction.rollback();
      next(error);
    }
  }
  

  public async updateRole(req: Request, res: Response, next: NextFunction): Promise<void> {
    try {
      const employeeId = Number(getLoginEmployeeId(res));
      await roleSchema.validate(req.body, { abortEarly: false });
  
      const { id } = req.params;
  
      if (!id || isNaN(Number(id))) {
        res.status(StatusCodes.BAD_REQUEST).json(
          errorResponse(
            ERROR_MESSAGES.ROLE.INVALID_ID,
            ERROR_MESSAGES.INVALID,
            StatusCodes.BAD_REQUEST
          )
        );
        return;
      }
  
      const numericId = Number(id);
  
      // Prepare the role data
      const roleData: RoleData = {
        Name: req.body.Name,
        Description: req.body.Description,
        ModifiedBy: Number(getLoginEmployeeId(res)),
      };
  
      // Check if a duplicate role exists
      const exists = await RoleController.checkRoleIfExists(roleData, id);
      if (exists) {
        res.status(StatusCodes.DUPLICATE).json(
          errorResponse(
            ERROR_MESSAGES.ROLE.DUPLICATE,
            ERROR_MESSAGES.DUPLICATE,
            StatusCodes.DUPLICATE
          )
        );
        return;
      }


      // Update the role
      const updatedRole = await Role.query()
        .modify('active')
        .context({ user: res, patch: true })
        .patchAndFetchById(numericId, roleData);
  
      if (!updatedRole) {
        res.status(StatusCodes.NOT_FOUND).json(
          errorResponse(
            ERROR_MESSAGES.ROLE.NOT_FOUND,
            ERROR_MESSAGES.NOT_FOUND,
            StatusCodes.NOT_FOUND
          )
        );
        return;
      } 
      // Respond with success
      res.status(StatusCodes.OK).json(
        successResponse(SUCCESS_MESSAGES.ROLE.UPDATED, updatedRole, StatusCodes.OK)
      );
    } catch (error) {
      next(error);
    }
  }
  
  public async deleteRole(req: Request, res: Response, next: NextFunction): Promise<void> {
    try {
      const { id } = req.params;
      const numericId = Number(id);

      if (!id) {
        res.status(StatusCodes.BAD_REQUEST).json(
          errorResponse(
            ERROR_MESSAGES.ROLE.REQUIRED_ID,
            ERROR_MESSAGES.REQUIRED,
            StatusCodes.BAD_REQUEST
          ));
          return;
      }

      if(isNaN(numericId)){  //if(!v.isInteger(id)){
        res.status(StatusCodes.INVALID_PARAMS).json(
          errorResponse(
            ERROR_MESSAGES.ROLE.INVALID_ID,
            ERROR_MESSAGES.INVALID,
            StatusCodes.INVALID_PARAMS
          ));
          return;
      }
      const RoleData = await Role.query().findById(numericId);
      if (!RoleData) {

        res.status(StatusCodes.NOT_FOUND).json(
          errorResponse(
            ERROR_MESSAGES.ROLE.NOT_FOUND,
            ERROR_MESSAGES.NOT_FOUND,
            StatusCodes.NOT_FOUND
          ));
          return;
      } else {
        const RoleDeleted = await Role.softDelete(numericId,req);
        await RolePermission.query().where('RoleId', numericId).delete();

        if (RoleDeleted) {
          res.status(StatusCodes.OK).json(
            successResponse(
              SUCCESS_MESSAGES.ROLE.DELETED,
              [],
              StatusCodes.OK
            ));
        }
        
      }
    } catch (error) {
      next(error);
    }
  }

  public async updateRoleStatus(req: Request, res: Response, next: NextFunction): Promise<void> {
    try {
      const { id } = req.params;
      const { Status } = req.body;
      const numericId = Number(id);
  
      // Check if ID is provided
      if (!id) {
         res.status(StatusCodes.BAD_REQUEST).json(
          errorResponse(
            ERROR_MESSAGES.ROLE.REQUIRED_ID,
            ERROR_MESSAGES.REQUIRED,
            StatusCodes.BAD_REQUEST
          )
        );
        return
      }
  
      // Validate that the ID is a valid number
      if (isNaN(numericId)) {
         res.status(StatusCodes.INVALID_PARAMS).json(
          errorResponse(
            ERROR_MESSAGES.ROLE.INVALID_ID,
            ERROR_MESSAGES.INVALID,
            StatusCodes.INVALID_PARAMS
          )
        );
        return
      }

      if (!Status) {
        res.status(StatusCodes.BAD_REQUEST).json(
          errorResponse(
            ERROR_MESSAGES.REQUIRED_STATUS,
            ERROR_MESSAGES.REQUIRED,
            StatusCodes.BAD_REQUEST
          )
        );
        return;
      }
  
      // Fetch the confirmation letter
      const ExistsRoleData = await Role.query().findById(numericId);
      if (!ExistsRoleData) {
         res.status(StatusCodes.NOT_FOUND).json(
          errorResponse(
            ERROR_MESSAGES.ROLE.NOT_FOUND,
            ERROR_MESSAGES.NOT_FOUND,
            StatusCodes.NOT_FOUND
          )
        );
        return
      }
  
      // Prepare the data for updating status
      const RoleData: RoleData = {
        Status: Status, // Ensure Status is a number
        ModifiedBy: Number(getLoginEmployeeId(res))
      };
  
     
      
      // Update the confirmation letter status
      const updatedRole = await Role.query()
        .context({ user: res,patch: true }).patchAndFetchById(numericId, RoleData);
  
      // Send success response
      if (updatedRole) {
         res.status(StatusCodes.OK).json(
          successResponse(
            SUCCESS_MESSAGES.ROLE.UPDATED,
            updatedRole,
            StatusCodes.OK
          )
        );
        return
      }
  
    } catch (error) {
      next(error);
    }
  }
  
}

export default new RoleController();