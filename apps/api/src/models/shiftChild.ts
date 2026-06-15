import { BaseModel4 } from '../db'; // Adjust the path to your BaseModel4
import { Model } from 'objection';

export default class ShiftChild extends BaseModel4 {
  static get tableName(): string {
    return 'SHIFTCHILD';
  }

  static get idColumn(): string | string[] {
    return ['SHIFT_CODE']; // Composite primary key assumption
  }

  // Column definitions
  SHIFT_CODE!: string;
  TIMEIN!: string; // DATETIME stored as string
  TIMEOUT?: string;
  SHIFT_DAY?: string;
  WRK_HRS?: string;
  LUNCH_IN!: string;
  LUNCH_OUT!: string;


  static get jsonSchema() {
    return {
      type: 'object',
      properties: {
        SHIFT_CODE: { type: 'string'},
        TIMEIN: { type: 'string'},
        TIMEOUT: { type: 'string'},
        SHIFT_DAY: { type: 'string'},
        WRK_HRS: { type: 'string' },
        LUNCH_IN: { type: 'string'},
        LUNCH_OUT: { type: 'string' },
      },
    };
  }
}
