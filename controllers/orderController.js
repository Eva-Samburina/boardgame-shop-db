const { runDBCommand, runInTransaction } = require("../db/connection");
const { BusinessError } = require("../db/errors");
const { emptyToNull } = require("../utils/emptyToNull");
const { calculateOrder } = require("../utils/calculateOrder");
const { applyDeadlines } = require("../utils/applyDeadlines");
const { takeStock } = require("../utils/orderStock");
const { toArray, numberOrEmpty, sortClause } = require("../utils/queryHelpers");
const { ORDER_STATUSES } = require("../utils/lists");

exports.getOrderList = async (request, response) => {
    await applyDeadlines();
    const q = request.query;
    const filter = {
        statuses: toArray(q.status),
        deliveries: toArray(q.delivery),
        payments: toArray(q.payment),
        dateFrom: /^\d{4}-\d{2}-\d{2}$/.test(q.date_from || "") ? q.date_from : "",
        dateTo: /^\d{4}-\d{2}-\d{2}$/.test(q.date_to || "") ? q.date_to : "",
        totalFrom: numberOrEmpty(q.total_from),
        totalTo: numberOrEmpty(q.total_to),
    };
    const where = [];
    const params = [];
    if (filter.statuses.length > 0) {
        where.push("customer_order.order_status IN (?)");
        params.push(filter.statuses);
    }
    if (filter.deliveries.length > 0) {
        where.push("customer_order.delivery_method_id IN (?)");
        params.push(filter.deliveries);
    }
    if (filter.payments.length > 0) {
        where.push("customer_order.payment_method_id IN (?)");
        params.push(filter.payments);
    }
    if (filter.dateFrom !== "") {
        where.push("DATE(customer_order.order_date) >= ?");
        params.push(filter.dateFrom);
    }
    if (filter.dateTo !== "") {
        where.push("DATE(customer_order.order_date) <= ?");
        params.push(filter.dateTo);
    }
    if (filter.totalFrom !== "") {
        where.push("order_total.total_to_pay >= ?");
        params.push(filter.totalFrom);
    }
    if (filter.totalTo !== "") {
        where.push("order_total.total_to_pay <= ?");
        params.push(filter.totalTo);
    }
    const { sort, dir, orderBy } = sortClause(
        { date: "customer_order.order_date", total: "order_total.total_to_pay", recipient: "customer_order.recipient_last_name" },
        q.sort, q.dir, "date", "desc"
    );
    const orders = await runDBCommand(
        `SELECT customer_order.customer_order_id,
                DATE_FORMAT(customer_order.order_date, '%d.%m.%Y %H:%i') AS order_date_text,
                customer_order.order_status,
                CONCAT_WS(' ', customer_order.recipient_last_name, customer_order.recipient_first_name) AS recipient,
                customer_order.delivery_city,
                delivery_method.name AS delivery_name,
                payment_method.name AS payment_name,
                order_total.items_total, order_total.discount_percent, order_total.total_to_pay,
                DATE_FORMAT(customer_order.paid_date, '%d.%m.%Y') AS paid_text,
                DATE_FORMAT(customer_order.shipped_date, '%d.%m.%Y') AS shipped_text,
                DATE_FORMAT(customer_order.received_date, '%d.%m.%Y') AS received_text,
                customer_order.paid_date IS NOT NULL AS is_paid,
                CASE WHEN customer_order.order_status = 'Оформлене' AND customer_order.paid_date IS NULL
                     THEN 3 - DATEDIFF(CURDATE(), DATE(customer_order.order_date)) END AS days_to_cancel,
                CASE WHEN customer_order.order_status = 'Відправлене'
                     THEN delivery_method.delivery_days + 5 - DATEDIFF(CURDATE(), customer_order.shipped_date) END AS days_to_pickup,
                CASE WHEN customer_order.order_status = 'Отримане'
                     THEN 14 - DATEDIFF(CURDATE(), customer_order.received_date) END AS days_to_return,
                NULLIF(CONCAT_WS(' ', customer.last_name, customer.first_name), '') AS customer_name
         FROM customer_order
         JOIN order_total ON order_total.customer_order_id = customer_order.customer_order_id
         JOIN delivery_method ON delivery_method.delivery_method_id = customer_order.delivery_method_id
         JOIN payment_method ON payment_method.payment_method_id = customer_order.payment_method_id
         LEFT JOIN customer ON customer.customer_id = customer_order.customer_id
         ${where.length > 0 ? "WHERE " + where.join(" AND ") : ""}
         ORDER BY ${orderBy}, customer_order.customer_order_id DESC`,
        params
    );
    const deliveryMethods = await runDBCommand("SELECT delivery_method_id, name FROM delivery_method ORDER BY delivery_method_id");
    const paymentMethods = await runDBCommand("SELECT payment_method_id, name FROM payment_method ORDER BY payment_method_id");
    response.render("orders/index", {
        orders, filter, sort, dir, query: q, deliveryMethods, paymentMethods, statuses: ORDER_STATUSES,
    });
};

exports.showAddForm = async (request, response) => {
    const customers = await runDBCommand(
        `SELECT customer_id, last_name, first_name, middle_name, phone, email
         FROM customer
         ORDER BY last_name, first_name`
    );
    const games = await runDBCommand(
        `SELECT game_id, name, article_num, price, stock_quantity
         FROM game
         WHERE stock_quantity > 0
         ORDER BY name`
    );
    const deliveryMethods = await runDBCommand(
        "SELECT delivery_method_id, name, cost, free_from_total FROM delivery_method ORDER BY delivery_method_id"
    );
    const paymentMethods = await runDBCommand(
        "SELECT payment_method_id, name, min_order_total FROM payment_method ORDER BY payment_method_id"
    );
    response.render("orders/add", { customers, games, deliveryMethods, paymentMethods });
};

exports.calculate = async (request, response) => {
    const calculation = await calculateOrder(request.body);
    response.json(calculation);
};

exports.addOrder = async (request, response) => {
    const b = request.body;
    const calculation = await calculateOrder(b);
    const orderId = await runInTransaction(async () => {
        const result = await runDBCommand(
            `INSERT INTO customer_order (order_date, order_status, recipient_last_name, recipient_first_name,
                recipient_middle_name, recipient_phone, recipient_email, no_call, delivery_city, delivery_addr,
                comment, level_percent, promo_percent, delivery_total, customer_id, delivery_method_id,
                payment_method_id, discount_level_id, promo_code_id)
             VALUES (NOW(), 'Оформлене', ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
            [
                b.recipient_last_name,
                b.recipient_first_name,
                emptyToNull(b.recipient_middle_name),
                b.recipient_phone,
                emptyToNull(b.recipient_email),
                b.no_call ? 1 : 0,
                b.delivery_city,
                b.delivery_addr,
                emptyToNull(b.comment),
                calculation.levelPercent,
                calculation.promoPercent,
                calculation.deliveryTotal,
                emptyToNull(b.customer_id),
                b.delivery_method_id,
                b.payment_method_id,
                calculation.levelId,
                calculation.promoId,
            ]
        );
        for (const line of calculation.lines) {
            await runDBCommand(
                `INSERT INTO order_item (customer_order_id, game_id, quantity, sale_price)
                 VALUES (?, ?, ?, ?)`,
                [result.insertId, line.game_id, line.quantity, line.price]
            );
        }
        await takeStock(result.insertId);
        return result.insertId;
    });
    response.status(201).json({ id: orderId });
};

exports.showEditForm = async (request, response) => {
    const orders = await runDBCommand(
        `SELECT customer_order_id, order_status, recipient_last_name, recipient_first_name,
                recipient_middle_name, recipient_phone, recipient_email, no_call, delivery_city,
                delivery_addr, comment, customer_id
         FROM customer_order
         WHERE customer_order_id = ?`,
        [request.params.id]
    );
    if (orders.length === 0) {
        return response.status(404).render("error", { message: "Замовлення не знайдено" });
    }
    if (orders[0].order_status !== "Оформлене") {
        return response.status(409).render("error", { message: "Змінювати дані можна лише в замовленні зі статусом «Оформлене»" });
    }
    const customers = await runDBCommand(
        `SELECT customer_id AS value, CONCAT_WS(' ', last_name, first_name) AS label
         FROM customer
         ORDER BY last_name, first_name`
    );
    response.render("orders/edit", { row: orders[0], customers });
};

exports.updateOrder = async (request, response) => {
    const b = request.body;
    const result = await runDBCommand(
        `UPDATE customer_order
         SET recipient_last_name = ?, recipient_first_name = ?, recipient_middle_name = ?,
             recipient_phone = ?, recipient_email = ?, delivery_city = ?, delivery_addr = ?,
             comment = ?, no_call = ?, customer_id = ?
         WHERE customer_order_id = ? AND order_status = 'Оформлене'`,
        [
            b.recipient_last_name,
            b.recipient_first_name,
            emptyToNull(b.recipient_middle_name),
            b.recipient_phone,
            emptyToNull(b.recipient_email),
            b.delivery_city,
            b.delivery_addr,
            emptyToNull(b.comment),
            b.no_call ? 1 : 0,
            emptyToNull(b.customer_id),
            request.params.id,
        ]
    );
    if (result.affectedRows === 0) {
        throw new BusinessError(409, "Замовлення не знайдено або його статус уже не «Оформлене»");
    }
    response.json({ message: "Зміни збережено" });
};

exports.deleteOrder = async (request, response) => {
    await runInTransaction(async () => {
        const orders = await runDBCommand(
            "SELECT order_status FROM customer_order WHERE customer_order_id = ?",
            [request.params.id]
        );
        if (orders.length === 0) {
            throw new BusinessError(404, "Замовлення не знайдено");
        }
        const status = orders[0].order_status;
        if (status !== "Скасоване") {
            throw new BusinessError(409, "Видалити можна лише скасоване замовлення. Спочатку скасуйте неоплачене замовлення");
        }
        await runDBCommand(
            "DELETE FROM customer_order WHERE customer_order_id = ?",
            [request.params.id]
        );
    });
    response.json({ message: "Замовлення видалено" });
};
