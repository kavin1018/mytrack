import { BaseModel1 } from '../db';
// import { BaseModel2 } from '../db';
// Define CodeDetail model
export default class CodeDetail extends BaseModel1 {
// export default class CodeDetail extends BaseModel {
    static tableName = 'CodeDetail';
  
    Code!: string;
    CodeCategory!: string;
    Description1!: string;
  }
