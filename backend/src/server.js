// backend/src/server.js
require('dotenv').config();
const mongoose = require('mongoose');
const app = require('./app');

async function start() {
  try {
    await mongoose.connect(process.env.MONGODB_URI || 'mongodb://localhost:27017/it_inventory');
    console.log('MongoDB Connected');
  } catch (err) {
    console.error('MongoDB Connection Error:', err);
    process.exitCode = 1;
    return;
  }

  const port = process.env.PORT || 5000;
  app.listen(port, () => console.log(`Server running on port ${port}`));
}

if (require.main === module) start();

module.exports = app;
