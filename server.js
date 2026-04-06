// backend/server.js
const dotenv = require('dotenv');
dotenv.config();

const express = require('express');
const cors = require('cors');
const connectDB = require('./config/db');
const { notFound, errorHandler } = require('./middleware/errorMiddleware');

const authRoutes = require('./routes/authRoutes');
const productRoutes = require('./routes/productRoutes');
const orderRoutes = require('./routes/orderRoutes');

const app = express();

// ── CORS — allow both local and production frontend ──
const allowedOrigins = [
  'http://localhost:5173',
  'http://localhost:5174',
  process.env.CLIENT_URL, // URL ของหน้าเว็บคุณบน Vercel
].filter(Boolean);

app.use(cors({
  origin: (origin, callback) => {
    // ยอมรับ requests ที่ไม่มี origin (เช่น Postman หรือ Mobile Apps)
    if (!origin) return callback(null, true);
    
    if (allowedOrigins.includes(origin)) {
      callback(null, true);
    } else {
      callback(new Error('Not allowed by CORS'));
    }
  },
  credentials: true,
}));

app.use(express.json());
app.use(express.urlencoded({ extended: true }));

// ── Routes ──────────────────────────────────────────────
app.get('/', (req, res) => {
  res.json({ message: '🛒 ShopApp API is running!' });
});

app.get('/api', (req, res) => {
  res.json({
    message: '🛒 ShopApp API',
    version: '1.0.0',
    endpoints: {
      health: 'GET /api/health',
      auth: 'POST /api/auth/register | POST /api/auth/login',
      products: 'GET /api/products | GET /api/products/:id',
      orders: 'POST /api/orders | GET /api/orders/myorders',
    },
  });
});

app.get('/api/health', (req, res) => {
  res.json({
    status: 'ok',
    message: '🛒 ShopApp API is healthy',
    environment: process.env.NODE_ENV,
    timestamp: new Date().toISOString(),
  });
});

app.use('/api/auth', authRoutes);
app.use('/api/products', productRoutes);
app.use('/api/orders', orderRoutes);

// ── Error Handlers (ต้องอยู่ล่างสุดเสมอ) ───────────────
app.use(notFound);
app.use(errorHandler);

// ── Start Server ────────────────────────────────────────
const PORT = process.env.PORT || 5000;

connectDB().then(() => {
  app.listen(PORT, () => {
    console.log(`\n🚀 Server running on http://localhost:${PORT}`);
    console.log(`📡 API Docs: http://localhost:${PORT}/api`);
    console.log(`🌍 Environment: ${process.env.NODE_ENV || 'development'}`);
  });
});