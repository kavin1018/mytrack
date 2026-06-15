import { BaseModel9 } from '../db';


export default class UpdatedTimeInOut extends BaseModel9 {
  static get tableName(): string {
    return 'tblUpdatedTimeInOut';
  }

  static get idColumn(): string {
    return 'SNO'; 
  }

  SNO!: number;
  EmpNo!: number;
  EmployeeId!: number;
  EmpName!: string;
  Date!: string;
  Day!: string;
  OTimeIn!: string;
  OTimeOut!: string;
  OStatus!: string;
  UTimeIn!: string;
  UTimeOut!: string;
  Outdate!: string;
  Reason!: string;
  Justification!: string;
  CreatedBy!: string;
  UpdateBy!: string;
  UpdatedDate!: string;
  CreatedDate!: string;
  CreatedMonth!: string;
  UpdatedMonth!: string;
  IsRestDay!: number;
  TAStatus!: string;
  TrackStatus!: string;
  TrackTimeIn!: number;
  TrackTimeOut!: number;
  UpdatedTimeIn!: number;
  UpdatedTimeOut!: number;
  DeductionStatus!: string;
  DeductionDate!: string;
  DeductionUpdatedMonth!: string;
  DeductionCreatedMonth!: string;
  PaybackStatus!: string;
  PaybackDate!: string;
  PaybackCreatedMonth!: string;
  PaybackUpdatedMonth!: string;
  PTNAStatus!: string;

  static get jsonSchema() {
    return {
      type: 'object',
      // required: ['EmployeeID', 'Date'],
      properties: {
        SNO: { type: 'integer' },
        EmpNo: { type: 'integer' },
        EmpName: { type: 'string' },       
      }
    };
  }

}
