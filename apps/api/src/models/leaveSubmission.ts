import { getLoginEmployeeId } from '../utils/helper';
import { BaseModel7 } from '../db';

import moment from 'moment-timezone';



export default class LeaveSubmission extends BaseModel7 {
  static get tableName(): string {
    return 'Submission';
  }

  static get idColumn(): string {
    return 'SubmissionId';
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


  SubmissionId!: number;
  ReferenceNo!: string;
  LeaveId!: number;
  EmployeeId!: number;
  ApproverTypeId!: number;
  RequestType!: string;
  ApproverEmployeeId!: number;
  ApprovalStatus!: string;
  ApproveStatusReason!: string;
  ApprovalDate!: string;
  RequestBy!: number;
  Status!: string;
  CreatedBy!: number;
  ModifiedBy!: number;
  CreatedDate!: string;
  ModifiedDate!: string;
  Count!: number;
  IsDateCancel!: number;
  IsCancelRequested!: number;
  CancelLeaveId!: number;
  StartDate!: string;
  EndDate!: string;
  TotalDays!: number;


     static get jsonSchema() {
    return {
      type: 'object',
      // required: ['EmployeeId'],
      properties: {
        SubmissionId: { type: 'integer' },
        ReferenceNo: { type: 'string' },
        EmployeeId: { type: 'integer' },
        LeaveId: { type: 'integer' },
       
        RequestType: { type: 'string' },
        ApproverEmployeeId: { type: 'integer' },
        ApprovalStatus: { type: 'string' },
        ApproveStatusReason: { type: 'string' },
        ApprovalDate: { type: 'string' },
        RequestBy: { type: 'integer'},
        IsDateCancel: { type: 'integer'},
        IsCancelRequested: { type: 'integer'},

        StartDate: { type: 'string' },
        EndDate: { type: 'string' },
        TotalDays: { type: 'number' },

        Status: { type: 'string' },
        CreatedBy: { type: 'integer' },
        ModifiedBy: { type: 'integer' },
        CreatedDate: { type: 'string', format: 'date-time' },
        ModifiedDate: { type: 'string', format: 'date-time' },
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
    static async softDelete(id:number,res: any) {
      const now: string = moment().tz('Asia/Kuala_Lumpur').format('YYYY-MM-DD HH:mm:ss');
        return await this.query().context({user: res}).update({ Status: 'Deleted', ModifiedBy: Number(getLoginEmployeeId(res)), ModifiedDate: now }).where(this.idColumn, id);
    }
}
