const dotenv = require('dotenv');
const crypto = require('crypto');

dotenv.config();

const EbookOrder = require('../models/EbookOrder');
const BASE_URL = process.env.BASE_URL || 'http://localhost:5000';

(async () => {
  try {
    const token = crypto.randomBytes(16).toString('hex');

    const order = await EbookOrder.create({
      ebookId: 'pay-yourself-first-dr-francis-m',
      ebookTitle: 'Pay Yourself First — A Simple Strategy to Build Wealth and Secure Your Future',
      ebookFileName: 'Pay_Yourself_First_-_Dr_Francis_M.pdf',
      buyerName: 'Test Buyer',
      buyerEmail: 'test@example.com',
      buyerPhone: '254712345678',
      amount: 300,
      paybill: '123456',
      accountReference: 'TEST-ORDER-001',
      status: 'completed',
      mpesaReceiptNumber: 'TEST-RECEIPT-001',
      transactionDate: new Date(),
      downloadToken: token,
      downloadExpiresAt: new Date(Date.now() + 24 * 60 * 60 * 1000),
      downloadUrl: `${BASE_URL}/api/ebooks/download/${token}`
    });

    console.log('Created test order:', order._id);
    console.log('Download URL:', order.downloadUrl);
    process.exit(0);
  } catch (err) {
    console.error('Failed to create test order:', err);
    process.exit(1);
  }
})();
