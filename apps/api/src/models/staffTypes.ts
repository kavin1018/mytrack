import { getLoginEmployeeId } from '../utils/helper';
import { BaseModel7 } from '../db';
import moment from 'moment-timezone';
export default class StaffType extends BaseModel7 {
  static get tableName(): string {
    return 'StaffType';  
  }

  static get idColumn(): string {
    return 'StaffTypeId';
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

  StaffTypeId!: number;
  Name!: string;
  Category!: string;
  Details!: string;
  Status!: string;
  CreatedBy!: number;
  ModifiedBy!: number;
  CreatedDate!: string;
  ModifiedDate!: string;

     static get jsonSchema() {
    return {
      type: 'object',
      required: ['Name'],
      properties: {
        StaffTypeId: { type: 'integer' },
        Name: { type: 'string' },
        Category: { type: 'string' },
        Details: { type: 'string' },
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