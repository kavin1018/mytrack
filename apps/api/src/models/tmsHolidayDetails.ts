import { BaseModel4 } from '../db'; // Adjust the path to your BaseModel4
import { Model } from 'objection';

export default class TMSHolidayDetails extends BaseModel4 {
  static get tableName(): string {
    return 'TMS_HOLIDAY_DETAILS';
  }

  static get idColumn(): string | string[] {
    return ['TMS_HOLIDAY_CODE', 'DATE_']; // Composite primary key assumption
  }

  // Column definitions
  TMS_HOLIDAY_CODE!: string;
  DATE_!: string; // DATETIME stored as string
  TMS_HOLIDAY_DETAILS_DESC?: string;
  isReplacement?: boolean;

  static get jsonSchema() {
    return {
      type: 'object',
      required: ['TMS_HOLIDAY_CODE', 'DATE_'],
      properties: {
        TMS_HOLIDAY_CODE: { type: 'string', maxLength: 20 },
        DATE_: { type: 'string', format: 'date-time' },
        TMS_HOLIDAY_DETAILS_DESC: { type: ['string', 'null'], maxLength: 100 },
        isReplacement: { type: ['boolean', 'null'] },
      },
    };
  }
}
