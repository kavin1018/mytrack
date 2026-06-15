import { Request, Response, NextFunction  } from 'express';
import Permission from '../../models/permissions';
import { successResponse, errorResponse, getResponse } from '@utils/responseHandler';
import { SUCCESS_MESSAGES,ERROR_MESSAGES } from '@utils/messages';
import { StatusCodes } from "@utils/statusCodes";
import { pageSortHelper } from "@utils/helper";
import { getEmployeeById } from '@utils/getEmployeebyId';
import { searchAcrossAllKeys } from '../../utils/searchUtils';
import moment from 'moment';
import { fetchAndFormatRecords  } from "../../utils/formatRecords";

interface TransformedPermission {
  ModuleId: number;
  ModuleName: string;
  page: Array<{
    id: number;
    Name: string;
  }>;
}


class PermissionController {

  public async getAllPermission(req: Request, res: Response, next: NextFunction): Promise<void> {
    try {
      // Fetch permission records with Module data
      const permissionRecords = await Permission.query()
        .modify('notDeleted')
        .groupBy('ModuleId')
        .select('ModuleId')
        .select(
          Permission.raw('STRING_AGG(Name, \',\') as Names'),
          Permission.raw('STRING_AGG(CAST(PermissionId as VARCHAR), \',\') as PermissionIds')
        )
        .orderBy('ModuleId')
        .withGraphFetched('[Module]');
  
      // Transform the data into desired format
      const transformedData = permissionRecords.map((record: any): TransformedPermission => {
        const names = record.Names.split(',');
        const permissionIds = record.PermissionIds.split(',').map(Number);
        
        return {
          ModuleId: record.ModuleId,
          ModuleName: record.Module.Name,
          page: names.map((name: string, index: number) => ({
            id: permissionIds[index],
            Name: name.trim()
          }))
        };
      });
  
      res.status(StatusCodes.OK).json(
        successResponse(
          SUCCESS_MESSAGES.PERMISSION.RETRIEVED,
          transformedData,
          StatusCodes.OK
        )
      );
    } catch (error) {
      next(error);
    }
  }
  
  // Alternative approach using raw SQL for better performance
  public async getAllPermissionOptimized(req: Request, res: Response, next: NextFunction): Promise<void> {
    try {
      const permissionRecords = await Permission.knex().raw(`
        SELECT 
          p.ModuleId,
          m.Name as ModuleName,
          json_agg(
            json_build_object(
              'id', p.PermissionId,
              'Name', p.Name
            )
          ) as page
        FROM permissions p
        JOIN Module m ON m.ModuleId = p.ModuleId
        GROUP BY p.ModuleId, m.Name
        ORDER BY p.ModuleId
      `);
  
      res.status(StatusCodes.OK).json(
        successResponse(
          SUCCESS_MESSAGES.PERMISSION.RETRIEVED,
          permissionRecords.rows,
          StatusCodes.OK
        )
      );
    } catch (error) {
      next(error);
    }
  }
  
  
}

export default new PermissionController();