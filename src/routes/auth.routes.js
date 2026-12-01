const router = require("express").Router();

const jwt = require("jsonwebtoken");

const User = require("../models/User");

const { protect } = require("../middleware/auth.middleware");

const asyncHandler = require("../utils/asyncHandler");

router.post("/register", asyncHandler(async (req, res) => {

    const { nama, email, password } = req.body;

    if (!nama || !email || !password) {
        return res.status(400).json({
            message: "Nama, email, dan password wajib diisi."
        });
    }

    if (password.length < 8) {
        return res.status(400).json({
            message: "Password minimal 8 karakter."
        });
    }

    const user = await User.create({
        nama,
        email,
        password
    });

    res.status(201).json({
        message: "Registrasi berhasil.",
        user: {
            id: user._id,
            nama: user.nama,
            email: user.email
        }
    });

}));

router.post("/login", asyncHandler(async (req, res) => {

    const { email, password } = req.body;

    const user = await User.findOne({
        email: String(email || "").toLowerCase()
    }).select("+password");

    if (!user || !(await user.comparePassword(
        String(password || "")
    ))) {
        return res.status(401).json({
            message: "Email atau password salah."
        });
    }

    const token = jwt.sign(
        { sub: user._id.toString() },
        process.env.JWT_SECRET,
        { expiresIn: process.env.JWT_EXPIRES_IN || "2h" }
    );

    res.json({
        message: "Login berhasil.",
        tokenType: "Bearer",
        token,
        user: {
            id: user._id,
            nama: user.nama,
            email: user.email
        }
    });

}));

router.get("/me", protect, (req, res) => {

    res.json({
        message: "Autentikasi berhasil.",
        user: req.user
    });

});

module.exports = router;