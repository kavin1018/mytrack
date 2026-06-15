import { getLoginEmployeeId } from '../utils/helper';
import { BaseModel2 } from '../db';
import moment from 'moment-timezone';
export default class CostCentreNew extends BaseModel2 {
  
  
    static get tableName(): string {
      return 'CostCentreNew';
    }
  
    static get idColumn(): string {
      // return 'CostCentreCode';
      return 'CostCentreCode';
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

    CostCentreCode!: string;
    Description!: string;
    DepartmentCode!: string;
    DivisionCode!: string;
    OldCostCentreCode!: string;

    static get jsonSchema() {
      return {
        type: 'object',
        properties: {
          CostCentreCode: { type: 'string' },
          Description: { type: 'string' },
          DepartmentCode: { type: 'string' },
          DivisionCode: { type: 'string' },
          OldCostCentreCode: { type: 'string' },
        }
      };
    }
  
    
      
  }