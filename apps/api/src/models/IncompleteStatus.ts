import { getLoginEmployeeId } from '../utils/helper';
import { BaseModel1 } from '../db';
import moment from 'moment-timezone';


export default class IncompleteStatus extends BaseModel1 {
  static get tableName(): string {
    return 'SettingIncompleteStatus';
  }

  static get idColumn(): string {
    return 'IncompleteStatusId';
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

  IncompleteStatusId!: number;
  IncompleteStatus?: string;
  Reason?: string;
  Justification?: string;
  IsAttachment?: number;
  IsSalaryDeduction?: number;
  Status?: number;
  CreatedBy?: number;
  ModifiedBy?: number;
  CreatedDate?: string;
  ModifiedDate?: string;

  static get jsonSchema() {
    return {
      type: 'object',
      properties: {
        IncompleteStatusId: { type: 'integer' },
        IncompleteStatus: { type: 'string' },
        Reason: { type: ['string', 'null'] },
        Justification: { type: ['string', 'null'] },
        IsAttachment: { type: ['integer', 'null'] },
        IsSalaryDeduction: { type: ['integer', 'null'] },
        Status: { type: 'integer' },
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
    this.Status = 1;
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
        return await this.query().context({ user: res,patch: true }).patch({ Status: 0, ModifiedDate: new Date().toISOString() }).where('IncompleteStatusId', id);
    }

}
