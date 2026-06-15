import { BaseModel4 } from '../db';


export default class Staff extends BaseModel4 {
  static get tableName(): string {
    return 'STAFF';
  }

  static get idColumn(): string {
    return 'EMP_CODE';
  }


  EMP_CODE!: string;
  COM_CODE!: string;
  EMP_NAME!: string;
  CALENDAR_CODE!: string;
  SHIFT_TEAM!: string;
  TMS_HOLIDAY_CODE!: string;


  static get jsonSchema() {
    return {
      type: 'object',
      // required: ['EmployeeNo','Name','Grade','DesignationCode','DepartmentCode','CostCentreCode'],
      properties: {
        EMP_CODE: { type: 'string' },
        COM_CODE: { type: 'string' },
        EMP_NAME: { type: 'string' },
        CALENDAR_CODE: { type: 'string' },
        SHIFT_TEAM: { type: 'string' },
        TMS_HOLIDAY_CODE: { type: 'string' },
      }
    };
  }


}
