const path = require("path");
const PDFDocument = require("pdfkit");

const fontDirectory = path.join(path.dirname(require.resolve("dejavu-fonts-ttf/package.json")), "ttf");
const regularFont = path.join(fontDirectory, "DejaVuSans.ttf");
const boldFont = path.join(fontDirectory, "DejaVuSans-Bold.ttf");

const left = 50;
const right = 545;
const columns = { number: 50, name: 75, article: 285, quantity: 360, price: 415, total: 480 };

function money(value) {
    return Number(value).toFixed(2);
}

function drawLine(doc, y) {
    doc.moveTo(left, y).lineTo(right, y).lineWidth(0.5).stroke("#888888");
}

function drawInfo(doc, label, value) {
    const y = doc.y;
    doc.font(boldFont).fontSize(10).text(label, left, y, { width: 160, lineBreak: false });
    doc.font(regularFont).text(value, left + 165, y, { width: right - left - 165 });
}

function drawItemsHeader(doc) {
    const y = doc.y;
    doc.font(boldFont).fontSize(9);
    doc.text("№", columns.number, y, { width: 22 });
    doc.text("Назва гри", columns.name, y, { width: 205 });
    doc.text("Артикул", columns.article, y, { width: 70 });
    doc.text("Кількість", columns.quantity, y, { width: 50, align: "right" });
    doc.text("Ціна, грн", columns.price, y, { width: 60, align: "right" });
    doc.text("Сума, грн", columns.total, y, { width: 65, align: "right" });
    doc.y = y + 16;
    drawLine(doc, doc.y);
    doc.y += 6;
}

function drawItem(doc, item, index) {
    doc.font(regularFont).fontSize(9);
    const height = Math.max(doc.heightOfString(item.name, { width: 205 }), 12);
    if (doc.y + height > 760) {
        doc.addPage();
        drawItemsHeader(doc);
    }
    const y = doc.y;
    doc.text(String(index + 1), columns.number, y, { width: 22 });
    doc.text(item.name, columns.name, y, { width: 205 });
    doc.text(item.article_num, columns.article, y, { width: 70 });
    doc.text(String(item.quantity), columns.quantity, y, { width: 50, align: "right" });
    doc.text(money(item.sale_price), columns.price, y, { width: 60, align: "right" });
    doc.text(money(item.item_total), columns.total, y, { width: 65, align: "right" });
    doc.y = y + height + 5;
}

function drawTotal(doc, label, value, bold) {
    const y = doc.y;
    doc.font(bold ? boldFont : regularFont).fontSize(bold ? 12 : 10);
    doc.text(label, 290, y, { width: 150 });
    doc.text(value, 440, y, { width: 105, align: "right" });
    doc.y = y + (bold ? 20 : 16);
}

function buildReceipt(order, items) {
    const doc = new PDFDocument({ size: "A4", margin: 50, info: { Title: `Чек замовлення № ${order.customer_order_id}` } });
    doc.font(boldFont).fontSize(18).text("Інтернет-магазин настільних ігор", left, 50, { align: "center", width: right - left });
    doc.font(regularFont).fontSize(10).text("Чек замовлення", { align: "center", width: right - left });
    doc.moveDown(0.8);
    drawLine(doc, doc.y);
    doc.moveDown(0.8);
    doc.font(boldFont).fontSize(14).text(`Замовлення № ${order.customer_order_id} від ${order.order_date_text}`, left, doc.y);
    doc.moveDown(0.8);
    drawInfo(doc, "Статус:", order.order_status);
    drawInfo(doc, "Одержувач:", order.recipient);
    drawInfo(doc, "Телефон:", order.recipient_phone);
    drawInfo(doc, "Місто:", order.delivery_city);
    drawInfo(doc, "Адреса або відділення:", order.delivery_addr);
    drawInfo(doc, "Спосіб доставки:", order.delivery_name);
    drawInfo(doc, "Спосіб оплати:", order.payment_name);
    doc.moveDown(0.8);
    drawItemsHeader(doc);
    items.forEach((item, index) => drawItem(doc, item, index));
    drawLine(doc, doc.y);
    doc.y += 8;
    if (doc.y > 680) {
        doc.addPage();
    }
    drawTotal(doc, "Сума позицій:", `${money(order.items_total)} грн`, false);
    drawTotal(doc, `Знижка ${Number(order.discount_percent)} %:`, `−${money(order.discount_sum)} грн`, false);
    drawTotal(doc, "Вартість доставки:", `${money(order.delivery_total)} грн`, false);
    drawLine(doc, doc.y + 2);
    doc.y += 8;
    drawTotal(doc, "До сплати:", `${money(order.total_to_pay)} грн`, true);
    doc.moveDown(1.5);
    doc.font(regularFont).fontSize(9).fillColor("#555555").text("Дякуємо за замовлення!", left, doc.y, { align: "center", width: right - left });
    return doc;
}

module.exports = { buildReceipt };
