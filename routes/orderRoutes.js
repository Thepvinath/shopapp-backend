// backend/routes/orderRoutes.js
const express = require('express');
const router = express.Router();
const {
  createOrder,
  getMyOrders,
  getOrderById,
  updateOrderStatus,
  getAllOrders,
} = require('../controllers/orderController');

const { protect, admin } = require('../middleware/authMiddleware');

// All order routes require login
router.use(protect);

router.post('/', createOrder);
router.get('/myorders', getMyOrders); // Must come BEFORE /:id
router.get('/:id', getOrderById);

// Admin only
router.get('/', admin, getAllOrders);
router.put('/:id/status', admin, updateOrderStatus);

module.exports = router;