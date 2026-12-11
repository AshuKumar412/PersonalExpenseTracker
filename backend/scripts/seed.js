const path = require('path');
require('dotenv').config({ path: path.resolve(__dirname, '../.env') });

const mongoose = require('mongoose');
const connectDB = require('../src/config/db');
const User = require('../src/models/User');
const Expense = require('../src/models/Expense');

const DEMO_EMAIL = 'demo@example.com';
const DEMO_PASSWORD = 'Demo@12345';
const DEMO_BUDGET = 1200;

const SAMPLE_TEMPLATES = [
  { title: 'Grocery Store', amount: 64.5, category: 'Food' },
  { title: 'Coffee & Pastry', amount: 8.75, category: 'Food' },
  { title: 'Lunch Bowl', amount: 14.25, category: 'Food' },
  { title: 'Metro Pass', amount: 45.0, category: 'Travel' },
  { title: 'Ride Share', amount: 18.4, category: 'Travel' },
  { title: 'Electricity Bill', amount: 92.3, category: 'Bills' },
  { title: 'Internet Service', amount: 55.0, category: 'Bills' },
  { title: 'Running Shoes', amount: 89.99, category: 'Shopping' },
  { title: 'Household Supplies', amount: 34.6, category: 'Shopping' },
  { title: 'Bookstore', amount: 22.0, category: 'Other' },
];

// Build ~42 realistic expenses spread over the last 6 months
function buildDemoExpenses(userId) {
  const now = new Date();
  const items = [];

  for (let monthOffset = 5; monthOffset >= 0; monthOffset -= 1) {
    const baseYear = now.getUTCFullYear();
    const baseMonth = now.getUTCMonth() - monthOffset;

    for (let i = 0; i < 7; i += 1) {
      const template = SAMPLE_TEMPLATES[(monthOffset * 7 + i) % SAMPLE_TEMPLATES.length];
      const day = Math.min(2 + i * 4, 27);
      const date = new Date(Date.UTC(baseYear, baseMonth, day));
      // Slight variation per month so charts look natural
      const variation = ((monthOffset + i) % 3) * 4.5;
      const amount = Number((template.amount + variation).toFixed(2));

      items.push({
        user: userId,
        title: template.title,
        amount,
        category: template.category,
        date,
      });
    }
  }

  return items;
}

async function main() {
  try {
    if (process.env.NODE_ENV === 'production') {
      throw new Error('Seeding is disabled when NODE_ENV=production');
    }

    await connectDB(process.env.MONGO_URI);

    // Find or create only the demo user
    let demoUser = await User.findOne({ email: DEMO_EMAIL });
    if (!demoUser) {
      demoUser = await User.create({
        name: 'Demo User',
        email: DEMO_EMAIL,
        password: DEMO_PASSWORD,
        monthlyBudget: DEMO_BUDGET,
      });
    } else {
      demoUser.name = 'Demo User';
      demoUser.password = DEMO_PASSWORD;
      demoUser.monthlyBudget = DEMO_BUDGET;
      await demoUser.save();
    }

    // Remove only the demo user's previous expenses before seeding fresh data
    await Expense.deleteMany({ user: demoUser._id });
    const expenses = buildDemoExpenses(demoUser._id);
    await Expense.insertMany(expenses);

    console.log(`Seeded ${expenses.length} expenses for ${DEMO_EMAIL} (monthlyBudget=$${DEMO_BUDGET})`);
  } catch (error) {
    console.error('Seed failed:', error.message);
    process.exitCode = 1;
  } finally {
    if (mongoose.connection.readyState !== 0) {
      await mongoose.connection.close();
    }
  }
}

main();
