const express = require('express');
const router = express.Router();
const ebookController = require('../controllers/ebookController');

router.post('/purchase', ebookController.purchaseEbook);
router.post('/callback', ebookController.ebookCallback);
router.get('/status/:orderId', ebookController.getOrderStatus);
router.get('/download/:token', ebookController.downloadEbook);
router.get('/download-file', ebookController.downloadFallback);

module.exports = router;
