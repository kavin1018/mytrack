import { BaseModel8 } from '../db';


export default class Delegation extends BaseModel8 {
  static get tableName(): string {
    return 'EmployeeDelegation';
  }

  static get idColumn(): string {
    return 'Id';
  }

  static get modifiers() {
    return {
      active(query: any) {
        query.where('Active', 1);
      },
      notDeleted(query: any) {
        query.whereNot('Active', 0);
      }
    };
  }

  // Define properties
  Id!: number;
  EmployeeId!: number;
  DelegatedTo!: number;
  AppId!: string;
  CostAllocationName!: string;
  ReferenceNo!: string;
  PeriodStartAt!: string;
  PeriodEndAt!: string;
  HiddenFromAuditTrail!: number;
  Active!: number;
  CreatedBy!: number;
  UpdatedBy!: number;
  CreatedAt!: string;
  UpdatedAt!: string;

  static get jsonSchema() {
    return {
      type: 'object',
      required: ['DelegatedTo'],
      properties: {
        Id: { type: 'integer' },
        EmployeeId: { type: 'integer' },
        DelegatedTo: { type: 'integer' },
        AppId: { type: 'string' },
        CostAllocationName: { type: 'string' },
        ReferenceNo: { type: 'string' },
        PeriodStartAt: { type: 'string' },
        PeriodEndAt: { type: 'string' },
        HiddenFromAuditTrail: { type: 'integer'},      
        Active: { type: 'integer' },
        CreatedBy: { type: 'integer' },
        UpdatedBy: { type: 'integer' },
        CreatedAt: { type: 'string', format: 'date-time' },
        UpdatedAt: { type: 'string', format: 'date-time' },
      },
    };
  }

}
