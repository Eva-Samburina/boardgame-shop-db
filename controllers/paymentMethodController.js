const { runDBCommand } = require("../db/connection");
const { emptyToNull } = require("../utils/emptyToNull");

exports.getPaymentMethodList = async (request, response) => {
    const paymentMethods = await runDBCommand(
        `SELECT payment_method_id, name, min_order_total
         FROM payment_method
         ORDER BY payment_method_id`
    );
    response.render("payment_methods/index", { paymentMethods });
};

exports.showAddForm = async (request, response) => {
    response.render("payment_methods/add");
};

exports.addPaymentMethod = async (request, response) => {
    const { name, min_order_total } = request.body;
    await runDBCommand(
        `INSERT INTO payment_method (name, min_order_total)
         VALUES (?, ?)`,
        [
            name,
            min_order_total,
        ]
    );
    response.status(201).redirect("/payment_methods");
};

exports.showEditForm = async (request, response) => {
    const rows = await runDBCommand(
        `SELECT payment_method_id, name,
                min_order_total
         FROM payment_method
         WHERE payment_method_id = ?`,
        [request.params.id]
    );
    if (rows.length === 0) {
        return response.status(404).render("error", { message: "Спосіб оплати не знайдено" });
    }
    response.render("payment_methods/edit", { row: rows[0] });
};

exports.updatePaymentMethod = async (request, response) => {
    const { name, min_order_total } = request.body;
    const result = await runDBCommand(
        `UPDATE payment_method
         SET name = ?, min_order_total = ?
         WHERE payment_method_id = ?`,
        [
            name,
            min_order_total,
            request.params.id,
        ]
    );
    if (result.affectedRows === 0) {
        return response.status(404).json({ message: "Спосіб оплати не знайдено" });
    }
    response.json({ message: "Зміни збережено" });
};

exports.deletePaymentMethod = async (request, response) => {
    const result = await runDBCommand(
        "DELETE FROM payment_method WHERE payment_method_id = ?",
        [request.params.id]
    );
    if (result.affectedRows === 0) {
        return response.status(404).json({ message: "Спосіб оплати не знайдено" });
    }
    response.json({ message: "Спосіб оплати видалено" });
};
