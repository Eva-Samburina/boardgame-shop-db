const express = require("express");
const customerController = require("../controllers/customerController");

const router = express.Router();

router.get("/", customerController.getCustomers);
router.get("/add", customerController.showAddForm);
router.post("/add", customerController.addCustomer);
router.get("/:id/orders", customerController.getCustomerOrders);
router.get("/:id/edit", customerController.showEditForm);
router.put("/:id", customerController.updateCustomer);
router.delete("/:id", customerController.deleteCustomer);

module.exports = router;
