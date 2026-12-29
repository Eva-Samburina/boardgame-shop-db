const { runDBCommand } = require("../db/connection");
const { emptyToNull } = require("../utils/emptyToNull");

exports.getMethods = async (request, response) => {
    const methods = await runDBCommand(
        `SELECT delivery_method_id, name, cost, free_from_total, delivery_days
         FROM delivery_method
         ORDER BY delivery_method_id`
    );
    response.render("delivery_methods/index", { methods });
};

exports.showAddForm = (request, response) => {
    response.render("delivery_methods/add");
};

exports.addMethod = async (request, response) => {
    const { name, cost, free_from_total, delivery_days } = request.body;
    await runDBCommand(
        `INSERT INTO delivery_method (name, cost, free_from_total, delivery_days)
         VALUES (?, ?, ?, ?)`,
        [name, cost, emptyToNull(free_from_total), delivery_days]
    );
    response.status(201).redirect("/delivery_methods");
};

exports.getMethodOrders = async (request, response) => {
    const method = await runDBCommand(
        "SELECT name FROM delivery_method WHERE delivery_method_id = ?",
        [request.params.id]
    );
    if (method.length === 0) {
        return response.status(404).render("error", { message: "Спосіб доставки не знайдено" });
    }
    const orders = await runDBCommand(
        `SELECT DATE_FORMAT(customer_order.order_date, '%d.%m.%Y') AS order_date_text,
                customer_order.order_status, customer_order.delivery_total,
                DATE_FORMAT(customer_order.paid_date, '%d.%m.%Y') AS paid_text,
                DATE_FORMAT(customer_order.shipped_date, '%d.%m.%Y') AS shipped_text,
                DATE_FORMAT(customer_order.received_date, '%d.%m.%Y') AS received_text,
                NULLIF(CONCAT_WS(' ', customer.last_name, customer.first_name), '') AS customer_name
         FROM customer_order
         LEFT JOIN customer ON customer.customer_id = customer_order.customer_id
         WHERE customer_order.delivery_method_id = ?
         ORDER BY customer_order.order_date`,
        [request.params.id]
    );
    response.render("delivery_methods/orders", { method: method[0], orders });
};

exports.showEditForm = async (request, response) => {
    const methods = await runDBCommand(
        `SELECT delivery_method_id, name, cost, free_from_total, delivery_days
         FROM delivery_method
         WHERE delivery_method_id = ?`,
        [request.params.id]
    );
    if (methods.length === 0) {
        return response.status(404).render("error", { message: "Спосіб доставки не знайдено" });
    }
    response.render("delivery_methods/edit", { method: methods[0] });
};

exports.updateMethod = async (request, response) => {
    const { name, cost, free_from_total, delivery_days } = request.body;
    const result = await runDBCommand(
        `UPDATE delivery_method
         SET name = ?, cost = ?, free_from_total = ?, delivery_days = ?
         WHERE delivery_method_id = ?`,
        [name, cost, emptyToNull(free_from_total), delivery_days, request.params.id]
    );
    if (result.affectedRows === 0) {
        return response.status(404).json({ message: "Спосіб доставки не знайдено" });
    }
    response.json({ message: "Зміни збережено" });
};

exports.deleteMethod = async (request, response) => {
    const result = await runDBCommand(
        "DELETE FROM delivery_method WHERE delivery_method_id = ?",
        [request.params.id]
    );
    if (result.affectedRows === 0) {
        return response.status(404).json({ message: "Спосіб доставки не знайдено" });
    }
    response.json({ message: "Спосіб доставки видалено" });
};
