const fs = require('fs').promises;
const path = require('path');
const crypto = require('crypto');

const dataDir = path.join(__dirname, '..', 'data');
const ordersFile = path.join(dataDir, 'orders.json');

const ensureDataFile = async () => {
  await fs.mkdir(dataDir, { recursive: true });
  try {
    await fs.access(ordersFile);
  } catch (error) {
    await fs.writeFile(ordersFile, '[]', 'utf8');
  }
};

const readOrders = async () => {
  await ensureDataFile();
  const content = await fs.readFile(ordersFile, 'utf8');
  return JSON.parse(content || '[]');
};

const writeOrders = async (orders) => {
  await ensureDataFile();
  await fs.writeFile(ordersFile, JSON.stringify(orders, null, 2), 'utf8');
};

const attachSave = (order) => {
  if (!order || typeof order.save === 'function') {
    return order;
  }

  order.save = async function () {
    return saveOrder(this);
  };

  return order;
};

const saveOrder = async (order) => {
  const orders = await readOrders();
  const index = orders.findIndex((o) => o._id === order._id);

  if (index === -1) {
    throw new Error('Order not found');
  }

  const saveable = { ...order };
  delete saveable.save;

  orders[index] = saveable;
  await writeOrders(orders);

  const crypto = require('crypto');
  const useMongo = !!process.env.MONGO_URI;

  if (useMongo) {
    const mongoose = require('mongoose');

    const ebookOrderSchema = new mongoose.Schema({
      ebookId: { type: String, required: true },
      ebookTitle: { type: String, required: true },
      ebookFileName: { type: String, required: true },
      buyerName: String,
      buyerEmail: String,
      buyerPhone: { type: String, required: true },
      paybill: { type: String, required: true },
      accountReference: { type: String, required: true },
      amount: { type: Number, required: true },
      status: { type: String, enum: ['pending', 'completed', 'failed'], default: 'pending' },
      checkoutRequestID: String,
      merchantRequestID: String,
      mpesaReceiptNumber: String,
      transactionDate: Date,
      errorMessage: String,
      downloadToken: String,
      downloadUrl: String,
      downloadExpiresAt: Date
    }, { timestamps: true });

    module.exports = mongoose.models.EbookOrder || mongoose.model('EbookOrder', ebookOrderSchema);

  } else {
    const fs = require('fs').promises;
    const path = require('path');

    const dataDir = path.join(__dirname, '..', 'data');
    const ordersFile = path.join(dataDir, 'orders.json');

    const ensureDataFile = async () => {
      await fs.mkdir(dataDir, { recursive: true });
      try { await fs.access(ordersFile); } catch (e) { await fs.writeFile(ordersFile, '[]', 'utf8'); }
    };

    const readOrders = async () => {
      await ensureDataFile();
      const content = await fs.readFile(ordersFile, 'utf8');
      return JSON.parse(content || '[]');
    };

    const writeOrders = async (orders) => { await ensureDataFile(); await fs.writeFile(ordersFile, JSON.stringify(orders, null, 2), 'utf8'); };

    const attachSave = (order) => {
      if (!order || typeof order.save === 'function') return order;
      order.save = async function () { return saveOrder(this); };
      return order;
    };

    const saveOrder = async (order) => {
      const orders = await readOrders();
      const index = orders.findIndex((o) => o._id === order._id);
      if (index === -1) throw new Error('Order not found');
      const saveable = { ...order }; delete saveable.save;
      orders[index] = saveable;
      await writeOrders(orders);
      return attachSave({ ...saveable });
    };

    const matchesQuery = (order, query) => {
      if (!query || typeof query !== 'object') return false;
      if (query.$or && Array.isArray(query.$or)) return query.$or.some((sub) => matchesQuery(order, sub));
      return Object.entries(query).every(([key, value]) => order[key] === value);
    };

    const create = async (data) => {
      const orders = await readOrders();
      const order = { _id: crypto.randomBytes(12).toString('hex'), status: 'pending', createdAt: new Date().toISOString(), ...data };
      orders.push(order); await writeOrders(orders); return attachSave(order);
    };

    const findOne = async (query) => {
      const orders = await readOrders();
      const order = orders.find((o) => matchesQuery(o, query));
      return attachSave(order);
    };

    const findById = async (id) => {
      const orders = await readOrders();
      const order = orders.find((o) => o._id === id);
      return attachSave(order);
    };

    module.exports = { create, findOne, findById, save: saveOrder };

  }
