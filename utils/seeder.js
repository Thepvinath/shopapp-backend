// backend/utils/seeder.js
// Run with: node utils/seeder.js
const dotenv = require('dotenv');
dotenv.config({ path: './.env' });

const connectDB = require('../config/db');
const User      = require('../models/User');
const Product   = require('../models/Product');

const sampleUsers = [
  {
    name:     'Admin User',
    email:    'admin@shopapp.com',
    password: 'admin123456',
    role:     'admin',
  },
  {
    name:     'John Doe',
    email:    'john@example.com',
    password: 'john123456',
    role:     'user',
  },
];

const sampleProducts = [
  {
    name:          'Wireless Bluetooth Headphones',
    description:   'Premium sound quality with 40hr battery life and noise cancellation.',
    price:         79.99,
    originalPrice: 129.99,
    category:      'Electronics',
    brand:         'SoundMax',
    countInStock:  50,
    images:        [{ url: 'https://placehold.co/600x400?text=Headphones', alt: 'Headphones' }],
    isFeatured:    true,
    tags:          ['audio', 'wireless', 'sale'],
  },
  {
    name:          "Men's Classic White T-Shirt",
    description:   '100% cotton, breathable fabric, available in all sizes.',
    price:         19.99,
    originalPrice: 29.99,
    category:      'Clothing',
    brand:         'UrbanWear',
    countInStock:  200,
    images:        [{ url: 'https://placehold.co/600x400?text=T-Shirt', alt: 'T-Shirt' }],
    isFeatured:    false,
    tags:          ['clothing', 'casual'],
  },
  {
    name:          'JavaScript: The Definitive Guide',
    description:   'Master JavaScript with this comprehensive 700-page guide.',
    price:         45.00,
    originalPrice: 60.00,
    category:      'Books',
    brand:         "O'Reilly",
    countInStock:  30,
    images:        [{ url: 'https://placehold.co/600x400?text=JS+Book', alt: 'JS Book' }],
    isFeatured:    true,
    tags:          ['programming', 'javascript'],
  },
  {
    name:          'Smart Watch Series 5',
    description:   'Track fitness, receive notifications, and more with this sleek smartwatch.',
    price:         199.99,
    originalPrice: 249.99,
    category:      'Electronics',
    brand:         'TechBand',
    countInStock:  75,
    images:        [{ url: 'https://placehold.co/600x400?text=SmartWatch', alt: 'Smart Watch' }],
    isFeatured:    true,
    tags:          ['wearable', 'fitness', 'sale'],
  },
  {
    name:          'Yoga Mat Premium',
    description:   'Non-slip, eco-friendly yoga mat with carrying strap.',
    price:         35.00,
    originalPrice: 50.00,
    category:      'Sports',
    brand:         'FlexFit',
    countInStock:  100,
    images:        [{ url: 'https://placehold.co/600x400?text=Yoga+Mat', alt: 'Yoga Mat' }],
    isFeatured:    false,
    tags:          ['sports', 'yoga', 'fitness'],
  },
  {
    name:          'Coffee Maker Deluxe',
    description:   'Brew perfect coffee every morning with programmable settings.',
    price:         89.99,
    originalPrice: 120.00,
    category:      'Home & Garden',
    brand:         'BrewMaster',
    countInStock:  40,
    images:        [{ url: 'https://placehold.co/600x400?text=Coffee+Maker', alt: 'Coffee Maker' }],
    isFeatured:    false,
    tags:          ['kitchen', 'coffee', 'home'],
  },
];

const seedDB = async () => {
  try {
    await connectDB();

    // Clear all existing data
    await User.deleteMany();
    await Product.deleteMany();
    console.log('Old data cleared');

    // Create users
    const createdUsers = await User.create(sampleUsers);
    const adminUser    = createdUsers[0];
    console.log(`Created ${createdUsers.length} users`);

    // Attach admin ID to every product
    const productsWithUser = sampleProducts.map((p) => ({
      ...p,
      user: adminUser._id,
    }));

    await Product.create(productsWithUser);
    console.log(`Created ${sampleProducts.length} products`);

    console.log('\n✅ Database seeded successfully!');
    console.log('─────────────────────────────────');
    console.log('Admin credentials:');
    console.log('  Email:    admin@shopapp.com');
    console.log('  Password: admin123456');
    console.log('─────────────────────────────────');
    process.exit();
  } catch (error) {
    console.error('Seeder error:', error);
    process.exit(1);
  }
};

seedDB();