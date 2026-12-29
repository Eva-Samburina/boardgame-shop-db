DROP DATABASE IF EXISTS boardgame_shop_kp;
CREATE DATABASE boardgame_shop_kp CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;
USE boardgame_shop_kp;

CREATE TABLE publisher (
    publisher_id INT PRIMARY KEY AUTO_INCREMENT,
    name         VARCHAR(100) NOT NULL UNIQUE
);

CREATE TABLE game (
    game_id           INT PRIMARY KEY AUTO_INCREMENT,
    name              VARCHAR(150)  NOT NULL,
    article_num       VARCHAR(20)   NOT NULL UNIQUE,
    barcode           VARCHAR(20)   NULL,
    price             DECIMAL(10,2) NOT NULL,
    stock_quantity    INT           NOT NULL DEFAULT 0,
    language          VARCHAR(20)   NOT NULL,
    min_players_num   INT           NOT NULL,
    max_players_num   INT           NOT NULL,
    min_age           INT           NULL,
    main_section      VARCHAR(40)   NOT NULL,
    added_date        DATE          NOT NULL,
    publisher_id      INT           NOT NULL,
    CONSTRAINT chk_game_price CHECK (price >= 0),
    CONSTRAINT chk_game_stock CHECK (stock_quantity >= 0),
    CONSTRAINT chk_game_language CHECK (language IN ('Українська', 'Англійська')),
    CONSTRAINT chk_game_players CHECK (min_players_num <= max_players_num),
    CONSTRAINT chk_game_age CHECK (min_age >= 0),
    CONSTRAINT chk_game_section CHECK (main_section IN ('Стратегії', 'Економіка', 'Воєнні', 'Америтреш', 'Євро', 'Абстракти', 'Пригоди', 'Кооперативні', 'Один проти всіх', 'На удачу', 'На кубиках', 'На спритність', 'Логічні', 'Вікторина', 'Мафія', 'Містобудівні', 'Творчі', 'На асоціації', 'Розмовні', 'Класика', 'Квести', 'Головоломки', 'Спорт', 'Гонки', 'Колекційні карткові ігри')),
    CONSTRAINT fk_game_publisher FOREIGN KEY (publisher_id) REFERENCES publisher(publisher_id) ON DELETE RESTRICT
);

CREATE TABLE customer (
    customer_id   INT PRIMARY KEY AUTO_INCREMENT,
    last_name     VARCHAR(50)  NOT NULL,
    first_name    VARCHAR(50)  NOT NULL,
    middle_name   VARCHAR(50)  NULL,
    phone         VARCHAR(20)  NOT NULL,
    email         VARCHAR(100) NOT NULL UNIQUE
);

CREATE TABLE discount_level (
    discount_level_id INT PRIMARY KEY AUTO_INCREMENT,
    threshold_total   DECIMAL(10,2) NOT NULL UNIQUE,
    discount_percent  DECIMAL(4,1)  NOT NULL,
    CONSTRAINT chk_threshold_total CHECK (threshold_total >= 0),
    CONSTRAINT chk_level_discount CHECK (discount_percent BETWEEN 0 AND 100)
);

CREATE TABLE promo_code (
    promo_code_id    INT PRIMARY KEY AUTO_INCREMENT,
    promo_text       VARCHAR(40)  NOT NULL UNIQUE,
    discount_percent DECIMAL(4,1) NOT NULL,
    valid_until      DATE         NULL,
    CONSTRAINT chk_promo_discount CHECK (discount_percent BETWEEN 0 AND 100)
);

CREATE TABLE delivery_method (
    delivery_method_id INT PRIMARY KEY AUTO_INCREMENT,
    name               VARCHAR(100)  NOT NULL,
    cost               DECIMAL(8,2)  NOT NULL,
    free_from_total    DECIMAL(10,2) NULL,
    delivery_days      INT           NOT NULL,
    CONSTRAINT chk_delivery_cost CHECK (cost >= 0),
    CONSTRAINT chk_free_from_total CHECK (free_from_total IS NULL OR free_from_total > 0),
    CONSTRAINT chk_delivery_days CHECK (delivery_days >= 0)
);

CREATE TABLE payment_method (
    payment_method_id INT PRIMARY KEY AUTO_INCREMENT,
    name              VARCHAR(100)  NOT NULL,
    min_order_total   DECIMAL(10,2) NOT NULL DEFAULT 0,
    CONSTRAINT chk_min_order_total CHECK (min_order_total >= 0)
);

CREATE TABLE customer_order (
    customer_order_id     INT PRIMARY KEY AUTO_INCREMENT,
    order_date            DATETIME     NOT NULL,
    order_status          VARCHAR(30)  NOT NULL,
    recipient_last_name   VARCHAR(50)  NOT NULL,
    recipient_first_name  VARCHAR(50)  NOT NULL,
    recipient_middle_name VARCHAR(50)  NULL,
    recipient_phone       VARCHAR(20)  NOT NULL,
    recipient_email       VARCHAR(100) NULL,
    no_call               BOOLEAN      NOT NULL DEFAULT 1,
    delivery_city         VARCHAR(60)  NOT NULL,
    delivery_addr         VARCHAR(200) NOT NULL,
    comment               VARCHAR(255) NULL,
    level_percent         DECIMAL(4,1) NOT NULL DEFAULT 0,
    promo_percent         DECIMAL(4,1) NOT NULL DEFAULT 0,
    delivery_total        DECIMAL(8,2) NOT NULL,
    paid_date             DATE         NULL,
    shipped_date          DATE         NULL,
    received_date         DATE         NULL,
    customer_id           INT          NULL,
    delivery_method_id    INT          NOT NULL,
    payment_method_id     INT          NOT NULL,
    discount_level_id     INT          NULL,
    promo_code_id         INT          NULL,
    CONSTRAINT chk_order_status CHECK (order_status IN ('Оформлене', 'Відправлене', 'Отримане', 'Скасоване', 'Повернене')),
    CONSTRAINT chk_level_percent CHECK (level_percent BETWEEN 0 AND 100),
    CONSTRAINT chk_promo_percent CHECK (promo_percent BETWEEN 0 AND 100),
    CONSTRAINT chk_delivery_total CHECK (delivery_total >= 0),
    CONSTRAINT chk_shipped_date CHECK (shipped_date IS NULL OR shipped_date >= DATE(order_date)),
    CONSTRAINT chk_received_date CHECK (received_date IS NULL OR (shipped_date IS NOT NULL AND received_date >= shipped_date)),
    CONSTRAINT chk_status_dates CHECK (
        (order_status IN ('Оформлене', 'Скасоване') AND shipped_date IS NULL AND received_date IS NULL)
        OR (order_status = 'Відправлене' AND shipped_date IS NOT NULL AND received_date IS NULL)
        OR (order_status = 'Отримане' AND shipped_date IS NOT NULL AND received_date IS NOT NULL)
        OR (order_status = 'Повернене' AND shipped_date IS NOT NULL)),
    CONSTRAINT fk_order_customer FOREIGN KEY (customer_id) REFERENCES customer(customer_id) ON DELETE RESTRICT,
    CONSTRAINT fk_order_delivery_method FOREIGN KEY (delivery_method_id) REFERENCES delivery_method(delivery_method_id) ON DELETE RESTRICT,
    CONSTRAINT fk_order_payment_method FOREIGN KEY (payment_method_id) REFERENCES payment_method(payment_method_id) ON DELETE RESTRICT,
    CONSTRAINT fk_order_discount_level FOREIGN KEY (discount_level_id) REFERENCES discount_level(discount_level_id) ON DELETE SET NULL,
    CONSTRAINT fk_order_promo_code FOREIGN KEY (promo_code_id) REFERENCES promo_code(promo_code_id) ON DELETE SET NULL
);

CREATE TABLE order_item (
    order_item_id     INT PRIMARY KEY AUTO_INCREMENT,
    quantity          INT           NOT NULL,
    sale_price        DECIMAL(10,2) NOT NULL,
    customer_order_id INT           NOT NULL,
    game_id           INT           NOT NULL,
    CONSTRAINT uq_item_order_game UNIQUE (customer_order_id, game_id),
    CONSTRAINT chk_item_quantity CHECK (quantity > 0),
    CONSTRAINT chk_item_price CHECK (sale_price >= 0),
    CONSTRAINT fk_item_order FOREIGN KEY (customer_order_id) REFERENCES customer_order(customer_order_id) ON DELETE CASCADE,
    CONSTRAINT fk_item_game FOREIGN KEY (game_id) REFERENCES game(game_id) ON DELETE RESTRICT
);

CREATE VIEW order_total AS
SELECT order_sums.customer_order_id,
       order_sums.items_total,
       order_sums.discount_percent,
       ROUND(order_sums.items_total * order_sums.discount_percent / 100, 2) AS discount_sum,
       ROUND(order_sums.items_total, 2) - ROUND(order_sums.items_total * order_sums.discount_percent / 100, 2) + order_sums.delivery_total AS total_to_pay
FROM (SELECT customer_order.customer_order_id,
             customer_order.delivery_total,
             GREATEST(customer_order.level_percent, customer_order.promo_percent) AS discount_percent,
             COALESCE((SELECT SUM(order_item.quantity * order_item.sale_price)
                       FROM order_item
                       WHERE order_item.customer_order_id = customer_order.customer_order_id), 0) AS items_total
      FROM customer_order) order_sums;

INSERT INTO publisher (publisher_id, name) VALUES
(1, 'Geekach Games'),
(2, 'Rozum'),
(3, 'Lord of Boards'),
(4, 'Feelindigo'),
(5, 'Hobby World'),
(6, 'Games7Days');

INSERT INTO game (game_id, name, article_num, barcode, price, stock_quantity, language, min_players_num, max_players_num, min_age, main_section, added_date, publisher_id) VALUES
(1, 'Колонізатори', 'GG-1001', '4820000010011', 1450, 12, 'Українська', 3, 4, 10, 'Стратегії', '2025-02-14', 1),
(2, 'Каркасон', 'GG-1002', '4820000010028', 980, 20, 'Українська', 2, 5, 7, 'Євро', '2025-02-14', 1),
(3, 'Квиток на потяг', 'GG-1003', '4820000010035', 1890, 8, 'Українська', 2, 5, 8, 'Євро', '2025-03-03', 1),
(4, 'Діксіт', 'RZ-2001', '4820000020012', 1250, 15, 'Українська', 3, 6, 8, 'На асоціації', '2025-03-20', 2),
(5, 'Пандемія', 'RZ-2002', '4820000020029', 1600, 6, 'Українська', 2, 4, 8, 'Кооперативні', '2025-04-11', 2),
(6, '7 Чудес', 'RZ-2003', '4820000020036', 2100, 5, 'Українська', 2, 7, 10, 'Стратегії', '2025-04-11', 2),
(7, 'Азул', 'LB-3001', '4820000030013', 1350, 18, 'Українська', 2, 4, 8, 'Абстракти', '2025-05-05', 3),
(8, 'Кодові імена', 'LB-3002', '4820000030020', 780, 25, 'Українська', 2, 8, 10, 'Розмовні', '2025-05-05', 3),
(9, 'Мафія. Подарункове видання', 'LB-3003', '4820000030037', 650, 30, 'Українська', 6, 16, 12, 'Мафія', '2025-06-01', 3),
(10, 'Манчкін', 'FI-4001', '4820000040014', 720, 22, 'Українська', 3, 6, 12, 'На удачу', '2025-06-18', 4),
(11, 'Імаджинаріум', 'FI-4002', '4820000040021', 1100, 14, 'Українська', 3, 6, 8, 'На асоціації', '2025-07-02', 4),
(12, 'Уно', 'FI-4003', '4820000040038', 250, 60, 'Українська', 2, 10, 7, 'Класика', '2025-07-02', 4),
(13, 'Ticket to Ride Europe', 'HW-5001', '4820000050015', 2300, 4, 'Англійська', 2, 5, 8, 'Євро', '2025-08-09', 5),
(14, 'Terraforming Mars', 'HW-5002', '4820000050022', 3400, 3, 'Англійська', 1, 5, 12, 'Економіка', '2025-08-09', 5),
(15, 'Gloomhaven: Jaws of the Lion', 'HW-5003', '4820000050039', 3900, 0, 'Англійська', 1, 4, 14, 'Пригоди', '2025-09-01', 5),
(16, 'Dobble', 'G7-6001', '4820000060016', 420, 40, 'Українська', 2, 8, 6, 'На спритність', '2025-09-15', 6),
(17, 'Jenga', 'G7-6002', '4820000060023', 560, 16, 'Українська', 1, 8, 6, 'На спритність', '2025-09-15', 6),
(18, 'Сучасне мистецтво', 'G7-6003', '4820000060030', 1180, 7, 'Українська', 3, 5, 10, 'Економіка', '2025-10-04', 6),
(19, 'Шерлок Холмс. Детектив-консультант', 'G7-6004', '4820000060047', 1750, 9, 'Українська', 1, 8, 14, 'Квести', '2025-10-04', 6),
(20, 'Містобудівник', 'GG-1004', '4820000010042', 1320, 11, 'Українська', 2, 4, 10, 'Містобудівні', '2025-10-21', 1);

INSERT INTO customer (customer_id, last_name, first_name, middle_name, phone, email) VALUES
(1, 'Коваленко', 'Олена', 'Петрівна', '+380501112233', 'olena.kovalenko@example.com'),
(2, 'Шевченко', 'Андрій', 'Іванович', '+380672223344', 'andrii.shevchenko@example.com'),
(3, 'Бондаренко', 'Марія', 'Сергіївна', '+380933334455', 'maria.bondarenko@example.com'),
(4, 'Мельник', 'Дмитро', 'Олегович', '+380634445566', 'dmytro.melnyk@example.com'),
(5, 'Ткаченко', 'Ірина', 'Василівна', '+380995556677', 'iryna.tkachenko@example.com'),
(6, 'Лисенко', 'Богдан', NULL, '+380507778899', 'bohdan.lysenko@example.com');

INSERT INTO discount_level (discount_level_id, threshold_total, discount_percent) VALUES
(1, 0, 3),
(2, 3000, 5),
(3, 6000, 7),
(4, 8000, 10),
(5, 10000, 12),
(6, 20000, 14),
(7, 25000, 15);

INSERT INTO promo_code (promo_code_id, promo_text, discount_percent, valid_until) VALUES
(1, 'WELCOME5', 5, '2026-12-31'),
(2, 'AUTUMN10', 10, '2026-11-30'),
(3, 'SUMMER7', 7, '2026-08-31'),
(4, 'NEWYEAR15', 15, '2027-01-10');

INSERT INTO delivery_method (delivery_method_id, name, cost, free_from_total, delivery_days) VALUES
(1, 'До відділення Нової пошти', 40, 2000, 3),
(2, 'Кур’єром Нової пошти за адресою', 40, NULL, 3),
(3, 'До відділення Укрпошти', 40, NULL, 4),
(4, 'Самовивіз з магазину', 0, NULL, 0),
(5, 'Притримати (відправлення за вимогою)', 40, NULL, 3);

INSERT INTO payment_method (payment_method_id, name, min_order_total) VALUES
(1, 'Оплата карткою онлайн', 0),
(2, 'Накладений платіж', 500),
(3, 'Оплата при самовивозі', 0),
(4, 'Безготівковий розрахунок', 0);

INSERT INTO customer_order (customer_order_id, order_date, order_status, recipient_last_name, recipient_first_name, recipient_middle_name, recipient_phone, recipient_email, no_call, delivery_city, delivery_addr, comment, level_percent, promo_percent, delivery_total, paid_date, shipped_date, received_date, customer_id, delivery_method_id, payment_method_id, discount_level_id, promo_code_id) VALUES
(1, '2026-06-12 11:20:00', 'Отримане', 'Коваленко', 'Олена', 'Петрівна', '+380501112233', 'olena.kovalenko@example.com', 1, 'Київ', 'відділення №5', NULL, 0, 0, 0, '2026-06-12', '2026-06-13', '2026-06-16', 1, 1, 1, NULL, NULL),
(2, '2026-06-25 15:05:00', 'Отримане', 'Шевченко', 'Андрій', 'Іванович', '+380672223344', 'andrii.shevchenko@example.com', 0, 'Львів', 'відділення №3', NULL, 0, 0, 40, '2026-06-26', '2026-06-27', '2026-06-30', 2, 2, 2, NULL, NULL),
(3, '2026-07-08 09:40:00', 'Отримане', 'Бондаренко', 'Марія', 'Сергіївна', '+380933334455', 'maria.bondarenko@example.com', 1, 'Одеса', 'відділення №21', NULL, 0, 7, 40, '2026-07-08', '2026-07-09', '2026-07-14', 3, 3, 1, NULL, 3),
(4, '2026-07-19 18:10:00', 'Скасоване', 'Мельник', 'Дмитро', 'Олегович', '+380634445566', 'dmytro.melnyk@example.com', 0, 'Дніпро', 'відділення №7', NULL, 0, 0, 40, NULL, NULL, NULL, 4, 1, 2, NULL, NULL),
(5, '2026-08-02 12:00:00', 'Отримане', 'Коваленко', 'Олена', 'Петрівна', '+380501112233', 'olena.kovalenko@example.com', 1, 'Полтава', 'відділення №2', NULL, 3, 0, 0, '2026-08-02', '2026-08-03', '2026-08-06', 1, 1, 1, 1, NULL),
(6, '2026-08-14 20:30:00', 'Повернене', 'Ткаченко', 'Ірина', 'Василівна', '+380995556677', 'iryna.tkachenko@example.com', 0, 'Харків', 'відділення №12', NULL, 0, 0, 0, '2026-08-14', '2026-08-15', NULL, 5, 1, 1, NULL, NULL),
(7, '2026-08-29 10:15:00', 'Отримане', 'Гончаренко', 'Олексій', NULL, '+380501055433', NULL, 1, 'Харків', 'вул. Сумська, 10 (магазин)', NULL, 0, 0, 0, '2026-08-29', '2026-08-29', '2026-08-29', NULL, 4, 3, NULL, NULL),
(8, '2026-09-05 14:45:00', 'Отримане', 'Шевченко', 'Андрій', 'Іванович', '+380672223344', 'andrii.shevchenko@example.com', 0, 'Львів', 'відділення №3', NULL, 0, 0, 0, '2026-09-05', '2026-09-07', '2026-09-10', 2, 1, 1, NULL, NULL),
(9, '2026-09-18 10:15:00', 'Отримане', 'Бондаренко', 'Марія', 'Сергіївна', '+380933334455', 'maria.bondarenko@example.com', 1, 'Одеса', 'відділення №21', NULL, 0, 0, 40, '2026-09-19', '2026-09-20', '2026-09-24', 3, 2, 2, NULL, NULL),
(10, '2026-09-27 16:25:00', 'Скасоване', 'Гончаренко', 'Олексій', NULL, '+380501079190', NULL, 0, 'Дніпро', 'відділення №7', NULL, 0, 0, 40, NULL, NULL, NULL, NULL, 3, 2, NULL, NULL),
(11, '2026-10-03 13:00:00', 'Отримане', 'Коваленко', 'Олена', 'Петрівна', '+380501112233', 'olena.kovalenko@example.com', 1, 'Полтава', 'відділення №2', NULL, 5, 0, 0, '2026-10-03', '2026-10-04', '2026-10-06', 1, 1, 1, 2, NULL),
(12, '2026-10-11 19:50:00', 'Повернене', 'Лисенко', 'Богдан', NULL, '+380507778899', 'bohdan.lysenko@example.com', 0, 'Харків', 'відділення №12', NULL, 0, 0, 40, '2026-10-11', '2026-10-13', NULL, 6, 5, 4, NULL, NULL),
(13, DATE_SUB(NOW(), INTERVAL 11 DAY), 'Отримане', 'Мельник', 'Дмитро', 'Олегович', '+380634445566', 'dmytro.melnyk@example.com', 1, 'Київ', 'відділення №5', NULL, 0, 10, 0, DATE_SUB(CURDATE(), INTERVAL 11 DAY), DATE_SUB(CURDATE(), INTERVAL 9 DAY), DATE_SUB(CURDATE(), INTERVAL 6 DAY), 4, 1, 1, NULL, 2),
(14, DATE_SUB(NOW(), INTERVAL 6 DAY), 'Відправлене', 'Ткаченко', 'Ірина', 'Василівна', '+380995556677', 'iryna.tkachenko@example.com', 0, 'Львів', 'відділення №3', NULL, 0, 0, 40, DATE_SUB(CURDATE(), INTERVAL 6 DAY), DATE_SUB(CURDATE(), INTERVAL 3 DAY), NULL, 5, 2, 1, NULL, NULL),
(15, DATE_SUB(NOW(), INTERVAL 5 DAY), 'Відправлене', 'Шевченко', 'Андрій', 'Іванович', '+380672223344', 'andrii.shevchenko@example.com', 1, 'Одеса', 'відділення №21', NULL, 3, 0, 0, DATE_SUB(CURDATE(), INTERVAL 5 DAY), DATE_SUB(CURDATE(), INTERVAL 2 DAY), NULL, 2, 1, 1, 1, NULL),
(16, DATE_SUB(NOW(), INTERVAL 2 DAY), 'Оформлене', 'Гончаренко', 'Олексій', NULL, '+380501126704', NULL, 0, 'Дніпро', 'відділення №7', NULL, 0, 0, 40, NULL, NULL, NULL, NULL, 3, 2, NULL, NULL),
(17, DATE_SUB(NOW(), INTERVAL 1 DAY), 'Оформлене', 'Бондаренко', 'Марія', 'Сергіївна', '+380933334455', 'maria.bondarenko@example.com', 1, 'Полтава', 'відділення №2', NULL, 0, 5, 40, DATE_SUB(CURDATE(), INTERVAL 1 DAY), NULL, NULL, 3, 1, 1, NULL, 1),
(18, DATE_SUB(NOW(), INTERVAL 0 DAY), 'Оформлене', 'Лисенко', 'Богдан', NULL, '+380507778899', 'bohdan.lysenko@example.com', 0, 'Харків', 'вул. Сумська, 10 (магазин)', NULL, 0, 0, 0, NULL, NULL, NULL, 6, 4, 3, NULL, NULL);

INSERT INTO order_item (order_item_id, quantity, sale_price, customer_order_id, game_id) VALUES
(1, 1, 1450, 1, 1),
(2, 2, 1250, 1, 4),
(3, 1, 980, 2, 2),
(4, 1, 780, 2, 8),
(5, 1, 1350, 3, 7),
(6, 3, 250, 3, 12),
(7, 2, 720, 4, 10),
(8, 2, 1890, 5, 3),
(9, 1, 1600, 5, 5),
(10, 1, 3400, 6, 14),
(11, 2, 420, 7, 16),
(12, 1, 560, 7, 17),
(13, 1, 2100, 8, 6),
(14, 1, 2300, 8, 13),
(15, 1, 1180, 9, 18),
(16, 1, 1100, 9, 11),
(17, 2, 650, 10, 9),
(18, 1, 1450, 11, 1),
(19, 2, 1350, 11, 7),
(20, 1, 780, 11, 8),
(21, 1, 1750, 12, 19),
(22, 1, 1320, 13, 20),
(23, 2, 980, 13, 2),
(24, 1, 1250, 14, 4),
(25, 2, 1100, 14, 11),
(26, 1, 1890, 15, 3),
(27, 1, 1600, 15, 5),
(28, 1, 720, 15, 10),
(29, 2, 250, 16, 12),
(30, 1, 420, 17, 16),
(31, 2, 780, 17, 8),
(32, 1, 3900, 18, 15),
(33, 1, 650, 18, 9);

UPDATE customer_order SET level_percent = 3.0, discount_level_id = 1 WHERE customer_order_id = 1;
UPDATE customer_order SET level_percent = 3.0, discount_level_id = 1 WHERE customer_order_id = 2;
UPDATE customer_order SET level_percent = 3.0, discount_level_id = 1 WHERE customer_order_id = 3;
UPDATE customer_order SET level_percent = 3.0, discount_level_id = 1 WHERE customer_order_id = 4;
UPDATE customer_order SET level_percent = 5.0, discount_level_id = 2 WHERE customer_order_id = 5;
UPDATE customer_order SET level_percent = 3.0, discount_level_id = 1 WHERE customer_order_id = 6;
UPDATE customer_order SET level_percent = 3.0, discount_level_id = 1 WHERE customer_order_id = 8;
UPDATE customer_order SET level_percent = 3.0, discount_level_id = 1 WHERE customer_order_id = 9;
UPDATE customer_order SET level_percent = 10.0, discount_level_id = 4 WHERE customer_order_id = 11;
UPDATE customer_order SET level_percent = 3.0, discount_level_id = 1 WHERE customer_order_id = 12;
UPDATE customer_order SET level_percent = 3.0, discount_level_id = 1 WHERE customer_order_id = 13;
UPDATE customer_order SET level_percent = 3.0, discount_level_id = 1 WHERE customer_order_id = 14;
UPDATE customer_order SET level_percent = 7.0, discount_level_id = 3 WHERE customer_order_id = 15;
UPDATE customer_order SET level_percent = 5.0, discount_level_id = 2 WHERE customer_order_id = 17;
UPDATE customer_order SET level_percent = 3.0, discount_level_id = 1 WHERE customer_order_id = 18;
