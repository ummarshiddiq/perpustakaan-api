const mongoose = require("mongoose");

async function connectDB() {
    const uri = process.env.MONGODB_URI;

    if (!uri) {
        throw new Error("MONGODB_URI belum diatur.");
    }

    await mongoose.connect(uri, {
        serverSelectionTimeoutMS: 10000
    });

    console.log(
        "Terhubung ke MongoDB:",
        mongoose.connection.name
    );
}

module.exports = connectDB;