const express = require("express");
const statisticsController = require("../controllers/statisticsController");

const router = express.Router();

router.get("/games", statisticsController.getGameSales);
router.get("/games/report", statisticsController.getGameSalesReport);
router.get("/customers", statisticsController.getCustomerActivity);
router.get("/methods", statisticsController.getMethodUsage);
router.get("/monthly", statisticsController.getMonthlyDynamics);

module.exports = router;
