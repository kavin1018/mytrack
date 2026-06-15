import { getLoginEmployeeId } from '../utils/helper';
import { BaseModel6 } from '../db';
import moment from 'moment-timezone';
import { RelationMappings } from 'objection';

export default class Travel extends BaseModel6 {
  static get tableName(): string {
    return 'Travel';
  }

  static get idColumn(): string {
    return 'TravelId';
  }

  static get modifiers() {
    return {
      active(query: any) {
        query.where('Status', 1);
      },
      notDeleted(query: any) {
        query.whereNot('Status', 0);
      }
    };
  }

  // Properties matching the SQL table
  TravelId!: number;
  ReferenceNo?: string;
  EmployeeId!: number;
  EmployeeName?: string;
  Iscolleague!: boolean;
  NoofPerson?: number;
  PurposeId?: number;
  CostAllocation?: string;
  CostCenter?: string;
  JobNo?: string;
  TravelTypeId!: number;
  TravelTypeDetailId!: number;
  TravelFromCountry?: string;
  TravelToCountry?: string;
  TravelFrom?: string;
  TravelTo?: string;
  StartDate?: string;
  EndDate?: string;
  Numberofdays!: number;
  FlightEntitlementId!: number;
  RequireAccomodation!: string;
  RequireCashAdvance!: boolean;
  CAAmountRequired!: number;
  CADate?: string;
  AmountForeignCurrency?: string;
  AmountLocalCurrency?: string;
  TotalLocalCurrency?: string;
  TravelRemarks?: string;
  AttachmentId?: string;
  Status!: number;
  CreatedBy!: number;
  ModifiedBy!: number;
  CreatedDate?: string;
  ModifiedDate?: string;
  IsBehalf!: number;
  RequestBy!: number;
  SaveType?: string;

  static get jsonSchema() {
    return {
      type: 'object',
      properties: {
        TravelId: { type: 'integer' },
        ReferenceNo: { type: ['string', 'null'] },
        EmployeeId: { type: 'integer' },
        EmployeeName: { type: ['string', 'null'] },
        Iscolleague: { type: 'boolean' },
        NoofPerson: { type: ['integer', 'null'] },
        PurposeId: { type: ['integer', 'null'] },
        CostAllocation: { type: ['string', 'null'] },
        CostCenter: { type: ['string', 'null'] },
        JobNo: { type: ['string', 'null'] },
        TravelTypeId: { type: 'integer' },
        TravelTypeDetailId: { type: 'integer' },
        TravelFromCountry: { type: ['string', 'null'] },
        TravelToCountry: { type: ['string', 'null'] },
        Country: { type: ['string', 'null'] },
        TravelFrom: { type: ['string', 'null'] },
        TravelTo: { type: ['string', 'null'] },
        StartDate: { type: ['string', 'null'], format: 'date' },
        EndDate: { type: ['string', 'null'], format: 'date' },
        Numberofdays: { type: 'integer' },
        FlightEntitlementId: { type: 'integer' },
        RequireAccomodation: { type: 'string' },
        RequireCashAdvance: { type: 'boolean' },
        CAAmountRequired: { type: 'integer' },
        CADate: { type: ['string', 'null'], format: 'date' },
        AmountForeignCurrency: { type: ['string', 'null'] },
        AmountLocalCurrency: { type: ['string', 'null'] },
        TotalLocalCurrency: { type: ['string', 'null'] },
        TravelRemarks: { type: ['string', 'null'] },
        AttachmentId: { type: ['string', 'null'] },
        Status: { type: 'integer' },
        CreatedBy: { type: 'integer' },
        ModifiedBy: { type: 'integer' },
        CreatedDate: { type: ['string', 'null'], format: 'date-time' },
        ModifiedDate: { type: ['string', 'null'], format: 'date-time' },
        IsBehalf: { type: 'integer' },
        RequestBy: { type: 'integer' },
        SaveType: { type: ['string', 'null'] },
      }
    };
  }

  $beforeInsert(context: any): void {
    const now = moment().tz('Asia/Kuala_Lumpur').format('YYYY-MM-DD HH:mm:ss');
    this.CreatedDate = now;
    this.ModifiedDate = now;
    this.Status = 1;
    if (context && context.user) {
      const loginEmployeeId = getLoginEmployeeId(context.user);
      this.CreatedBy = Number(loginEmployeeId);
      this.ModifiedBy = Number(loginEmployeeId);
    }
  }

  $beforeUpdate(opt: any, queryContext: any): void {
    this.ModifiedDate = moment().tz('Asia/Kuala_Lumpur').format('YYYY-MM-DD HH:mm:ss');
    if (queryContext && queryContext.user) {
      const loginEmployeeId = getLoginEmployeeId(queryContext.user);
      this.ModifiedBy = Number(loginEmployeeId);
    }
  }

  // Soft delete method
  static async softDelete(id: number, res: any) {
    return await this.query().context({ user: res, patch: true }).patch({ Status: 0, ModifiedDate: new Date().toISOString() }).where('TravelId', id);
  }
}
