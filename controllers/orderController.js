// backend/controllers/orderController.js
const Order = require('../models/Order');
const Product = require('../models/Product');

// -------------------------------------------------------
// @desc    Create a new order
// @route   POST /api/orders
// @access  Private
// -------------------------------------------------------
const createOrder = async (req, res, next) => {
  try {
    const { orderItems, shippingAddress, paymentMethod } = req.body;

    if (!orderItems || orderItems.length === 0) {
      res.status(400);
      throw new Error('No order items provided');
    }

    // Fetch real prices from DB (NEVER trust prices from the client!)
    let itemsPrice = 0;
    const validatedItems = [];

    for (const item of orderItems) {
      const product = await Product.findById(item.product);

      if (!product) {
        res.status(404);
        throw new Error(`Product ${item.product} not found`);
      }

      if (product.countInStock < item.quantity) {
        res.status(400);
        throw new Error(`${product.name} is out of stock`);
      }

      validatedItems.push({
        product: product._id,
        name: product.name,
        image: product.images[0]?.url || '',
        price: product.price, // Use DB price, not client price
        quantity: item.quantity,
      });

      itemsPrice += product.price * item.quantity;
    }

    // Business logic for shipping and tax
    const shippingPrice = itemsPrice > 100 ? 0 : 10; // Free shipping over $100
    const taxPrice = Number((0.1 * itemsPrice).toFixed(2)); // 10% tax
    const totalPrice = itemsPrice + shippingPrice + taxPrice;

    const order = await Order.create({
      user: req.user.id,
      orderItems: validatedItems,
      shippingAddress,
      paymentMethod,
      itemsPrice,
      shippingPrice,
      taxPrice,
      totalPrice,
    });

    // Decrease stock for each product ordered
    for (const item of validatedItems) {
      await Product.findByIdAndUpdate(item.product, {
        $inc: { countInStock: -item.quantity }, // $inc decrements by quantity
      });
    }

    res.status(201).json({
      success: true,
      message: 'Order placed successfully',
      data: order,
    });
  } catch (error) {
    next(error);
  }
};

// -------------------------------------------------------
// @desc    Get logged-in user's orders
// @route   GET /api/orders/myorders
// @access  Private
// -------------------------------------------------------
const getMyOrders = async (req, res, next) => {
  try {
    const orders = await Order.find({ user: req.user.id })
      .sort({ createdAt: -1 })
      .populate('orderItems.product', 'name images');

    res.json({
      success: true,
      count: orders.length,
      data: orders,
    });
  } catch (error) {
    next(error);
  }
};

// -------------------------------------------------------
// @desc    Get a single order by ID
// @route   GET /api/orders/:id
// @access  Private
// -------------------------------------------------------
const getOrderById = async (req, res, next) => {
  try {
    const order = await Order.findById(req.params.id)
      .populate('user', 'name email')
      .populate('orderItems.product', 'name images');

    if (!order) {
      res.status(404);
      throw new Error('Order not found');
    }

    // Users can only see their own orders (admins can see any)
    if (
      order.user._id.toString() !== req.user.id.toString() &&
      req.user.role !== 'admin'
    ) {
      res.status(403);
      throw new Error('Not authorized to view this order');
    }

    res.json({ success: true, data: order });
  } catch (error) {
    next(error);
  }
};

// -------------------------------------------------------
// @desc    Update order status (Admin)
// @route   PUT /api/orders/:id/status
// @access  Private/Admin
// -------------------------------------------------------
const updateOrderStatus = async (req, res, next) => {
  try {
    const { status } = req.body;
    const order = await Order.findById(req.params.id);

    if (!order) {
      res.status(404);
      throw new Error('Order not found');
    }

    order.status = status;

    if (status === 'delivered') {
      order.isDelivered = true;
      order.deliveredAt = Date.now();
    }

    const updated = await order.save();
    res.json({ success: true, message: 'Order status updated', data: updated });
  } catch (error) {
    next(error);
  }
};

// -------------------------------------------------------
// @desc    Get ALL orders (Admin)
// @route   GET /api/orders
// @access  Private/Admin
// -------------------------------------------------------
const getAllOrders = async (req, res, next) => {
  try {
    const orders = await Order.find({})
      .populate('user', 'name email')
      .sort({ createdAt: -1 });

    // Calculate total revenue
    const totalRevenue = orders
      .filter((o) => o.isPaid)
      .reduce((acc, o) => acc + o.totalPrice, 0);

    res.json({
      success: true,
      count: orders.length,
      totalRevenue,
      data: orders,
    });
  } catch (error) {
    next(error);
  }
};

module.exports = {
  createOrder,
  getMyOrders,
  getOrderById,
  updateOrderStatus,
  getAllOrders,
};