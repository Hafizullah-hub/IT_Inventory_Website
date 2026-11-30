const test = require('node:test');
const assert = require('node:assert/strict');
const request = require('supertest');
const app = require('../src/app');

test('photo upload rejects invalid asset IDs before parsing files or querying MongoDB', async () => {
  const response = await request(app)
    .post('/api/assets/not-an-object-id/photos')
    .attach('photos', Buffer.from('fake image'), 'photo.jpg');

  assert.equal(response.status, 400);
  assert.deepEqual(response.body, { message: 'Invalid asset ID.' });
});

test('photo upload rejects unsupported claimed file types', async () => {
  const response = await request(app)
    .post('/api/assets/507f1f77bcf86cd799439011/photos')
    .attach('photos', Buffer.from('not an image'), { filename: 'photo.txt', contentType: 'text/plain' });

  assert.equal(response.status, 415);
  assert.match(response.body.message, /JPG, PNG, or WEBP/);
});
