function emptyToNull(value) {
    return value === undefined || value === "" ? null : value;
}

module.exports = { emptyToNull };
