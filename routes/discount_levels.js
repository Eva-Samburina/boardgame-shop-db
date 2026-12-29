const express = require("express");
const discountLevelController = require("../controllers/discountLevelController");

const router = express.Router();

router.get("/", discountLevelController.getDiscountLevelList);
router.get("/add", discountLevelController.showAddForm);
router.post("/add", discountLevelController.addDiscountLevel);
router.get("/:id/edit", discountLevelController.showEditForm);
router.put("/:id", discountLevelController.updateDiscountLevel);
router.delete("/:id", discountLevelController.deleteDiscountLevel);

module.exports = router;
