const mysql = require("mysql2");

const connection = mysql.createConnection({
    host: "localhost",
    user: "root",
    password: process.env.DB_PASSWORD || "lab1pass",
    database: "boardgame_shop_kp",
});

connection.connect((error) => {
    if (error) {
        console.error("Помилка підключення до БД: " + error.message);
        return;
    }
    console.log("Підключення до БД boardgame_shop_kp успішне");
});

function runDBCommand(sqlQuery, params = []) {
    return new Promise((resolve, reject) => {
        connection.query(sqlQuery, params, (error, results) => {
            if (error) {
                reject(error);
            } else {
                resolve(results);
            }
        });
    });
}

async function runInTransaction(work) {
    await runDBCommand("START TRANSACTION");
    try {
        const result = await work();
        await runDBCommand("COMMIT");
        return result;
    } catch (error) {
        await runDBCommand("ROLLBACK");
        throw error;
    }
}

module.exports = { runDBCommand, runInTransaction };
