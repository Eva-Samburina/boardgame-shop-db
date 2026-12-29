const express = require("express");
const promoCodeController = require("../controllers/promoCodeController");

const router = express.Router();

router.get("/", promoCodeController.getPromoCodeList);
router.get("/add", promoCodeController.showAddForm);
router.post("/add", promoCodeController.addPromoCode);
router.get("/:id/edit", promoCodeController.showEditForm);
router.put("/:id", promoCodeController.updatePromoCode);
router.delete("/:id", promoCodeController.deletePromoCode);

module.exports = router;
