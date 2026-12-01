const mongoose = require('mongoose');

const OccupancySchema = new mongoose.Schema({
    room: {
        type: mongoose.Schema.Types.ObjectId,
        ref: 'Room',
        required: true
    },
    roomNumber: {
        type: String,
        required: true
    },
    bedNumber: {
        type: String,
        default: null
    },
    joiningDate: {
        type: Date,
        required: true
    },
    vacatingDate: {
        type: Date,
        default: null
    }
}, { timestamps: true });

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
    bedNumber: {
        type: String,
        trim: true,
        default: null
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
    identityDocument: {
        fileId: {
            type: mongoose.Schema.Types.ObjectId
        },
        originalName: {
            type: String,
            maxlength: 255
        },
        mimeType: {
            type: String,
            enum: ['application/pdf', 'image/jpeg', 'image/png', 'image/webp']
        },
        size: {
            type: Number,
            max: 8 * 1024 * 1024
        },
        uploadedAt: Date
    },
    occupancyHistory: {
        type: [OccupancySchema],
        default: []
    },
    vacatedAt: {
        type: Date,
        default: null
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
TenantSchema.index(
    { user: 1, room: 1, bedNumber: 1 },
    {
        unique: true,
        partialFilterExpression: {
            isActive: true,
            bedNumber: { $type: 'string' }
        }
    }
);

module.exports = mongoose.model('Tenant', TenantSchema);
