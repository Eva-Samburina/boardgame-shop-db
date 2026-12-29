const express = require("express");
const deliveryMethodController = require("../controllers/deliveryMethodController");

const router = express.Router();

router.get("/", deliveryMethodController.getMethods);
router.get("/add", deliveryMethodController.showAddForm);
router.post("/add", deliveryMethodController.addMethod);
router.get("/:id/orders", deliveryMethodController.getMethodOrders);
router.get("/:id/edit", deliveryMethodController.showEditForm);
router.put("/:id", deliveryMethodController.updateMethod);
router.delete("/:id", deliveryMethodController.deleteMethod);

module.exports = router;
