import { getLoginEmployeeId } from '../utils/helper';
import { BaseModel1 } from '../db';
import moment from 'moment-timezone';

export default class DeductionSAPTemplate extends BaseModel1 {
  static get tableName(): string {
    return 'DeductionSAPTemplate';
  }

  static get idColumn(): string {
    return 'DeductionTemplateId';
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

  // Define properties
  DeductionTemplateId!: number;
  TemplateName!: string;
  FileInfoId!:number;
  TemplateStatus!:string;
  IsFinalData!:number;
  Status!: number;
  CreatedBy!: number;
  ModifiedBy!: number;
  CreatedDate!: string;
  ModifiedDate!: string;
  DeductedPayrollPeriodId!: number;

  static get jsonSchema() {
    return {
      type: 'object',
      properties: {
        DeductionTemplateId:{type:'integer'},
        TemplateName: { type: 'string' },
        FileInfoId: { type: 'integer' },
        TemplateStatus: { type: 'string' },
        IsFinalData:{type:'integer'},
        Status: { type: 'integer' },
        CreatedBy: { type: 'integer' },
        ModifiedBy: { type: 'integer' },
        CreatedDate: { type: 'string', format: 'date-time' },
        ModifiedDate: { type: 'string', format: 'date-time' },
        DeductedPayrollPeriodId: { type: 'integer' }
      }
    }
  }

  $beforeInsert(context: any): void {
    const now = moment().tz('Asia/Kuala_Lumpur').format('YYYY-MM-DD HH:mm:ss');
    this.CreatedDate = now;
    this.ModifiedDate = now;
    this.Status = 1; // Changed from 'Active' to 1
    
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

  static async softDelete(id: number, res: any) {
    return await this.query()
      .context({ user: res })
      .patch({
        Status: 0, // Changed from 'Deleted' to 0
        ModifiedDate: moment().tz('Asia/Kuala_Lumpur').format('YYYY-MM-DD HH:mm:ss')
      })
      .where('DeductionTemplateId', id);
  }


}