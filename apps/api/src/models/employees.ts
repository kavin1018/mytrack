import { BaseModel1 } from '../db';
// import { BaseModel2 } from '../db';

import CodeDetail from './codeDetails';
import CostCentre from './costCentres';
import moment from 'moment-timezone';

export default class Employee extends BaseModel1 {
// export default class Employee extends BaseModel2 {
  static get tableName(): string {
    return 'Employee';
  }

  static get idColumn(): string {
    return 'EmployeeId';
  }

  // static get modifiers() {
  //   return {
  //     notDeleted(query) {
  //       query.where('Status','Active');
  //     }
  //   };
  // }


  EmployeeId!: number;
  EmployeeNo!: string;
  Name!: string;
  NTAccount!: string;
  Email!: string;
  Grade!: string;
  DesignationCode!: string;
  DepartmentCode!: string;
  CostCentreCode!: string;
  eType!: string; // employee type  
  eGroup!: string;
  eMStatus!: string;
  DateJoin!: Date;
  DateEnd!: Date;
  eReliginCode!: string;
  SexCode!: string;
  Status!: string;
  sFTPActive!: number;
  DivisionCode!: string;
  Division!: string;
  Department!: string;
  Group!: string;
  EType!: string;
  SAPDName!: string;
  SAPDCode!: string;
  CosetCentreCodeNew!: string;
  CostCentreName!: string;
  StaffType!: number;
  // CreatedBy!: number;
  // ModifiedBy!: number;
  // CreatedDate!: string;
  // ModifiedDate!: string;

     static get jsonSchema() {
    return {
      type: 'object',
      // required: ['EmployeeNo','Name','Grade','DesignationCode','DepartmentCode','CostCentreCode'],
      properties: {
        EmployeeId: { type: 'integer' },
        EmployeeNo: { type: 'integer'},
        Name: { type: 'string', minLength: 1, maxLength: 255 },
        Grade: { type: 'string' },
        DesignationCode: { type: 'string' },
        DepartmentCode: { type: 'string' },
        CostCentreCode: { type: 'string' },
        DateJoin: { type: 'date' },
        DateEnd: { type: 'date' },
        eReliginCode: { type: 'string' },
        EType: { type: 'string' },
        StaffType: { type: 'integer' },
        Group: { type: 'string' },
        DivisionCode: { type: 'string' },
        Department: { type: 'string' },
        SAPDCode: { type: 'string' },
        SAPDName: { type: 'string' },
        CostCentreCodeNew: { type: 'string'},
        // Status: { type: 'string' },
        // CreatedBy: { type: 'integer' },
        // ModifiedBy: { type: 'integer' },
        // CreatedDate: { type: 'string', format: 'date-time' },
        // ModifiedDate: { type: 'string', format: 'date-time' },
      }
    };
  }

  static relationMappings = {
    Designation: {
      relation: BaseModel1.BelongsToOneRelation,
      // relation: BaseModel2.BelongsToOneRelation,
      modelClass: CodeDetail,
      join: {
        from: 'Employee.DesignationCode',
        to: 'CodeDetail.Code',
      }
    },
    CostCentre: {
      relation: BaseModel1.BelongsToOneRelation,
      // relation: BaseModel2.BelongsToOneRelation,
      modelClass: CostCentre,
      join: {
        from: 'Employee.CostCentreCode',
        to: 'CostCentre.CostCentreCode'
      }
    },
    Department: {
      relation: BaseModel1.BelongsToOneRelation,
      // relation: BaseModel2.BelongsToOneRelation,
      modelClass: CodeDetail,
      join: {
        from: 'Employee.DepartmentCode',
        to: 'CodeDetail.Code',
      }
    },
  };

}
