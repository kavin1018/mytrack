// Role.ts
import { getLoginEmployeeId } from '../utils/helper';
import { BaseModel1 } from '../db';
import moment from 'moment-timezone';
import { RelationMappings } from 'objection';
import RolePermission from './rolePermissions';
import EmployeeRole from './employeeRoles';
import Employee from './employees';


export default class Role extends BaseModel1 {
  static get tableName(): string {
    return 'Role';
  }

  static get idColumn(): string {
    return 'RoleId';
  }

  static get modifiers() {
    return {
      active(query: any) {
        query.where('Status', 'Active');
      },
      notDeleted(query: any) {
        query.whereNot('Status', 'Deleted');
      }
    };
  }

  // Properties
  RoleId!: number;
  Name!: string;
  DepartmentName!: string;
  CostCentreCodes!: string;
  Description!: string;
  EmployeeId!: number;
  EmployeeIds!: string;
  IsHR!: number;
  IsApprover!: number;
  Status!: string;
  CreatedBy!: number;
  ModifiedBy!: number;
  CreatedDate!: string;
  ModifiedDate!: string;

   // Add these properties for TypeScript
  RolePermission?: RolePermission[];
  EmployeeRole?: EmployeeRole[];
  createdByEmployee?: Employee;
  modifiedByEmployee?: Employee;

  static get jsonSchema() {
    return {
      type: 'object',
      properties: {
        RoleId: { type: 'integer' },
        Name: { type: 'string' },
        DepartmentName: { type: 'string' },
        CostCentreCodes: { type: 'string'},
        Description: { type: 'string' },
        EmployeeId: { type: 'integer' },
        EmployeeIds: { type: 'string' },
        IsHR: { type: 'integer'},
        IsApprover: { type: 'integer'},
        Status: { type: 'string' },
        CreatedBy: { type: 'integer' },
        ModifiedBy: { type: 'integer' },
        CreatedDate: { type: 'string', format: 'date-time' },
        ModifiedDate: { type: 'string', format: 'date-time' },
      }
    };
  }

  async $beforeInsert(context: any): Promise<void> {
    // Generate RoleId manually if not provided (database doesn't have auto-increment)
    const now = moment().tz('Asia/Kuala_Lumpur').format('YYYY-MM-DD HH:mm:ss');
    this.CreatedDate = now;
    this.ModifiedDate = now;
    this.Status = 'Active';
    if (context && context.user) {
      const loginEmployeeId = getLoginEmployeeId(context.user);
      this.CreatedBy = Number(loginEmployeeId);
      this.ModifiedBy = Number(loginEmployeeId);
    }
  }

  $beforeUpdate(opt: any, queryContext: any): void {
    this.ModifiedDate = moment().tz('Asia/Kuala_Lumpur').format('YYYY-MM-DD HH:mm:ss');
    if (queryContext && queryContext.user) {
      const loginEmployeeId = getLoginEmployeeId(queryContext.user);
      this.ModifiedBy = Number(loginEmployeeId);
    }
  }

  // Soft delete method
  static async softDelete(id: number, res: any) {
    return await this.query()
      .context({ user: res, patch: true })
      .patch({ 
        Status: 'Deleted', 
        ModifiedBy: Number(getLoginEmployeeId(res)),
        ModifiedDate: moment().tz('Asia/Kuala_Lumpur').format('YYYY-MM-DD HH:mm:ss')
      })
      .where('RoleId', id);
  }

  static relationMappings(): RelationMappings {
    // Use a function to avoid circular dependencies
    return {
      RolePermission: {
        relation: BaseModel1.HasManyRelation,
        modelClass: RolePermission,
        join: {
          from: 'Role.RoleId',
          to: 'RolePermission.RoleId'
        }
      },
      EmployeeRole: {
        relation: BaseModel1.HasManyRelation,
        modelClass: EmployeeRole,
        join: {
          from: 'Role.RoleId',
          to: 'EmployeeRole.RoleId'
        }
      },
      employee: {
        relation: BaseModel1.BelongsToOneRelation,
        modelClass: Employee,
        join: {
          from: 'EmployeeRole.EmployeeId',
          to: 'Employee.EmployeeId'
        }
      },
       createdByEmployee: {
        relation: BaseModel1.BelongsToOneRelation,
        modelClass: Employee,
        join: {
          from: 'Role.CreatedBy',
          to: 'Employee.EmployeeId'
        }
      },
      modifiedByEmployee: {
        relation: BaseModel1.BelongsToOneRelation,
        modelClass: Employee,
        join: {
          from: 'Role.ModifiedBy',
          to: 'Employee.EmployeeId'
        }
      }
    };
  }
}
