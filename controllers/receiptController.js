const { runDBCommand } = require("../db/connection");
const { buildReceipt } = require("../utils/receiptPdf");

exports.getReceipt = async (request, response) => {
    const orders = await runDBCommand(
        `SELECT customer_order.customer_order_id, customer_order.order_status, customer_order.delivery_city, customer_order.delivery_addr,
                customer_order.recipient_phone, customer_order.delivery_total,
                DATE_FORMAT(customer_order.order_date, '%d.%m.%Y %H:%i') AS order_date_text,
                CONCAT_WS(' ', customer_order.recipient_last_name, customer_order.recipient_first_name, customer_order.recipient_middle_name) AS recipient,
                delivery_method.name AS delivery_name, payment_method.name AS payment_name,
                order_total.items_total, order_total.discount_percent, order_total.discount_sum, order_total.total_to_pay
         FROM customer_order
         JOIN order_total ON order_total.customer_order_id = customer_order.customer_order_id
         JOIN delivery_method ON delivery_method.delivery_method_id = customer_order.delivery_method_id
         JOIN payment_method ON payment_method.payment_method_id = customer_order.payment_method_id
         WHERE customer_order.customer_order_id = ?`,
        [request.params.id]
    );
    if (orders.length === 0) {
        return response.status(404).render("error", { message: "Замовлення не знайдено" });
    }
    const items = await runDBCommand(
        `SELECT game.name, game.article_num, order_item.quantity, order_item.sale_price, order_item.quantity * order_item.sale_price AS item_total
         FROM order_item
         JOIN game ON game.game_id = order_item.game_id
         WHERE order_item.customer_order_id = ?
         ORDER BY game.name`,
        [request.params.id]
    );
    response.setHeader("Content-Type", "application/pdf");
    response.setHeader("Content-Disposition", `inline; filename="receipt-${orders[0].customer_order_id}.pdf"`);
    const document = buildReceipt(orders[0], items);
    document.pipe(response);
    document.end();
};
