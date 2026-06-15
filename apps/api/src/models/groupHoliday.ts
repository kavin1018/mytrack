import { getLoginEmployeeId } from '../utils/helper';
import { BaseModel1 } from '../db';
import moment from 'moment-timezone';
export default class GroupHoliday extends BaseModel1 {
  static get tableName(): string {
    return 'GroupHoliday';  
  }

  static get idColumn(): string {
    return 'GroupHolidayId';
  }

  static get modifiers() {
    return {
      notDeleted(query:any) {
        query.whereNot('Status','Deleted');
      }
    };
  }

  GroupHolidayId!: number;
  Group!: string;
  Replacement!: string;
  PublicHolidayId!: number;
  Status!: string;
  CreatedBy!: number;
  ModifiedBy!: number;
  CreatedDate!: string;
  ModifiedDate!: string;

     static get jsonSchema() {
    return {
      type: 'object',
      // required: ['Group','Replacement','PublicHolidayId'],
      properties: {
        GroupHolidayId: { type: 'integer' },
        Group: { type: 'string' },
        Replacement: { type: 'string' },
        PublicHolidayId: { type: 'integer' },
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