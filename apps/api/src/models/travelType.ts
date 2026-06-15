import { getLoginEmployeeId } from '../utils/helper';
import { BaseModel6 } from '../db';
import moment from 'moment-timezone';


export default class TravelType extends BaseModel6 {
  static get tableName(): string {
    return 'TravelType';
  }

  static get idColumn(): string {
    return 'TravelTypeId';
  }

  static get modifiers() {
    return {
      active(query: any) {
        query.where('Status', 1);
      },
      notDeleted(query: any) {
        query.whereNot('Status', 0);
      }
    };
  }


  TravelTypeId!: number;
  Type!: string;
  Status!: number;
  CreatedBy!: number;
  ModifiedBy!: number;
  CreatedOn!: string;
  ModifiedOn!: string;
  IsAttachment!: number;

     static get jsonSchema() {
    return {
      type: 'object',
      properties: {
        TravelTypeId: { type: 'integer' },
        Type: { type: 'string' },
        Status: { type: 'integer' },
        CreatedBy: { type: 'integer' },
        ModifiedBy: { type: 'integer' },
        CreatedOn: { type: 'string', format: 'date-time' },
        ModifiedOn: { type: 'string', format: 'date-time' },
        isAttachment: { type: 'integer' },

      }
    };
  }

  $beforeInsert(context:any): void {
    const now = moment().tz('Asia/Kuala_Lumpur').format('YYYY-MM-DD HH:mm:ss');
    this.CreatedOn = now;
    this.ModifiedOn = now;
    this.Status = 1;
    if (context && context.user) {
      const loginEmployeeId = getLoginEmployeeId(context.user);
      this.CreatedBy = Number(loginEmployeeId); 
      this.ModifiedBy = Number(loginEmployeeId);      
    }
  }

   $beforeUpdate(opt: any, queryContext: any): void {
    this.ModifiedOn = moment().tz('Asia/Kuala_Lumpur').format('YYYY-MM-DD HH:mm:ss');
    if (queryContext && queryContext.user) {
      const loginEmployeeId = getLoginEmployeeId(queryContext.user);
      this.ModifiedBy = Number(loginEmployeeId);
    }
  }

    // Soft delete method
    static async softDelete(id:number,res:any) {
        return await this.query().context({ user: res,patch: true }).patch({ Status: 0, ModifiedOn: new Date().toISOString() }).where('TravelTypeId', id);
    }

}
