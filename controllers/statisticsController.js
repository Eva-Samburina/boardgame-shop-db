const { runDBCommand } = require("../db/connection");
const { periodConditions } = require("../utils/period");
const { applyDeadlines } = require("../utils/applyDeadlines");
const { buildSalesReport } = require("../utils/salesReportPdf");

function andAll(conditions) {
    return conditions.length > 0 ? " AND " + conditions.join(" AND ") : "";
}

const ACTIVE_ORDER = "customer_order.order_status NOT IN ('Скасоване', 'Повернене')";

function whereAll(conditions) {
    return conditions.length > 0 ? "WHERE " + conditions.join(" AND ") : "";
}

async function loadGameSales(query) {
    const period = periodConditions(query, "customer_order");
    const sales = await runDBCommand(
        `SELECT game.name, game.article_num, publisher.name AS publisher_name,
                COALESCE(SUM(sold_items.quantity), 0) AS sold_quantity,
                COALESCE(SUM(sold_items.quantity * sold_items.sale_price), 0) AS sold_sum
         FROM game
         JOIN publisher ON publisher.publisher_id = game.publisher_id
         LEFT JOIN (SELECT order_item.game_id, order_item.quantity, order_item.sale_price
                    FROM order_item
                    JOIN customer_order ON customer_order.customer_order_id = order_item.customer_order_id
                    WHERE customer_order.order_status NOT IN ('Скасоване', 'Повернене')${andAll(period.conditions)}) sold_items
                ON sold_items.game_id = game.game_id
         GROUP BY game.game_id, game.name, game.article_num, publisher.name
         ORDER BY sold_sum DESC, game.name`,
        period.params
    );
    const totalQuantity = sales.reduce((sum, row) => sum + Number(row.sold_quantity), 0);
    const totalSum = sales.reduce((sum, row) => sum + Number(row.sold_sum), 0);
    return { sales, totalQuantity, totalSum: totalSum.toFixed(2), period };
}

exports.getGameSales = async (request, response) => {
    await applyDeadlines();
    response.render("statistics/games", await loadGameSales(request.query));
};

exports.getGameSalesReport = async (request, response) => {
    await applyDeadlines();
    const data = await loadGameSales(request.query);
    response.setHeader("Content-Type", "application/pdf");
    response.setHeader("Content-Disposition", 'inline; filename="sales-report.pdf"');
    const document = buildSalesReport(data.sales, data.totalQuantity, data.totalSum, data.period);
    document.pipe(response);
    document.end();
};

exports.getCustomerActivity = async (request, response) => {
    await applyDeadlines();
    const customers = await runDBCommand(
        `SELECT customer_totals.full_name, customer_totals.phone, customer_totals.orders_count, customer_totals.received_total,
                COALESCE((SELECT discount_level.discount_percent
                          FROM discount_level
                          WHERE discount_level.threshold_total <= customer_totals.received_total
                          ORDER BY discount_level.threshold_total DESC
                          LIMIT 1), 0) AS current_percent
         FROM (SELECT customer.customer_id,
                      CONCAT_WS(' ', customer.last_name, customer.first_name, customer.middle_name) AS full_name,
                      customer.phone,
                      COUNT(customer_order.customer_order_id) AS orders_count,
                      COALESCE(SUM(CASE WHEN customer_order.order_status = 'Отримане' THEN order_total.items_total END), 0) AS received_total
               FROM customer
               LEFT JOIN customer_order ON customer_order.customer_id = customer.customer_id
               LEFT JOIN order_total ON order_total.customer_order_id = customer_order.customer_order_id
               GROUP BY customer.customer_id, customer.last_name, customer.first_name, customer.middle_name, customer.phone) customer_totals
         ORDER BY customer_totals.received_total DESC, customer_totals.full_name`
    );
    response.render("statistics/customers", { customers });
};

async function loadUsage(table, key, query) {
    const period = periodConditions(query, "customer_order");
    const periodAll = periodConditions(query, "customer_order");
    const rows = await runDBCommand(
        `SELECT ${table}.name,
                COUNT(customer_order.customer_order_id) AS orders_count,
                COALESCE(SUM(order_total.total_to_pay), 0) AS total_sum,
                COALESCE(ROUND(100 * COUNT(customer_order.customer_order_id) /
                    NULLIF((SELECT COUNT(*) FROM customer_order ${whereAll([ACTIVE_ORDER].concat(periodAll.conditions))}), 0), 1), 0) AS share_percent
         FROM ${table}
         LEFT JOIN customer_order ON customer_order.${key} = ${table}.${key} AND ${ACTIVE_ORDER}${andAll(period.conditions)}
         LEFT JOIN order_total ON order_total.customer_order_id = customer_order.customer_order_id
         GROUP BY ${table}.${key}, ${table}.name
         ORDER BY orders_count DESC, ${table}.name`,
        periodAll.params.concat(period.params)
    );
    return { rows, period };
}

exports.getMethodUsage = async (request, response) => {
    await applyDeadlines();
    const delivery = await loadUsage("delivery_method", "delivery_method_id", request.query);
    const payment = await loadUsage("payment_method", "payment_method_id", request.query);
    response.render("statistics/usage", {
        deliveryRows: delivery.rows,
        paymentRows: payment.rows,
        period: delivery.period,
    });
};

exports.getMonthlyDynamics = async (request, response) => {
    await applyDeadlines();
    const period = periodConditions(request.query, "customer_order");
    const months = await runDBCommand(
        `SELECT DATE_FORMAT(customer_order.order_date, '%Y-%m') AS month_key,
                DATE_FORMAT(customer_order.order_date, '%m.%Y') AS month_text,
                COUNT(*) AS orders_count,
                SUM(order_total.total_to_pay) AS total_sum,
                ROUND(AVG(order_total.total_to_pay), 2) AS average_check
         FROM customer_order
         JOIN order_total ON order_total.customer_order_id = customer_order.customer_order_id
         ${whereAll([ACTIVE_ORDER].concat(period.conditions))}
         GROUP BY month_key, month_text
         ORDER BY month_key`,
        period.params
    );
    const maxCount = Math.max(1, ...months.map((row) => Number(row.orders_count)));
    response.render("statistics/monthly", { months, maxCount, period });
};
