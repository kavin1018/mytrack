import { getLoginEmployeeId } from '../utils/helper';
import { BaseModel1 } from '../db';
import moment from 'moment-timezone';
export default class EmployeeRequest extends BaseModel1 {
  static get tableName(): string {
    return 'EmployeeRequest';  
  }

  static get idColumn(): string {
    return 'RequestId';
  }

  static get modifiers() {
    return {
      notDeleted(query:any) {
        query.whereNot('Status','Deleted');
      }
    };
  }

  RequestId!: number;
  ReferenceNumber!: string;
  Type!: string;
  EmployeeId!: number;
  LeaveTypeId!: number;
  SubLeaveTypeId!: number;
  StartDate!: string;
  EndDate!: string;
  TotalDays!: string;
  ApprovalStatus!: string;
  Status!: string;
  CreatedBy!: number;
  ModifiedBy!: number;
  CreatedDate!: string;
  ModifiedDate!: string;

     static get jsonSchema() {
    return {
      type: 'object',
      required: ['EmployeeId'],
      properties: {
        RequestId: { type: 'integer' },
        ReferenceNumber: { type: 'string' },
        Type: { type: 'string' },
        EmployeeId: { type: 'integer' },
        LeaveTypeId: { type: 'integer' },
        SubLeaveTypeId: { type: 'integer' },
        StartDate: { type: 'string' },
        EndDate: { type: 'string' },
        TotalDays: { type: 'string' },
        ApprovalStatus: { type: 'string' },
        Status: { type: 'string' },
        CreatedBy: { type: 'integer' },
        ModifiedBy: { type: 'integer' },
        CreatedDate: { type: 'string', format: 'date-time' },
        ModifiedDate: { type: 'string', format: 'date-time' },
      }
    };
  }

 $beforeInsert(context:any): void {
    const now: string = moment().tz('Asia/Kuala_Lumpur').format('YYYY-MM-DD HH:mm:ss');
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
    const now: string = moment().tz('Asia/Kuala_Lumpur').format('YYYY-MM-DD HH:mm:ss');
    this.ModifiedDate = now;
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