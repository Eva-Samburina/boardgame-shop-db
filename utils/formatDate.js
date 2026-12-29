function formatIsoDate(isoDate) {
    return isoDate.split("-").reverse().join(".");
}

function formatNow() {
    return new Date().toLocaleString("uk-UA", { dateStyle: "short", timeStyle: "short" });
}

module.exports = { formatIsoDate, formatNow };
