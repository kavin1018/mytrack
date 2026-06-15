import { Model } from 'objection';
import { knexDB1, knexDB2, knexDB3,knexDB4,knexDB5,knexDB6,knexDB7,knexDB8,knexDB9 } from './knex';

class BaseModel1 extends Model {
  static knex() {
    return knexDB1;
  }
}

class BaseModel2 extends Model {
  static knex() {
    return knexDB2;
  }
}

// class BaseModel3 extends Model {
//   static knex() {
//     return knexDB3;
//   }
// }

class BaseModel4 extends Model {
  static knex() {
    return knexDB4;
  }
}
// class BaseModel5 extends Model {
//   static knex() {
//     return knexDB5;
//   }
// }
class BaseModel6 extends Model {
  static knex() {
    return knexDB6;
  }
}
class BaseModel7 extends Model {
  static knex() {
    return knexDB7;
  }
}
class BaseModel8 extends Model {
  static knex() {
    return knexDB8;
  }
}
class BaseModel9 extends Model {
  static knex() {
    return knexDB9;
  }
}
// export { BaseModel1, BaseModel2, BaseModel3, BaseModel4, BaseModel5,BaseModel6,BaseModel7,BaseModel8 };
export { BaseModel1, BaseModel2, BaseModel4, BaseModel6,BaseModel7,BaseModel8,BaseModel9 };