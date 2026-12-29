const { runDBCommand } = require("../db/connection");
const { emptyToNull } = require("../utils/emptyToNull");

exports.getPromoCodeList = async (request, response) => {
    const promoCodes = await runDBCommand(
        `SELECT promo_code_id, promo_text, discount_percent,
                DATE_FORMAT(valid_until, '%d.%m.%Y') AS valid_until_text
         FROM promo_code
         ORDER BY promo_text`
    );
    response.render("promo_codes/index", { promoCodes });
};

exports.showAddForm = async (request, response) => {
    response.render("promo_codes/add");
};

exports.addPromoCode = async (request, response) => {
    const { promo_text, discount_percent, valid_until } = request.body;
    await runDBCommand(
        `INSERT INTO promo_code (promo_text, discount_percent, valid_until)
         VALUES (?, ?, ?)`,
        [
            promo_text,
            discount_percent,
            emptyToNull(valid_until),
        ]
    );
    response.status(201).redirect("/promo_codes");
};

exports.showEditForm = async (request, response) => {
    const rows = await runDBCommand(
        `SELECT promo_code_id, promo_text,
                discount_percent,
                DATE_FORMAT(valid_until, '%Y-%m-%d') AS valid_until
         FROM promo_code
         WHERE promo_code_id = ?`,
        [request.params.id]
    );
    if (rows.length === 0) {
        return response.status(404).render("error", { message: "Промокод не знайдено" });
    }
    response.render("promo_codes/edit", { row: rows[0] });
};

exports.updatePromoCode = async (request, response) => {
    const { promo_text, discount_percent, valid_until } = request.body;
    const result = await runDBCommand(
        `UPDATE promo_code
         SET promo_text = ?, discount_percent = ?, valid_until = ?
         WHERE promo_code_id = ?`,
        [
            promo_text,
            discount_percent,
            emptyToNull(valid_until),
            request.params.id,
        ]
    );
    if (result.affectedRows === 0) {
        return response.status(404).json({ message: "Промокод не знайдено" });
    }
    response.json({ message: "Зміни збережено" });
};

exports.deletePromoCode = async (request, response) => {
    const result = await runDBCommand(
        "DELETE FROM promo_code WHERE promo_code_id = ?",
        [request.params.id]
    );
    if (result.affectedRows === 0) {
        return response.status(404).json({ message: "Промокод не знайдено" });
    }
    response.json({ message: "Промокод видалено" });
};
