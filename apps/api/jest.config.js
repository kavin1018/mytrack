/** @type {import('ts-jest/dist/types').InitialOptionsTsJest} */
module.exports = {
  preset: 'ts-jest',
  testEnvironment: 'node',
  transform: {
    '^.+\\.ts?$': 'ts-jest',
  },
  transformIgnorePatterns: ['<rootDir>/node_modules/'],
  moduleNameMapper: {
    '@root/(.*)': '<rootDir>/src/$1',
    '@utils/(.*)': '<rootDir>/src/utils/$1',
    '@models/(.*)': '<rootDir>/src/models/$1',
    '@config/(.*)': '<rootDir>/src/config/$1',
    '@modules/(.*)': '<rootDir>/src/modules/$1',
    '@services/(.*)': '<rootDir>/src/services/$1',
    '@constants/(.*)': '<rootDir>/src/constants/$1',
    '@controllers/(.*)': '<rootDir>/src/controllers/$1',
    '@middlewares/(.*)': '<rootDir>/src/middlewares/$1',
  },
  globalSetup: '<rootDir>/__tests__/setupEnv.test.ts',
  testPathIgnorePatterns: ['<rootDir>/__tests__/setupEnv.test.ts'],
};
