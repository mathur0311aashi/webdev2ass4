const mongoose = require("mongoose");
const attendanceSchema = new mongoose.Schema({
  user: { type: mongoose.Schema.Types.ObjectId, ref: "User", required: true, index: true },
  meeting: { type: mongoose.Schema.Types.ObjectId, ref: "Meeting", required: true, index: true },
  meetingCode: { type: String, required: true }, name: { type: String, required: true },
  socketId: { type: String, default: "" }, joinedAt: { type: Date, default: Date.now }, leftAt: { type: Date, default: null },
}, { timestamps: true });
attendanceSchema.index({ user: 1, meeting: 1, joinedAt: -1 });
module.exports = mongoose.model("Attendance", attendanceSchema);
