const express = require("express");
const gameController = require("../controllers/gameController");

const router = express.Router();

router.get("/", gameController.getGameList);
router.get("/add", gameController.showAddForm);
router.post("/add", gameController.addGame);
router.get("/:id/edit", gameController.showEditForm);
router.put("/:id", gameController.updateGame);
router.delete("/:id", gameController.deleteGame);

module.exports = router;
