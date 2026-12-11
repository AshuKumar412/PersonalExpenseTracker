const path = require('path');
require('dotenv').config({ path: path.resolve(__dirname, '../.env') });

const mongoose = require('mongoose');
const connectDB = require('../src/config/db');
const User = require('../src/models/User');
const Expense = require('../src/models/Expense');

function shortenId(id) {
  const str = String(id || '');
  return str.length > 10 ? `${str.slice(0, 6)}...${str.slice(-4)}` : str;
}

async function main() {
  const useTestDb = process.argv.includes('--test');
  const uri = useTestDb ? process.env.TEST_MONGO_URI : process.env.MONGO_URI;
  const targetLabel = useTestDb ? 'TEST_MONGO_URI' : 'MONGO_URI';

  const failures = [];

  try {
    const conn = await connectDB(uri);
    const collections = await conn.db.listCollections().toArray();
    const collectionNames = collections.map((c) => c.name).sort();

    console.log('1. Connection OK');
    console.log(`   Target: ${targetLabel}`);
    console.log(`   Database: ${conn.name}`);
    console.log(`   Collections: ${collectionNames.join(', ') || '(none)'}`);

    // 2. Counts
    const [userCount, expenseCount] = await Promise.all([
      User.countDocuments(),
      Expense.countDocuments(),
    ]);
    console.log(`\n2. Counts: users=${userCount}, expenses=${expenseCount}`);

    // 3. Indexes
    const [userIndexes, expenseIndexes] = await Promise.all([
      User.collection.indexes(),
      Expense.collection.indexes(),
    ]);
    const hasUniqueEmailIndex = userIndexes.some(
      (idx) => idx.key && idx.key.email === 1 && idx.unique === true
    );
    if (!hasUniqueEmailIndex) {
      failures.push('Users collection is missing a unique index on email');
    }
    console.log('\n3. Indexes:');
    console.log(
      `   users: ${userIndexes.map((i) => `${i.name}${i.unique ? ' (unique)' : ''}`).join(', ')}`
    );
    console.log(
      `   expenses: ${expenseIndexes.map((i) => i.name).join(', ')}`
    );
    console.log(`   Unique email index: ${hasUniqueEmailIndex ? 'PASS' : 'FAIL'}`);

    // 4. Users check (bcrypt hash prefix + no duplicate emails)
    const users = await User.find({}, { email: 1, password: 1 }).lean();
    const badHashes = users.filter(
      (u) => typeof u.password !== 'string' || !u.password.startsWith('$2')
    );
    const sampleHash = users.find((u) => typeof u.password === 'string' && u.password.startsWith('$2'));
    const maskedSample = sampleHash ? `${sampleHash.password.slice(0, 7)}***` : '(no users)';

    const seenEmails = new Set();
    const duplicateEmails = [];
    for (const u of users) {
      const normalized = String(u.email || '').trim().toLowerCase();
      if (seenEmails.has(normalized)) {
        duplicateEmails.push(u._id);
      }
      seenEmails.add(normalized);
    }

    const hashStatus = badHashes.length === 0 ? 'PASS' : 'FAIL';
    const dupStatus = duplicateEmails.length === 0 ? 'PASS' : 'FAIL';
    if (hashStatus === 'FAIL') {
      failures.push(`Users with non-bcrypt passwords: ${badHashes.map((u) => u._id).join(', ')}`);
    }
    if (dupStatus === 'FAIL') {
      failures.push(`Duplicate user emails found at _id: ${duplicateEmails.join(', ')}`);
    }

    console.log('\n4. Users check:');
    console.log(`   Bcrypt "$2" prefix check: ${hashStatus} (sample: ${maskedSample})`);
    console.log(`   No duplicate emails: ${dupStatus}`);

    // 5. Expenses validation check
    const expenses = await Expense.find({}).lean();
    const invalidExpenses = [];
    for (const exp of expenses) {
      const reasons = [];
      if (!exp.user) reasons.push('missing user');
      if (typeof exp.title !== 'string' || !exp.title.trim()) reasons.push('blank title');
      if (typeof exp.amount !== 'number' || !Number.isFinite(exp.amount) || exp.amount <= 0) {
        reasons.push('invalid amount');
      }
      if (!Expense.CATEGORIES.includes(exp.category)) reasons.push('invalid category');
      const d = new Date(exp.date);
      if (!exp.date || Number.isNaN(d.getTime())) reasons.push('invalid date');

      if (reasons.length > 0) {
        invalidExpenses.push({ _id: exp._id, reasons });
      }
    }

    if (invalidExpenses.length > 0) {
      failures.push(`Invalid expense documents: ${invalidExpenses.length}`);
    }
    console.log('\n5. Expenses check:');
    if (invalidExpenses.length === 0) {
      console.log('   All expenses valid: PASS');
    } else {
      console.log('   Invalid expenses: FAIL');
      for (const item of invalidExpenses) {
        console.log(`   - _id=${item._id}: ${item.reasons.join(', ')}`);
      }
    }

    // 6. Orphan check
    const userIdSet = new Set(users.map((u) => String(u._id)));
    const orphans = expenses.filter((exp) => !userIdSet.has(String(exp.user)));
    if (orphans.length > 0) {
      failures.push(`Orphan expenses without valid user: ${orphans.map((o) => o._id).join(', ')}`);
    }
    console.log('\n6. Orphan check:');
    console.log(
      orphans.length === 0
        ? '   No orphan expenses: PASS'
        : `   Orphan expenses found (${orphans.length}): FAIL [${orphans.map((o) => o._id).join(', ')}]`
    );

    // 7. Sample of 3 most recent expenses
    const recent = await Expense.find({})
      .sort({ date: -1, createdAt: -1 })
      .limit(3)
      .lean();
    console.log('\n7. Sample (3 most recent expenses):');
    if (recent.length === 0) {
      console.log('   (none)');
    } else {
      for (const item of recent) {
        const isoDate = item.date ? new Date(item.date).toISOString().slice(0, 10) : 'N/A';
        console.log(
          `   - "${item.title}" | $${item.amount} | ${item.category} | ${isoDate} | user=${shortenId(item.user)}`
        );
      }
    }

    // 8. Per-category totals via aggregation
    const categoryTotals = await Expense.aggregate([
      {
        $group: {
          _id: '$category',
          total: { $sum: '$amount' },
          count: { $sum: 1 },
        },
      },
      { $sort: { total: -1 } },
    ]);
    console.log('\n8. Per-category totals:');
    if (categoryTotals.length === 0) {
      console.log('   (none)');
    } else {
      for (const row of categoryTotals) {
        console.log(`   - ${row._id}: $${Number(row.total).toFixed(2)} (${row.count} expenses)`);
      }
    }

    // 9. Final summary
    const overallPassed = failures.length === 0;
    console.log(`\n9. Final Summary: ${overallPassed ? 'PASS' : 'FAIL'}`);
    if (!overallPassed) {
      for (const msg of failures) {
        console.log(`   - ${msg}`);
      }
      process.exitCode = 1;
    }
  } catch (error) {
    console.error('Database verification failed:', error.message);
    process.exitCode = 1;
  } finally {
    if (mongoose.connection.readyState !== 0) {
      await mongoose.connection.close();
    }
  }
}

main();
