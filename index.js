const express = require("express");

const { describeError } = require("./db/errors");
const homeRoutes = require("./routes/home");
const gamesRoutes = require("./routes/games");
const ordersRoutes = require("./routes/orders");
const customersRoutes = require("./routes/customers");
const publishersRoutes = require("./routes/publishers");
const deliveryMethodsRoutes = require("./routes/deliveryMethods");
const paymentMethodsRoutes = require("./routes/payment_methods");
const discountLevelsRoutes = require("./routes/discount_levels");
const promoCodesRoutes = require("./routes/promo_codes");
const statisticsRoutes = require("./routes/statistics");

const app = express();
const port = 3000;

app.set("view engine", "ejs");
app.use(express.static("public"));
app.use(express.urlencoded({ extended: false }));
app.use(express.json());

app.use("/", homeRoutes);
app.use("/games", gamesRoutes);
app.use("/orders", ordersRoutes);
app.use("/customers", customersRoutes);
app.use("/publishers", publishersRoutes);
app.use("/delivery_methods", deliveryMethodsRoutes);
app.use("/payment_methods", paymentMethodsRoutes);
app.use("/discount_levels", discountLevelsRoutes);
app.use("/promo_codes", promoCodesRoutes);
app.use("/statistics", statisticsRoutes);

app.use((request, response) => {
    response.status(404).render("error", { message: "Сторінку не знайдено" });
});

app.use((error, request, response, next) => {
    console.error(error.message);
    const { status, message } = describeError(error);
    if (request.accepts(["html", "json"]) === "json") {
        return response.status(status).json({ message });
    }
    response.status(status).render("error", { message });
});

app.listen(port, () => {
    console.log(`Сервер запущено: http://127.0.0.1:${port}`);
});
