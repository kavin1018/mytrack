import { getLoginEmployeeId } from '../utils/helper';
import { BaseModel1 } from '../db';
import moment from 'moment-timezone';


export default class Migration extends BaseModel1 {
  static get tableName(): string {
    return 'Migration';
  }

  static get idColumn(): string {
    return 'MigrationId';
  }

  static get modifiers() {
    return {
      notDeleted(query: any) {
        query.whereNot('Status', 'Deleted');
      },
      active(query: any) {
        query.where('Status', 'Active');
      },

    };
  }

  // Primary key
  MigrationId!: number;
  SAPDCode!: string;
  SAPDName!: string;
  CostCentreCode!: string;
  sFTPActive!: number;
  eTypes!: string;
  TAStatus!: string;
  StartDate!: string;
  EndDate!: string;
  EmployeeIds!: string;
  DeductionStatus!: string;
  PaybackStatus!: string;
  IsExcludePOR!: number;
  IsMigrated!: number;
  MigrationStartAt!: string;
  MigrationEndAt!: string;
  Type!: number;
  // Record metadata
  Status!: number;
  CreatedBy!: number;
  ModifiedBy!: number;
  CreatedDate!: string;
  ModifiedDate!: string;

  static get jsonSchema() {
    return {
      type: 'object',
      properties: {
        // Primary key
        MigrationId: { type: 'integer' },
        SAPDCode: { type: 'string' },
        SAPDName: { type: 'string' },
        CostCentreCode: { type: 'string' },
        sFTPActive: { type: 'integer' },
        eTypes: { type: 'string' },
        TAStatus: { type: 'string' },
        StartDate: { type: 'string' },
        EndDate: { type: 'string' },
        EmployeeIds: { type: 'string' },
        DeductionStatus: { type: 'string' },
        PaybackStatus: { type: 'string' },
        IsExcludePOR: { type: 'integer' },
        IsMigrated: { type: 'integer' },
        MigrationStartAt: { type: 'string', format: 'date-time' },
        MigrationEndAt: { type: 'string', format: 'date-time' },
        Type: { type: 'integer' },
        // Record metadata
        Status: { type: 'number' },
        CreatedBy: { type: 'integer' },
        ModifiedBy: { type: 'integer' },
        CreatedDate: { type: 'string', format: 'date-time' },
        ModifiedDate: { type: 'string', format: 'date-time' },
      }
    };
  }

  $beforeInsert(context: any): void {
    const now: string = moment().tz('Asia/Kuala_Lumpur').format('YYYY-MM-DD HH:mm:ss');
    this.CreatedDate = now;
    this.ModifiedDate = now;
    this.Status = 1;
    
    if (context && context.user) {
      const loginEmployeeId = getLoginEmployeeId(context.user);
      this.CreatedBy = Number(loginEmployeeId);
      this.ModifiedBy = Number(loginEmployeeId);
    }
  }

  $beforeUpdate(context: any): void {
    const now: string = moment().tz('Asia/Kuala_Lumpur').format('YYYY-MM-DD HH:mm:ss');
    this.ModifiedDate = now;
    
    if (context && context.user) {
      const loginEmployeeId = getLoginEmployeeId(context.user);
      this.ModifiedBy = Number(loginEmployeeId);
    }
  }

  // Soft delete method
  static async softDelete(id: number, res: any) {
    const now: string = moment().tz('Asia/Kuala_Lumpur').format('YYYY-MM-DD HH:mm:ss');
    return await this.query()
      .context({ user: res })
      .patch({
        Status: 0,
        ModifiedBy: Number(getLoginEmployeeId(res)),
        ModifiedDate: now
      })
      .where(this.idColumn, id);
  }
  

}