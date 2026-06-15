import { BaseModel2 } from '../db';


export default class Group extends BaseModel2 {
  static get tableName(): string {
    return 'Groups';
  }

  static get idColumn(): string {
    return 'ID';
  }

  // static get modifiers() {
  //   return {
  //     notDeleted(query) {
  //       query.where('Status','Active');
  //     }
  //   };
  // }

  ID!: string;
  EmployeeId!: number;
  Group!: string;
  StartDate!: string;
  EndDate!: string;
  ModifiedOn!: string;

     static get jsonSchema() {
    return {
      type: 'object',
      required: ['EmployeeId'],
      properties: {
        ID: { type: 'string' },
        EmployeeId: { type: 'integer' },
        Group: { type: 'string' },
        StartDate: { type: 'string' },
        EndDate: { type: 'string' },
        ModifiedOn: { type: 'string' }
      }
    };
  }


}
