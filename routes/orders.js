const express = require("express");
const orderStatusController = require("../controllers/orderStatusController");
const orderItemController = require("../controllers/orderItemController");
const receiptController = require("../controllers/receiptController");
const orderController = require("../controllers/orderController");

const router = express.Router();

router.get("/", orderController.getOrderList);
router.get("/add", orderController.showAddForm);
router.post("/add", orderController.addOrder);
router.post("/calculate", orderController.calculate);
router.post("/:id/pay", orderStatusController.payOrder);
router.post("/:id/ship", orderStatusController.shipOrder);
router.post("/:id/receive", orderStatusController.receiveOrder);
router.post("/:id/cancel", orderStatusController.cancelOrder);
router.post("/:id/return", orderStatusController.returnOrder);
router.get("/:id/receipt", receiptController.getReceipt);
router.get("/:id/items", orderItemController.getItems);
router.post("/:id/items", orderItemController.addItem);
router.put("/:id/items/:itemId", orderItemController.updateItem);
router.delete("/:id/items/:itemId", orderItemController.deleteItem);
router.get("/:id/edit", orderController.showEditForm);
router.put("/:id", orderController.updateOrder);
router.delete("/:id", orderController.deleteOrder);

module.exports = router;
