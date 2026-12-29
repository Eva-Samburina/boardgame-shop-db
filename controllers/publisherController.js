const { runDBCommand } = require("../db/connection");
const { emptyToNull } = require("../utils/emptyToNull");

exports.getPublisherList = async (request, response) => {
    const publishers = await runDBCommand(
        `SELECT publisher.publisher_id, publisher.name, COUNT(game.game_id) AS games_count
         FROM publisher
         LEFT JOIN game ON game.publisher_id = publisher.publisher_id
         GROUP BY publisher.publisher_id, publisher.name
         ORDER BY publisher.name`
    );
    response.render("publishers/index", { publishers });
};

exports.showAddForm = async (request, response) => {
    response.render("publishers/add");
};

exports.addPublisher = async (request, response) => {
    const { name } = request.body;
    await runDBCommand(
        `INSERT INTO publisher (name)
         VALUES (?)`,
        [
            name,
        ]
    );
    response.status(201).redirect("/publishers");
};

exports.showEditForm = async (request, response) => {
    const rows = await runDBCommand(
        `SELECT publisher_id, name
         FROM publisher
         WHERE publisher_id = ?`,
        [request.params.id]
    );
    if (rows.length === 0) {
        return response.status(404).render("error", { message: "Видавця не знайдено" });
    }
    response.render("publishers/edit", { row: rows[0] });
};

exports.updatePublisher = async (request, response) => {
    const { name } = request.body;
    const result = await runDBCommand(
        `UPDATE publisher
         SET name = ?
         WHERE publisher_id = ?`,
        [
            name,
            request.params.id,
        ]
    );
    if (result.affectedRows === 0) {
        return response.status(404).json({ message: "Видавця не знайдено" });
    }
    response.json({ message: "Зміни збережено" });
};

exports.deletePublisher = async (request, response) => {
    const result = await runDBCommand(
        "DELETE FROM publisher WHERE publisher_id = ?",
        [request.params.id]
    );
    if (result.affectedRows === 0) {
        return response.status(404).json({ message: "Видавця не знайдено" });
    }
    response.json({ message: "Видавця видалено" });
};
