import { BaseModel9 } from '../db';

export default class Deduction extends BaseModel9 {
  static get tableName(): string {
    return 'tblDeduction';
  }

  static get idColumn(): string {
    return 'Sno'; 
  }

  Sno!: number;
  EmployeeID!: number;
  EmpName!: string;
  CostCentreCode!: string;
  Division!: string;
  PaymentStatus!: string;
  Date!: string;
  Day!: string;
  Reason!: string;
  ProcessDate!: string;
  SAPFileStamp!: string;
  CreatedBy!: string;
  UpdateBy!: string;
  UpdatedDate!: string;
  CreatedDate!: string;
  CreatedMonth!: string;

  static get jsonSchema() {
    return {
      type: 'object',
      // required: ['EmployeeID', 'Date'],
      properties: {
        SNO: { type: 'integer' },
        EmployeeID: { type: 'integer' },
        EmpName: { type: 'string' },       
      }
    };
  }

}
