const { Readable } = require('stream');
const mongoose = require('mongoose');

const BUCKET_NAME = 'assetPhotos';

function getPhotoBucket() {
  if (!mongoose.connection.db) {
    throw new Error('MongoDB is not connected.');
  }
  return new mongoose.mongo.GridFSBucket(mongoose.connection.db, {
    bucketName: BUCKET_NAME,
  });
}

function uploadBuffer(bucket, buffer, filename, metadata) {
  return new Promise((resolve, reject) => {
    const upload = bucket.openUploadStream(filename, { metadata });
    upload.once('error', reject);
    upload.once('finish', () => resolve(upload.id));
    Readable.from([buffer]).pipe(upload);
  });
}

async function findFile(bucket, fileId) {
  const [file] = await bucket.find({ _id: new mongoose.Types.ObjectId(fileId) }).limit(1).toArray();
  return file || null;
}

async function deleteFile(bucket, fileId) {
  if (!fileId) return;
  const file = await findFile(bucket, fileId);
  if (file) await bucket.delete(file._id);
}

module.exports = { getPhotoBucket, uploadBuffer, findFile, deleteFile };
