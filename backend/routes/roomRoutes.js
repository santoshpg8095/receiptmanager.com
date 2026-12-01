const express = require('express');
const router = express.Router();
const {
    getRooms,
    createRoom,
    createTenant,
    getTenantTransactions
} = require('../controllers/roomController');
const { protect } = require('../middleware/authMiddleware');

router.get('/', protect, getRooms);
router.post('/', protect, createRoom);
router.get('/tenant-transactions', protect, getTenantTransactions);
router.post('/:roomId/tenants', protect, createTenant);

module.exports = router;
