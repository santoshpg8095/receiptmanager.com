const express = require('express');
const router = express.Router();
const {
    getRooms,
    createRoom,
    updateRoom,
    createTenant,
    getTenantTransactions,
    getRoomHistory,
    getTenantDetails,
    assignTenantBed,
    vacateTenant,
    deleteTenantOccupancyHistory,
    downloadIdentityDocument
} = require('../controllers/roomController');
const { protect } = require('../middleware/authMiddleware');
const handleIdentityUpload = require('../middleware/identityUpload');

router.get('/', protect, getRooms);
router.post('/', protect, createRoom);
router.put('/:roomId', protect, updateRoom);
router.get('/tenant-transactions', protect, getTenantTransactions);
router.get('/tenants/:tenantId', protect, getTenantDetails);
router.get('/tenants/:tenantId/identity-document', protect, downloadIdentityDocument);
router.post('/tenants/:tenantId/bed', protect, assignTenantBed);
router.post('/tenants/:tenantId/vacate', protect, vacateTenant);
router.delete('/tenants/:tenantId/history/:historyId', protect, deleteTenantOccupancyHistory);
router.get('/:roomId/history', protect, getRoomHistory);
router.post('/:roomId/tenants', protect, handleIdentityUpload, createTenant);

module.exports = router;
