const { runDBCommand, runInTransaction } = require("../db/connection");
const { BusinessError } = require("../db/errors");
const { returnStock } = require("../utils/orderStock");

async function changeOrder(orderId, updateSql, errorText, restoreStock) {
    await runInTransaction(async () => {
        const result = await runDBCommand(updateSql, [orderId]);
        if (result.affectedRows === 0) {
            throw new BusinessError(409, errorText);
        }
        if (restoreStock) {
            await returnStock(orderId);
        }
    });
}

exports.payOrder = async (request, response) => {
    await changeOrder(
        request.params.id,
        `UPDATE customer_order
         SET paid_date = CURDATE()
         WHERE customer_order_id = ? AND order_status = 'Оформлене' AND paid_date IS NULL`,
        "Оплатити можна лише неоплачене замовлення зі статусом «Оформлене»",
        false
    );
    response.json({ message: "Оплату зафіксовано" });
};

exports.shipOrder = async (request, response) => {
    await changeOrder(
        request.params.id,
        `UPDATE customer_order
         SET order_status = 'Відправлене', shipped_date = CURDATE()
         WHERE customer_order_id = ? AND order_status = 'Оформлене' AND paid_date IS NOT NULL`,
        "Відправити можна лише оплачене замовлення зі статусом «Оформлене»",
        false
    );
    response.json({ message: "Замовлення відправлено" });
};

exports.receiveOrder = async (request, response) => {
    await changeOrder(
        request.params.id,
        `UPDATE customer_order
         SET order_status = 'Отримане', received_date = CURDATE()
         WHERE customer_order_id = ? AND order_status = 'Відправлене'`,
        "Отримання можна зафіксувати лише для відправленого замовлення",
        false
    );
    response.json({ message: "Отримання зафіксовано" });
};

exports.cancelOrder = async (request, response) => {
    await changeOrder(
        request.params.id,
        `UPDATE customer_order
         SET order_status = 'Скасоване'
         WHERE customer_order_id = ? AND order_status = 'Оформлене'`,
        "Скасувати можна лише замовлення зі статусом «Оформлене», доки його не відправлено",
        true
    );
    response.json({ message: "Замовлення скасовано" });
};

exports.returnOrder = async (request, response) => {
    await changeOrder(
        request.params.id,
        `UPDATE customer_order
         SET order_status = 'Повернене'
         WHERE customer_order_id = ?
           AND ((order_status = 'Відправлене' AND DATEDIFF(CURDATE(), shipped_date) >=
                    (SELECT delivery_days + 5 FROM delivery_method WHERE delivery_method.delivery_method_id = customer_order.delivery_method_id))
             OR (order_status = 'Отримане' AND DATEDIFF(CURDATE(), received_date) <= 14))`,
        "Повернення можливе, якщо посилку не отримано протягом 5 днів після очікуваної дати прибуття або з дня отримання минуло не більше 14 днів",
        true
    );
    response.json({ message: "Повернення зафіксовано" });
};
