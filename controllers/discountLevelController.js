const { runDBCommand } = require("../db/connection");
const { emptyToNull } = require("../utils/emptyToNull");

exports.getDiscountLevelList = async (request, response) => {
    const discountLevels = await runDBCommand(
        `SELECT discount_level_id, threshold_total, discount_percent
         FROM discount_level
         ORDER BY threshold_total`
    );
    response.render("discount_levels/index", { discountLevels });
};

exports.showAddForm = async (request, response) => {
    response.render("discount_levels/add");
};

exports.addDiscountLevel = async (request, response) => {
    const { threshold_total, discount_percent } = request.body;
    await runDBCommand(
        `INSERT INTO discount_level (threshold_total, discount_percent)
         VALUES (?, ?)`,
        [
            threshold_total,
            discount_percent,
        ]
    );
    response.status(201).redirect("/discount_levels");
};

exports.showEditForm = async (request, response) => {
    const rows = await runDBCommand(
        `SELECT discount_level_id, threshold_total,
                discount_percent
         FROM discount_level
         WHERE discount_level_id = ?`,
        [request.params.id]
    );
    if (rows.length === 0) {
        return response.status(404).render("error", { message: "Рівень знижки не знайдено" });
    }
    response.render("discount_levels/edit", { row: rows[0] });
};

exports.updateDiscountLevel = async (request, response) => {
    const { threshold_total, discount_percent } = request.body;
    const result = await runDBCommand(
        `UPDATE discount_level
         SET threshold_total = ?, discount_percent = ?
         WHERE discount_level_id = ?`,
        [
            threshold_total,
            discount_percent,
            request.params.id,
        ]
    );
    if (result.affectedRows === 0) {
        return response.status(404).json({ message: "Рівень знижки не знайдено" });
    }
    response.json({ message: "Зміни збережено" });
};

exports.deleteDiscountLevel = async (request, response) => {
    const result = await runDBCommand(
        "DELETE FROM discount_level WHERE discount_level_id = ?",
        [request.params.id]
    );
    if (result.affectedRows === 0) {
        return response.status(404).json({ message: "Рівень знижки не знайдено" });
    }
    response.json({ message: "Рівень знижки видалено" });
};
