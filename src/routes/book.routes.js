const router = require("express").Router();

const Book = require("../models/Book");
const Peminjaman = require("../models/Peminjaman");

const { protect } = require("../middleware/auth.middleware");
const asyncHandler = require("../utils/asyncHandler");

// GET: Menampilkan seluruh buku
router.get("/", asyncHandler(async (req, res) => {

    const page = Math.max(
        parseInt(req.query.page) || 1,
        1
    );

    const limit = Math.min(
        Math.max(parseInt(req.query.limit) || 10, 1),
        100
    );

    const filter = {};

    // Filtering berdasarkan kategori
    if (req.query.kategori) {
        filter.kategori = new RegExp(
            String(req.query.kategori).replace(
                /[.*+?^${}()|[\]\\]/g, "\\$&"
            ),
            "i"
        );
    }

    // Pencarian judul, penulis, ISBN
    if (req.query.q) {

        const keyword = String(req.query.q).replace(
            /[.*+?^${}()|[\]\\]/g, "\\$&"
        );

        filter.$or = [
            { judul: new RegExp(keyword, "i") },
            { penulis: new RegExp(keyword, "i") },
            { isbn: new RegExp(keyword, "i") }
        ];
    }

    // Filter ketersediaan stok
    if (req.query.stok === "tersedia") {
        filter.stokTersedia = { $gt: 0 };
    }

    if (req.query.stok === "habis") {
        filter.stokTersedia = 0;
    }

    // Sorting
    const allowedSort = [
        "judul",
        "penulis",
        "tahunTerbit",
        "createdAt",
        "stokTersedia"
    ];

    const sortBy = allowedSort.includes(req.query.sortBy)
        ? req.query.sortBy
        : "createdAt";

    const order = req.query.order === "asc" ? 1 : -1;

    const [data, total] = await Promise.all([

        Book.find(filter)
            .sort({ [sortBy]: order })
            .skip((page - 1) * limit)
            .limit(limit),

        Book.countDocuments(filter)

    ]);

    res.json({
        message: "Data buku berhasil ditampilkan.",
        data,
        pagination: {
            page,
            limit,
            total,
            totalPages: Math.ceil(total / limit)
        }
    });

}));

// GET: Detail buku
router.get("/:id", asyncHandler(async (req, res) => {

    const book = await Book.findById(req.params.id);

    if (!book) {
        return res.status(404).json({
            message: "Buku tidak ditemukan."
        });
    }

    res.json({
        data: book
    });

}));

// POST: Tambah buku
router.post("/", protect, asyncHandler(async (req, res) => {

    const body = { ...req.body };

    if (body.stokTersedia === undefined) {
        body.stokTersedia = body.stokTotal;
    }

    const book = await Book.create(body);

    res.status(201).json({
        message: "Buku berhasil ditambahkan.",
        data: book
    });

}));

// PUT: Update buku
router.put("/:id", protect, asyncHandler(async (req, res) => {

    const book = await Book.findById(req.params.id);

    if (!book) {
        return res.status(404).json({
            message: "Buku tidak ditemukan."
        });
    }

    const allowedFields = [
        "judul",
        "penulis",
        "isbn",
        "penerbit",
        "tahunTerbit",
        "kategori",
        "stokTotal",
        "stokTersedia"
    ];

    allowedFields.forEach(field => {

        if (req.body[field] !== undefined) {
            book[field] = req.body[field];
        }

    });

    await book.save();

    res.json({
        message: "Buku berhasil diperbarui.",
        data: book
    });

}));

// DELETE: Hapus buku
router.delete("/:id", protect, asyncHandler(async (req, res) => {

    const book = await Book.findById(req.params.id);

    if (!book) {
        return res.status(404).json({
            message: "Buku tidak ditemukan."
        });
    }

    const activeLoan = await Peminjaman.exists({
        status: "dipinjam",
        "items.buku": book._id
    });

    if (activeLoan) {
        return res.status(409).json({
            message: "Buku masih dalam peminjaman aktif."
        });
    }

    await book.deleteOne();

    res.json({
        message: "Buku berhasil dihapus."
    });

}));

module.exports = router;