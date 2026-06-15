import { BaseModel1 } from '../db';
import moment from 'moment-timezone';

export default class LeaveTrack extends BaseModel1 {
  static get tableName(): string {
    return 'LeaveTrack';
  }

  static get idColumn(): string {
    return 'LeaveTrackId';
  }

  static get modifiers() {
    return {
      notDeleted(query: any) {
        query.whereNot('Status', 0);
      },
      active(query: any) {
        query.where('Status', 1);
      }
    };
  }

  LeaveTrackId!: number;
  DailyTrackId!: number;
  EmployeeId!: number;
  Date!: string;
  LeaveId!: number;
  LeaveTypeId!: number;
  LeaveTypeName!: string;
  ReferenceNo!: string;
  ApprovalStatus!: string;
  StartCategory!: number;
  EndCategory!: number;
  Status!: number;
  CreatedBy!: number;
  ModifiedBy!: number;
  CreatedDate!: string;
  ModifiedDate!: string;


  static get jsonSchema() {
    return {
      type: 'object',
      properties: {
        LeaveTrackId: { type: 'integer' },
        DailyTrackId: { type: 'integer' },
        LeaveId: { type: 'integer' },
        LeaveTypeId: { type: 'integer' },
        EmployeeId: { type: 'integer' },
        Date: { type: 'string' },
        LeaveTypeName: { type: 'string' },
        ReferenceNo: { type: 'string' },
        ApprovalStatus: { type: 'string' },
        StartCategory: { type: 'integer' },
        EndCategory: { type: 'integer' },
        Status: { type: 'integer' },
        CreatedBy: { type: 'integer' },
        ModifiedBy: { type: 'integer' },
        CreatedDate: { type: 'string' },
        ModifiedDate: { type: 'string' },
      }
    };
  }

  $beforeInsert(context: any): void {
    const now = moment().tz('Asia/Kuala_Lumpur').format('YYYY-MM-DD HH:mm:ss');
    this.CreatedDate = now;
    this.ModifiedDate = now;
  }

  $beforeUpdate(opt: any, queryContext: any): void {
    this.ModifiedDate = moment().tz('Asia/Kuala_Lumpur').format('YYYY-MM-DD HH:mm:ss');
  }

}