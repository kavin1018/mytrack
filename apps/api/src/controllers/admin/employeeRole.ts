import { Request, Response, NextFunction  } from 'express';
import Role from '@root/models/roles';
import RolePermission from '@root/models/rolePermissions';
import EmployeeRole from '@root/models/employeeRoles';
import { successResponse, errorResponse, getResponse } from '@utils/responseHandler';
import { SUCCESS_MESSAGES,ERROR_MESSAGES } from '@utils/messages';
import { StatusCodes } from "@utils/statusCodes";
import { columnSorting, getLoginEmployeeId, keywordFilter, pageSortHelper } from "@utils/helper";
import { getEmployeeById } from '@utils/getEmployeebyId';
import { sortEmployeeRoleCols } from '@root/constants';
import { searchAcrossAllKeys } from '../../utils/searchUtils';
import { employeeRoleSchema, employeeRoleUpdateSchema } from '@root/validators/employeeRoleValidator';
import moment from 'moment';
import { fetchAndFormatRecords  } from "../../utils/formatRecords";
import Department from '@root/models/departments';
import { formatCreatedDate } from '@root/utils/dateformat';
import { getDepartmentByCostCentreCode } from '@root/services/departmentService';

interface EmployeeRoleData {
  [key: string]: any;
}
interface EmployeeRoleIData {
  [key: string]: any;
}



class EmployeeRoleController {

  public async getAllEmployeeRole(req: Request, res: Response, next: NextFunction): Promise<void> {
    try {

      const { roleId } = req.query;

      const query = EmployeeRole.query()
        .modify('notDeleted')
        .withGraphFetched(`
          [
            Role.[RolePermission(notDeleted)],
            employee,
            createdByEmployee,
            modifiedByEmployee
          ]
        `);

      if (roleId) {
        query.where('RoleId', Number(roleId));
      }

      const employeeRoleRecords = await query;
  
    const formatted = employeeRoleRecords.map(row => {
      const employee = row.employee;
      const role = row.Role;
      const createdBy = row.createdByEmployee;
      const modifiedBy = row.modifiedByEmployee;

      const costCentreCodes = row.CostCentreCodes?.trim();
      const departments =
        !costCentreCodes || costCentreCodes === 'All'
          ? 'All'
          : costCentreCodes.split(',').map(code => code.trim()).join(', '); // Optional: replace with lookup

      return {
        ...row,
        RoleName: role?.Name || 'N/A',
        EmployeeName: employee?.Name || 'N/A',
        CreatedDateFormat: formatCreatedDate(row.CreatedDate),
        ModifiedDateFormat: formatCreatedDate(row.ModifiedDate),
        CreatedBy: createdBy?.Name || 'N/A',
        ModifiedBy: modifiedBy?.Name || 'N/A',
        Departments: departments,
        PermissionCounts: role?.RolePermission?.length || 0
      };
    });

    const totalItems = formatted.length;

      
  
      // Send the response
      res.status(StatusCodes.OK).json(
        successResponse(
          SUCCESS_MESSAGES.EMPLOYEEROLE.RETRIEVED,
          formatted,
          StatusCodes.OK,         
          totalItems,
          
        )
      );
    } catch (error) {
      next(error);
    }
  }

  // public async getAllEmployeeRole(req: Request, res: Response, next: NextFunction): Promise<void> {
  //   try {
      
  //     const { roleId,keyword } = req.query;
  
  //     // Extract pagination and sorting parameters from the query
  //     const { pageNumber, perPage, offset, sortColumn, sortOrder } = pageSortHelper(req.query, sortEmployeeRoleCols);
  
  //     // Fetch and sort Employee Role records
  //     let query = EmployeeRole.query()
  //       .modify('notDeleted')
  //       .withGraphFetched('[Role.[RolePermission]]');

  //     if(roleId){
  //       query = query.where('RoleId',Number(roleId))
  //     }
  //     const EmployeeRoleRecords = await query;
  //     console.log('EmployeeRoleRecords',EmployeeRoleRecords);
  //       // Fetch employee details for ModifiedBy
  //       const modifiedByEmployees = await Promise.all(
  //         EmployeeRoleRecords.map(row => getEmployeeById(row.ModifiedBy))
  //       );
  //       const createdByEmployees = await Promise.all(
  //         EmployeeRoleRecords.map(row => getEmployeeById(row.CreatedBy))
  //       );
  //       const createdDates = await Promise.all(
  //         EmployeeRoleRecords.map(row => formatCreatedDate(row.CreatedDate))
  //       );
  //       const modifiedDates = await Promise.all(
  //         EmployeeRoleRecords.map(row => formatCreatedDate(row.ModifiedDate))
  //       );

  //       const costCentreDepartments = await Promise.all(
  //         EmployeeRoleRecords.map(async (row) => {
  //           const costCentreCodes = row.CostCentreCodes ? row.CostCentreCodes.trim() : 'All';

  //           if (costCentreCodes === 'All') {
  //             return 'All'; // Directly return 'All' if the value is 'all'
  //           }else{
        
  //           const codesArray = costCentreCodes.split(',').map(code => code.trim()); // Split and trim
        
  //           // Fetch department names for each cost centre
  //           const departments = await Promise.all(
  //             codesArray.map(async (code) => {
  //               const department = await getDepartmentByCostCentreCode(code);
  //               return department ? department.Description : null; // Extract department name
  //             })
  //           );
        
  //           return departments.filter(Boolean).join(', '); // Remove nulls & join
  //         }
  //         })
  //       );

  //     // Format records with employee details
  //     const formattedRecords = await Promise.all(
  //       EmployeeRoleRecords.map(async (row,index) => {
  //         // Fetch EmployeeName by EmployeeId
  //         const employeeDetails = await getEmployeeById(row.EmployeeId);
  //         const employeeName = employeeDetails?.Name || '';
  //         const roleName = (row.Role)?row.Role?.Name || '' : '';
  //         // Add EmployeeName to the row
  //         return {            
  //           ...row,
  //           RoleName: roleName,
  //           EmployeeName: employeeName,
  //           CreatedDateFormat: createdDates[index] ? createdDates[index] : 'N/A',
  //           ModifiedDateFormat: modifiedDates[index] ? modifiedDates[index] : 'N/A',
  //           ModifiedBy: modifiedByEmployees[index]?.Name || 'N/A',
  //           CreatedBy: createdByEmployees[index]?.Name || 'N/A',
  //           Departments: costCentreDepartments[index]? costCentreDepartments[index] : 'N/A',
  //         };
  //       })
  //     );    
      
  
  //    const searchKeyword = typeof keyword === "string" ? keyword.trim() : '';

  //   let filteredRequests = searchKeyword.length > 0  
  //     ? keywordFilter(formattedRecords, searchKeyword) 
  //     : formattedRecords;   
             
  //     let sortedData = (sortColumn && sortOrder) ? columnSorting(filteredRequests,sortColumn,sortOrder):filteredRequests;

  //     // Calculate total items based on filtered data
  //     const totalItems = sortedData.length;
  //     // Apply pagination to the filtered data
  //     const paginatedRequests = sortedData.slice(offset, offset + perPage);
  
  //     // Send the response
  //     res.status(StatusCodes.OK).json(
  //       getResponse(
  //         SUCCESS_MESSAGES.EMPLOYEEROLE.RETRIEVED,
  //         paginatedRequests,
  //         StatusCodes.OK,
  //         pageNumber,
  //         perPage,
  //         totalItems,
  //         keyword,
  //         sortColumn,
  //         sortOrder
  //       )
  //     );
  //   } catch (error) {
  //     next(error);
  //   }
  // }
  
  public async getEmployeeRoleById(req: Request, res: Response, next: NextFunction): Promise<void> {
    try {
      const { id } = req.params;
      const numericId = Number(id);
      if(isNaN(numericId)){

        res.status(StatusCodes.INVALID_PARAMS).json(
          errorResponse(
            ERROR_MESSAGES.EMPLOYEEROLE.INVALID_ID,
            ERROR_MESSAGES.INVALID,
            StatusCodes.INVALID_PARAMS
          ));
          return;
      }
      // const data = await EmployeeRole.query().modify('active').findById(numericId).withGraphFetched('[Role.RolePermission]');
      const data = await EmployeeRole.query().modify('active').findById(numericId).withGraphFetched('[Role(notDeleted).[RolePermission(notDeleted)]]');
      if (!data) {
        res.status(StatusCodes.NOT_FOUND).json(
          errorResponse(
            ERROR_MESSAGES.EMPLOYEEROLE.NOT_FOUND,
            ERROR_MESSAGES.NOT_FOUND,
            StatusCodes.NOT_FOUND
          ));
          return;
      } else {

        
            console.log('data.CostCentreCodes',data.CostCentreCodes);
            const costCentreCodes = (data.CostCentreCodes)?data.CostCentreCodes.trim():'All'; // Normalize case
        
            if (costCentreCodes === 'All') {
              data.CostCentreCodes = 'All';
              data.Departments = 'All'; // Directly return 'All' if the value is 'all'
            }else{
        
            const codesArray = costCentreCodes.split(',').map(code => code.trim()); // Split and trim
        
            // Fetch department names for each cost centre
            const departments = await Promise.all(
              codesArray.map(async (code) => {
                const department = await getDepartmentByCostCentreCode(code);
                return department ? department.Description : null; // Extract department name
              })
            );

            data.CostCentreCodes = costCentreCodes;
            data.Departments = departments.filter(Boolean).join(', '); // Remove nulls & join
          }
    

        res.status(StatusCodes.OK).json(
          successResponse(
            SUCCESS_MESSAGES.EMPLOYEEROLE.RETRIEVED,
            data,
            StatusCodes.OK
          ));
      }
    } catch (error) {
      next(error);
    }
  }

  static async checkEmployeeRoleIfExists(data: EmployeeRoleIData, excludeId: number = 0): Promise<boolean> {
    const query = EmployeeRole.query()
      .where('EmployeeId', data.EmployeeId)
      .where('RoleId', data.RoleId) // Include RoleId to match roles uniquely
      .modify('active'); // Assuming "active" is a query modifier for active roles


    // Exclude a specific role ID if provided
    if (excludeId != 0) {
      query.whereNot('EmployeeRoleId', excludeId);
    }

    // Check for an existing record
    const existingEmployeeRole = await query.first();
    return !!existingEmployeeRole;
  }

  public async createEmployeeRole(req: Request, res: Response, next: NextFunction): Promise<void> {
    try {
      // Validate the request body
      await employeeRoleSchema.validate(req.body, { abortEarly: false });
  
      const { EmployeeIds, RoleId, DepartmentName, CostCentreCodes } = req.body;
  
      console.log('EmployeeIds',EmployeeIds)
      let createdRoles:any = [];
      if(EmployeeIds.length > 0){
     // Query DB once for all existing (duplicate) employee roles
        const existingRoles = await EmployeeRole.query()
          .select("EmployeeId")
          .where('Status','Active')
          .where("RoleId", RoleId)
          .whereIn("EmployeeId", EmployeeIds);

        // Convert DB rows → simple array of IDs
        const existingIds = existingRoles.map(r => r.EmployeeId);

        // Build duplicate entries list
        const duplicateEntries = existingIds.map(id => ({
          EmployeeId: id,
          RoleId
        }));

        // If duplicates found, return response
        if (duplicateEntries.length > 0) {
          res
            .status(StatusCodes.DUPLICATE)
            .json(
              errorResponse(
                ERROR_MESSAGES.EMPLOYEEROLE.DUPLICATE,
                duplicateEntries,
                StatusCodes.DUPLICATE
              )
            );
            return;
        }
  
      const employeeRoleData = EmployeeIds.map((employeeId:number) => ({
            EmployeeId: employeeId,
            RoleId,
            DepartmentName,
            CostCentreCodes
          }));

          createdRoles = await EmployeeRole
            .query()
            .context({ user: res })
            .insert(employeeRoleData);

        }

        // Handle RolePermission Updates
        const permissionIds = req.body?.PermissionIds || [];
        const now = moment().tz('Asia/Kuala_Lumpur').format('YYYY-MM-DD HH:mm:ss');

        const existingPermissions = await RolePermission.query()
          .modify('notDeleted')
          .where('RoleId', Number(RoleId))
          .select('PermissionId');

        const existingPermissionIds = new Set(existingPermissions.map(p => p.PermissionId));

        const newPermissions = permissionIds.filter((id:number) => !existingPermissionIds.has(id));
        const deletePermissions = existingPermissions
          .map(p => p.PermissionId)
          .filter(id => !permissionIds.includes(id));

        // ✅ Delete missing permissions
        if (deletePermissions.length > 0) {
          await RolePermission.query()
            .where('RoleId', Number(RoleId))
            .whereIn('PermissionId', deletePermissions)
            .delete();
        }

        // ✅ Insert new permissions
        if (newPermissions.length > 0) {
          const rolePermissions = newPermissions.map((permissionId:number) => ({
            RoleId: Number(RoleId),
            PermissionId: permissionId,
            CreatedDate: now,
            ModifiedDate: now,
          }));
          await RolePermission.query().context({ user: res }).insert(rolePermissions);
        }
  
      // Respond with the created roles
      res.status(StatusCodes.CREATED).json(
        successResponse(
          SUCCESS_MESSAGES.EMPLOYEEROLE.CREATED,
          createdRoles,
          StatusCodes.CREATED
        )
      );
    } catch (error) {
      next(error);
    }
  }
  
  
  

  public async updateEmployeeRole(req: Request, res: Response, next: NextFunction): Promise<void> {
    try {
      // const EmployeeId = Number(getLoginEmployeeId(res));
      await employeeRoleUpdateSchema.validate(req.body, { abortEarly: false });

      const { id } = req.params;
      const numericId = Number(id);
      if (!id) {
        res.status(StatusCodes.BAD_REQUEST).json(
          errorResponse(
            ERROR_MESSAGES.EMPLOYEEROLE.REQUIRED_ID,
            ERROR_MESSAGES.REQUIRED,
            StatusCodes.BAD_REQUEST
          ));
          return;
      }

      if(isNaN(numericId)){//if(!v.isInteger(id)){

        res.status(StatusCodes.INVALID_PARAMS).json(
          errorResponse(
            ERROR_MESSAGES.EMPLOYEEROLE.INVALID_ID,
            ERROR_MESSAGES.INVALID,
            StatusCodes.INVALID_PARAMS
          ));
          return;
      }

      const { EmployeeId, RoleId, DepartmentName, CostCentreCodes, IsHR, IsApprover,PermissionIds } = req.body;

      const EmployeeRoleData: EmployeeRoleData = {
        EmployeeId: EmployeeId,
        RoleId: RoleId,
        DepartmentName: DepartmentName,
        CostCentreCodes: CostCentreCodes,
        ModifiedBy: Number(getLoginEmployeeId(res)),
        IsHR: (IsHR == 1)? 1 : 0,
        IsApprover: (IsApprover == 1) ? 1 : 0,
      };

          const existingRoles = await EmployeeRole.query()
          .select("EmployeeId")
          .where('Status','Active')
          .whereNot('EmployeeRoleId',numericId)
          .where("RoleId", Number(RoleId))
          .where("EmployeeId", Number(EmployeeId));

        // Convert DB rows → simple array of IDs
        const existingIds = existingRoles.map(r => r.EmployeeId);

        // Build duplicate entries list
        const duplicateEntries = existingIds.map(id => ({
          EmployeeId: id,
          RoleId
        }));

        // If duplicates found, return response
        if (duplicateEntries.length > 0) {
          res
            .status(StatusCodes.DUPLICATE)
            .json(
              errorResponse(
                ERROR_MESSAGES.EMPLOYEEROLE.DUPLICATE,
                duplicateEntries,
                StatusCodes.DUPLICATE
              )
            );
            return;
        }

     

        const updatedEmployeeRole = await EmployeeRole.query().modify('active').context({ user: res,patch: true }).patchAndFetchById(numericId, EmployeeRoleData);
      
       

        if (!updatedEmployeeRole) {  
          res.status(StatusCodes.NOT_FOUND).json(
            errorResponse(
              ERROR_MESSAGES.EMPLOYEEROLE.NOT_FOUND,
              ERROR_MESSAGES.NOT_FOUND,
              StatusCodes.NOT_FOUND
            )); 
            return; 
        } else {

          // Handle RolePermission Updates
        const permissionIds = PermissionIds || [];
        const now = moment().tz('Asia/Kuala_Lumpur').format('YYYY-MM-DD HH:mm:ss');

        const existingPermissions = await RolePermission.query()
          .modify('notDeleted')
          .where('RoleId', Number(RoleId))
          .select('PermissionId');

        const existingPermissionIds = new Set(existingPermissions.map(p => p.PermissionId));

        const newPermissions = permissionIds.filter((id:number) => !existingPermissionIds.has(id));
        const deletePermissions = existingPermissions
          .map(p => p.PermissionId)
          .filter(id => !permissionIds.includes(id));

        // ✅ Delete missing permissions
        if (deletePermissions.length > 0) {
          await RolePermission.query()
            .where('RoleId', Number(RoleId))
            .whereIn('PermissionId', deletePermissions)
            .delete();
        }

        // ✅ Insert new permissions
        if (newPermissions.length > 0) {
          const rolePermissions = newPermissions.map((permissionId:number) => ({
            RoleId: Number(RoleId),
            PermissionId: permissionId,
            CreatedDate: now,
            ModifiedDate: now,
          }));
          await RolePermission.query().context({ user: res }).insert(rolePermissions);
        }

          res.status(StatusCodes.OK).json(
            successResponse(
              SUCCESS_MESSAGES.EMPLOYEEROLE.UPDATED,
              updatedEmployeeRole,
              StatusCodes.OK
            ));
        }

      

      
    } catch (error) {
      next(error);
    }
  }

    public async updateEmployeeRoleStatus(req: Request, res: Response, next: NextFunction): Promise<void> {
      try {
        const { id } = req.params;
        const { Status } = req.body;
        const numericId = Number(id);
    
        if (!id) {
          res.status(StatusCodes.BAD_REQUEST).json(
            errorResponse(
              ERROR_MESSAGES.EMPLOYEEROLE.REQUIRED_ID,
              ERROR_MESSAGES.REQUIRED,
              StatusCodes.BAD_REQUEST
            )
          );
          return;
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
    
        if (isNaN(numericId)) {
          res.status(StatusCodes.INVALID_PARAMS).json(
            errorResponse(
              ERROR_MESSAGES.EMPLOYEEROLE.INVALID_ID,
              ERROR_MESSAGES.INVALID,
              StatusCodes.INVALID_PARAMS
            )
          );
          return;
        }
    
        const updatedPP = await EmployeeRole.query()
                                  .patchAndFetchById(numericId,{Status:Status, ModifiedBy: Number(getLoginEmployeeId(res))})
                                  .context({user:res});
        
        if (!updatedPP) {
          res.status(StatusCodes.NOT_FOUND).json(
            errorResponse(
              ERROR_MESSAGES.EMPLOYEEROLE.NOT_FOUND,
              ERROR_MESSAGES.NOT_FOUND,
              StatusCodes.NOT_FOUND
            )
          );
          return;
        } else {
         
        
          
          res.status(StatusCodes.OK).json(
            successResponse(
              SUCCESS_MESSAGES.EMPLOYEEROLE.UPDATED,
              updatedPP,
              StatusCodes.OK
            )
          );
        }
      } catch (error) {
        next(error);
      }
    }

  public async deleteEmployeeRole(req: Request, res: Response, next: NextFunction): Promise<void> {
    try {
      const { id } = req.params;
      const numericId = Number(id);

      if (!id) {
        res.status(StatusCodes.BAD_REQUEST).json(
          errorResponse(
            ERROR_MESSAGES.EMPLOYEEROLE.REQUIRED_ID,
            ERROR_MESSAGES.REQUIRED,
            StatusCodes.BAD_REQUEST
          ));
          return;
      }

      if(isNaN(numericId)){  //if(!v.isInteger(id)){
        res.status(StatusCodes.INVALID_PARAMS).json(
          errorResponse(
            ERROR_MESSAGES.EMPLOYEEROLE.INVALID_ID,
            ERROR_MESSAGES.INVALID,
            StatusCodes.INVALID_PARAMS
          ));
          return;
      }
      const EmployeeRoleData = await EmployeeRole.query().findById(numericId);
      if (!EmployeeRoleData) {

        res.status(StatusCodes.NOT_FOUND).json(
          errorResponse(
            ERROR_MESSAGES.EMPLOYEEROLE.NOT_FOUND,
            ERROR_MESSAGES.NOT_FOUND,
            StatusCodes.NOT_FOUND
          ));
          return;
      } else {

        const { RoleId: roleId, EmployeeId: removeEmployeeId } = EmployeeRoleData;

        const role = await Role.query().findById(roleId);
        
        if (role?.EmployeeIds) {
          const newEmployeeIds = role.EmployeeIds
            .split(',')
            .map(id => id.trim())
            .filter(id => id !== String(removeEmployeeId))
            .join(',');
        
          await Role.query().updateAndFetchById(roleId, {
            EmployeeIds: newEmployeeIds
          });
        }

        
        const EmployeeRoleDeleted = await EmployeeRole.softDelete(numericId,req);

        if (EmployeeRoleDeleted) {
          res.status(StatusCodes.OK).json(
            successResponse(
              SUCCESS_MESSAGES.EMPLOYEEROLE.DELETED,
              [],
              StatusCodes.OK
            ));
        }
        
      }
    } catch (error) {
      next(error);
    }
  }

  
}

export default new EmployeeRoleController();