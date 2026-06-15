import { BaseModel7 } from '../db';
import { RelationMappings } from 'objection';

import { getLoginEmployeeId } from '../utils/helper';
import moment from 'moment-timezone';

export default class ChangeApproverRequest extends BaseModel7 {
  static get tableName(): string {
    return 'ChangeApproverRequest';
  }

  static get idColumn(): string {
    return 'ChangeApproverRequestId';
  }

  static get modifiers() {
    return {
      notDeleted(query: any) {
        query.whereNot('Status', 'Deleted');
      }
    };
  }

  ChangeApproverRequestId!: number;
  ReferenceNo!: string;
  EmployeeId!: number;
  ApproverEmployeeIds!: string;
  Verifier1EmployeeId!: number;
  Verifier2EmployeeId!: number;
  Verifier3EmployeeId!: number;
  ApproverEmployeeId!: number;
  ApprovalStatus!: string;
  ApprovedBy!: number;
  ApprovedDate!: string;
  TodoId!: number;
  Comment!: string;
  Status!: string;
  CreatedBy!: number;
  RequestBy!: number;
  ModifiedBy!: number;
  CreatedDate!: string;
  ModifiedDate!: string;
  ApprovalDate!: string;

  static get jsonSchema() {
    return {
      type: 'object',
      // required: ['EmployeeId'],
      properties: {
        ReferenceNo: { type: 'string' },
        EmployeeId: { type: 'integer' },
        ApproverEmployeeIds: { type: 'string' },
        Verifier1EmployeeId: { type: 'number' },
        Verifier2EmployeeId: { type: 'number' },
        Verifier3EmployeeId: { type: 'number' },
        ApproverEmployeeId: { type: 'number' },
        ApprovedBy: { type: 'integer' },
        ApprovalStatus: { type: 'string' },
        TodoId: { type: 'integer' },
        Comment: { type: 'string' },
        ApprovedDate: { type: 'string' },
        Status: { type: 'string' },
        CreatedBy: { type: 'integer' },
        RequestBy: { type: 'integer' },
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
      this.RequestBy = Number(loginEmployeeId);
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