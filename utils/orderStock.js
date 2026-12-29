const { runDBCommand } = require("../db/connection");

async function takeStock(orderId) {
    await runDBCommand(
        `UPDATE game
         JOIN order_item ON order_item.game_id = game.game_id
         SET game.stock_quantity = game.stock_quantity - order_item.quantity
         WHERE order_item.customer_order_id = ?`,
        [orderId]
    );
}

async function returnStock(orderId) {
    await runDBCommand(
        `UPDATE game
         JOIN order_item ON order_item.game_id = game.game_id
         SET game.stock_quantity = game.stock_quantity + order_item.quantity
         WHERE order_item.customer_order_id = ?`,
        [orderId]
    );
}

module.exports = { takeStock, returnStock };
