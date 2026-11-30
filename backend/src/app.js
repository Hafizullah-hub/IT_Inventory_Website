require('dotenv').config();
const express = require('express');
const cors = require('cors');
const assetRoutes = require('./routes/assetRoutes');
const photoRoutes = require('./routes/photoRoutes');

const app = express();
const allowedOrigins = new Set(
  [
    process.env.FRONTEND_URL?.replace(/\/$/, ''),
    'http://localhost:3000',
    'http://127.0.0.1:3000',
  ].filter(Boolean)
);

function isAllowedOrigin(origin) {
  if (allowedOrigins.has(origin)) return true;
  try {
    const url = new URL(origin);
    return url.protocol === 'https:' && url.hostname.endsWith('.vercel.app');
  } catch {
    return false;
  }
}

app.use(
  cors({
    origin(origin, callback) {
      if (!origin || isAllowedOrigin(origin)) return callback(null, true);
      const error = new Error('Origin is not allowed by CORS.');
      error.statusCode = 403;
      callback(error);
    },
  })
);
app.use(express.json({ limit: '1mb' }));
app.use('/api', photoRoutes);
app.use('/api/assets', assetRoutes);
app.use((req, res) => res.status(404).json({ message: 'Route not found.' }));
app.use((err, req, res, next) => {
  if (res.headersSent) return next(err);
  if (err.name === 'MulterError') {
    const statusCode = err.code === 'LIMIT_FILE_SIZE' || err.code === 'LIMIT_FILE_COUNT'
      ? 413
      : 400;
    return res.status(statusCode).json({
      message: statusCode === 413
        ? 'Each photo must be 5 MB or smaller, with no more than 5 photos per upload.'
        : err.message,
    });
  }
  const statusCode = Number.isInteger(err.statusCode) ? err.statusCode : 500;
  if (statusCode === 500) console.error('Unhandled API error:', err);
  return res.status(statusCode).json({
    message: statusCode === 500 ? 'The server could not complete the request.' : err.message,
  });
});

module.exports = app;
