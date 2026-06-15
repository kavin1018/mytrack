import { getLoginEmployeeId } from '../utils/helper';
import { BaseModel1 } from '../db';
import moment from 'moment-timezone';

export default class SettingPayRoll extends BaseModel1 {
  static get tableName(): string {
    return 'SettingPayRoll';
  }

  static get idColumn(): string {
    return 'PayRollUpdateId';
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

  PayRollUpdateId!: number;
  DateFrom?: string;
  DateTo?: string;
  Name?: string;
  ClosingDate?: string;
  PayrollStatus?: string;
  Status?: number;
  CreatedBy?: number;
  ModifiedBy?: number;
  CreatedDate?: string;
  ModifiedDate?: string;

  static get jsonSchema() {
    return {
      type: 'object',
      properties: {
        PayRollUpdateId: { type: 'integer' },
        DateFrom: { type: 'string' },
        DateTo: { type: 'string' },
        Name: { type: 'string' },
        ClosingDate: { type: 'string' },
        PayrollStatus: { type: 'string' },
        Status: { type: 'integer' },
        CreatedBy: { type: 'integer' },
        ModifiedBy: { type: 'integer' },
        CreatedDate: { type: 'string', format: 'date-time' },
        ModifiedDate: { type: 'string', format: 'date-time' },
      }
    };
  }

  $beforeInsert(context: any): void {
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

  $beforeUpdate(context: any): void {
    const now = moment().tz('Asia/Kuala_Lumpur').format('YYYY-MM-DD HH:mm:ss');
    this.ModifiedDate = now;
    if (context && context.user) {
      const loginEmployeeId = getLoginEmployeeId(context.user);
      this.ModifiedBy = Number(loginEmployeeId);
    }
  }

  // Soft delete method
  static async softDelete(id: number, res: any) {
    return await this.query()
      .context({ user: res, patch: true })
      .patch({
        Status: 0,
        ModifiedDate: moment().tz('Asia/Kuala_Lumpur').format('YYYY-MM-DD HH:mm:ss')
      })
      .where('PayRollUpdateId', id);
  }
}
