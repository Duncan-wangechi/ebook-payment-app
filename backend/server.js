const express = require('express');
const cors = require('cors');
const dotenv = require('dotenv');
const path = require('path');
const mongoose = require('mongoose');

const ebookRoutes = require('./routes/ebookRoutes');

dotenv.config();

const app = express();
app.use(cors());
app.use(express.json({ limit: '10mb' }));
app.use(express.urlencoded({ extended: true }));

// Serve frontend static files
app.use(express.static(path.join(__dirname, '../frontend')));
app.use('/api/ebooks', ebookRoutes);

app.get('*', (req, res) => {
  // If an API route was requested and not matched, let routes return 404
  if (req.path.startsWith('/api/')) return res.status(404).json({ success: false, message: 'API route not found' });
  res.sendFile(path.join(__dirname, '../frontend/index.html'));
});

app.get('/', (req, res) => {
  res.status(200).json({
    message: 'E-book payment app is running',
    endpoints: [
      '/api/ebooks/purchase',
      '/api/ebooks/callback',
      '/api/ebooks/status/:orderId',
      '/api/ebooks/download/:token',
      '/api/ebooks/download-file'
    ]
  });
});

// Optional MongoDB connection when MONGO_URI is provided
const mongoUri = process.env.MONGO_URI;
if (mongoUri) {
  mongoose.connect(mongoUri, { useNewUrlParser: true, useUnifiedTopology: true })
    .then(() => console.log('✅ Connected to MongoDB'))
    .catch((err) => console.error('❌ MongoDB connection error:', err));
} else {
  console.log('ℹ️ No MONGO_URI provided — using local JSON order store');
}

app.use((error, req, res, next) => {
  console.error('Server error:', error);
  res.status(500).json({
    success: false,
    message: 'Internal server error',
    error: error.message
  });
});

const PORT = process.env.PORT || 5000;
app.listen(PORT, () => {
  console.log(`🚀 E-book payment app running on port ${PORT}`);
});
