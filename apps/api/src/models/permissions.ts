import { getLoginEmployeeId } from '../utils/helper';
import { BaseModel1 } from '../db';

import moment from 'moment-timezone';
import { RelationMappings } from 'objection';
import Module from './modules';

export default class Permission extends BaseModel1 {
  static get tableName(): string {
    return 'Permission';
  }

  static get idColumn(): string {
    return 'PermissionId';
  }

  static get modifiers() {
    return {
      notDeleted(query:any) {
        query.whereNot('Status','Deleted');
      },
      active(query:any) {
        query.where('Status','Active');
      }
    };
  }


  PermissionId!: number;
  Name!: string;
  Description!: string;
  ModuleId!: number;
  Status!: string;
  CreatedBy!: number;
  ModifiedBy!: number;
  CreatedDate!: string;
  ModifiedDate!: string;

     static get jsonSchema() {
    return {
      type: 'object',
      // required: ['Name'],
      properties: {
        PermissionId: { type: 'integer' },
        Name: { type: 'string', minLength: 1, maxLength: 255 },
        Description: { type: 'string' },
        ModuleId: { type: 'integer' },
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

  $beforeUpdate(context:any): void {
    this.ModifiedDate = moment().tz('Asia/Kuala_Lumpur').format('YYYY-MM-DD HH:mm:ss');
    if (context && context.user) {
      const loginEmployeeId = getLoginEmployeeId(context.user);
      this.ModifiedBy = Number(loginEmployeeId);      
    }
  }


    // Soft delete method
    static async softDelete(id:number,res:any) {
        return await this.query().context({user: res}).update({ Status: 'Deleted', ModifiedBy: Number(getLoginEmployeeId(res)), ModifiedDate: moment().tz('Asia/Kuala_Lumpur').format('YYYY-MM-DD HH:mm:ss') }).where(this.idColumn, id); 
    }


    static relationMappings: RelationMappings = {
        Module: {
          relation: BaseModel1.BelongsToOneRelation,
          modelClass: Module,
          join: {
            from: 'Permission.ModuleId',
            to: 'Module.ModuleId'
          }
        },
      };
}
