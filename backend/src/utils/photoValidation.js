const MAX_PHOTO_BYTES = 5 * 1024 * 1024;
const MAX_PHOTOS_PER_ASSET = 5;
const ALLOWED_CONTENT_TYPES = new Set(['image/jpeg', 'image/png', 'image/webp']);

async function validatePhotoBuffer(buffer) {
  if (!Buffer.isBuffer(buffer) || buffer.length === 0) {
    const error = new Error('The uploaded image is empty or invalid.');
    error.statusCode = 400;
    throw error;
  }

  const { fileTypeFromBuffer } = await import('file-type');
  let detected;
  try {
    detected = await fileTypeFromBuffer(buffer);
  } catch (error) {
    if (error.name !== 'EndOfStreamError') throw error;
  }
  if (!detected || !ALLOWED_CONTENT_TYPES.has(detected.mime)) {
    const error = new Error('Choose a valid JPG, PNG, or WEBP image.');
    error.statusCode = 415;
    throw error;
  }
  return detected;
}

function isObjectId(value) {
  return typeof value === 'string' && /^[a-f\d]{24}$/i.test(value);
}

module.exports = {
  MAX_PHOTO_BYTES,
  MAX_PHOTOS_PER_ASSET,
  ALLOWED_CONTENT_TYPES,
  validatePhotoBuffer,
  isObjectId,
};
