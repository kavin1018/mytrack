import { getLoginEmployeeId } from '../utils/helper';
import { BaseModel1 } from '../db';
import moment from 'moment-timezone';

export default class ExcludeStaff extends BaseModel1 {
  static get tableName(): string {
    return 'ExcludeStaff';
  }

  static get idColumn(): string {
    return 'ExcludeStaffId';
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

  ExcludeStaffId!: number;
  EmployeeId!: number;
  Name?: string;
  Status!: number;
  CreatedBy!: number;
  ModifiedBy!: number;
  CreatedDate?: string;
  ModifiedDate?: string;

  static get jsonSchema() {
    return {
      type: 'object',
      properties: {
        ExcludeStaffId: { type: 'integer' },
        EmployeeId: { type: 'integer' },
        Name: { type: 'string' },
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

  static async softDelete(id: number, res: any) {
    return await this.query()
      .context({ user: res, patch: true })
      .patch({
        Status: 0,
        ModifiedDate: moment().tz('Asia/Kuala_Lumpur').format('YYYY-MM-DD HH:mm:ss')
      })
      .where('ExcludeStaffId', id);
  }
}
