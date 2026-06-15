import { getLoginEmployeeId } from '../utils/helper';
import { BaseModel1 } from '../db';

import moment from 'moment-timezone';

export default class Workflow extends BaseModel1 {
  static get tableName(): string {
    return 'Workflow';
  }

  static get idColumn(): string {
    return 'WorkflowId';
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


  WorkflowId!: number;
  EmployeeId!: number;
  LeaveId!: number;
  ReferenceNo!: string;
  WorkflowType!: string;
  WorkflowEmployeeId!: number;
  WorkflowStatus!: string;
  WorkflowDate!: string;
  CurrentStatus!: string;
  Status!: string;
  CreatedBy!: number;
  ModifiedBy!: number;
  CreatedDate!: string;
  ModifiedDate!: string;
  WorkflowComment!: string;
  TodoId!: number;
  SubmissionId!: number;
    DelegatedTo!: number;
  IsUpdatedByDelegatedTo!: number;
  DelegationId!: number;
  DelegationStatus!: number;


     static get jsonSchema() {
    return {
      type: 'object',
      properties: {
        WorkflowId: { type: 'integer' },
        EmployeeId: { type: 'integer' },
        LeaveId: { type: 'integer' },
        ReferenceNo: { type: 'string' },
        WorkflowType: { type: 'string' },
        WorkflowEmployeeId: { type: 'integer' },
        WorkflowStatus: { type: 'string' },
        WorkflowDate: { type: 'string' },
        CurrentStatus: { type: 'string' },
        WorkflowComment: { type: 'string' },
        Status: { type: 'string' },
        CreatedBy: { type: 'integer' },
        ModifiedBy: { type: 'integer' },
        CreatedDate: { type: 'string', format: 'date-time' },
        ModifiedDate: { type: 'string', format: 'date-time' },
        TodoId: { type: 'integer'},
        SubmissionId: { type: 'integer'},
        DelegatedTo: { type: 'integer'},
        DelegationId: { type: 'integer' },
        DelegationStatus: { type: 'integer' },
        IsUpdatedByDelegatedTo: { type: 'integer' },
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
