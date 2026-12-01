const router = require("express").Router();

const mongoose = require("mongoose");

const Book = require("../models/Book");
const Anggota = require("../models/Anggota");
const Peminjaman = require("../models/Peminjaman");

const { protect } = require("../middleware/auth.middleware");

const asyncHandler = require("../utils/asyncHandler");

const problem = (status, title, detail, instance) => ({
    type: "about:blank",
    title,
    status,
    detail,
    instance
});

// Semua endpoint peminjaman wajib menggunakan JWT
router.use(protect);

// POST: Membuat peminjaman
router.post("/", asyncHandler(async (req, res) => {

    const { anggotaId, items, jatuhTempo } = req.body;

    // Validasi anggota
    if (!mongoose.isValidObjectId(anggotaId)) {
        return res.status(400).json(
            problem(
                400,
                "Bad Request",
                "ID anggota tidak valid.",
                req.originalUrl
            )
        );
    }

    // Validasi item
    if (!Array.isArray(items) || items.length === 0) {
        return res.status(400).json(
            problem(
                400,
                "Bad Request",
                "Minimal satu buku harus dipinjam.",
                req.originalUrl
            )
        );
    }

    // Validasi tanggal
    const dueDate = new Date(jatuhTempo);

    if (
        !jatuhTempo ||
        Number.isNaN(dueDate.getTime()) ||
        dueDate <= new Date()
    ) {
        return res.status(400).json(
            problem(
                400,
                "Bad Request",
                "Tanggal jatuh tempo harus valid dan di masa depan.",
                req.originalUrl
            )
        );
    }

    // Memeriksa anggota
    const anggota = await Anggota.findById(anggotaId);

    if (!anggota || anggota.status !== "aktif") {
        return res.status(404).json(
            problem(
                404,
                "Member Not Found",
                "Anggota tidak ditemukan atau tidak aktif.",
                req.originalUrl
            )
        );
    }

    // Menggabungkan ID buku yang sama
    const normalized = new Map();

    for (const item of items) {

        if (
            !item ||
            !mongoose.isValidObjectId(item.bukuId) ||
            !Number.isInteger(item.jumlah) ||
            item.jumlah < 1
        ) {
            return res.status(400).json(
                problem(
                    400,
                    "Bad Request",
                    "ID buku dan jumlah peminjaman tidak valid.",
                    req.originalUrl
                )
            );
        }

        const id = String(item.bukuId);

        normalized.set(
            id,
            (normalized.get(id) || 0) + item.jumlah
        );
    }

    const reserved = [];

    try {

        const loanItems = [];

        // Memeriksa dan mengurangi stok
        for (const [bookId, jumlah] of normalized.entries()) {

            const book = await Book.findOneAndUpdate(
                {
                    _id: bookId,
                    stokTersedia: { $gte: jumlah }
                },
                {
                    $inc: {
                        stokTersedia: -jumlah
                    }
                },
                {
                    new: true
                }
            );

            if (!book) {

                const exists = await Book.exists({
                    _id: bookId
                });

                const error = new Error(
                    exists
                        ? "Stok buku tidak mencukupi."
                        : "Buku tidak ditemukan."
                );

                error.status = exists ? 409 : 404;

                error.title = exists
                    ? "Insufficient Stock"
                    : "Book Not Found";

                throw error;
            }

            reserved.push({
                bookId: book._id,
                jumlah
            });

            loanItems.push({
                buku: book._id,
                judulBuku: book.judul,
                jumlah
            });
        }

        // Membuat data peminjaman
        const peminjaman = await Peminjaman.create({

            anggota: anggota._id,

            items: loanItems,

            jatuhTempo: dueDate

        });

        return res.status(201).json({

            message: "Peminjaman berhasil dibuat.",

            data: peminjaman

        });

    } catch (error) {

        // Kompensasi stok jika pembuatan transaksi gagal
        await Promise.all(
            reserved.map(({ bookId, jumlah }) =>
                Book.updateOne(
                    { _id: bookId },
                    { $inc: { stokTersedia: jumlah } }
                )
            )
        );

        throw error;
    }

}));

// GET: Menampilkan seluruh peminjaman
router.get("/", asyncHandler(async (req, res) => {

    const filter = {};

    if (
        ["dipinjam", "dikembalikan"].includes(req.query.status)
    ) {
        filter.status = req.query.status;
    }

    const data = await Peminjaman.find(filter)
        .populate("anggota", "nama email")
        .populate("items.buku", "judul isbn")
        .sort({ createdAt: -1 })
        .limit(100);

    res.json({
        message: "Data peminjaman berhasil ditampilkan.",
        data
    });

}));

// GET: Detail peminjaman
router.get("/:id", asyncHandler(async (req, res) => {

    const data = await Peminjaman.findById(req.params.id)
        .populate("anggota", "nama email")
        .populate("items.buku", "judul isbn");

    if (!data) {
        return res.status(404).json(
            problem(
                404,
                "Not Found",
                "Peminjaman tidak ditemukan.",
                req.originalUrl
            )
        );
    }

    res.json({ data });

}));

// PATCH: Mengembalikan buku
router.patch("/:id/kembali", asyncHandler(async (req, res) => {

    const loan = await Peminjaman.findById(req.params.id);

    if (!loan) {
        return res.status(404).json(
            problem(
                404,
                "Not Found",
                "Peminjaman tidak ditemukan.",
                req.originalUrl
            )
        );
    }

    if (loan.status === "dikembalikan") {
        return res.status(409).json(
            problem(
                409,
                "Conflict",
                "Buku sudah dikembalikan sebelumnya.",
                req.originalUrl
            )
        );
    }

    const restored = [];

    try {

        // Menambahkan kembali stok
        for (const item of loan.items) {

            await Book.updateOne(
                { _id: item.buku },
                {
                    $inc: {
                        stokTersedia: item.jumlah
                    }
                }
            );

            restored.push({
                bookId: item.buku,
                jumlah: item.jumlah
            });

        }

        loan.status = "dikembalikan";
        loan.tanggalKembali = new Date();

        await loan.save();

    } catch (error) {

        // Kompensasi jika perubahan transaksi gagal
        await Promise.all(
            restored.map(({ bookId, jumlah }) =>
                Book.updateOne(
                    { _id: bookId },
                    {
                        $inc: {
                            stokTersedia: -jumlah
                        }
                    }
                )
            )
        );

        throw error;
    }

    res.json({
        message: "Buku berhasil dikembalikan.",
        data: loan
    });

}));

module.exports = router;