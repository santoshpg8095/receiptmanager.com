const mongoose = require('mongoose');

const RoomSchema = new mongoose.Schema({
    user: {
        type: mongoose.Schema.Types.ObjectId,
        ref: 'User',
        required: true
    },
    roomNumber: {
        type: String,
        required: [true, 'Please add a room number'],
        trim: true,
        maxlength: 40
    },
    capacity: {
        type: Number,
        required: [true, 'Please add room capacity'],
        min: 1
    },
    monthlyRent: {
        type: Number,
        min: 0,
        default: 0
    },
    createdAt: {
        type: Date,
        default: Date.now
    }
});

RoomSchema.index({ user: 1, roomNumber: 1 }, { unique: true });

module.exports = mongoose.model('Room', RoomSchema);
