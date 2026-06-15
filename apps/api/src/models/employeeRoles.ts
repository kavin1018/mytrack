import { getLoginEmployeeId } from '../utils/helper';
import { BaseModel1 } from '../db';
import moment from 'moment-timezone';
import { RelationMappings } from 'objection';
import RolePermission from './rolePermissions';
import Employee from './employees';

export default class EmployeeRole extends BaseModel1 {
  static get tableName(): string {
    return 'EmployeeRole';
  }

  static get idColumn(): string {
    return 'EmployeeRoleId';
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


  EmployeeRoleId!: number;
  EmployeeId!: number;
  RoleId!: number;
  IsHR!: number;
  IsApprover!: number;
  Departments!: string;
  DepartmentName!: string;
  CostCentreCodes!: string;
  Name!: string;
  Status!: string;
  CreatedBy!: number;
  ModifiedBy!: number;
  CreatedDate!: string;
  ModifiedDate!: string;

  Role!: any;
  employee?: Employee;
  createdByEmployee?: Employee;
  modifiedByEmployee?: Employee;
  
     static get jsonSchema() {
    return {
      type: 'object',
      properties: {
        EmployeeRoleId: { type: 'integer' },
        EmployeeId: { type: 'integer' },
        RoleId: { type: 'integer' },
        IsHR: { type: 'integer'},
        IsApprover: { type: 'integer'},
        DepartmentName: { type: 'string' },
        CostCentreCodes: { type: 'string'},
        Status: { type: 'string' },
        CreatedBy: { type: 'integer' },
        ModifiedBy: { type: 'integer' },
        CreatedDate: { type: 'string', format: 'date-time' },
        ModifiedDate: { type: 'string', format: 'date-time' },
      }
    };
  }

    $beforeInsert(context:any): void {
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
    static async softDelete(id:number,res:any) {
        return await this.query().context({ user: res,patch: true }).patch({ Status: 'Deleted', ModifiedBy: Number(getLoginEmployeeId(res)), ModifiedDate: new Date().toISOString() }).where('EmployeeRoleId', id);
    }

    static async softDeleteRole(id:number,res:any) {
      return await this.query().context({ user: res,patch: true }).patch({ Status: 'Deleted', ModifiedBy: Number(getLoginEmployeeId(res)), ModifiedDate: new Date().toISOString() }).where('RoleId', id);
  }

    static relationMappings: RelationMappings = {
      Role: {
        relation: BaseModel1.BelongsToOneRelation,
        modelClass: () => require('./roles').default,
        join: {
          from: 'EmployeeRole.RoleId',
          to: 'Role.RoleId'
        }
      },
      employee: {
        relation: BaseModel1.BelongsToOneRelation,
        modelClass: Employee,
        join: {
          from: 'EmployeeRole.EmployeeId',
          to: 'Employee.EmployeeId',
        },
      },
      createdByEmployee: {
        relation: BaseModel1.BelongsToOneRelation,
        modelClass: Employee,
        join: {
          from: 'EmployeeRole.CreatedBy',
          to: 'Employee.EmployeeId'
        }
      },
      modifiedByEmployee: {
        relation: BaseModel1.BelongsToOneRelation,
        modelClass: Employee,
        join: {
          from: 'EmployeeRole.ModifiedBy',
          to: 'Employee.EmployeeId'
        }
      }
      // RolePermission: {
      //   relation: BaseModel1.HasManyRelation,
      //   modelClass: RolePermission,
      //   join: {
      //     from: 'EmployeeRole.RoleId',
      //     to: 'RolePermission.RoleId'
      //   }
      // },
    };

}
