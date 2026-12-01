const express = require("express");
const helmet = require("helmet");
const rateLimit = require("express-rate-limit");

const authRoutes = require("./routes/auth.routes");
const bookRoutes = require("./routes/book.routes");
const memberRoutes = require("./routes/member.routes");
const loanRoutes = require("./routes/loan.routes");

const {
    notFound,
    errorHandler
} = require("./middleware/error.middleware");

const app = express();

app.use(helmet());

app.use(express.json({ limit: "1mb" }));

app.use(express.urlencoded({
    extended: false
}));

app.use(rateLimit({
    windowMs: 15 * 60 * 1000,
    limit: 300
}));

app.get("/", (req, res) => {
    res.json({
        message: "API Sistem Perpustakaan",
        status: "Berhasil dijalankan"
    });
});

app.get("/api", (req, res) => {
    res.json({
        nama: "Sistem Perpustakaan",
        versi: "1.0.0",
        fitur: [
            "CRUD Buku",
            "Data Anggota",
            "Peminjaman Buku",
            "Pengembalian Buku",
            "Autentikasi JWT",
            "Filtering",
            "Sorting",
            "Pagination",
            "RFC 7807"
        ]
    });
});

app.use("/api/auth", authRoutes);
app.use("/api/buku", bookRoutes);
app.use("/api/anggota", memberRoutes);
app.use("/api/peminjaman", loanRoutes);

app.use(notFound);
app.use(errorHandler);

module.exports = app;