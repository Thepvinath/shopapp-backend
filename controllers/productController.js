// backend/controllers/productController.js
const Product = require('../models/Product');

// -------------------------------------------------------
// @desc    Get all products (with search, filter, pagination)
// @route   GET /api/products
// @access  Public
// -------------------------------------------------------
const getProducts = async (req, res, next) => {
  try {
    const {
      keyword,    // search term
      category,   // filter by category
      minPrice,   // price range
      maxPrice,
      sortBy,     // sort field
      order,      // asc or desc
      page = 1,
      limit = 12,
    } = req.query;

    // Build the filter object dynamically
    const filter = {};

    // Text search using MongoDB $text index
    if (keyword) {
      filter.$text = { $search: keyword };
    }

    if (category) {
      filter.category = category;
    }

    // Price range filter
    if (minPrice || maxPrice) {
      filter.price = {};
      if (minPrice) filter.price.$gte = Number(minPrice); // greater than or equal
      if (maxPrice) filter.price.$lte = Number(maxPrice); // less than or equal
    }

    // Sorting
    const sortOptions = {};
    if (sortBy) {
      sortOptions[sortBy] = order === 'desc' ? -1 : 1;
    } else {
      sortOptions.createdAt = -1; // Default: newest first
    }

    // Pagination math
    const pageNum = Number(page);
    const limitNum = Number(limit);
    const skip = (pageNum - 1) * limitNum;

    // Run the query
    const [products, total] = await Promise.all([
      Product.find(filter)
        .sort(sortOptions)
        .skip(skip)
        .limit(limitNum)
        .populate('user', 'name email'), // Replace user ID with actual name/email
      Product.countDocuments(filter),
    ]);

    res.json({
      success: true,
      count: products.length,
      total,
      pages: Math.ceil(total / limitNum),
      currentPage: pageNum,
      data: products,
    });
  } catch (error) {
    next(error);
  }
};

// -------------------------------------------------------
// @desc    Get a single product by ID
// @route   GET /api/products/:id
// @access  Public
// -------------------------------------------------------
const getProductById = async (req, res, next) => {
  try {
    const product = await Product.findById(req.params.id)
      .populate('user', 'name email')
      .populate('reviews.user', 'name profileImage');

    if (!product) {
      res.status(404);
      throw new Error('Product not found');
    }

    res.json({ success: true, data: product });
  } catch (error) {
    next(error);
  }
};

// -------------------------------------------------------
// @desc    Create a product (Admin only)
// @route   POST /api/products
// @access  Private/Admin
// -------------------------------------------------------
const createProduct = async (req, res, next) => {
  try {
    // Attach the logged-in admin's ID as the product creator
    req.body.user = req.user.id;

    const product = await Product.create(req.body);

    res.status(201).json({
      success: true,
      message: 'Product created successfully',
      data: product,
    });
  } catch (error) {
    next(error);
  }
};

// -------------------------------------------------------
// @desc    Update a product (Admin only)
// @route   PUT /api/products/:id
// @access  Private/Admin
// -------------------------------------------------------
const updateProduct = async (req, res, next) => {
  try {
    let product = await Product.findById(req.params.id);

    if (!product) {
      res.status(404);
      throw new Error('Product not found');
    }

    // { new: true } returns the updated document, not the old one
    // { runValidators: true } runs schema validation on update
    product = await Product.findByIdAndUpdate(req.params.id, req.body, {
      new: true,
      runValidators: true,
    });

    res.json({
      success: true,
      message: 'Product updated successfully',
      data: product,
    });
  } catch (error) {
    next(error);
  }
};

// -------------------------------------------------------
// @desc    Delete a product (Admin only)
// @route   DELETE /api/products/:id
// @access  Private/Admin
// -------------------------------------------------------
const deleteProduct = async (req, res, next) => {
  try {
    const product = await Product.findById(req.params.id);

    if (!product) {
      res.status(404);
      throw new Error('Product not found');
    }

    await product.deleteOne();

    res.json({
      success: true,
      message: 'Product deleted successfully',
    });
  } catch (error) {
    next(error);
  }
};

// -------------------------------------------------------
// @desc    Add a review to a product
// @route   POST /api/products/:id/reviews
// @access  Private
// -------------------------------------------------------
const addReview = async (req, res, next) => {
  try {
    const { rating, comment } = req.body;
    const product = await Product.findById(req.params.id);

    if (!product) {
      res.status(404);
      throw new Error('Product not found');
    }

    // Prevent user from reviewing the same product twice
    const alreadyReviewed = product.reviews.find(
      (r) => r.user.toString() === req.user.id.toString()
    );
    if (alreadyReviewed) {
      res.status(400);
      throw new Error('You have already reviewed this product');
    }

    const review = {
      user: req.user.id,
      name: req.user.name,
      rating: Number(rating),
      comment,
    };

    product.reviews.push(review);
    product.numReviews = product.reviews.length;

    // Recalculate average rating
    product.rating =
      product.reviews.reduce((acc, r) => acc + r.rating, 0) /
      product.reviews.length;

    await product.save();

    res.status(201).json({
      success: true,
      message: 'Review added successfully',
    });
  } catch (error) {
    next(error);
  }
};

module.exports = {
  getProducts,
  getProductById,
  createProduct,
  updateProduct,
  deleteProduct,
  addReview,
};