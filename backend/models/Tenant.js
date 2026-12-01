const mongoose = require('mongoose');

const TenantSchema = new mongoose.Schema({
    user: {
        type: mongoose.Schema.Types.ObjectId,
        ref: 'User',
        required: true
    },
    room: {
        type: mongoose.Schema.Types.ObjectId,
        ref: 'Room',
        required: true
    },
    name: {
        type: String,
        required: [true, 'Please add tenant name'],
        trim: true,
        maxlength: 120
    },
    phone: {
        type: String,
        required: [true, 'Please add tenant phone number'],
        trim: true,
        maxlength: 30
    },
    email: {
        type: String,
        trim: true,
        lowercase: true
    },
    joiningDate: {
        type: Date,
        default: Date.now
    },
    monthlyRent: {
        type: Number,
        min: 0,
        default: 0
    },
    securityDeposit: {
        type: Number,
        min: 0,
        default: 0
    },
    dueDay: {
        type: Number,
        min: 1,
        max: 31,
        default: 1
    },
    profilePhoto: {
        type: String
    },
    isActive: {
        type: Boolean,
        default: true
    },
    createdAt: {
        type: Date,
        default: Date.now
    }
});

TenantSchema.index({ user: 1, room: 1, phone: 1 });

module.exports = mongoose.model('Tenant', TenantSchema);
