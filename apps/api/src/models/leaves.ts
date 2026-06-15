import { getLoginEmployeeId } from '../utils/helper';
import { BaseModel7 } from '../db';
import moment from 'moment-timezone';


export default class Leave extends BaseModel7 {
  static get tableName(): string {
    return 'LeaveDetail';
  }

  static get idColumn(): string {
    return 'LeaveId';
  }

  static get modifiers() {
    return {
      notDeleted(query: any) {
        query.whereNot('Status', 'Deleted');
      }
    };
  }

  // Primary key
  LeaveId!: number;
  LeaveType?: {
    Name: string;
  };
  SubLeaveType?: {
    Name: string;
  };
  SubLeaveGroup?: {
    Name: string;
  };
  // Basic leave information
  ReferenceNumber!: string;
  EmployeeId!: number;
  LeaveTypeId!: number;
  SubLeaveTypeId!: number;
  SubLeaveGroupId!: number;
  LeaveSummaryId!: number;
  LeaveAllocationId!: number;
  LeaveEntitlementId!: number;
  IsBehalf!: number;
  RequestBy!: number;
  
  // Leave period details
  StartDate!: string;
  EndDate!: string;
  TotalDays!: number;
  StartCategory!: number;
  EndCategory!: number;
  
  // Additional leave information
  Address!: string;
  Reason!: string;
  PanelClinicId!: number;
  PanelClinicName!: string | null;
  RequestLetterPath!: string;
  FileInfoId!: string;
  
  // Leave inclusion settings
  IncludePublicHoliday!: number;
  IncludeOffDay!: number;
  IncludeRestDay!: number;
  
  // Approval information
  ApprovalStatus!: string;
  ApproveStatusReason!: string;
  ApprovalDate!: string;
  
  // Record metadata
  Status!: string;
  CreatedBy!: number;
  ModifiedBy!: number;
  CreatedDate!: string;
  ModifiedDate!: string;

  static get jsonSchema() {
    return {
      type: 'object',
      properties: {
        // Primary key
        LeaveId: { type: 'integer' },
        
        // Basic leave information
        ReferenceNumber: { type: 'string' },
        EmployeeId: { type: 'integer' },
        LeaveTypeId: { type: 'integer' },
        SubLeaveTypeId: { type: 'integer' },
        SubLeaveGroupId: { type: 'integer' },
        LeaveSummaryId: { type: 'integer' },
        LeaveEntitlementId: { type: 'integer' },
        IsBehalf: { type: 'integer' },
        RequestBy: { type: 'integer' },
        
        // Leave period details
        StartDate: { type: 'string' },
        EndDate: { type: 'string' },
        TotalDays: { type: 'number' },
        StartCategory: { type:'number' },
        EndCategory: { type: 'number' },
        
        // Additional leave information
        Address: { type: 'string' },
        Reason: { type: 'string' },
        PanelClinicId: { type: 'integer' },
        PanelClinicName: { type: ['string', 'null'] },
        RequestLetterPath: { type: 'string' },
        FileInfoId: { type: 'string' },
        
        // Leave inclusion settings
        IncludePublicHoliday: { type: 'integer' },
        IncludeOffDay: { type: 'integer' },
        IncludeRestDay: { type: 'integer' },
        
        // Approval information
        ApprovalStatus: { type: 'string' },
        ApproveStatusReason: { type: 'string' },
        ApprovalDate: { type: 'string' },
        
        // Record metadata
        Status: { type: 'string' },
        CreatedBy: { type: 'integer' },
        ModifiedBy: { type: 'integer' },
        CreatedDate: { type: 'string', format: 'date-time' },
        ModifiedDate: { type: 'string', format: 'date-time' },
      }
    };
  }

  $beforeInsert(context: any): void {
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

  $beforeUpdate(context: any): void {
    const now: string = moment().tz('Asia/Kuala_Lumpur').format('YYYY-MM-DD HH:mm:ss');
    this.ModifiedDate = now;
    
    if (context && context.user) {
      const loginEmployeeId = getLoginEmployeeId(context.user);
      this.ModifiedBy = Number(loginEmployeeId);
    }
  }

  // Soft delete method
  static async softDelete(id: number, res: any) {
    const now: string = moment().tz('Asia/Kuala_Lumpur').format('YYYY-MM-DD HH:mm:ss');
    return await this.query()
      .context({ user: res })
      .patch({
        Status: 'Deleted',
        ModifiedBy: Number(getLoginEmployeeId(res)),
        ModifiedDate: now
      })
      .where(this.idColumn, id);
  }
  

}