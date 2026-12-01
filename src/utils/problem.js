function sendProblem(res, status, title, detail, instance) {
    return res.status(status)
        .type("application/problem+json")
        .json({
            type: "about:blank",
            title,
            status,
            detail,
            instance
        });
}

module.exports = sendProblem;