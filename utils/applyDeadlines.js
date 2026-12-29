const { runDBCommand, runInTransaction } = require("../db/connection");
const { returnStock } = require("./orderStock");

async function moveOrders(selectSql, newStatus) {
    const orders = await runDBCommand(selectSql);
    for (const order of orders) {
        await runDBCommand(
            "UPDATE customer_order SET order_status = ? WHERE customer_order_id = ?",
            [newStatus, order.customer_order_id]
        );
        await returnStock(order.customer_order_id);
    }
}

async function applyDeadlines() {
    await runInTransaction(async () => {
        await moveOrders(
            `SELECT customer_order_id
             FROM customer_order
             WHERE order_status = 'Оформлене'
               AND paid_date IS NULL
               AND DATEDIFF(CURDATE(), DATE(order_date)) >= 3`,
            "Скасоване"
        );
        await moveOrders(
            `SELECT customer_order_id
             FROM customer_order
             JOIN delivery_method ON delivery_method.delivery_method_id = customer_order.delivery_method_id
             WHERE order_status = 'Відправлене'
               AND DATEDIFF(CURDATE(), shipped_date) >= delivery_method.delivery_days + 5`,
            "Повернене"
        );
    });
}

module.exports = { applyDeadlines };
