require("dotenv").config();
const http = require("http");
const express = require("express");
const cors = require("cors");
const jwt = require("jsonwebtoken");
const { Server } = require("socket.io");
const connectDB = require("./config/db");
const User = require("./models/User");
const Meeting = require("./models/Meeting");
const Attendance = require("./models/Attendance");
const authRoutes = require("./routes/authRoutes");
const meetingRoutes = require("./routes/meetingRoutes");
const notificationRoutes = require("./routes/notificationRoutes");
const protect = require("./middleware/authMiddleware");

const app = express();
const server = http.createServer(app);
const allowedOrigins = [...new Set([...(process.env.FRONTEND_URL || "http://localhost:5173").split(",").map((url) => url.trim()), "https://peaceful-crepe-529cf3.netlify.app"] )];
const corsOptions = { origin: (origin, cb) => (!origin || allowedOrigins.includes(origin) ? cb(null, true) : cb(new Error("Origin is not allowed by CORS"))), methods: ["GET", "POST", "PATCH", "DELETE", "OPTIONS"], credentials: true };
const io = new Server(server, { cors: corsOptions, maxHttpBufferSize: 1e6 });
app.set("io", io);
app.use(cors(corsOptions)); app.use(express.json({ limit: "1mb" }));
app.use("/api/auth", authRoutes); app.use("/api/meetings", meetingRoutes); app.use("/api/notifications", notificationRoutes);
app.get("/", (_req, res) => res.json({ name: "MeetLite API", status: "running" }));
app.post("/api/ai/agenda", protect, async (req, res) => {
  const topic = String(req.body.topic || "").trim().slice(0, 240);
  if (!topic) return res.status(400).json({ message: "Add a meeting topic first." });
  if (process.env.OPENAI_API_KEY) {
    try {
      const response = await fetch("https://api.openai.com/v1/responses", { method: "POST", headers: { Authorization: `Bearer ${process.env.OPENAI_API_KEY}`, "Content-Type": "application/json" }, body: JSON.stringify({ model: process.env.OPENAI_MODEL || "gpt-4.1-mini", input: `Create a concise 30 minute meeting agenda for: ${topic}. Return 5 bullet points with durations.` }) });
      const data = await response.json(); if (!response.ok) throw new Error("AI provider request failed.");
      return res.json({ agenda: data.output_text || "Agenda generated." });
    } catch (error) { return res.status(502).json({ message: "AI agenda service is temporarily unavailable." }); }
  }
  res.json({ agenda: `Suggested agenda · ${topic}\n\n1. Welcome and desired outcome — 3 min\n2. Context and current status — 7 min\n3. Key discussion and blockers — 10 min\n4. Decisions and owners — 6 min\n5. Recap and next steps — 4 min` });
});
app.get("/api/analytics", protect, async (req, res) => {
  try {
    const meetings = await Meeting.find({ $or: [{ host: req.user.id }, { participants: req.user.id }] }).lean();
    const sessions = await Attendance.find({ user: req.user.id }).lean();
    const duration = sessions.reduce((sum, a) => sum + Math.max(0, new Date(a.leftAt || Date.now()) - new Date(a.joinedAt)), 0);
    const monthly = await Attendance.aggregate([{ $match: { user: require("mongoose").Types.ObjectId.createFromHexString(req.user.id) } }, { $group: { _id: { $dateToString: { format: "%Y-%m", date: "$joinedAt" } }, sessions: { $sum: 1 }, milliseconds: { $sum: { $subtract: [{ $ifNull: ["$leftAt", new Date()] }, "$joinedAt"] } } } }, { $sort: { _id: 1 } }]);
    const records = await Attendance.find({ user: req.user.id }).populate("meeting", "title meetingCode status").sort({ joinedAt: -1 }).limit(300).lean();
    res.json({ hosted: meetings.filter((m) => String(m.host) === req.user.id).length, attended: new Set(sessions.map(s=>String(s.meeting))).size, participants: meetings.reduce((sum, m) => sum + m.attendance.length, 0), minutes: Math.round(duration / 60000), averageMinutes: sessions.length ? Math.round(duration / sessions.length / 60000) : 0, monthly: monthly.map(x=>({month:x._id,sessions:x.sessions,minutes:Math.round(x.milliseconds/60000)})), records: records.map(a=>({name:a.name,title:a.meeting?.title||"Meeting",code:a.meetingCode,joinedAt:a.joinedAt,leftAt:a.leftAt,durationMinutes:Math.round(Math.max(0,new Date(a.leftAt||Date.now())-new Date(a.joinedAt))/60000)})), meetings: meetings.map((m) => ({ title: m.title, code: m.meetingCode, status: m.status, scheduledAt: m.scheduledAt, attendance: m.attendance })) });
  } catch (error) { res.status(500).json({ message: "Unable to load analytics." }); }
});
app.get("/api/analytics/export.csv", protect, async (req, res) => {
  const rows = await Attendance.find({ user: req.user.id }).populate("meeting", "title").sort({ joinedAt: -1 }).lean();
  const q = value => `"${String(value ?? "").replaceAll('"', '""')}"`;
  const lines = [["Meeting","Code","Participant","Joined at","Left at","Duration minutes"],...rows.map(a=>[a.meeting?.title||"Meeting",a.meetingCode,a.name,a.joinedAt?.toISOString(),a.leftAt?.toISOString()||"",Math.round(Math.max(0,new Date(a.leftAt||Date.now())-new Date(a.joinedAt))/60000)])].map(row=>row.map(q).join(",")).join("\r\n");
  res.setHeader("Content-Type","text/csv; charset=utf-8"); res.setHeader("Content-Disposition","attachment; filename=meetlite-attendance.csv"); res.send(lines);
});
app.patch("/api/auth/profile", protect, async (req, res) => {
  try {
    const user = await User.findById(req.user.id); if (!user) return res.status(404).json({ message: "User not found." });
    if (req.body.fullName) user.fullName = String(req.body.fullName).trim().slice(0, 80);
    if (req.body.username && req.body.username !== user.username) {
      const username = String(req.body.username).trim().toLowerCase();
      if (!/^[a-z0-9_.-]{3,24}$/.test(username)) return res.status(400).json({ message: "Username must be 3–24 characters and use letters, numbers, dots, dashes or underscores." });
      if (await User.exists({ username, _id: { $ne: user._id } })) return res.status(409).json({ message: "Username is already in use." });
      user.username = username;
    }
    user.bio = String(req.body.bio || "").slice(0, 280);
    if (req.body.avatar !== undefined) {
      const avatar = String(req.body.avatar || "").trim();
      if (avatar && (!avatar.startsWith("https://") || avatar.length > 1000)) return res.status(400).json({ message: "Avatar must be an HTTPS image URL under 1000 characters." });
      user.avatar = avatar;
    }
    await user.save();
    res.json({ user: { id: user._id, fullName: user.fullName, username: user.username, email: user.email, role: user.role, bio: user.bio, avatar: user.avatar } });
  } catch (error) { res.status(500).json({ message: "Unable to update profile." }); }
});
app.get("/api/admin/overview", protect, async (req, res) => {
  if (req.user.role !== "admin") return res.status(403).json({ message: "Administrator access required." });
  const [users, meetings, userRows, meetingRows] = await Promise.all([User.countDocuments(), Meeting.countDocuments(), User.find().select("fullName username email role disabled createdAt").sort({ createdAt: -1 }).limit(100).lean(), Meeting.find().select("title meetingCode status scheduledAt host").populate("host", "fullName username").sort({ createdAt: -1 }).limit(100).lean()]); res.json({ users, meetings, userRows, meetingRows });
});
app.patch("/api/admin/users/:id", protect, async (req, res) => {
  if (req.user.role !== "admin") return res.status(403).json({ message: "Administrator access required." });
  const updates = {};
  if (["participant", "admin"].includes(req.body.role)) updates.role = req.body.role;
  if (typeof req.body.disabled === "boolean") updates.disabled = req.body.disabled;
  const user = await User.findByIdAndUpdate(req.params.id, updates, { new: true }).select("fullName username email role disabled");
  if (!user) return res.status(404).json({ message: "User not found." }); res.json({ user });
});
app.patch("/api/admin/meetings/:id", protect, async (req, res) => {
  if (req.user.role !== "admin") return res.status(403).json({ message: "Administrator access required." });
  if (!["scheduled", "live", "completed", "cancelled"].includes(req.body.status)) return res.status(400).json({ message: "Invalid meeting status." });
  const meeting = await Meeting.findByIdAndUpdate(req.params.id, { status: req.body.status }, { new: true }).select("title meetingCode status scheduledAt");
  if (!meeting) return res.status(404).json({ message: "Meeting not found." }); res.json({ meeting });
});

const socketUsers = new Map();
io.on("connection", (socket) => {
  socket.on("join-room", async ({ meetingCode, token }) => {
    try {
      const decoded = jwt.verify(token, process.env.JWT_SECRET);
      const user = await User.findById(decoded.id).select("fullName username role");
      const code = String(meetingCode || "").trim().toUpperCase();
      const meeting = await Meeting.findOne({ meetingCode: code, participants: decoded.id });
      if (!user || !meeting || meeting.status === "completed" || meeting.status === "cancelled") return socket.emit("room-error", { message: "Meeting unavailable or access denied." });
      const name = user.fullName || user.username;
      const isHost = String(meeting.host) === String(user._id);
      socket.join(code); socket.data.room = code; socket.data.userId = String(user._id); socket.data.name = name; socket.data.role = isHost ? "host" : "participant";
      socketUsers.set(socket.id, { id: socket.id, name, role: isHost ? "host" : "participant" });
      const active = meeting.attendance.find((row) => String(row.user) === String(user._id) && !row.leftAt);
      if (!active) meeting.attendance.push({ user: user._id, name, joinedAt: new Date() });
      meeting.status = "live"; await meeting.save();
      const attendance = await Attendance.create({ user: user._id, meeting: meeting._id, meetingCode: code, name, socketId: socket.id, joinedAt: new Date() }); socket.data.attendanceId = attendance._id;
      socket.emit("room-users", [...socketUsers.values()].filter((row) => io.sockets.sockets.get(row.id)?.data.room === code));
      socket.to(code).emit("user-joined", { socketId: socket.id, userName: name, role: socketUsers.get(socket.id).role });
      socket.emit("chat-history", meeting.messages.slice(-100));
      socket.emit("poll-state", meeting.polls);
      socket.emit("room-ready", { title: meeting.title, hostId: String(meeting.host), userId: String(user._id) });
    } catch (error) { socket.emit("room-error", { message: "Sign in again to join this meeting." }); }
  });
  for (const event of ["webrtc-offer", "webrtc-answer", "webrtc-ice", "raise-hand", "whiteboard-draw", "whiteboard-clear"]) {
    socket.on(event, (payload = {}) => {
      if (!socket.data.room) return;
      if (payload.to && io.sockets.sockets.has(payload.to)) io.to(payload.to).emit(event, { ...payload, from: socket.id, userName: socket.data.name });
      else socket.to(socket.data.room).emit(event, { ...payload, from: socket.id, userName: socket.data.name });
    });
  }
  socket.on("chat-message", async ({ text } = {}) => {
    if (!socket.data.room) return;
    const value = String(text || "").trim().slice(0, 2000); if (!value) return;
    const meeting = await Meeting.findOne({ meetingCode: socket.data.room }); if (!meeting) return;
    meeting.messages.push({ user: socket.data.userId, name: socket.data.name, text: value }); await meeting.save();
    io.to(socket.data.room).emit("chat-message", meeting.messages[meeting.messages.length - 1]);
  });
  socket.on("end-meeting", async () => {
    if (!socket.data.room || socket.data.role !== "host") return;
    const meeting = await Meeting.findOne({ meetingCode: socket.data.room, host: socket.data.userId });
    if (meeting) { meeting.status = "completed"; for (const row of meeting.attendance) if (!row.leftAt) row.leftAt = new Date(); await meeting.save(); }
    io.to(socket.data.room).emit("meeting-ended");
  });
  socket.on("kick-participant", async ({ target } = {}) => {
    if (!socket.data.room || socket.data.role !== "host" || !target) return;
    const targetSocket = io.sockets.sockets.get(target);
    if (!targetSocket || targetSocket.data.room !== socket.data.room) return;
    targetSocket.emit("room-removed"); targetSocket.disconnect(true);
  });
  socket.on("disconnect", async () => {
    const { room, userId, name } = socket.data; socketUsers.delete(socket.id);
    if (!room || !userId) return;
    const meeting = await Meeting.findOne({ meetingCode: room });
    if (socket.data.attendanceId) await Attendance.updateOne({ _id: socket.data.attendanceId, leftAt: null }, { $set: { leftAt: new Date() } });
    const active = meeting?.attendance.find((row) => String(row.user) === userId && !row.leftAt);
    if (active) { active.leftAt = new Date(); await meeting.save(); }
    const stillConnected = [...io.sockets.sockets.values()].some((item) => item.data.room === room && item.data.userId === userId);
    if (!stillConnected) socket.to(room).emit("user-left", { socketId: socket.id, userName: name });
  });
});

connectDB();
const PORT = process.env.PORT || 5000;
server.listen(PORT, () => console.log(`MeetLite API listening on ${PORT}`));
