const { runDBCommand, runInTransaction } = require("../db/connection");
const { BusinessError } = require("../db/errors");
const { MIN_ORDER_TOTAL, roundMoney } = require("../utils/calculateOrder");

async function loadOrder(id) {
    const orders = await runDBCommand(
        `SELECT customer_order.customer_order_id, customer_order.order_status, customer_order.delivery_total,
                customer_order.order_status = 'Оформлене' AND customer_order.paid_date IS NULL AS editable,
                DATE_FORMAT(customer_order.order_date, '%d.%m.%Y %H:%i') AS order_date_text,
                CONCAT_WS(' ', customer_order.recipient_last_name, customer_order.recipient_first_name) AS recipient,
                order_total.items_total, order_total.discount_percent, order_total.discount_sum, order_total.total_to_pay
         FROM customer_order
         JOIN order_total ON order_total.customer_order_id = customer_order.customer_order_id
         WHERE customer_order.customer_order_id = ?`,
        [id]
    );
    return orders[0];
}

exports.getItems = async (request, response) => {
    const order = await loadOrder(request.params.id);
    if (!order) {
        return response.status(404).render("error", { message: "Замовлення не знайдено" });
    }
    const items = await runDBCommand(
        `SELECT order_item.order_item_id, game.name, game.article_num, order_item.quantity, order_item.sale_price,
                order_item.quantity * order_item.sale_price AS item_total
         FROM order_item
         JOIN game ON game.game_id = order_item.game_id
         WHERE order_item.customer_order_id = ?
         ORDER BY game.name`,
        [request.params.id]
    );
    const games = await runDBCommand(
        `SELECT game_id, name, article_num, price
         FROM game
         WHERE game_id NOT IN (SELECT game_id FROM order_item WHERE customer_order_id = ?)
         ORDER BY name`,
        [request.params.id]
    );
    response.render("orders/items", { order, items, games });
};

async function checkEditable(orderId) {
    const order = await loadOrder(orderId);
    if (!order) {
        throw new BusinessError(404, "Замовлення не знайдено");
    }
    if (!order.editable) {
        throw new BusinessError(409, "Позиції можна змінювати лише в неоплаченому замовленні зі статусом «Оформлене»");
    }
}

async function recheckOrder(orderId) {
    const rows = await runDBCommand(
        `SELECT payment_method.name AS payment_name, payment_method.min_order_total,
                delivery_method.cost, delivery_method.free_from_total,
                (SELECT COALESCE(SUM(order_item.quantity * order_item.sale_price), 0)
                 FROM order_item
                 WHERE order_item.customer_order_id = customer_order.customer_order_id) AS items_total
         FROM customer_order
         JOIN payment_method ON payment_method.payment_method_id = customer_order.payment_method_id
         JOIN delivery_method ON delivery_method.delivery_method_id = customer_order.delivery_method_id
         WHERE customer_order.customer_order_id = ?`,
        [orderId]
    );
    const row = rows[0];
    const itemsTotal = roundMoney(Number(row.items_total));
    if (itemsTotal === 0) {
        throw new BusinessError(400, "Не можна видалити останню позицію: замовлення має містити хоча б одну гру");
    }
    if (itemsTotal < MIN_ORDER_TOTAL) {
        throw new BusinessError(400, `Мінімальна сума замовлення – ${MIN_ORDER_TOTAL} грн`);
    }
    if (itemsTotal < Number(row.min_order_total)) {
        throw new BusinessError(400, `Для способу оплати «${row.payment_name}» мінімальна сума замовлення – ${row.min_order_total} грн`);
    }
    const freeFrom = row.free_from_total === null ? null : Number(row.free_from_total);
    const deliveryTotal = freeFrom !== null && itemsTotal >= freeFrom ? 0 : Number(row.cost);
    await runDBCommand(
        "UPDATE customer_order SET delivery_total = ? WHERE customer_order_id = ?",
        [deliveryTotal, orderId]
    );
}

async function takeGames(gameId, quantity) {
    const result = await runDBCommand(
        `UPDATE game
         SET stock_quantity = stock_quantity - ?
         WHERE game_id = ? AND stock_quantity >= ?`,
        [quantity, gameId, quantity]
    );
    if (result.affectedRows === 0) {
        throw new BusinessError(400, "Недостатньо гри на складі");
    }
}

exports.addItem = async (request, response) => {
    const { game_id, quantity } = request.body;
    await checkEditable(request.params.id);
    await runInTransaction(async () => {
        await takeGames(game_id, quantity);
        await runDBCommand(
            `INSERT INTO order_item (customer_order_id, game_id, quantity, sale_price)
             SELECT ?, game_id, ?, price
             FROM game
             WHERE game_id = ?`,
            [request.params.id, quantity, game_id]
        );
        await recheckOrder(request.params.id);
    });
    response.status(201).redirect(`/orders/${request.params.id}/items`);
};

exports.updateItem = async (request, response) => {
    await checkEditable(request.params.id);
    await runInTransaction(async () => {
        const items = await runDBCommand(
            "SELECT game_id, quantity FROM order_item WHERE order_item_id = ? AND customer_order_id = ?",
            [request.params.itemId, request.params.id]
        );
        if (items.length === 0) {
            throw new BusinessError(404, "Позицію не знайдено");
        }
        const difference = Number(request.body.quantity) - items[0].quantity;
        if (difference > 0) {
            await takeGames(items[0].game_id, difference);
        } else {
            await runDBCommand(
                "UPDATE game SET stock_quantity = stock_quantity + ? WHERE game_id = ?",
                [-difference, items[0].game_id]
            );
        }
        await runDBCommand(
            "UPDATE order_item SET quantity = ? WHERE order_item_id = ?",
            [request.body.quantity, request.params.itemId]
        );
        await recheckOrder(request.params.id);
    });
    response.json({ message: "Зміни збережено" });
};

exports.deleteItem = async (request, response) => {
    await checkEditable(request.params.id);
    await runInTransaction(async () => {
        const items = await runDBCommand(
            "SELECT game_id, quantity FROM order_item WHERE order_item_id = ? AND customer_order_id = ?",
            [request.params.itemId, request.params.id]
        );
        if (items.length === 0) {
            throw new BusinessError(404, "Позицію не знайдено");
        }
        await runDBCommand(
            "UPDATE game SET stock_quantity = stock_quantity + ? WHERE game_id = ?",
            [items[0].quantity, items[0].game_id]
        );
        await runDBCommand("DELETE FROM order_item WHERE order_item_id = ?", [request.params.itemId]);
        await recheckOrder(request.params.id);
    });
    response.json({ message: "Позицію видалено" });
};
