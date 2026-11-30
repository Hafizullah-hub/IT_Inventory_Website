const express = require('express');
const multer = require('multer');
const { rateLimit } = require('express-rate-limit');
const assetController = require('../controllers/assetController');
const {
  MAX_PHOTO_BYTES,
  MAX_PHOTOS_PER_ASSET,
  ALLOWED_CONTENT_TYPES,
  isObjectId,
} = require('../utils/photoValidation');

const router = express.Router();
const uploadLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  limit: 20,
  standardHeaders: 'draft-8',
  legacyHeaders: false,
  message: { message: 'Too many photo uploads. Please wait before trying again.' },
});
const upload = multer({
  storage: multer.memoryStorage(),
  limits: { fileSize: MAX_PHOTO_BYTES, files: MAX_PHOTOS_PER_ASSET },
  fileFilter(req, file, callback) {
    if (!ALLOWED_CONTENT_TYPES.has(file.mimetype)) {
      const error = new Error('Choose a JPG, PNG, or WEBP image.');
      error.statusCode = 415;
      callback(error);
      return;
    }
    callback(null, true);
  },
});

function validateAssetId(req, res, next) {
  if (!isObjectId(req.params.id)) {
    return res.status(400).json({ message: 'Invalid asset ID.' });
  }
  next();
}

router.post(
  '/assets/:id/photos',
  validateAssetId,
  uploadLimiter,
  upload.array('photos', MAX_PHOTOS_PER_ASSET),
  assetController.uploadAssetPhotos
);
router.patch(
  '/assets/:id/photos/:fileId/primary',
  validateAssetId,
  assetController.setPrimaryAssetPhoto
);
router.delete(
  '/assets/:id/photos/:fileId',
  validateAssetId,
  assetController.deleteAssetPhoto
);
router.get('/photos/:fileId', assetController.getPhoto);

module.exports = router;
