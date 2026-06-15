import { getLoginEmployeeId } from '../utils/helper';
import { BaseModel1 } from '../db';

import moment from 'moment-timezone';
import Employee from './employees';
import DailyTrack from './dailyTrack';

export default class Todo extends BaseModel1 {
  static get tableName(): string {
    return 'Todo';
  }

  static get idColumn(): string {
    return 'TodoId';
  }

  static get modifiers() {
    return {
      notDeleted(query:any) {
        query.whereNot('Status','Deleted');
      },
      active(query:any) {
        query.where('Status','Active');
      }
    };
  }


  TodoId!: number;
  ReferenceNo!: string;
  EmployeeId!: number;
  RequestType!: string;
  ApproverEmployeeId!: number;
  ApprovalStatus!: string;
  LeaveId!: number;
  ApproveStatusReason!: string;
  ApprovalDate!: string;
  ChangeApproverRequestId!: number;
  RequestBy!: number;
  WorkflowId!: number;
  Status!: string;
  CreatedBy!: number;
  ModifiedBy!: number;
  CreatedDate!: string;
  ModifiedDate!: string;
  DailyTrackId!:number;
 DelegatedTo!: number;
  DelegationId!: number;
  DelegationStatus!: number;
  IsUpdatedByDelegatedTo!: number;
  ApproverFileInfoId!: string;

  DailyTrack?: any;
  Approver?: any;

     static get jsonSchema() {
    return {
      type: 'object',
      properties: {
        TodoId: { type: 'integer' },
        ReferenceNo: { type: 'string' },
        EmployeeId: { type: 'integer' },
        LeaveId: { type: 'integer' },
        RequestType: { type: 'string' },
        ApproverEmployeeId: { type: 'integer' },
        ApprovalStatus: { type: 'string' },
        ApproveStatusReason: { type: 'string' },
        ApprovalDate: { type: 'string' },
        RequestBy: { type: 'integer' },
        WorkflowId: { type: 'integer' },
        Status: { type: 'string' },
        CreatedBy: { type: 'integer' },
        ModifiedBy: { type: 'integer' },
        CreatedDate: { type: 'string', format: 'date-time' },
        ModifiedDate: { type: 'string', format: 'date-time' },
        DailyTrackId:{type: 'integer'},
        DelegatedTo: { type: 'integer' },
        DelegationId: { type: 'integer' },
        DelegationStatus: { type: 'integer' },
        IsUpdatedByDelegatedTo: { type: 'integer' },
        ApproverFileInfoId: { type: 'string' },
      }
    };
  }

  $beforeInsert(context:any): void {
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

  $beforeUpdate(context:any): void {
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

    static relationMappings = {
        Employee: {
          relation: BaseModel1.BelongsToOneRelation,
          modelClass: Employee,
          join: {
            from: 'Todo.EmployeeId',
            to: 'Employee.EmployeeId',
          }
        },
        Approver: {
          relation: BaseModel1.BelongsToOneRelation,
          modelClass: Employee,
          join: {
            from: 'Todo.ApproverEmployeeId',
            to: 'Employee.EmployeeId',
          }
        },
        DailyTrack: {
          relation: BaseModel1.BelongsToOneRelation,
          modelClass: DailyTrack,
          join: {
            from: 'Todo.DailyTrackId',
            to: 'DailyTrack.DailyTrackId',
          }
        },
      };

}
