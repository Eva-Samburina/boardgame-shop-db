const path = require("path");
const PDFDocument = require("pdfkit");

const fontDirectory = path.join(path.dirname(require.resolve("dejavu-fonts-ttf/package.json")), "ttf");
const regularFont = path.join(fontDirectory, "DejaVuSans.ttf");
const boldFont = path.join(fontDirectory, "DejaVuSans-Bold.ttf");

const left = 50;
const right = 545;
const columns = { number: 50, name: 75, publisher: 255, quantity: 395, total: 455 };

function money(value) {
    return Number(value).toFixed(2);
}

function dateText(value) {
    const [year, month, day] = value.split("-");
    return `${day}.${month}.${year}`;
}

function periodText(period) {
    if (period.dateFrom === "" && period.dateTo === "") {
        return "за весь час";
    }
    const from = period.dateFrom === "" ? "початку обліку" : dateText(period.dateFrom);
    const to = period.dateTo === "" ? "сьогодні" : dateText(period.dateTo);
    return `з ${from} по ${to}`;
}

function drawLine(doc, y) {
    doc.moveTo(left, y).lineTo(right, y).lineWidth(0.5).stroke("#888888");
}

function drawHeader(doc) {
    const y = doc.y;
    doc.font(boldFont).fontSize(9);
    doc.text("№", columns.number, y, { width: 22 });
    doc.text("Гра", columns.name, y, { width: 175 });
    doc.text("Видавець", columns.publisher, y, { width: 135 });
    doc.text("Кількість", columns.quantity, y, { width: 55, align: "right" });
    doc.text("Сума, грн", columns.total, y, { width: 90, align: "right" });
    doc.y = y + 16;
    drawLine(doc, doc.y);
    doc.y += 6;
}

function drawRow(doc, row, index) {
    doc.font(regularFont).fontSize(9);
    const height = Math.max(doc.heightOfString(row.name, { width: 175 }), doc.heightOfString(row.publisher_name, { width: 135 }), 12);
    if (doc.y + height > 760) {
        doc.addPage();
        drawHeader(doc);
    }
    const y = doc.y;
    doc.text(String(index + 1), columns.number, y, { width: 22 });
    doc.text(row.name, columns.name, y, { width: 175 });
    doc.text(row.publisher_name, columns.publisher, y, { width: 135 });
    doc.text(String(row.sold_quantity), columns.quantity, y, { width: 55, align: "right" });
    doc.text(money(row.sold_sum), columns.total, y, { width: 90, align: "right" });
    doc.y = y + height + 5;
}

function buildSalesReport(sales, totalQuantity, totalSum, period) {
    const doc = new PDFDocument({ size: "A4", margin: 50, info: { Title: "Звіт з продажів ігор" } });
    doc.font(boldFont).fontSize(18).text("Інтернет-магазин настільних ігор", left, 50, { align: "center", width: right - left });
    doc.font(regularFont).fontSize(10).text("Звіт з продажів ігор", { align: "center", width: right - left });
    doc.moveDown(0.8);
    drawLine(doc, doc.y);
    doc.moveDown(0.8);
    doc.font(boldFont).fontSize(12).text(`Період: ${periodText(period)}`, left, doc.y);
    doc.font(regularFont).fontSize(9).fillColor("#555555")
        .text("Враховано замовлення, крім статусів «Скасоване» та «Повернене».", left, doc.y + 2);
    doc.fillColor("#000000");
    doc.moveDown(1);
    drawHeader(doc);
    sales.forEach((row, index) => drawRow(doc, row, index));
    drawLine(doc, doc.y);
    doc.y += 8;
    if (doc.y > 740) {
        doc.addPage();
    }
    const y = doc.y;
    doc.font(boldFont).fontSize(10);
    doc.text("Разом", columns.name, y, { width: 175 });
    doc.text(String(totalQuantity), columns.quantity, y, { width: 55, align: "right" });
    doc.text(`${money(totalSum)} грн`, columns.total - 20, y, { width: 110, align: "right" });
    return doc;
}

module.exports = { buildSalesReport };
