import { getLoginEmployeeId } from '@root/utils/helper';
import { BaseModel1 } from '../db';
import moment from 'moment-timezone';

export default class EmailLogger extends BaseModel1 {
  static get tableName(): string {
    return 'EmailLogger';
  }

  static get idColumn(): string {
    return 'EmailLoggerId';
  }


  EmailLoggerId!: number;
  EmployeeId!: number;
  FromEmail!: string;
  ToEmail!: string;
  EmailType!: string;
  Subject!: string;
  Message!: string;
  EmailStatus!: string;
  SentAt!: string;
  IsRead!: number;
  ReadAt!: string;
  CreatedDate!: string;
  ModifiedDate!: string;

  static get jsonSchema() {
    return {
      type: 'object',
      required: ['ToEmail', 'EmailType','Subject'],
      properties: {
        EmailLoggerId: { type: 'integer' },
        EmployeeId: { type: 'integer' },
        FromEmail: { type: 'string' },
        ToEmail: { type: 'string' },
        EmailType: { type: 'string' },
        Subject: { type: 'string' },
        Message: { type: 'string' },
        EmailStatus: { type: 'string' },
        SentAt: { type: 'string' },       
        IsRead: { type: 'number' },       
        ReadAt: { type: 'string' },
        CreatedDate: { type: 'string', format: 'date-time' },
        ModifiedDate: { type: 'string', format: 'date-time' },       
      }
    };
  }
  $beforeUpdate(opt: any, queryContext: any): void {
    this.ModifiedDate = moment().tz('Asia/Kuala_Lumpur').format('YYYY-MM-DD HH:mm:ss');
  }

  $beforeInsert(context:any): void {
    const now = moment().tz('Asia/Kuala_Lumpur').format('YYYY-MM-DD HH:mm:ss');
    this.SentAt = now;
    this.CreatedDate = now;
    this.ModifiedDate = now;
  }
}