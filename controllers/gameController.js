const { runDBCommand } = require("../db/connection");
const { emptyToNull } = require("../utils/emptyToNull");
const { toArray, numberOrEmpty, sortClause } = require("../utils/queryHelpers");
const { LANGUAGES, SECTIONS } = require("../utils/lists");
const { fuzzyContains } = require("../utils/fuzzy");

async function loadLists() {
    const publishers = await runDBCommand(
        "SELECT publisher_id AS value, name AS label FROM publisher ORDER BY name"
    );
    const languages = LANGUAGES;
    const sections = SECTIONS;
    return { publishers, languages, sections };
}

exports.getGameList = async (request, response) => {
    const q = request.query;
    const filter = {
        search: (q.search || "").trim(),
        publishers: toArray(q.publisher),
        languages: toArray(q.language),
        ages: toArray(q.age),
        section: q.section || "",
        priceFrom: numberOrEmpty(q.price_from),
        priceTo: numberOrEmpty(q.price_to),
        players: numberOrEmpty(q.players),
        inStock: q.in_stock === "1",
        noOrders: q.no_orders === "1",
    };
    const where = [];
    const params = [];
    if (filter.publishers.length > 0) {
        where.push("game.publisher_id IN (?)");
        params.push(filter.publishers);
    }
    if (filter.languages.length > 0) {
        where.push("game.language IN (?)");
        params.push(filter.languages);
    }
    if (filter.ages.length > 0) {
        where.push("game.min_age IN (?)");
        params.push(filter.ages);
    }
    if (filter.section !== "") {
        where.push("game.main_section = ?");
        params.push(filter.section);
    }
    if (filter.priceFrom !== "") {
        where.push("game.price >= ?");
        params.push(filter.priceFrom);
    }
    if (filter.priceTo !== "") {
        where.push("game.price <= ?");
        params.push(filter.priceTo);
    }
    if (filter.players !== "") {
        where.push("? BETWEEN game.min_players_num AND game.max_players_num");
        params.push(filter.players);
    }
    if (filter.inStock) {
        where.push("game.stock_quantity > 0");
    }
    if (filter.noOrders) {
        where.push("NOT EXISTS (SELECT 1 FROM order_item WHERE order_item.game_id = game.game_id)");
    }
    const { sort, dir, orderBy } = sortClause(
        { name: "game.name", price: "game.price", added: "game.added_date" },
        q.sort, q.dir, "name", "asc"
    );
    const games = await runDBCommand(
        `SELECT game.game_id, game.name, game.article_num, publisher.name AS publisher_name, game.price, game.stock_quantity,
                game.language, CONCAT(game.min_players_num, '–', game.max_players_num) AS players,
                game.min_age, game.main_section, DATE_FORMAT(game.added_date, '%d.%m.%Y') AS added_text
         FROM game
         JOIN publisher ON publisher.publisher_id = game.publisher_id
         ${where.length > 0 ? "WHERE " + where.join(" AND ") : ""}
         ORDER BY ${orderBy}, game.game_id`,
        params
    );
    for (const game of games) {
        game.is_match = filter.search !== "" &&
            (fuzzyContains(game.name, filter.search) || game.article_num.toLowerCase().includes(filter.search.toLowerCase()));
    }
    games.sort((first, second) => Number(second.is_match) - Number(first.is_match));
    const publishers = await runDBCommand("SELECT publisher_id, name FROM publisher ORDER BY name");
    const ages = await runDBCommand("SELECT DISTINCT min_age FROM game WHERE min_age IS NOT NULL ORDER BY min_age");
    response.render("games/index", {
        games, filter, sort, dir, query: q, publishers, ages,
        languages: LANGUAGES, sections: SECTIONS,
        matches: games.filter((game) => game.is_match).length,
    });
};

exports.showAddForm = async (request, response) => {
    const lists = await loadLists();
    response.render("games/add", { lists });
};

exports.addGame = async (request, response) => {
    const { publisher_id, name, article_num, barcode, price, stock_quantity, language, min_players_num, max_players_num, min_age, main_section, added_date } = request.body;
    await runDBCommand(
        `INSERT INTO game (publisher_id, name, article_num, barcode, price, stock_quantity, language, min_players_num, max_players_num, min_age, main_section, added_date)
         VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
        [
            publisher_id,
            name,
            article_num,
            emptyToNull(barcode),
            price,
            stock_quantity,
            language,
            min_players_num,
            max_players_num,
            emptyToNull(min_age),
            main_section,
            added_date,
        ]
    );
    response.status(201).redirect("/games");
};

exports.showEditForm = async (request, response) => {
    const rows = await runDBCommand(
        `SELECT game_id, publisher_id,
                name,
                article_num,
                barcode,
                price,
                stock_quantity,
                language,
                min_players_num,
                max_players_num,
                min_age,
                main_section,
                DATE_FORMAT(added_date, '%Y-%m-%d') AS added_date
         FROM game
         WHERE game_id = ?`,
        [request.params.id]
    );
    if (rows.length === 0) {
        return response.status(404).render("error", { message: "Гру не знайдено" });
    }
    const lists = await loadLists();
    response.render("games/edit", { row: rows[0], lists });
};

exports.updateGame = async (request, response) => {
    const { publisher_id, name, article_num, barcode, price, stock_quantity, language, min_players_num, max_players_num, min_age, main_section, added_date } = request.body;
    const result = await runDBCommand(
        `UPDATE game
         SET publisher_id = ?, name = ?, article_num = ?, barcode = ?, price = ?, stock_quantity = ?, language = ?, min_players_num = ?, max_players_num = ?, min_age = ?, main_section = ?, added_date = ?
         WHERE game_id = ?`,
        [
            publisher_id,
            name,
            article_num,
            emptyToNull(barcode),
            price,
            stock_quantity,
            language,
            min_players_num,
            max_players_num,
            emptyToNull(min_age),
            main_section,
            added_date,
            request.params.id,
        ]
    );
    if (result.affectedRows === 0) {
        return response.status(404).json({ message: "Гру не знайдено" });
    }
    response.json({ message: "Зміни збережено" });
};

exports.deleteGame = async (request, response) => {
    const result = await runDBCommand(
        "DELETE FROM game WHERE game_id = ?",
        [request.params.id]
    );
    if (result.affectedRows === 0) {
        return response.status(404).json({ message: "Гру не знайдено" });
    }
    response.json({ message: "Гру видалено" });
};
