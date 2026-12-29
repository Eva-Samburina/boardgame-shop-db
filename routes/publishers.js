const express = require("express");
const publisherController = require("../controllers/publisherController");

const router = express.Router();

router.get("/", publisherController.getPublisherList);
router.get("/add", publisherController.showAddForm);
router.post("/add", publisherController.addPublisher);
router.get("/:id/edit", publisherController.showEditForm);
router.put("/:id", publisherController.updatePublisher);
router.delete("/:id", publisherController.deletePublisher);

module.exports = router;
