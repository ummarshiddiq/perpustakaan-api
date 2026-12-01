require("dotenv").config();

const app = require("./src/app");
const connectDB = require("./src/config/db");

const PORT = process.env.PORT || 3000;

async function startServer() {
    try {
        if (!process.env.JWT_SECRET ||
            process.env.JWT_SECRET.length < 32) {
            throw new Error(
                "JWT_SECRET minimal harus 32 karakter."
            );
        }

        await connectDB();

        app.listen(PORT, () => {
            console.log("--------------------------------");
            console.log(" SISTEM PERPUSTAKAAN API");
            console.log("--------------------------------");
            console.log(`Server: http://localhost:${PORT}`);
            console.log(`API: http://localhost:${PORT}/api`);
            console.log("MongoDB berhasil terhubung.");
            console.log("--------------------------------");
        });

    } catch (error) {
        console.error("Server gagal dijalankan:");
        console.error(error.message);
        process.exit(1);
    }
}

startServer();