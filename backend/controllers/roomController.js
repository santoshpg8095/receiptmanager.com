const mongoose = require('mongoose');
const { Readable } = require('stream');
const AuditLog = require('../models/AuditLog');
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
    const occupancyRecords = (tenant.occupancyHistory || [])
        .filter((entry) => entry.roomNumber === roomNumber)
        .sort((a, b) => new Date(a.joiningDate) - new Date(b.joiningDate));
    const latestOccupancy = occupancyRecords[occupancyRecords.length - 1];

    return {
        _id: legacy ? `legacy:${roomNumber}:${tenant.phone}:${tenant.name}` : String(tenant._id),
        legacy,
        isActive: !legacy && Boolean(tenant.isActive),
        name: tenant.name,
        phone: tenant.phone,
        email: tenant.email || '',
        roomNumber,
        bedNumber: legacy ? null : (tenant.isActive
            ? tenant.bedNumber || latestOccupancy?.bedNumber
            : latestOccupancy?.bedNumber) || null,
        joiningDate: legacy ? null : latestOccupancy?.joiningDate || tenant.joiningDate || null,
        vacatedAt: legacy ? null : tenant.vacatedAt || latestOccupancy?.vacatingDate || null,
        monthlyRent: tenant.monthlyRent || (latestReceipt && latestReceipt.amount) || 0,
        securityDeposit: tenant.securityDeposit || (latestReceipt && latestReceipt.securityDeposit) || 0,
        dueDay: tenant.dueDay || null,
        profilePhoto: tenant.profilePhoto || '',
        identityDocument: legacy ? null : tenant.identityDocument ? {
            originalName: tenant.identityDocument.originalName,
            mimeType: tenant.identityDocument.mimeType,
            uploadedAt: tenant.identityDocument.uploadedAt
        } : null,
        receiptCount: receipts.length,
        totalPaid: receipts.reduce((total, receipt) => total + (receipt.amountPaid || 0), 0),
        outstandingBalance: Math.max(0, latestReceipt ? latestReceipt.balanceDue || 0 : 0),
        paymentStatus: getPaymentStatus(latestReceipt),
        latestReceipt
    };
};

const getBedNumbers = (capacity) => Array.from(
    { length: Number(capacity) || 0 },
    (_, index) => String(index + 1)
);

const getIdentityBucket = () => {
    if (!mongoose.connection.db) {
        throw new Error('Database connection is unavailable for identity document storage');
    }
    return new mongoose.mongo.GridFSBucket(mongoose.connection.db, {
        bucketName: 'tenantIdentityDocuments'
    });
};

const validateIdentityFile = (file) => {
    if (!file) return;
    const bytes = file.buffer;
    const validSignature = file.mimetype === 'application/pdf'
        ? bytes.subarray(0, 5).toString() === '%PDF-'
        : file.mimetype === 'image/png'
            ? bytes.subarray(0, 8).equals(Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]))
            : file.mimetype === 'image/jpeg'
                ? bytes[0] === 255 && bytes[1] === 216 && bytes[2] === 255
                : file.mimetype === 'image/webp'
                    ? bytes.subarray(0, 4).toString() === 'RIFF' &&
                      bytes.subarray(8, 12).toString() === 'WEBP'
                    : false;

    if (!validSignature) {
        const error = new Error('The identity document file content does not match its format');
        error.statusCode = 400;
        throw error;
    }
};

const storeIdentityFile = async (file, userId) => {
    if (!file) return null;
    validateIdentityFile(file);

    const originalName = String(file.originalname)
        .split(/[\\/]/)
        .pop()
        .replace(/[\r\n]/g, '')
        .slice(0, 255);
    const filename = originalName.replace(/[^\w.-]/g, '_') || 'identity-document';
    const uploadStream = getIdentityBucket().openUploadStream(filename, {
        contentType: file.mimetype,
        metadata: { userId: String(userId) }
    });

    await new Promise((resolve, reject) => {
        Readable.from([file.buffer])
            .pipe(uploadStream)
            .on('error', reject)
            .on('finish', resolve);
    });

    return {
        fileId: uploadStream.id,
        originalName,
        mimeType: file.mimetype,
        size: file.size,
        uploadedAt: new Date()
    };
};

const getRoomsData = async (userId) => {
    const [savedRooms, tenants, receipts] = await Promise.all([
        Room.find({ user: userId }).lean(),
        Tenant.find({ user: userId }).populate('room', 'roomNumber').lean(),
        Receipt.find({ user: userId })
            .select('tenant tenantName tenantEmail tenantPhone roomNumber amount amountPaid balanceDue securityDeposit monthlyPaymentDate paidDate createdAt paymentType tenantJoiningDate')
            .sort({ paidDate: -1, createdAt: -1 })
            .lean()
    ]);

    const roomMap = new Map();
    const savedRoomIds = new Set(savedRooms.map((room) => String(room._id)));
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
        if (!tenant.room || !savedRoomIds.has(String(tenant.room._id))) return;
        if (!roomMap.has(tenant.room.roomNumber)) {
            roomMap.set(tenant.room.roomNumber, {
                _id: String(tenant.room._id),
                roomNumber: tenant.room.roomNumber,
                capacity: null,
                monthlyRent: null,
                tenants: []
            });
        }
        const room = roomMap.get(tenant.room.roomNumber);
        const tenantReceipts = receiptsByTenant.get(String(tenant._id)) || [];
        room.tenants.push(makeTenantSummary(tenant, tenantReceipts, room.roomNumber));
    });

    legacyGroups.forEach((group) => {
        const room = roomMap.get(group.roomNumber);
        if (room) room.tenants.push(makeTenantSummary(group.tenant, group.receipts, group.roomNumber, true));
    });

    const rooms = Array.from(roomMap.values()).map((room) => {
        const activeTenants = room.tenants.filter((tenant) => tenant.isActive && !tenant.legacy);
        const occupiedBedNumbers = new Set(activeTenants.map((tenant) => tenant.bedNumber).filter(Boolean));
        const unassignedOccupants = activeTenants.filter((tenant) => !tenant.bedNumber).length;
        const bedNumbers = getBedNumbers(room.capacity);
        const occupantCount = activeTenants.length;
        const status = room.capacity && occupantCount >= room.capacity
            ? 'Fully occupied'
            : occupantCount > 0
                ? 'Partially occupied'
                : 'Completely vacant';

        return {
            ...room,
            occupantCount,
            unassignedOccupants,
            occupiedBeds: occupantCount,
            emptyBeds: Math.max(0, (Number(room.capacity) || 0) - occupantCount),
            beds: bedNumbers.map((bedNumber) => ({
                bedNumber,
                status: occupiedBedNumbers.has(bedNumber)
                    ? 'Occupied'
                    : unassignedOccupants > 0
                        ? 'Needs mapping'
                        : 'Available',
                tenantName: activeTenants.find((tenant) => tenant.bedNumber === bedNumber)?.name || null
            })),
            availableBedNumbers: unassignedOccupants > 0
                ? []
                : bedNumbers.filter((bedNumber) => !occupiedBedNumbers.has(bedNumber)),
            status,
            outstandingBalance: activeTenants.reduce((total, tenant) => total + tenant.outstandingBalance, 0)
        };
    }).sort((a, b) => a.roomNumber.localeCompare(b.roomNumber, undefined, { numeric: true }));

    const managedRooms = rooms.filter((room) => room.capacity !== null);
    const occupiedRooms = managedRooms.filter((room) => room.occupantCount > 0).length;
    const totalBeds = managedRooms.reduce((total, room) => total + Number(room.capacity || 0), 0);
    const occupiedBeds = managedRooms.reduce((total, room) => total + room.occupiedBeds, 0);
    return {
        rooms,
        availableBeds: managedRooms.flatMap((room) => room.availableBedNumbers.map((bedNumber) => ({
            roomId: room._id,
            roomNumber: room.roomNumber,
            bedNumber,
            totalBeds: Number(room.capacity),
            occupiedBeds: room.occupiedBeds,
            emptyBeds: room.emptyBeds,
            status: room.status
        }))),
        stats: {
            totalRooms: savedRooms.length,
            occupiedRooms,
            vacantRooms: Math.max(0, savedRooms.length - occupiedRooms),
            totalBeds,
            occupiedBeds,
            emptyBeds: Math.max(0, totalBeds - occupiedBeds)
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

const updateRoom = async (req, res) => {
    try {
        if (!mongoose.Types.ObjectId.isValid(req.params.roomId)) {
            return res.status(400).json({ message: 'Invalid room' });
        }

        const room = await Room.findOne({ _id: req.params.roomId, user: req.user.id });
        if (!room) return res.status(404).json({ message: 'Room not found' });

        const roomNumber = typeof req.body.roomNumber === 'string' ? req.body.roomNumber.trim() : '';
        const capacity = Number(req.body.capacity);
        const monthlyRent = Number(req.body.monthlyRent || 0);

        if (!roomNumber || roomNumber.length > 40 || !Number.isInteger(capacity) || capacity < 1 || capacity > 1000 ||
            !Number.isFinite(monthlyRent) || monthlyRent < 0) {
            return res.status(400).json({ message: 'Enter a room number, positive capacity, and valid rent' });
        }

        const duplicateRoom = await Room.findOne({
            user: req.user.id,
            roomNumber,
            _id: { $ne: room._id }
        }).select('_id');
        if (duplicateRoom) {
            return res.status(409).json({ message: 'That room number already exists' });
        }

        const activeTenants = await Tenant.find({
            user: req.user.id,
            room: room._id,
            isActive: true
        }).select('bedNumber').lean();
        if (activeTenants.length > capacity) {
            return res.status(409).json({
                message: `Room capacity cannot be lower than ${activeTenants.length}, the number of current occupants`
            });
        }

        const tenantsWithHistory = await Tenant.find({ user: req.user.id, room: room._id })
            .select('_id bedNumber occupancyHistory').lean();
        const assignedBedNumbers = tenantsWithHistory.flatMap((tenant) => [
            tenant.bedNumber,
            ...(tenant.occupancyHistory || []).map((entry) => entry.bedNumber)
        ])
            .filter(Boolean)
            .map((bedNumber) => Number(bedNumber));
        const highestAssignedBed = assignedBedNumbers.length ? Math.max(...assignedBedNumbers) : 0;
        if (highestAssignedBed > capacity) {
            return res.status(409).json({
                message: `Room capacity cannot be lower than bed ${highestAssignedBed} because it has an active or historical assignment`
            });
        }

        const oldRoomNumber = room.roomNumber;
        room.roomNumber = roomNumber;
        room.capacity = capacity;
        room.monthlyRent = monthlyRent;
        await room.save();

        if (oldRoomNumber !== roomNumber) {
            await Tenant.updateMany(
                { user: req.user.id, room: room._id },
                { $set: { 'occupancyHistory.$[history].roomNumber': roomNumber } },
                { arrayFilters: [{ 'history.room': room._id }] }
            );
            const tenantIds = tenantsWithHistory.map((tenant) => tenant._id);
            if (tenantIds.length) {
                await Receipt.updateMany(
                    { user: req.user.id, tenant: { $in: tenantIds } },
                    { $set: { roomNumber } }
                );
            }
        }

        res.json(room);
    } catch (error) {
        if (error.code === 11000) {
            return res.status(409).json({ message: 'That room number already exists' });
        }
        if (error.name === 'ValidationError') {
            return res.status(400).json({ message: error.message });
        }
        console.error('Failed to update room:', error);
        res.status(500).json({ message: 'Failed to update room' });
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
        const bedNumber = String(req.body.bedNumber || '').trim();
        const bedIndex = Number(bedNumber);

        if (!name || name.length > 120 || !phone || phone.length > 30 ||
            !Number.isFinite(monthlyRent) || monthlyRent < 0 ||
            !Number.isFinite(securityDeposit) || securityDeposit < 0 ||
            !Number.isInteger(dueDay) || dueDay < 1 || dueDay > 31 ||
            !Number.isInteger(bedIndex) || bedIndex < 1 || bedIndex > room.capacity ||
            String(bedIndex) !== bedNumber ||
            Number.isNaN(joiningDate.getTime()) || (email && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email))) {
            return res.status(400).json({ message: 'Check the tenant details and try again' });
        }

        const activeTenants = await Tenant.find({
            user: req.user.id,
            room: room._id,
            isActive: true
        }).select('bedNumber').lean();
        if (activeTenants.some((tenant) => !tenant.bedNumber)) {
            return res.status(409).json({
                message: 'Assign beds to existing active tenants before adding another tenant to this room'
            });
        }
        if (activeTenants.length >= room.capacity) {
            return res.status(409).json({ message: 'This room has reached its bed capacity' });
        }
        if (activeTenants.some((tenant) => tenant.bedNumber === bedNumber)) {
            return res.status(409).json({ message: 'That bed is already occupied' });
        }

        const duplicate = await Tenant.findOne({
            user: req.user.id,
            room: room._id,
            phone,
            isActive: true,
            name: new RegExp(`^${escapeRegex(name)}$`, 'i')
        });
        if (duplicate) return res.status(409).json({ message: 'This tenant is already assigned to the room' });

        const identityDocument = await storeIdentityFile(req.file, req.user.id);
        let tenant;
        try {
            tenant = await Tenant.create({
                user: req.user.id,
                room: room._id,
                bedNumber,
                name,
                phone,
                email,
                joiningDate,
                monthlyRent,
                securityDeposit,
                dueDay,
                identityDocument,
                occupancyHistory: [{
                    room: room._id,
                    roomNumber: room.roomNumber,
                    bedNumber,
                    joiningDate
                }]
            });

        } catch (error) {
            if (tenant) {
                await Tenant.deleteOne({ _id: tenant._id, user: req.user.id });
            }
            if (identityDocument) {
                await getIdentityBucket().delete(identityDocument.fileId).catch((cleanupError) => {
                    console.error('Failed to clean up an incomplete identity upload:', cleanupError);
                });
            }
            throw error;
        }

        res.status(201).json(tenant);
    } catch (error) {
        if (error.code === 11000) {
            return res.status(409).json({ message: 'That bed is already assigned to an active tenant' });
        }
        if (error.statusCode) {
            return res.status(error.statusCode).json({ message: error.message });
        }
        if (error.name === 'ValidationError') {
            return res.status(400).json({ message: error.message });
        }
        console.error('Failed to add tenant:', error);
        res.status(500).json({ message: 'Failed to add tenant' });
    }
};

const getRoomHistory = async (req, res) => {
    try {
        if (!mongoose.Types.ObjectId.isValid(req.params.roomId)) {
            return res.status(400).json({ message: 'Invalid room' });
        }
        const room = await Room.findOne({ _id: req.params.roomId, user: req.user.id }).lean();
        if (!room) return res.status(404).json({ message: 'Room not found' });

        const tenants = await Tenant.find({ user: req.user.id })
            .select('name phone email room bedNumber joiningDate vacatedAt isActive profilePhoto identityDocument occupancyHistory')
            .lean();
        const history = [];
        tenants.forEach((tenant) => {
            const records = (tenant.occupancyHistory || []).filter((entry) => String(entry.room) === String(room._id));
            if (records.length) {
                records.forEach((entry) => {
                    if (entry.vacatingDate) {
                        history.push({
                            _id: String(entry._id),
                            tenantId: String(tenant._id),
                            tenantName: tenant.name,
                            phone: tenant.phone,
                            email: tenant.email || '',
                            profilePhoto: tenant.profilePhoto || '',
                            hasIdentityDocument: Boolean(tenant.identityDocument?.fileId),
                            roomNumber: entry.roomNumber,
                            bedNumber: entry.bedNumber || null,
                            joiningDate: entry.joiningDate,
                            vacatingDate: entry.vacatingDate,
                            occupancyDurationDays: Math.max(0, Math.ceil(
                                (new Date(entry.vacatingDate) - new Date(entry.joiningDate)) / 86400000
                            )),
                            status: 'Former tenant'
                        });
                    }
                });
                return;
            }

            if (!tenant.isActive && String(tenant.room) === String(room._id)) {
                history.push({
                    _id: `legacy:${tenant._id}`,
                    tenantId: String(tenant._id),
                    tenantName: tenant.name,
                    phone: tenant.phone,
                    email: tenant.email || '',
                    profilePhoto: tenant.profilePhoto || '',
                    hasIdentityDocument: Boolean(tenant.identityDocument?.fileId),
                    roomNumber: room.roomNumber,
                    bedNumber: null,
                    joiningDate: tenant.joiningDate || null,
                    vacatingDate: tenant.vacatedAt || null,
                    occupancyDurationDays: null,
                    status: 'Former tenant · historical dates unavailable'
                });
            }
        });

        history.sort((a, b) => new Date(b.vacatingDate || 0) - new Date(a.vacatingDate || 0));
        res.json({ history });
    } catch (error) {
        console.error('Failed to load room history:', error);
        res.status(500).json({ message: 'Failed to load room history' });
    }
};

const getTenantDetails = async (req, res) => {
    try {
        if (!mongoose.Types.ObjectId.isValid(req.params.tenantId)) {
            return res.status(400).json({ message: 'Invalid tenant' });
        }
        const tenant = await Tenant.findOne({ _id: req.params.tenantId, user: req.user.id })
            .populate('room', 'roomNumber capacity user')
            .lean();
        if (!tenant || !tenant.room || String(tenant.room.user) !== String(req.user.id)) {
            return res.status(404).json({ message: 'Tenant not found' });
        }

        const { identityDocument, ...tenantDetails } = tenant;
        res.json({
            tenant: {
                ...tenantDetails,
                identityDocument: identityDocument?.fileId ? {
                    originalName: identityDocument.originalName,
                    mimeType: identityDocument.mimeType,
                    uploadedAt: identityDocument.uploadedAt
                } : null
            }
        });
    } catch (error) {
        console.error('Failed to load tenant details:', error);
        res.status(500).json({ message: 'Failed to load tenant details' });
    }
};

const assignTenantBed = async (req, res) => {
    try {
        if (!mongoose.Types.ObjectId.isValid(req.params.tenantId)) {
            return res.status(400).json({ message: 'Invalid tenant' });
        }
        const tenant = await Tenant.findOne({ _id: req.params.tenantId, user: req.user.id });
        if (!tenant || !tenant.isActive) {
            return res.status(404).json({ message: 'Active tenant not found' });
        }
        const room = await Room.findOne({ _id: tenant.room, user: req.user.id });
        if (!room) return res.status(404).json({ message: 'Room not found' });

        const bedNumber = String(req.body.bedNumber || '').trim();
        const bedIndex = Number(bedNumber);
        if (!Number.isInteger(bedIndex) || bedIndex < 1 || bedIndex > room.capacity || String(bedIndex) !== bedNumber) {
            return res.status(400).json({ message: 'Select a valid bed in this room' });
        }

        const occupied = await Tenant.findOne({
            user: req.user.id,
            room: room._id,
            isActive: true,
            bedNumber,
            _id: { $ne: tenant._id }
        });
        if (occupied) return res.status(409).json({ message: 'That bed is already occupied' });

        tenant.bedNumber = bedNumber;
        const activeRecord = tenant.occupancyHistory.find((entry) =>
            !entry.vacatingDate && String(entry.room) === String(room._id)
        );
        if (activeRecord) {
            activeRecord.bedNumber = bedNumber;
        } else {
            tenant.occupancyHistory.push({
                room: room._id,
                roomNumber: room.roomNumber,
                bedNumber,
                joiningDate: tenant.joiningDate || new Date()
            });
        }
        await tenant.save();
        res.json({ message: 'Bed assignment updated', bedNumber });
    } catch (error) {
        if (error.code === 11000) {
            return res.status(409).json({ message: 'That bed is already occupied' });
        }
        console.error('Failed to assign tenant bed:', error);
        res.status(500).json({ message: 'Failed to assign tenant bed' });
    }
};

const vacateTenant = async (req, res) => {
    try {
        if (!mongoose.Types.ObjectId.isValid(req.params.tenantId)) {
            return res.status(400).json({ message: 'Invalid tenant' });
        }
        const tenant = await Tenant.findOne({ _id: req.params.tenantId, user: req.user.id });
        if (!tenant || !tenant.isActive) {
            return res.status(404).json({ message: 'Active tenant not found' });
        }

        const vacatingDate = req.body.vacatingDate ? new Date(req.body.vacatingDate) : null;
        if (!vacatingDate || Number.isNaN(vacatingDate.getTime())) {
            return res.status(400).json({ message: 'Enter a valid vacating date' });
        }
        const activeRecord = tenant.occupancyHistory.find((entry) =>
            !entry.vacatingDate && String(entry.room) === String(tenant.room)
        );
        const joiningDate = activeRecord?.joiningDate || tenant.joiningDate;
        if (joiningDate && vacatingDate < new Date(joiningDate)) {
            return res.status(400).json({ message: 'Vacating date cannot be before the joining date' });
        }

        if (activeRecord) {
            activeRecord.vacatingDate = vacatingDate;
        } else {
            const room = await Room.findOne({ _id: tenant.room, user: req.user.id }).select('roomNumber');
            tenant.occupancyHistory.push({
                room: tenant.room,
                roomNumber: room?.roomNumber || 'Unknown',
                bedNumber: tenant.bedNumber || null,
                joiningDate: tenant.joiningDate || vacatingDate,
                vacatingDate
            });
        }
        tenant.isActive = false;
        tenant.bedNumber = null;
        tenant.vacatedAt = vacatingDate;
        await tenant.save();

        res.json({ message: 'Tenant vacated; tenant and payment history were preserved' });
    } catch (error) {
        console.error('Failed to vacate tenant:', error);
        res.status(500).json({ message: 'Failed to vacate tenant' });
    }
};

const deleteTenantOccupancyHistory = async (req, res) => {
    try {
        if (!mongoose.Types.ObjectId.isValid(req.params.tenantId) ||
            !mongoose.Types.ObjectId.isValid(req.params.historyId)) {
            return res.status(400).json({ message: 'Invalid tenant history record' });
        }
        const tenant = await Tenant.findOne({ _id: req.params.tenantId, user: req.user.id });
        if (!tenant) return res.status(404).json({ message: 'Tenant not found' });
        if (tenant.isActive) {
            return res.status(409).json({ message: 'History for an active tenant cannot be deleted' });
        }
        const record = tenant.occupancyHistory.id(req.params.historyId);
        if (!record || !record.vacatingDate) {
            return res.status(404).json({ message: 'Vacated occupancy record not found' });
        }

        const deletedRecord = {
            roomNumber: record.roomNumber,
            bedNumber: record.bedNumber,
            joiningDate: record.joiningDate,
            vacatingDate: record.vacatingDate
        };
        tenant.occupancyHistory.pull(record._id);
        await tenant.save();
        await AuditLog.create({
            user: req.user.id,
            action: 'delete_tenant_occupancy_history',
            details: { tenantId: tenant._id, deletedRecord },
            ipAddress: req.ip,
            userAgent: req.get('User-Agent')
        });
        res.json({
            message: 'Occupancy history record deleted; tenant, identity document, receipts, and payment history were preserved'
        });
    } catch (error) {
        console.error('Failed to delete tenant occupancy history:', error);
        res.status(500).json({ message: 'Failed to delete tenant occupancy history' });
    }
};

const downloadIdentityDocument = async (req, res) => {
    try {
        if (!mongoose.Types.ObjectId.isValid(req.params.tenantId)) {
            return res.status(400).json({ message: 'Invalid tenant' });
        }
        const tenant = await Tenant.findOne({ _id: req.params.tenantId, user: req.user.id })
            .select('identityDocument user')
            .lean();
        const fileId = tenant?.identityDocument?.fileId;
        if (!fileId) return res.status(404).json({ message: 'Identity document not found' });

        const bucket = getIdentityBucket();
        const file = await bucket.find({
            _id: fileId,
            'metadata.userId': String(req.user.id)
        }).next();
        if (!file) return res.status(404).json({ message: 'Identity document not found' });

        const filename = String(tenant.identityDocument.originalName || 'identity-document')
            .replace(/[^\x20-\x7e]|[\r\n"\\]/g, '_');
        res.set({
            'Content-Type': tenant.identityDocument.mimeType,
            'Content-Disposition': `inline; filename="${filename}"`,
            'X-Content-Type-Options': 'nosniff',
            'Cache-Control': 'private, no-store'
        });
        const downloadStream = bucket.openDownloadStream(fileId);
        downloadStream.on('error', (error) => {
            if (!res.headersSent) {
                res.status(404).json({ message: 'Identity document could not be found' });
            } else {
                res.destroy(error);
            }
        });
        downloadStream.pipe(res);
    } catch (error) {
        console.error('Failed to download tenant identity document:', error);
        if (!res.headersSent) res.status(500).json({ message: 'Failed to download identity document' });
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
            tenant = await Tenant.findOne({ _id: tenantId, user: req.user.id })
                .populate('room', 'roomNumber user');
            if (!tenant || !tenant.room || String(tenant.room.user) !== String(req.user.id)) {
                return res.status(404).json({ message: 'Tenant not found' });
            }
        } else {
            if (!roomNumber || !tenantName || !tenantPhone) {
                return res.status(400).json({ message: 'A complete tenant identity is required' });
            }
            room = String(roomNumber);
        }

        const query = { user: req.user.id };
        if (tenant) {
            query.tenant = tenant._id;
        } else {
            query.roomNumber = room;
            query.tenantName = new RegExp(`^${escapeRegex(String(tenantName))}$`, 'i');
            query.tenantPhone = String(tenantPhone);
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

module.exports = {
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
};
