import { getLoginEmployeeId } from '../utils/helper';
import { BaseModel1 } from '../db';
import moment from 'moment-timezone';
export default class EmailTemplate extends BaseModel1 {
  static get tableName(): string {
    return 'EmailTemplate';  
  }

  static get idColumn(): string {
    return 'EmailTemplateId';
  }

  static get modifiers() {
    return {
      notDeleted(query:any) {
        query.whereNot('Status','Deleted');
      }
    };
  }

  EmailTemplateId!: number;
  TemplateName!: string;
  Subject!: string;
  BodyTemplate!: string;
  Status!: string;
  CreatedBy!: number;
  ModifiedBy!: number;
  CreatedDate!: string;
  ModifiedDate!: string;
  ByMail!: number;
  ByInApp!: number;

     static get jsonSchema() {
    return {
      type: 'object',
      required: ['TemplateName', 'Subject','BodyTemplate'],
      properties: {
        EmailTemplateId: { type: 'integer' },
        TemplateName: { type: 'string' },
        Subject: { type: 'string' },
        BodyTemplate: { type: 'string' },
        Status: { type: 'string' },
        CreatedBy: { type: 'integer' },
        ModifiedBy: { type: 'integer' },
        ByMail: { type: 'integer' },
        ByInApp: { type: 'integer' },
        CreatedDate: { type: 'string', format: 'date-time' },
        ModifiedDate: { type: 'string', format: 'date-time' },
      }
    };
  }

 $beforeInsert(context:any): void {
    const now: string = moment().tz('Asia/Kuala_Lumpur').format('YYYY-MM-DD HH:mm:ss');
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
    const now: string = moment().tz('Asia/Kuala_Lumpur').format('YYYY-MM-DD HH:mm:ss');
    this.ModifiedDate = now;
    if (context && context.user) {
      const loginEmployeeId = getLoginEmployeeId(context.user);
      this.ModifiedBy = Number(loginEmployeeId);      
    }
  }

  
  // Soft delete method
 static async softDelete(id: number, res: any) {
    return await this.query()
      .context({ user: res })
      .patch({
        Status: 'Deleted', // Changed from 'Deleted' to 0
        ModifiedDate: moment().tz('Asia/Kuala_Lumpur').format('YYYY-MM-DD HH:mm:ss')
      })
      .where('FileInfoId', id);
  }


}