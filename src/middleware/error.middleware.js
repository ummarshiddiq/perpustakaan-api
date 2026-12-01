function notFound(req, res, next) {

    res.status(404)
        .type("application/problem+json")
        .json({
            type: "about:blank",
            title: "Not Found",
            status: 404,
            detail: "Endpoint tidak ditemukan.",
            instance: req.originalUrl
        });

}

function errorHandler(err, req, res, next) {

    if (res.headersSent) {
        return next(err);
    }

    let status = err.status || 500;
    let title = "Internal Server Error";
    let detail = err.message || "Terjadi kesalahan.";

    if (err.name === "ValidationError") {
        status = 400;
        title = "Validation Error";
        detail = "Data yang dikirim tidak valid.";
    }

    if (err.code === 11000) {
        status = 409;
        title = "Conflict";
        detail = "Data sudah terdaftar.";
    }

    if (err.name === "CastError") {
        status = 400;
        title = "Invalid ID";
        detail = "Format ID tidak valid.";
    }

    if (
        err.name === "JsonWebTokenError" ||
        err.name === "TokenExpiredError"
    ) {
        status = 401;
        title = "Unauthorized";
        detail = "Token tidak valid atau kedaluwarsa.";
    }

    if (status >= 500) {
        console.error(err);
        detail = "Terjadi kesalahan internal server.";
    }

    res.status(status)
        .type("application/problem+json")
        .json({
            type: "about:blank",
            title,
            status,
            detail,
            instance: req.originalUrl
        });
}

module.exports = {
    notFound,
    errorHandler
};