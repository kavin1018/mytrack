// src/knex.ts

import Knex from 'knex';
import knexConfig, { KnexConfig } from './database/knexfile'; // Adjust path as necessary

// Example error handling
const knexDB1Config = knexConfig['development_db1'];
const knexDB2Config = knexConfig['development_db2'];
const knexDB3Config = knexConfig['development_db3'];
const knexDB4Config = knexConfig['development_db4'];
const knexDB5Config = knexConfig['development_db5'];
const knexDB6Config = knexConfig['development_db6'];
const knexDB7Config = knexConfig['development_db7'];
const knexDB8Config = knexConfig['development_db8'];
const knexDB9Config = knexConfig['development_db9'];

if (!knexDB1Config || !knexDB2Config || !knexDB3Config || !knexDB4Config || !knexDB5Config || !knexDB6Config || !knexDB7Config || !knexDB8Config || !knexDB9Config) {
  throw new Error('Knex configuration not found');
}

const knexDB1 = Knex<KnexConfig>(knexDB1Config);
const knexDB2 = Knex<KnexConfig>(knexDB2Config);
const knexDB3 = Knex<KnexConfig>(knexDB3Config);
const knexDB4 = Knex<KnexConfig>(knexDB4Config);
const knexDB5 = Knex<KnexConfig>(knexDB5Config);
const knexDB6 = Knex<KnexConfig>(knexDB6Config);
const knexDB7 = Knex<KnexConfig>(knexDB7Config);
const knexDB8 = Knex<KnexConfig>(knexDB8Config);
const knexDB9 = Knex<KnexConfig>(knexDB9Config);

export { knexDB1, knexDB2, knexDB3, knexDB4, knexDB5, knexDB6, knexDB7, knexDB8, knexDB9 };