import { BaseModel1 } from '../db';
import { getLoginEmployeeId } from '../utils/helper';
import moment from 'moment-timezone';

export default class TravelTrack extends BaseModel1 {
  static get tableName(): string {
    return 'TravelTrack';
  }

  static get idColumn(): string {
    return 'TravelTrackId';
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
  
  TravelTrackId!: number;
  DailyTrackId!: number;
  EmployeeId!: number;
  Date!:string;
  TravelId!: number;
  TravelTypeId!: number;
  TravelTypeName!: string;
  ReferenceNo!: string;
  ApprovalStatus!: string;
  Status!: string;
  CreatedBy!: number;
  ModifiedBy!: number;
  CreatedDate!: string;
  ModifiedDate!: string;
  
  TravelStartDate?: string;
  TravelEndDate?: string;
  SubmissionId?: number;
 
  static get jsonSchema() {
    return {
      type: 'object',
      properties: {
        TravelTrackId: { type: 'integer' },
        DailyTrackId: { type: 'integer' },
        TravelId: { type: 'integer' },
        ApprovalStatus: { type: ['string', 'null'] },
        Status: { type: ['integer', 'null'] },
        TravelTypeId: { type: 'integer' },
        EmployeeId: { type: 'integer' },
        Date: {type:'string'},
        TravelTypeName: { type: 'string' },
        ReferenceNo: { type: 'string' },
        TravelStartDate: { type: 'string' },
        TravelEndDate: { type: 'string' },
        ModifiedBy: { type: 'integer' },
        CreatedDate: { type: 'string' },
        SubmissionId: { type: 'integer' },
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