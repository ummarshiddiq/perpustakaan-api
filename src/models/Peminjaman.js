const mongoose = require("mongoose");

const itemSchema = new mongoose.Schema({

    buku: {
        type: mongoose.Schema.Types.ObjectId,
        ref: "Book",
        required: true
    },

    judulBuku: {
        type: String,
        required: true
    },

    jumlah: {
        type: Number,
        required: true,
        min: 1
    }

}, {
    _id: false
});

const peminjamanSchema = new mongoose.Schema({

    anggota: {
        type: mongoose.Schema.Types.ObjectId,
        ref: "Anggota",
        required: true
    },

    items: {
        type: [itemSchema],
        required: true,
        validate: value => value.length > 0
    },

    tanggalPinjam: {
        type: Date,
        default: Date.now
    },

    jatuhTempo: {
        type: Date,
        required: true
    },

    tanggalKembali: {
        type: Date,
        default: null
    },

    status: {
        type: String,
        enum: ["dipinjam", "dikembalikan"],
        default: "dipinjam"
    }

}, {
    timestamps: true
});

module.exports = mongoose.model(
    "Peminjaman",
    peminjamanSchema
);