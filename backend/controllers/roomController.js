const mongoose = require('mongoose');
const Receipt = require('../models/Receipt');
const Room = require('../models/Room');
const Tenant = require('../models/Tenant');

const escapeRegex = (value) => value.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');

const getPaymentStatus = (receipt) => {
    if (!receipt) return 'Pending';
    if ((receipt.balanceDue || 0) <= 0) return 'Paid';
    if (!receipt.monthlyPaymentDate) return 'Pending';
    const dueDate = new Date(receipt.monthlyPaymentDate);
    const today = new Date();
    dueDate.setUTCHours(0, 0, 0, 0);
    today.setUTCHours(0, 0, 0, 0);
    return dueDate < today ? 'Overdue' : 'Pending';
};

const makeTenantSummary = (tenant, receipts, roomNumber, legacy = false) => {
    const sortedReceipts = [...receipts].sort((a, b) =>
        new Date(b.paidDate || b.createdAt) - new Date(a.paidDate || a.createdAt)
    );
    const latestReceipt = sortedReceipts[0] || null;
    const earliestPayment = receipts.reduce((earliest, receipt) => {
        const date = receipt.paidDate || receipt.createdAt;
        return !earliest || new Date(date) < new Date(earliest) ? date : earliest;
    }, null);

    return {
        _id: legacy ? `legacy:${roomNumber}:${tenant.phone}:${tenant.name}` : String(tenant._id),
        legacy,
        name: tenant.name,
        phone: tenant.phone,
        email: tenant.email || '',
        roomNumber,
        joiningDate: tenant.joiningDate || earliestPayment || null,
        monthlyRent: tenant.monthlyRent || (latestReceipt && latestReceipt.amount) || 0,
        securityDeposit: tenant.securityDeposit || (latestReceipt && latestReceipt.securityDeposit) || 0,
        dueDay: tenant.dueDay || null,
        profilePhoto: tenant.profilePhoto || '',
        receiptCount: receipts.length,
        totalPaid: receipts.reduce((total, receipt) => total + (receipt.amountPaid || 0), 0),
        outstandingBalance: Math.max(0, latestReceipt ? latestReceipt.balanceDue || 0 : 0),
        paymentStatus: getPaymentStatus(latestReceipt),
        latestReceipt
    };
};

const getRoomsData = async (userId) => {
    const [savedRooms, tenants, receipts] = await Promise.all([
        Room.find({ user: userId }).lean(),
        Tenant.find({ user: userId, isActive: true }).populate('room', 'roomNumber').lean(),
        Receipt.find({ user: userId })
            .select('tenant tenantName tenantEmail tenantPhone roomNumber amount amountPaid balanceDue securityDeposit monthlyPaymentDate paidDate createdAt')
            .sort({ paidDate: -1, createdAt: -1 })
            .lean()
    ]);

    const roomMap = new Map();
    savedRooms.forEach((room) => {
        roomMap.set(room.roomNumber, {
            _id: String(room._id),
            roomNumber: room.roomNumber,
            capacity: room.capacity,
            monthlyRent: room.monthlyRent,
            tenants: []
        });
    });

    receipts.forEach((receipt) => {
        if (!roomMap.has(receipt.roomNumber)) {
            roomMap.set(receipt.roomNumber, {
                _id: null,
                roomNumber: receipt.roomNumber,
                capacity: null,
                monthlyRent: null,
                tenants: []
            });
        }
    });

    const tenantById = new Map(tenants.map((tenant) => [String(tenant._id), tenant]));
    const receiptsByTenant = new Map();
    const legacyGroups = new Map();

    receipts.forEach((receipt) => {
        const linkedTenant = receipt.tenant && tenantById.get(String(receipt.tenant));
        if (linkedTenant) {
            const key = String(linkedTenant._id);
            if (!receiptsByTenant.has(key)) receiptsByTenant.set(key, []);
            receiptsByTenant.get(key).push(receipt);
            return;
        }

        const signature = `${receipt.roomNumber}\u0000${(receipt.tenantName || '').trim().toLowerCase()}\u0000${(receipt.tenantPhone || '').trim()}`;
        if (!legacyGroups.has(signature)) {
            legacyGroups.set(signature, {
                roomNumber: receipt.roomNumber,
                tenant: {
                    name: receipt.tenantName || 'Tenant',
                    phone: receipt.tenantPhone || '',
                    email: receipt.tenantEmail || ''
                },
                receipts: []
            });
        }
        legacyGroups.get(signature).receipts.push(receipt);
    });

    tenants.forEach((tenant) => {
        if (!tenant.room) return;
        const room = roomMap.get(tenant.room.roomNumber);
        if (!room) return;
        const tenantReceipts = receiptsByTenant.get(String(tenant._id)) || [];
        room.tenants.push(makeTenantSummary(tenant, tenantReceipts, room.roomNumber));
    });

    legacyGroups.forEach((group) => {
        const room = roomMap.get(group.roomNumber);
        if (room) room.tenants.push(makeTenantSummary(group.tenant, group.receipts, group.roomNumber, true));
    });

    const rooms = Array.from(roomMap.values()).map((room) => ({
        ...room,
        occupantCount: room.tenants.length,
        status: room.tenants.length > 0 ? 'Occupied' : 'Vacant',
        outstandingBalance: room.tenants.reduce((total, tenant) => total + tenant.outstandingBalance, 0)
    })).sort((a, b) => a.roomNumber.localeCompare(b.roomNumber, undefined, { numeric: true }));

    const occupiedRooms = rooms.filter((room) => room.occupantCount > 0).length;
    return {
        rooms,
        stats: {
            totalRooms: rooms.length,
            occupiedRooms,
            vacantRooms: rooms.length - occupiedRooms,
            occupancyPercentage: rooms.length ? Math.round((occupiedRooms / rooms.length) * 100) : 0
        }
    };
};

const getRooms = async (req, res) => {
    try {
        res.json(await getRoomsData(req.user.id));
    } catch (error) {
        console.error('Failed to load rooms:', error);
        res.status(500).json({ message: 'Failed to load rooms' });
    }
};

const createRoom = async (req, res) => {
    try {
        const roomNumber = typeof req.body.roomNumber === 'string' ? req.body.roomNumber.trim() : '';
        const capacity = Number(req.body.capacity);
        const monthlyRent = Number(req.body.monthlyRent || 0);

        if (!roomNumber || roomNumber.length > 40 || !Number.isInteger(capacity) || capacity < 1 || capacity > 1000 ||
            !Number.isFinite(monthlyRent) || monthlyRent < 0) {
            return res.status(400).json({ message: 'Enter a room number, positive capacity, and valid rent' });
        }

        const existingInventory = await getRoomsData(req.user.id);
        const existingRoom = existingInventory.rooms.find((room) => room.roomNumber === roomNumber);
        if (existingRoom && existingRoom.occupantCount > capacity) {
            return res.status(400).json({ message: 'Room capacity cannot be less than its current occupants' });
        }

        const room = await Room.create({
            user: req.user.id,
            roomNumber,
            capacity,
            monthlyRent
        });
        res.status(201).json(room);
    } catch (error) {
        if (error.code === 11000) {
            return res.status(409).json({ message: 'That room number already exists' });
        }
        if (error.name === 'ValidationError') {
            return res.status(400).json({ message: error.message });
        }
        console.error('Failed to create room:', error);
        res.status(500).json({ message: 'Failed to create room' });
    }
};

const createTenant = async (req, res) => {
    try {
        if (!mongoose.Types.ObjectId.isValid(req.params.roomId)) {
            return res.status(400).json({ message: 'Select a saved room before adding a tenant' });
        }

        const room = await Room.findOne({ _id: req.params.roomId, user: req.user.id });
        if (!room) return res.status(404).json({ message: 'Room not found' });

        const name = typeof req.body.name === 'string' ? req.body.name.trim() : '';
        const phone = typeof req.body.phone === 'string' ? req.body.phone.trim() : '';
        const email = typeof req.body.email === 'string' ? req.body.email.trim() : '';
        const monthlyRent = Number(req.body.monthlyRent ?? room.monthlyRent ?? 0);
        const securityDeposit = Number(req.body.securityDeposit || 0);
        const dueDay = Number(req.body.dueDay || 1);
        const joiningDate = req.body.joiningDate ? new Date(req.body.joiningDate) : new Date();

        if (!name || name.length > 120 || !phone || phone.length > 30 ||
            !Number.isFinite(monthlyRent) || monthlyRent < 0 ||
            !Number.isFinite(securityDeposit) || securityDeposit < 0 ||
            !Number.isInteger(dueDay) || dueDay < 1 || dueDay > 31 ||
            Number.isNaN(joiningDate.getTime()) || (email && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email))) {
            return res.status(400).json({ message: 'Check the tenant details and try again' });
        }

        const roomData = await getRoomsData(req.user.id);
        const currentRoom = roomData.rooms.find((item) => item.roomNumber === room.roomNumber);
        if (currentRoom && currentRoom.occupantCount >= room.capacity) {
            return res.status(409).json({ message: 'This room has reached its capacity' });
        }

        const duplicate = await Tenant.findOne({
            user: req.user.id,
            room: room._id,
            phone,
            name: new RegExp(`^${escapeRegex(name)}$`, 'i')
        });
        if (duplicate) return res.status(409).json({ message: 'This tenant is already assigned to the room' });

        const tenant = await Tenant.create({
            user: req.user.id,
            room: room._id,
            name,
            phone,
            email,
            joiningDate,
            monthlyRent,
            securityDeposit,
            dueDay
        });

        await Receipt.updateMany({
            user: req.user.id,
            roomNumber: room.roomNumber,
            tenantName: new RegExp(`^${escapeRegex(name)}$`, 'i'),
            tenantPhone: phone,
            tenant: null
        }, { $set: { tenant: tenant._id } });

        res.status(201).json(tenant);
    } catch (error) {
        if (error.name === 'ValidationError') {
            return res.status(400).json({ message: error.message });
        }
        console.error('Failed to add tenant:', error);
        res.status(500).json({ message: 'Failed to add tenant' });
    }
};

const getTenantTransactions = async (req, res) => {
    try {
        const { tenantId, roomNumber, tenantName, tenantPhone, month, year } = req.query;
        let room = null;
        let tenant = null;

        if (tenantId) {
            if (!mongoose.Types.ObjectId.isValid(tenantId)) {
                return res.status(400).json({ message: 'Invalid tenant' });
            }
            tenant = await Tenant.findOne({ _id: tenantId, user: req.user.id, isActive: true })
                .populate('room', 'roomNumber');
            if (!tenant || !tenant.room) return res.status(404).json({ message: 'Tenant not found' });
            room = tenant.room.roomNumber;
        } else {
            if (!roomNumber || !tenantName || !tenantPhone) {
                return res.status(400).json({ message: 'A complete tenant identity is required' });
            }
            room = String(roomNumber);
        }

        const exactName = tenant ? tenant.name : String(tenantName);
        const exactPhone = tenant ? tenant.phone : String(tenantPhone);
        const query = { user: req.user.id };
        if (tenant) {
            query.$or = [
                { tenant: tenant._id },
                {
                    tenant: null,
                    roomNumber: room,
                    tenantName: new RegExp(`^${escapeRegex(exactName)}$`, 'i'),
                    tenantPhone: exactPhone
                }
            ];
        } else {
            query.roomNumber = room;
            query.tenantName = new RegExp(`^${escapeRegex(exactName)}$`, 'i');
            query.tenantPhone = exactPhone;
        }

        const allReceipts = await Receipt.find(query).sort({ paidDate: -1, createdAt: -1 }).lean();
        const receipts = allReceipts.filter((receipt) =>
            (!month || receipt.month === String(month)) &&
            (!year || !/^\d{4}$/.test(String(year)) || Number(receipt.year) === Number(year))
        );
        res.json({
            receipts: receipts.map((receipt) => ({
                ...receipt,
                paymentStatus: getPaymentStatus(receipt)
            })),
            totalPaid: allReceipts.reduce((total, receipt) => total + (receipt.amountPaid || 0), 0),
            outstandingBalance: Math.max(0, allReceipts[0] ? allReceipts[0].balanceDue || 0 : 0)
        });
    } catch (error) {
        console.error('Failed to load tenant transactions:', error);
        res.status(500).json({ message: 'Failed to load tenant transactions' });
    }
};

module.exports = { getRooms, createRoom, createTenant, getTenantTransactions };
