const fs = require('fs');
const path = require('path');
const crypto = require('crypto');
const axios = require('axios');
const EbookOrder = require('../models/EbookOrder');

const BASE_URL = process.env.BASE_URL || 'http://localhost:5000';
const MPESA_CONSUMER_KEY = process.env.MPESA_CONSUMER_KEY;
const MPESA_CONSUMER_SECRET = process.env.MPESA_CONSUMER_SECRET;
const MPESA_PASSKEY = process.env.MPESA_PASSKEY;
const EBOOK_FILES_PATH = path.join(__dirname, '../ebooks');

const generateAccessToken = async () => {
  if (!MPESA_CONSUMER_KEY || !MPESA_CONSUMER_SECRET) {
    throw new Error('M-Pesa consumer key and secret are required');
  }

  const auth = Buffer.from(`${MPESA_CONSUMER_KEY}:${MPESA_CONSUMER_SECRET}`).toString('base64');

  const response = await axios.get(
    'https://sandbox.safaricom.co.ke/oauth/v1/generate?grant_type=client_credentials',
    {
      headers: {
        Authorization: `Basic ${auth}`,
        'Content-Type': 'application/json'
      }
    }
  );

  return response.data.access_token;
};

const generateRandomToken = (size = 16) => crypto.randomBytes(size).toString('hex');

exports.purchaseEbook = async (req, res) => {
  try {
    const {
      ebookId,
      ebookTitle,
      ebookFileName,
      buyerName,
      buyerEmail,
      buyerPhone,
      amount,
      paybill,
      accountReference
    } = req.body;

    if (!ebookId || !ebookTitle || !ebookFileName || !buyerPhone || !amount || !paybill || !accountReference) {
      return res.status(400).json({
        success: false,
        message: 'Required fields: ebookId, ebookTitle, ebookFileName, buyerPhone, amount, paybill, accountReference'
      });
    }

    const order = await EbookOrder.create({
      ebookId,
      ebookTitle,
      ebookFileName,
      buyerName,
      buyerEmail,
      buyerPhone,
      amount,
      paybill,
      accountReference,
      status: 'pending'
    });

    if (!MPESA_CONSUMER_KEY || !MPESA_CONSUMER_SECRET || !MPESA_PASSKEY) {
      const token = generateRandomToken(24);
      order.status = 'completed';
      order.mpesaReceiptNumber = 'LOCAL-FALLBACK-RECEIPT';
      order.transactionDate = new Date();
      order.downloadToken = token;
      order.downloadExpiresAt = new Date(Date.now() + 24 * 60 * 60 * 1000);
      order.downloadUrl = `${BASE_URL}/api/ebooks/download/${token}`;
      await order.save();

      return res.status(201).json({
        success: true,
        message: 'Local payment fallback enabled. Order created and marked completed.',
        data: {
          orderId: order._id,
          checkoutRequestID: null,
          merchantRequestID: null,
          customerMessage: 'Local payment fallback completed. Use the order status form to download your e-book.',
          amount: order.amount,
          paybill: order.paybill,
          accountReference: order.accountReference,
          downloadUrl: order.downloadUrl
        }
      });
    }

    const accessToken = await generateAccessToken();
    const timestamp = new Date().toISOString().replace(/[-:T.Z]/g, '').slice(0, -3);
    const password = Buffer.from(`${paybill}${MPESA_PASSKEY}${timestamp}`).toString('base64');

    const stkPayload = {
      BusinessShortCode: paybill,
      Password: password,
      Timestamp: timestamp,
      TransactionType: 'CustomerPayBillOnline',
      Amount: amount,
      PartyA: buyerPhone,
      PartyB: paybill,
      PhoneNumber: buyerPhone,
      CallBackURL: `${BASE_URL}/api/ebooks/callback`,
      AccountReference: accountReference,
      TransactionDesc: `E-book purchase: ${ebookTitle}`
    };

    const response = await axios.post(
      'https://sandbox.safaricom.co.ke/mpesa/stkpush/v1/processrequest',
      stkPayload,
      {
        headers: {
          Authorization: `Bearer ${accessToken}`,
          'Content-Type': 'application/json'
        }
      }
    );

    order.checkoutRequestID = response.data.CheckoutRequestID;
    order.merchantRequestID = response.data.MerchantRequestID;
    await order.save();

    return res.status(201).json({
      success: true,
      message: 'E-book purchase initialized. M-Pesa STK Push sent.',
      data: {
        orderId: order._id,
        checkoutRequestID: order.checkoutRequestID,
        merchantRequestID: order.merchantRequestID,
        customerMessage: response.data.CustomerMessage,
        amount: order.amount,
        paybill: order.paybill,
        accountReference: order.accountReference
      }
    });
  } catch (error) {
    console.error('E-book purchase error:', error.response?.data || error.message || error);
    return res.status(500).json({
      success: false,
      message: 'Unable to initiate e-book payment',
      error: error.response?.data || error.message
    });
  }
};

exports.ebookCallback = async (req, res) => {
  try {
    const { Body } = req.body;
    const { stkCallback } = Body;
    const accountReference = stkCallback.AccountReference;
    const checkoutRequestID = stkCallback.CheckoutRequestID;

    const order = await EbookOrder.findOne({
      $or: [
        { checkoutRequestID },
        { accountReference }
      ]
    });

    if (!order) {
      console.warn('E-book callback for unknown order:', accountReference, checkoutRequestID);
      return res.status(200).json({ success: true, message: 'Unknown order ignored' });
    }

    if (stkCallback.ResultCode === '0') {
      const token = generateRandomToken(24);
      order.status = 'completed';
      order.mpesaReceiptNumber = stkCallback.MpesaReceiptNumber;
      order.transactionDate = new Date();
      order.downloadToken = token;
      order.downloadExpiresAt = new Date(Date.now() + 24 * 60 * 60 * 1000);
      order.downloadUrl = `${BASE_URL}/api/ebooks/download/${token}`;
      await order.save();

      return res.status(200).json({ success: true, message: 'Callback processed and order marked complete' });
    }

    order.status = 'failed';
    order.errorMessage = stkCallback.ResultDesc;
    await order.save();

    return res.status(200).json({ success: true, message: 'Callback processed and order marked failed' });
  } catch (error) {
    console.error('E-book callback error:', error.message || error);
    return res.status(500).json({
      success: false,
      message: 'Error processing e-book callback',
      error: error.message
    });
  }
};

exports.getOrderStatus = async (req, res) => {
  try {
    const { orderId } = req.params;
    const order = await EbookOrder.findById(orderId);

    if (!order) {
      return res.status(404).json({ success: false, message: 'Order not found' });
    }

    return res.status(200).json({
      success: true,
      data: {
        orderId: order._id,
        ebookTitle: order.ebookTitle,
        status: order.status,
        amount: order.amount,
        checkoutRequestID: order.checkoutRequestID,
        downloadUrl: order.status === 'completed' ? order.downloadUrl : null,
        downloadExpiresAt: order.downloadExpiresAt
      }
    });
  } catch (error) {
    console.error('Order status error:', error.message || error);
    return res.status(500).json({
      success: false,
      message: 'Unable to fetch order status',
      error: error.message
    });
  }
};

exports.downloadEbook = async (req, res) => {
  try {
    const { token } = req.params;
    const order = await EbookOrder.findOne({ downloadToken: token, status: 'completed' });

    if (!order) {
      return res.status(404).json({ success: false, message: 'Invalid download token or payment not completed' });
    }

    if (order.downloadExpiresAt && new Date() > order.downloadExpiresAt) {
      return res.status(410).json({ success: false, message: 'Download link has expired' });
    }

    const ebookPath = path.join(EBOOK_FILES_PATH, order.ebookFileName);

    if (!fs.existsSync(ebookPath)) {
      return res.status(404).json({
        success: false,
        message: 'E-book file not found. Add the file to backend/ebooks with the configured ebookFileName.'
      });
    }

    return res.download(ebookPath, `${order.ebookTitle || 'ebook'}.pdf`);
  } catch (error) {
    console.error('Download error:', error.message || error);
    return res.status(500).json({
      success: false,
      message: 'Unable to process download request',
      error: error.message
    });
  }
};

exports.downloadFallback = async (req, res) => {
  try {
    const ebookPath = path.join(EBOOK_FILES_PATH, 'Pay_Yourself_First_-_Dr_Francis_M.pdf');

    if (!fs.existsSync(ebookPath)) {
      return res.status(404).json({
        success: false,
        message: 'Fallback ebook file not found. Place the file in backend/ebooks/Pay_Yourself_First_-_Dr_Francis_M.pdf.'
      });
    }

    return res.download(ebookPath, 'Pay_Yourself_First_-_Dr_Francis_M.pdf');
  } catch (error) {
    console.error('Fallback download error:', error.message || error);
    return res.status(500).json({
      success: false,
      message: 'Unable to process fallback download request',
      error: error.message
    });
  }
};
