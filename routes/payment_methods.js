const express = require("express");
const paymentMethodController = require("../controllers/paymentMethodController");

const router = express.Router();

router.get("/", paymentMethodController.getPaymentMethodList);
router.get("/add", paymentMethodController.showAddForm);
router.post("/add", paymentMethodController.addPaymentMethod);
router.get("/:id/edit", paymentMethodController.showEditForm);
router.put("/:id", paymentMethodController.updatePaymentMethod);
router.delete("/:id", paymentMethodController.deletePaymentMethod);

module.exports = router;
