import { BaseModel4 } from '../db';

import CodeDetail from './codeDetails';
import CostCentre from './costCentres';
import moment from 'moment-timezone';

export default class CalendarTMSPattern extends BaseModel4 {
  static get tableName(): string {
    return 'CALENDAR_TMS_PATTERN';
  }

  static get idColumn(): string {
    return 'CALENDAR_CODE';
  }


  CALENDAR_CODE!: string;
  CALENDAR_YEAR!: number;
  CALENDAR_MONTH!: number;
  D1!: string;
  D2!: string;
  D3!: string;
  D4!: string;
  D5!: string;
  D6!: string;
  D7!: string; // employee type  
  D8!: string;
  D9!: string;
  D10!: string;
  D11!: string;
  D12!: string;
  D13!: string;
  D14!: string;
  D15!: string;
  D16!: string;
  D17!: string;
  D18!: string;
  D19!: string;
  D20!: string;
  D21!: string;
  D22!: string;
  D23!: string;
  D24!: string;
  D25!: string;
  D26!: string;
  D27!: string;
  D28!: string;
  D29!: string;
  D30!: string;
  D31!: string;

     static get jsonSchema() {
    return {
      type: 'object',
      properties: {
        CALENDAR_CODE: { type: 'string' },
        CALENDAR_YEAR: { type: 'integer' },
        CALENDAR_MONTH: { type: 'integer' },
        D1: { type: 'string' },
        D2: { type: 'string' },
        D3: { type: 'string' },
        D4: { type: 'string' },
        D5: { type: 'string' },
        D6: { type: 'string' },
        D7: { type: 'string' },
        D8: { type: 'string' },
        D9: { type: 'string' },
        D10: { type: 'string' },
        D11: { type: 'string' },
        D12: { type: 'string' },
        D13: { type: 'string' },
        D14: { type: 'string' },
        D15: { type: 'string' },
        D16: { type: 'string' },
        D17: { type: 'string' },
        D18: { type: 'string' },
        D19: { type: 'string' },
        D20: { type: 'string' },
        D21: { type: 'string' },
        D22: { type: 'string' },
        D23: { type: 'string' },
        D24: { type: 'string' },
        D25: { type: 'string' },
        D26: { type: 'string' },
        D27: { type: 'string' },
        D28: { type: 'string' },
        D29: { type: 'string' },
        D30: { type: 'string' },
        D31: { type: 'string' },
       
      }
    };
  }

}
