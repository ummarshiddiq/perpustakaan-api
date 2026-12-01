const router = require("express").Router();

const Anggota = require("../models/Anggota");

const { protect } = require("../middleware/auth.middleware");

const asyncHandler = require("../utils/asyncHandler");

// GET: Menampilkan anggota
router.get("/", protect, asyncHandler(async (req, res) => {

    const data = await Anggota.find()
        .sort({ nama: 1 })
        .limit(200);

    res.json({
        message: "Data anggota berhasil ditampilkan.",
        data
    });

}));

// POST: Menambahkan anggota
router.post("/", protect, asyncHandler(async (req, res) => {

    const anggota = await Anggota.create(req.body);

    res.status(201).json({
        message: "Anggota berhasil ditambahkan.",
        data: anggota
    });

}));

module.exports = router;