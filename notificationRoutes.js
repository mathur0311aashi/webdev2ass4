const express = require("express");
const Notification = require("../models/Notification");
const protect = require("../middleware/authMiddleware");
const router = express.Router();
router.get("/", protect, async (req, res) => {
  const notifications = await Notification.find({ user: req.user.id }).sort({ createdAt: -1 }).limit(50).lean();
  res.json({ notifications, unread: notifications.filter(n => !n.readAt).length });
});
router.patch("/read-all", protect, async (req, res) => {
  await Notification.updateMany({ user: req.user.id, readAt: null }, { $set: { readAt: new Date() } }); res.json({ message: "Notifications marked read." });
});
router.patch("/:id/read", protect, async (req, res) => {
  const notification = await Notification.findOneAndUpdate({ _id: req.params.id, user: req.user.id }, { $set: { readAt: new Date() } }, { new: true });
  if (!notification) return res.status(404).json({ message: "Notification not found." }); res.json({ notification });
});
module.exports = router;
