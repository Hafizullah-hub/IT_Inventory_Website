const test = require('node:test');
const assert = require('node:assert/strict');
const mongoose = require('mongoose');
const { PassThrough, Readable } = require('node:stream');
const Asset = require('../src/models/Asset');
const { getPhoto, updateAsset } = require('../src/controllers/assetController');

test('asset updates preserve the lowercase photo content type', async () => {
  const originalFindOneAndUpdate = Asset.findOneAndUpdate;
  let responseStatus = 200;
  let responseBody;

  Asset.findOneAndUpdate = (filter, update) => ({
    lean: async () => {
      const asset = new Asset({ documentId: filter.documentId, ...update.$set });
      await asset.validate();
      return asset.toObject();
    },
  });

  const response = {
    status(code) {
      responseStatus = code;
      return this;
    },
    json(body) {
      responseBody = body;
      return this;
    },
  };

  try {
    await updateAsset(
      {
        params: { id: 'IT-LAP-2025-009' },
        body: {
          photos: [
            {
              fileId: '507f1f77bcf86cd799439011',
              thumbFileId: '507f1f77bcf86cd799439012',
              filename: 'generated.webp',
              contentType: 'image/webp',
              isPrimary: true,
            },
          ],
        },
      },
      response
    );

    assert.equal(responseStatus, 200);
    assert.equal(responseBody.data.photos[0].contentType, 'image/webp');
  } finally {
    Asset.findOneAndUpdate = originalFindOneAndUpdate;
  }
});

test('GridFS photo responses are cacheable and support conditional requests', async () => {
  const originalDb = mongoose.connection.db;
  const originalMongo = mongoose.mongo;
  const photoId = new mongoose.Types.ObjectId('507f1f77bcf86cd799439011');
  const photoBytes = Buffer.from('webp image bytes');
  let downloadCount = 0;
  const bucket = {
    find: () => ({
      limit: () => ({
        toArray: async () => [{ _id: photoId, metadata: { contentType: 'image/webp' } }],
      }),
    }),
    openDownloadStream: () => {
      downloadCount += 1;
      return Readable.from([photoBytes]);
    },
  };
  const headers = {};
  const response = new PassThrough();
  response.set = (values) => {
    Object.assign(headers, values);
    return response;
  };
  response.status = (code) => {
    response.statusCode = code;
    return response;
  };

  mongoose.connection.db = {};
  mongoose.mongo = {
    ...originalMongo,
    GridFSBucket: function GridFSBucket() {
      return bucket;
    },
  };

  try {
    const chunks = [];
    response.on('data', (chunk) => chunks.push(chunk));
    const finished = new Promise((resolve, reject) => {
      response.once('finish', resolve);
      response.once('error', reject);
    });

    await getPhoto(
      { params: { fileId: String(photoId) }, fresh: false },
      response,
      (error) => {
        throw error;
      }
    );
    await finished;

    assert.equal(headers['Content-Type'], 'image/webp');
    assert.equal(headers['Cache-Control'], 'public, max-age=31536000, immutable');
    assert.equal(headers.ETag, `"${photoId}"`);
    assert.deepEqual(Buffer.concat(chunks), photoBytes);

    const conditionalResponse = {
      set(values) {
        Object.assign(headers, values);
        return this;
      },
      status(code) {
        this.statusCode = code;
        return this;
      },
      end() {
        this.ended = true;
      },
    };

    await getPhoto(
      { params: { fileId: String(photoId) }, fresh: true },
      conditionalResponse,
      (error) => {
        throw error;
      }
    );

    assert.equal(conditionalResponse.statusCode, 304);
    assert.equal(conditionalResponse.ended, true);
    assert.equal(downloadCount, 1);
  } finally {
    mongoose.connection.db = originalDb;
    mongoose.mongo = originalMongo;
  }
});
