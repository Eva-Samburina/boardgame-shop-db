const checkMessages = {
    chk_game_price: "Ціна гри не може бути від’ємною",
    chk_game_stock: "Залишок на складі не може бути від’ємним",
    chk_game_language: "Мова гри має бути українською, англійською або польською",
    chk_game_players: "Мінімальна кількість гравців не може перевищувати максимальну",
    chk_game_age: "Мінімальний вік не може бути від’ємним",
    chk_game_section: "Недопустимий основний розділ гри",
    chk_threshold_total: "Поріг суми не може бути від’ємним",
    chk_level_discount: "Знижка рівня має бути від 0 до 100 %",
    chk_promo_discount: "Знижка промокоду має бути від 0 до 100 %",
    chk_min_order_total: "Мінімальна сума замовлення не може бути від’ємною",
    chk_delivery_cost: "Вартість доставки не може бути від’ємною",
    chk_free_from_total: "Сума для безкоштовної доставки має бути більшою за нуль",
    chk_delivery_days: "Термін доставки не може бути від’ємним",
    chk_order_status: "Недопустимий статус замовлення",
    chk_level_percent: "Знижка рівня має бути від 0 до 100 %",
    chk_promo_percent: "Знижка промокоду має бути від 0 до 100 %",
    chk_delivery_total: "Вартість доставки не може бути від’ємною",
    chk_shipped_date: "Дата відправлення не може бути раніше дати замовлення",
    chk_received_date: "Дата отримання не може бути раніше дати відправлення",
    chk_item_quantity: "Кількість у позиції має бути більшою за нуль",
    chk_item_price: "Ціна продажу не може бути від’ємною",
};

const referenceMessages = {
    fk_game_publisher: "Видавця не можна видалити: у нього є ігри",
    fk_item_game: "Гру не можна видалити: вона входить до позицій замовлень",
    fk_order_customer: "Клієнта не можна видалити: у нього є замовлення",
    fk_order_delivery_method: "Спосіб доставки не можна видалити: за ним оформлені замовлення",
    fk_order_payment_method: "Спосіб оплати не можна видалити: за ним оформлені замовлення",
};

const uniqueMessages = {
    uq_item_order_game: "Ця гра вже є в замовленні: змініть кількість у наявній позиції",
    article_num: "Гра з таким артикулом уже існує",
    email: "Клієнт із такою електронною поштою вже існує",
    promo_text: "Промокод із таким текстом уже існує",
    threshold_total: "Рівень знижки з таким порогом уже існує",
    name: "Запис із такою назвою уже існує",
};

function findName(table, message) {
    return Object.keys(table).find((key) => message.includes(key));
}

class BusinessError extends Error {
    constructor(status, message) {
        super(message);
        this.status = status;
    }
}

function describeError(error) {
    if (error instanceof BusinessError) {
        return { status: error.status, message: error.message };
    }
    const message = error.sqlMessage || "";
    if (error.errno === 1451) {
        const name = findName(referenceMessages, message);
        return { status: 409, message: referenceMessages[name] || "Запис не можна видалити: з ним пов’язані інші записи" };
    }
    if (error.errno === 1452) {
        return { status: 400, message: "Вказано неіснуючий пов’язаний запис" };
    }
    if (error.errno === 1062) {
        const name = findName(uniqueMessages, message);
        return { status: 409, message: uniqueMessages[name] || "Запис із таким значенням уже існує" };
    }
    if (error.errno === 3819) {
        const name = findName(checkMessages, message);
        return { status: 400, message: checkMessages[name] || "Значення не відповідає обмеженням таблиці" };
    }
    return { status: 500, message: error.message };
}

module.exports = { describeError, BusinessError };
