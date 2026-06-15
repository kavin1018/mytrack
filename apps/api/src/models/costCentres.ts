import { getLoginEmployeeId } from '../utils/helper';
import { BaseModel1 } from '../db';
// import { BaseModel2 } from '../db';
import moment from 'moment-timezone';
export default class CostCentre extends BaseModel1 {
// export default class CostCentre extends BaseModel2 {
  
  
    static get tableName(): string {
      return 'CostCentre';
    }
  
    static get idColumn(): string {
      // return 'CostCentreCode';
      return 'CostCentreId';
    }

    static get modifiers() {
      return {
        notDeleted(query:any) {
          query.whereNot('Status','Deleted');
        },
        active(query:any) {
          query.where('Status','Active');
        },
      };
    }

    CostCentreId!: number;
    CostCentreCode!: string;
    DepartmentCode!: string;
    Description!: string;
    Status!: string;
    CreatedBy!: number;
    ModifiedBy!: number;
    CreatedDate!: string;
    ModifiedDate!: string;



    static get jsonSchema() {
      return {
        type: 'object',
        required: ['Description'],
        properties: {
          CostCentreId: { type: 'integer' },
          CostCentreCode: { type: 'string' },
          DepartmentCode: { type: 'string' },
          Description: { type: 'string' },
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