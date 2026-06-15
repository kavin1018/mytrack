import request from 'supertest';
import { expressApp } from '../src/app';

describe('Authentication', () => {
  test('Initialize', async () => {
    const response = await request(expressApp).post('/api/auth/initialize');

    // console.log(process.env.DB_HOST);

    expect(response.status).toEqual(200);
    expect(response.body.user).toBe(null);
  });
});
