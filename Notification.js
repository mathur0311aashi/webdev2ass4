const mongoose = require("mongoose");
const notificationSchema = new mongoose.Schema({
  user: { type: mongoose.Schema.Types.ObjectId, ref: "User", required: true, index: true },
  title: { type: String, required: true, maxlength: 120 },
  body: { type: String, required: true, maxlength: 240 },
  meetingCode: { type: String, default: "" },
  readAt: { type: Date, default: null },
}, { timestamps: true });
module.exports = mongoose.model("Notification", notificationSchema);
