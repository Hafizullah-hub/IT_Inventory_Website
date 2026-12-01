const test = require('node:test');
const assert = require('node:assert/strict');
const Asset = require('../src/models/Asset');
const { updateAsset } = require('../src/controllers/assetController');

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
