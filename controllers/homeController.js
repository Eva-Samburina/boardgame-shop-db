const { runDBCommand } = require("../db/connection");

exports.showHome = async (request, response) => {
    const counts = await runDBCommand(
        `SELECT
            (SELECT COUNT(*) FROM game)           AS games,
            (SELECT COUNT(*) FROM customer)       AS customers,
            (SELECT COUNT(*) FROM customer_order) AS orders,
            (SELECT COUNT(*) FROM publisher)      AS publishers,
            (SELECT COUNT(*) FROM customer_order WHERE order_status = 'Оформлене' AND paid_date IS NULL) AS unpaid,
            (SELECT COUNT(*) FROM customer_order WHERE order_status = 'Оформлене' AND paid_date IS NOT NULL) AS to_ship,
            (SELECT COUNT(*) FROM game WHERE stock_quantity <= 5) AS low_stock`
    );
    response.render("home", { counts: counts[0] });
};
