import { getLoginEmployeeId } from '../utils/helper';
import { BaseModel1 } from '../db';

import moment from 'moment-timezone';



export default class Submission extends BaseModel1 {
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
  ApprovalStatusReason!: string;
  Count!: number;
  DailyTrackId!:number;
  
  CostCentreCode!: string;
  EmployeeName!: string;
  RequestByName!: string;
  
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
        Status: { type: 'string' },
        CreatedBy: { type: 'integer' },
        ModifiedBy: { type: 'integer' },
        CreatedDate: { type: 'string', format: 'date-time' },
        ModifiedDate: { type: 'string', format: 'date-time' },
        DailyTrackId: {type:'integer'},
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
}
