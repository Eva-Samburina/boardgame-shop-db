function toArray(value) {
    if (value === undefined || value === "") {
        return [];
    }
    return [].concat(value);
}

function numberOrEmpty(value) {
    if (value === undefined || value === "" || Number.isNaN(Number(value))) {
        return "";
    }
    return String(value);
}

function likePattern(term) {
    return "%" + term.replace(/[\\%_]/g, "\\$&") + "%";
}

function sortClause(columns, sort, dir, defaultSort, defaultDir) {
    const key = Object.hasOwn(columns, sort) ? sort : defaultSort;
    const direction = Object.hasOwn(columns, sort) ? (dir === "desc" ? "desc" : "asc") : defaultDir;
    return { sort: key, dir: direction, orderBy: `${columns[key]} ${direction.toUpperCase()}` };
}

module.exports = { toArray, numberOrEmpty, likePattern, sortClause };
