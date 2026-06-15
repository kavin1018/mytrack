import { getLoginEmployeeId } from '../utils/helper';
import { BaseModel6 } from '../db';
import moment from 'moment-timezone';

export class WorkflowApprover extends BaseModel6 {
  static get tableName(): string {
    return 'WorkflowApprover';
  }

  static get idColumn(): string {
    return 'WorkflowApproverId';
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
    static get relationMappings() {
    const { WorkflowHistory } = require('./workflowHistory');
    
    return {
        workflowHistory: {
            relation: BaseModel6.HasManyRelation,
            modelClass: WorkflowHistory,
            join: {
                from: 'WorkflowApprover.WorkflowApproverId',
                to: 'WorkflowHistory.WorkflowApproverId'
            }
        }
    };
}

  // Properties matching the SQL table
  WorkflowApproverId!: number;
  ReferenceNo?: string;
  EmployeeId!: number;
  RequesterType?: string;
  SubmissionStatus?: string;
  SubmissionDate?: string;
  Status!: number;
  CreatedBy!: number;
  ModifiedBy!: number;
  CreatedDate?: string;
  ModifiedDate?: string;
  workflowHistory?: any[];

  static get jsonSchema() {
    return {
      type: 'object',
      properties: {
        WorkflowApproverId: { type: 'integer' },
        ReferenceNo: { type: ['string', 'null'] },
        EmployeeId: { type: 'integer' },
        RequesterType: { type: ['string', 'null'] },
        SubmissionStatus: { type: ['string', 'null'] },
        SubmissionDate: { type: ['string', 'null'], format: 'date-time' },
        Status: { type: 'integer' },
        CreatedBy: { type: 'integer' },
        ModifiedBy: { type: 'integer' },
        CreatedDate: { type: ['string', 'null'], format: 'date-time' },
        ModifiedDate: { type: ['string', 'null'], format: 'date-time' }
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
    return await this.query().context({ user: res, patch: true }).patch({ Status: 0, ModifiedDate: new Date().toISOString() }).where('WorkflowApproverId', id);
  }
}