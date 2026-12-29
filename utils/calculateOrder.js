const { runDBCommand } = require("../db/connection");
const { BusinessError } = require("../db/errors");

const MIN_ORDER_TOTAL = 200;

function roundMoney(value) {
    return Math.round(value * 100) / 100;
}

async function loadLines(items) {
    const wanted = items.filter((item) => item.game_id && Number(item.quantity) > 0);
    if (wanted.length === 0) {
        throw new BusinessError(400, "Додайте до замовлення хоча б одну гру");
    }
    const ids = wanted.map((item) => Number(item.game_id));
    if (new Set(ids).size !== ids.length) {
        throw new BusinessError(400, "Одна й та сама гра вказана в замовленні кілька разів");
    }
    const games = await runDBCommand(
        "SELECT game_id, name, price, stock_quantity FROM game WHERE game_id IN (?)",
        [ids]
    );
    return wanted.map((item) => {
        const game = games.find((row) => row.game_id === Number(item.game_id));
        const quantity = Number(item.quantity);
        if (quantity > game.stock_quantity) {
            throw new BusinessError(400, `Гри «${game.name}» немає в потрібній кількості (залишок: ${game.stock_quantity})`);
        }
        const price = Number(game.price);
        return { game_id: game.game_id, name: game.name, quantity, price, total: roundMoney(price * quantity) };
    });
}

async function findLevel(customerId) {
    if (!customerId) {
        return { levelId: null, levelPercent: 0 };
    }
    const levels = await runDBCommand(
        `SELECT discount_level_id, discount_percent
         FROM discount_level
         WHERE threshold_total <= (SELECT COALESCE(SUM(order_total.items_total), 0)
                                   FROM customer_order
                                   JOIN order_total ON order_total.customer_order_id = customer_order.customer_order_id
                                   WHERE customer_order.customer_id = ? AND customer_order.order_status = 'Отримане')
         ORDER BY threshold_total DESC
         LIMIT 1`,
        [customerId]
    );
    if (levels.length === 0) {
        return { levelId: null, levelPercent: 0 };
    }
    return { levelId: levels[0].discount_level_id, levelPercent: Number(levels[0].discount_percent) };
}

async function findPromo(promoText) {
    const text = (promoText || "").trim();
    if (text === "") {
        return { promoId: null, promoPercent: 0 };
    }
    const promos = await runDBCommand(
        `SELECT promo_code_id, discount_percent, valid_until IS NULL OR valid_until >= CURDATE() AS is_valid
         FROM promo_code
         WHERE promo_text = ?`,
        [text]
    );
    if (promos.length === 0) {
        throw new BusinessError(400, "Промокод не знайдено");
    }
    if (!promos[0].is_valid) {
        throw new BusinessError(400, "Термін дії промокоду минув");
    }
    return { promoId: promos[0].promo_code_id, promoPercent: Number(promos[0].discount_percent) };
}

async function calculateOrder(body) {
    const lines = await loadLines(body.items || []);
    const itemsTotal = roundMoney(lines.reduce((sum, line) => sum + line.total, 0));
    if (itemsTotal < MIN_ORDER_TOTAL) {
        throw new BusinessError(400, `Мінімальна сума замовлення – ${MIN_ORDER_TOTAL} грн`);
    }
    const payments = await runDBCommand(
        "SELECT name, min_order_total FROM payment_method WHERE payment_method_id = ?",
        [body.payment_method_id]
    );
    if (payments.length > 0 && itemsTotal < Number(payments[0].min_order_total)) {
        throw new BusinessError(400, `Для способу оплати «${payments[0].name}» мінімальна сума замовлення – ${payments[0].min_order_total} грн`);
    }
    const methods = await runDBCommand(
        "SELECT cost, free_from_total FROM delivery_method WHERE delivery_method_id = ?",
        [body.delivery_method_id]
    );
    let deliveryTotal = 0;
    if (methods.length > 0) {
        const cost = Number(methods[0].cost);
        const freeFrom = methods[0].free_from_total === null ? null : Number(methods[0].free_from_total);
        deliveryTotal = freeFrom !== null && itemsTotal >= freeFrom ? 0 : cost;
    }
    const { levelId, levelPercent } = await findLevel(body.customer_id);
    const { promoId, promoPercent } = await findPromo(body.promo_text);
    const discountPercent = Math.max(levelPercent, promoPercent);
    const discountSum = roundMoney(itemsTotal * discountPercent / 100);
    const totalToPay = roundMoney(itemsTotal - discountSum + deliveryTotal);
    return {
        lines, itemsTotal, levelId, levelPercent, promoId, promoPercent,
        discountPercent, discountSum, deliveryTotal, totalToPay,
    };
}

module.exports = { calculateOrder, MIN_ORDER_TOTAL, roundMoney };
