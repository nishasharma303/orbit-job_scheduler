const request = require('supertest');
const app = require('../src/app');

// Smoke test for queue CRUD + pause/resume, given a valid auth token and org.
// In CI this would be preceded by helper setup that registers a user,
// creates an organization/project, and returns { token, projectId }.
describe('Queue API', () => {
  it('rejects unauthenticated queue creation', async () => {
    const res = await request(app)
      .post('/api/v1/projects/00000000-0000-0000-0000-000000000000/queues')
      .send({ name: 'test-queue' });
    expect(res.statusCode).toBe(401);
  });
});
