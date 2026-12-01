const mongoose = require("mongoose");

const anggotaSchema = new mongoose.Schema({

    nama: {
        type: String,
        required: true,
        trim: true
    },

    email: {
        type: String,
        required: true,
        unique: true,
        lowercase: true,
        trim: true
    },

    noTelepon: {
        type: String,
        default: ""
    },

    alamat: {
        type: String,
        default: ""
    },

    status: {
        type: String,
        enum: ["aktif", "nonaktif"],
        default: "aktif"
    }

}, {
    timestamps: true
});

module.exports = mongoose.model(
    "Anggota",
    anggotaSchema
);