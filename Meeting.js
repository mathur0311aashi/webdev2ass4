const mongoose = require("mongoose");

const attendanceSchema = new mongoose.Schema({
  user: { type: mongoose.Schema.Types.ObjectId, ref: "User", required: true },
  name: { type: String, required: true }, joinedAt: { type: Date, default: Date.now }, leftAt: Date,
});
const messageSchema = new mongoose.Schema({
  user: { type: mongoose.Schema.Types.ObjectId, ref: "User", required: true },
  name: { type: String, required: true }, text: { type: String, required: true, maxlength: 2000 },
  createdAt: { type: Date, default: Date.now },
});
const meetingSchema = new mongoose.Schema({
  title: { type: String, required: true, trim: true },
  meetingCode: { type: String, required: true, unique: true },
  host: { type: mongoose.Schema.Types.ObjectId, ref: "User", required: true },
  scheduledAt: { type: Date, default: Date.now },
  status: { type: String, enum: ["scheduled", "live", "completed", "cancelled"], default: "scheduled" },
  participants: [{ type: mongoose.Schema.Types.ObjectId, ref: "User" }],
  attendance: [attendanceSchema], messages: [messageSchema],
  notes: [{ user: { type: mongoose.Schema.Types.ObjectId, ref: "User" }, text: String, updatedAt: { type: Date, default: Date.now } }],
  tasks: [{ title: { type: String, required: true }, assignedTo: { type: mongoose.Schema.Types.ObjectId, ref: "User" }, dueAt: Date, done: { type: Boolean, default: false }, createdAt: { type: Date, default: Date.now } }],
  polls: [{ question: String, options: [String], votes: [{ user: { type: mongoose.Schema.Types.ObjectId, ref: "User" }, option: Number }], createdAt: { type: Date, default: Date.now } }],
  transcript: { type: String, default: "" }, summary: { type: String, default: "" },
}, { timestamps: true });

module.exports = mongoose.model("Meeting", meetingSchema);
