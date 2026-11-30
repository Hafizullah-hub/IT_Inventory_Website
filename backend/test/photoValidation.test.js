const test = require('node:test');
const assert = require('node:assert/strict');
const { Writable } = require('node:stream');
const { uploadBuffer } = require('../src/utils/gridFsPhotos');
const {
  MAX_PHOTO_BYTES,
  MAX_PHOTOS_PER_ASSET,
  validatePhotoBuffer,
  isObjectId,
} = require('../src/utils/photoValidation');

test('photo limits stay within the product requirements', () => {
  assert.equal(MAX_PHOTO_BYTES, 5 * 1024 * 1024);
  assert.equal(MAX_PHOTOS_PER_ASSET, 5);
});

test('validates real image signatures rather than trusting MIME metadata', async () => {
  const validPng = Buffer.from(
    'iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mP8/x8AAwMCAO+/Yl8AAAAASUVORK5CYII=',
    'base64'
  );
  assert.equal((await validatePhotoBuffer(validPng)).mime, 'image/png');
  await assert.rejects(validatePhotoBuffer(Buffer.from([137, 80, 78, 71, 13, 10, 26, 10])), {
    statusCode: 415,
  });
  await assert.rejects(validatePhotoBuffer(Buffer.from('not an image')), {
    statusCode: 415,
  });
});

test('only accepts 24-character hexadecimal MongoDB ObjectIds', () => {
  assert.equal(isObjectId('507f1f77bcf86cd799439011'), true);
  assert.equal(isObjectId('not-an-id'), false);
});

test('GridFS helper streams the complete image buffer', async () => {
  const chunks = [];
  const bucket = {
    openUploadStream() {
      const stream = new Writable({
        write(chunk, encoding, callback) {
          chunks.push(Buffer.from(chunk));
          callback();
        },
      });
      stream.id = 'test-file-id';
      return stream;
    },
  };
  const expected = Buffer.from([1, 2, 3, 4]);

  const fileId = await uploadBuffer(bucket, expected, 'generated.webp', {});

  assert.equal(fileId, 'test-file-id');
  assert.deepEqual(Buffer.concat(chunks), expected);
});
