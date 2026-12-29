const { runDBCommand } = require("../db/connection");
const { emptyToNull } = require("../utils/emptyToNull");
const { likePattern, sortClause } = require("../utils/queryHelpers");

exports.getCustomers = async (request, response) => {
    const q = request.query;
    const search = (q.search || "").trim();
    const params = [];
    let matchColumn = "0 AS is_match";
    if (search !== "") {
        const pattern = likePattern(search);
        matchColumn = "(last_name LIKE ? OR phone LIKE ?) AS is_match";
        params.push(pattern, pattern);
    }
    const { sort, dir, orderBy } = sortClause(
        { last_name: "last_name", first_name: "first_name" },
        q.sort, q.dir, "last_name", "asc"
    );
    const customers = await runDBCommand(
        `SELECT customer_id, last_name, first_name, middle_name, phone, email, ${matchColumn}
         FROM customer
         ORDER BY is_match DESC, ${orderBy}, last_name, first_name`,
        params
    );
    response.render("customers/index", {
        customers, search, sort, dir, query: q,
        matches: customers.filter((customer) => customer.is_match).length,
    });
};

exports.showAddForm = (request, response) => {
    response.render("customers/add");
};

exports.addCustomer = async (request, response) => {
    const { last_name, first_name, middle_name, phone, email } = request.body;
    await runDBCommand(
        `INSERT INTO customer (last_name, first_name, middle_name, phone, email)
         VALUES (?, ?, ?, ?, ?)`,
        [last_name, first_name, emptyToNull(middle_name), phone, email]
    );
    response.status(201).redirect("/customers");
};

exports.getCustomerOrders = async (request, response) => {
    const customer = await runDBCommand(
        "SELECT last_name, first_name FROM customer WHERE customer_id = ?",
        [request.params.id]
    );
    if (customer.length === 0) {
        return response.status(404).render("error", { message: "Клієнта не знайдено" });
    }
    const orders = await runDBCommand(
        `SELECT DATE_FORMAT(customer_order.order_date, '%d.%m.%Y') AS order_date_text,
                customer_order.order_status, customer_order.level_percent, customer_order.promo_percent, customer_order.delivery_total,
                DATE_FORMAT(customer_order.shipped_date, '%d.%m.%Y') AS shipped_text,
                DATE_FORMAT(customer_order.received_date, '%d.%m.%Y') AS received_text,
                delivery_method.name AS delivery_name
         FROM customer_order
         JOIN delivery_method ON delivery_method.delivery_method_id = customer_order.delivery_method_id
         WHERE customer_order.customer_id = ?
         ORDER BY customer_order.order_date`,
        [request.params.id]
    );
    response.render("customers/orders", { customer: customer[0], orders });
};

exports.showEditForm = async (request, response) => {
    const customers = await runDBCommand(
        `SELECT customer_id, last_name, first_name, middle_name, phone, email
         FROM customer
         WHERE customer_id = ?`,
        [request.params.id]
    );
    if (customers.length === 0) {
        return response.status(404).render("error", { message: "Клієнта не знайдено" });
    }
    response.render("customers/edit", { customer: customers[0] });
};

exports.updateCustomer = async (request, response) => {
    const { last_name, first_name, middle_name, phone, email } = request.body;
    const result = await runDBCommand(
        `UPDATE customer
         SET last_name = ?, first_name = ?, middle_name = ?, phone = ?, email = ?
         WHERE customer_id = ?`,
        [last_name, first_name, emptyToNull(middle_name), phone, email, request.params.id]
    );
    if (result.affectedRows === 0) {
        return response.status(404).json({ message: "Клієнта не знайдено" });
    }
    response.json({ message: "Зміни збережено" });
};

exports.deleteCustomer = async (request, response) => {
    const result = await runDBCommand(
        "DELETE FROM customer WHERE customer_id = ?",
        [request.params.id]
    );
    if (result.affectedRows === 0) {
        return response.status(404).json({ message: "Клієнта не знайдено" });
    }
    response.json({ message: "Клієнта видалено" });
};
