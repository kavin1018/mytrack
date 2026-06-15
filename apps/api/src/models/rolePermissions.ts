import { getLoginEmployeeId } from '../utils/helper';
import { BaseModel1 } from '../db';
import moment from 'moment-timezone';
import { RelationMappings } from 'objection';
import Permission from './permissions';

export default class RolePermission extends BaseModel1 {
  static get tableName(): string {
    return 'RolePermission';
  }

  static get idColumn(): string {
    return 'RolePermissionId';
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


  RolePermissionId!: number;
  RoleId!: number;
  PermissionId!: number;
  Status!: string;
  CreatedBy!: number;
  ModifiedBy!: number;
  CreatedDate!: string;
  ModifiedDate!: string;

     static get jsonSchema() {
    return {
      type: 'object',
      properties: {
        RolePermissionId: { type: 'integer' },
        RoleId: { type: 'integer' },
        PermissionId: { type: 'integer' },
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
        return await this.query().context({ user: res,patch: true }).patch({ Status: 'Deleted', ModifiedBy: Number(getLoginEmployeeId(res)), ModifiedDate: new Date().toISOString() }).where('RolePermissionId', id);
    }
    static async softDeleteRole(id:number,res:any) {
      return await this.query().context({ user: res,patch: true }).patch({ Status: 'Deleted', ModifiedBy: Number(getLoginEmployeeId(res)), ModifiedDate: new Date().toISOString() }).where('RoleId', id);
    }
    static relationMappings: RelationMappings = {
      Permission: {
        relation: BaseModel1.HasOneRelation,
        modelClass: Permission,
        join: {
          from: 'RolePermission.PermissionId',
          to: 'Permission.PermissionId'
        }
      },
    };

}
