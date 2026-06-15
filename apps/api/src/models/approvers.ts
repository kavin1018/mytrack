import { BaseModel7 } from '../db';
import { RelationMappings } from 'objection';
import { getLoginEmployeeId } from '../utils/helper';
import moment from 'moment-timezone';

export default class Approver extends BaseModel7 {

  static get tableName(): string {
    return 'Approver';
  }

  static get idColumn(): string {
    return 'ApproverId';
  }

  static get modifiers() {
    return {
      notDeleted(query: any) {
        query.whereNot('Status', 'Deleted');
      }
    };
  }

  ApproveId!: number;
  EmployeeId!: number;
  ApproverEmployeeIds!: string;
  Verifier1EmployeeId!: number;
  Verifier2EmployeeId!: number;
  Verifier3EmployeeId!: number;
  ApproverEmployeeId!: number;
  Status!: string;
  CreatedBy!: number;
  ModifiedBy!: number;
  CreatedDate!: string;
  ModifiedDate!: string;

  static get jsonSchema() {
    return {
      type: 'object',
      // required: ['EmployeeId'],
      properties: {
        EmployeeId: { type: 'integer' },
        ApproverEmployeeIds: { type: 'string' },
        Verifier1EmployeeId: { type: 'integer' },
        Verifier2EmployeeId: { type: 'integer' },
        Verifier3EmployeeId: { type: 'integer' },
        ApproverEmployeeId: { type: 'integer' },
        Status: { type: 'string' },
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
    this.Status = 'Active';
    if (context && context.user) {
      const loginEmployeeId = getLoginEmployeeId(context.user);
      this.CreatedBy = Number(loginEmployeeId);
      this.ModifiedBy = Number(loginEmployeeId);
    }
  }

  $beforeUpdate(context: any): void {
    this.ModifiedDate = moment().tz('Asia/Kuala_Lumpur').format('YYYY-MM-DD HH:mm:ss');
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