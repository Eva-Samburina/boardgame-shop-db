function validDate(value) {
    return /^\d{4}-\d{2}-\d{2}$/.test(value || "") ? value : "";
}

function periodConditions(query, alias) {
    const dateFrom = validDate(query.date_from);
    const dateTo = validDate(query.date_to);
    const conditions = [];
    const params = [];
    if (dateFrom !== "") {
        conditions.push(`DATE(${alias}.order_date) >= ?`);
        params.push(dateFrom);
    }
    if (dateTo !== "") {
        conditions.push(`DATE(${alias}.order_date) <= ?`);
        params.push(dateTo);
    }
    return { conditions, params, dateFrom, dateTo };
}

module.exports = { periodConditions };
