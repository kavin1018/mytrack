import { getLoginEmployeeId } from '../utils/helper';
import { BaseModel4 } from '../db';
import moment from 'moment-timezone';


export default class Daily extends BaseModel4 {
  static get tableName(): string {
    return 'DAILY';
  }

  // static get idColumn(): string {
  //   return 'Id';
  // }

  static get modifiers() {
    return {
      notDeleted(query: any) {
        query.whereNot('Status', 'Deleted');
      }
    };
  }

  // Primary key
  // Id!: number;
  DATE!: string;
  EMP_CODE!: string;
  EmployeeId!: number;
  COM_CODE!: string;
  DEPT_CODE!: string;
  POST_CODE!: string;
  TIMEIN!: string;
  TIMEOUT!: string;
  REASON!: string;
  SHIFT!: string;
  CAT_CODE!: string;
  // DATE_INSERTED!: string;
  GROUP!: string;

  static get jsonSchema() {
    return {
      type: 'object',
      properties: {
        // Primary key
        // Id: { type: 'integer' },
        DATE: { type: 'string' },
        EMP_CODE: { type: 'string' },
        COM_CODE: { type: 'string' },
        DEPT_CODE: { type: 'string' },
        POST_CODE: { type: 'string' },
        TIMEIN: { type: 'string' },
        TIMEOUT: { type: 'string' },
        REASON: { type: 'string' },
        SHIFT: { type: 'string' },
        CAT_CODE: { type: 'string' },
        // DATE_INSERTED: { type: 'string' },
      }
    };
  }



}