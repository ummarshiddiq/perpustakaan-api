const mongoose = require("mongoose");

const bookSchema = new mongoose.Schema({
    judul: {
        type: String,
        required: true,
        trim: true
    },

    penulis: {
        type: String,
        required: true,
        trim: true
    },

    isbn: {
        type: String,
        required: true,
        unique: true,
        trim: true
    },

    penerbit: {
        type: String,
        default: ""
    },

    tahunTerbit: {
        type: Number,
        min: 1000
    },

    kategori: {
        type: String,
        default: "Umum"
    },

    stokTotal: {
        type: Number,
        required: true,
        min: 0
    },

    stokTersedia: {
        type: Number,
        required: true,
        min: 0
    }

}, {
    timestamps: true
});

bookSchema.pre("validate", function () {
    if (this.stokTersedia > this.stokTotal) {
        this.invalidate(
            "stokTersedia",
            "Stok tersedia tidak boleh melebihi stok total."
        );
    }
});

module.exports = mongoose.model("Book", bookSchema);