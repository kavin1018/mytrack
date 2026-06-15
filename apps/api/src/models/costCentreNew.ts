import { getLoginEmployeeId } from '../utils/helper';
import { BaseModel2 } from '../db';

export default class CostCentreNew extends BaseModel2 {
  
  
    static get tableName(): string {
      return 'CostCentreNew';
    }
  
    // static get idColumn(): string {
    //   // return 'CostCentreCode';
    //   return 'CostCentreCode';
    // }



    CostCentreCode!: string;
    OldCostCentreCode!: string;
    DepartmentCode!: string;
    DivisionCode!: string;
    Company!: string;
    Description!: string;
    Status!: number;




    static get jsonSchema() {
      return {
        type: 'object',
        required: ['CostCentreCode'],
        properties: {
          
          CostCentreCode: { type: 'string' },
          OldCostCentreCode: { type: 'string' },
          DepartmentCode: { type: 'string' },
          DivisionCode: { type: 'string' },
          Description: { type: 'string' },
          Company: { type: 'string' },
          Status: { type: 'integer' },
         
        }
      };
    }
  
      
  }