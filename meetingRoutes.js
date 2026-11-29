
const express = require("express");

const crypto = require("crypto");

const Meeting = require("../models/Meeting");
const protect = require("../middleware/authMiddleware");
const Notification = require("../models/Notification");
const Attendance = require("../models/Attendance");

const router = express.Router();
console.log("MEETING ROUTES FILE LOADED!");

// CREATE A NEW MEETING
router.post("/create", protect, async (req, res) => {
    try {
        const { title, scheduledAt } = req.body;

        if (!title || !title.trim()) {
            return res.status(400).json({
                message: "Meeting title is required."
            });
        }
        if (scheduledAt !== undefined) {
            const date = new Date(scheduledAt);
            if (Number.isNaN(date.getTime()) || date <= new Date()) return res.status(400).json({ message: "Choose a valid future date and time." });
        }

        // Generate a unique meeting code
        let meetingCode;
        let existingMeeting;

        do {
            meetingCode = crypto.randomBytes(4).toString("hex").toUpperCase();
            existingMeeting = await Meeting.findOne({ meetingCode });
        } while (existingMeeting);

        // Save meeting in MongoDB
        const meeting = await Meeting.create({
            title: title.trim(),
            meetingCode,
            host: req.user.id,
            scheduledAt: scheduledAt || new Date(),
            status: "scheduled",
            participants: [req.user.id]
        });
        await Notification.create({ user: req.user.id, title: "Meeting scheduled", body: `${meeting.title} is ready to share.`, meetingCode });

        res.status(201).json({
            message: "Meeting created successfully!",
            meeting
        });

    } catch (error) {
        console.error("Create Meeting Error:", error);

        res.status(500).json({
            message: "Unable to create meeting.",
            error: error.message
        });
    }
});

router.get("/test", (req, res) => {
    res.json({
        message: "MeetLite meeting routes are working!"
    });
});

// GET ALL MEETINGS CREATED BY LOGGED-IN USER
router.get("/my-meetings", protect, async (req, res) => {
    try {
        const meetings = await Meeting.find({
            host: req.user.id
        })
            .populate("host", "fullName username")
            .sort({ createdAt: -1 });

        res.status(200).json({
            message: "Meetings fetched successfully!",
            meetings
        });

    } catch (error) {
        console.error("Fetch Meetings Error:", error);

        res.status(500).json({
            message: "Unable to fetch meetings.",
            error: error.message
        });
    }
});


// JOIN AN EXISTING MEETING
router.post("/join", protect, async (req, res) => {
  try {
    const { meetingCode } = req.body;

    if (!meetingCode) {
      return res.status(400).json({
        message: "Please enter a meeting code."
      });
    }

    const meeting = await Meeting.findOne({
      meetingCode: meetingCode.trim().toUpperCase()
    });

    if (!meeting) {
      return res.status(404).json({
        message: "Meeting not found. Please check the code."
      });
    }

    if (["completed", "cancelled"].includes(meeting.status)) {
      return res.status(400).json({
        message: "This meeting has already ended."
      });
    }

    const alreadyJoined = meeting.participants.some((id) => String(id) === req.user.id);
    await Meeting.updateOne(
      { _id: meeting._id },
      { $addToSet: { participants: req.user.id } }
    );
    if (!alreadyJoined && String(meeting.host) !== req.user.id) await Notification.create({ user: meeting.host, title: "A teammate joined", body: `${req.user.fullName || req.user.username || "A participant"} joined ${meeting.title}.`, meetingCode: meeting.meetingCode });

    res.status(200).json({
      message: "Meeting joined successfully!",
      meeting: {
        id: meeting._id,
        title: meeting.title,
        meetingCode: meeting.meetingCode,
        scheduledAt: meeting.scheduledAt
      }
    });

  } catch (error) {
    res.status(500).json({
      message: "Unable to join meeting.",
      error: error.message
    });
  }
});

// Owner scoped scheduling, collaboration and attendance APIs.
router.get("/:code", protect, async (req, res) => {
  try {
    const meeting = await Meeting.findOne({ meetingCode: req.params.code.toUpperCase(), participants: req.user.id }).populate("host", "fullName username").populate("participants", "fullName username");
    if (!meeting) return res.status(404).json({ message: "Meeting not found." });
    const payload = meeting.toObject();
    payload.notes = payload.notes.filter((note) => String(note.user) === req.user.id);
    res.json({ meeting: payload });
  } catch (error) { res.status(500).json({ message: "Unable to load meeting." }); }
});

router.get("/:code/ice-config", protect, async (req, res) => {
  const meeting = await Meeting.exists({ meetingCode: req.params.code.toUpperCase(), participants: req.user.id });
  if (!meeting) return res.status(403).json({ message: "Join this meeting to request connection settings." });
  const servers = [{ urls: ["stun:stun.l.google.com:19302", "stun:stun1.l.google.com:19302"] }];
  if (process.env.TURN_URL && process.env.TURN_USERNAME && process.env.TURN_CREDENTIAL) servers.push({ urls: process.env.TURN_URL.split(",").map(x => x.trim()), username: process.env.TURN_USERNAME, credential: process.env.TURN_CREDENTIAL });
  res.json({ iceServers: servers });
});

router.patch("/:code", protect, async (req, res) => {
  try {
    const meeting = await Meeting.findOne({ meetingCode: req.params.code.toUpperCase() });
    if (!meeting) return res.status(404).json({ message: "Meeting not found." });
    if (String(meeting.host) !== req.user.id && req.user.role !== "admin") return res.status(403).json({ message: "Only the host can update this meeting." });
    const { title, scheduledAt, status } = req.body;
    if (title !== undefined) meeting.title = String(title).trim().slice(0, 120);
    if (scheduledAt !== undefined) meeting.scheduledAt = new Date(scheduledAt);
    if (["live", "completed", "cancelled", "scheduled"].includes(status)) meeting.status = status;
    await meeting.save(); res.json({ meeting });
  } catch (error) { res.status(400).json({ message: "Unable to update meeting." }); }
});

router.post("/:code/attendance", protect, async (req, res) => {
  try {
    const meeting = await Meeting.findOne({ meetingCode: req.params.code.toUpperCase() });
    if (!meeting) return res.status(404).json({ message: "Meeting not found." });
    const active = meeting.attendance.find((row) => String(row.user) === req.user.id && !row.leftAt);
    const name = req.user.fullName || req.user.username || "Participant";
    if (req.body.action === "join" && !active) meeting.attendance.push({ user: req.user.id, name, joinedAt: new Date() });
    if (req.body.action === "join" && !await Attendance.exists({ user: req.user.id, meeting: meeting._id, socketId: "", leftAt: null })) await Attendance.create({ user: req.user.id, meeting: meeting._id, meetingCode: meeting.meetingCode, name, socketId: "", joinedAt: new Date() });
    if (req.body.action === "leave" && active) active.leftAt = new Date();
    if (req.body.action === "leave") await Attendance.updateMany({ user: req.user.id, meeting: meeting._id, socketId: "", leftAt: null }, { $set: { leftAt: new Date() } });
    if (req.body.action === "join") { meeting.status = "live"; meeting.participants.addToSet(req.user.id); }
    await meeting.save(); res.json({ attendance: meeting.attendance });
  } catch (error) { res.status(500).json({ message: "Unable to update attendance." }); }
});

router.post("/:code/messages", protect, async (req, res) => {
  try {
    const meeting = await Meeting.findOne({ meetingCode: req.params.code.toUpperCase(), participants: req.user.id });
    if (!meeting) return res.status(404).json({ message: "Meeting not found or access denied." });
    const text = String(req.body.text || "").trim().slice(0, 2000);
    if (!text) return res.status(400).json({ message: "Message cannot be empty." });
    meeting.messages.push({ user: req.user.id, name: req.user.fullName || req.user.username || "Participant", text }); await meeting.save();
    res.status(201).json({ message: meeting.messages[meeting.messages.length - 1] });
  } catch (error) { res.status(500).json({ message: "Unable to send message." }); }
});

router.post("/:code/notes", protect, async (req, res) => {
  try {
    const meeting = await Meeting.findOne({ meetingCode: req.params.code.toUpperCase(), participants: req.user.id });
    if (!meeting) return res.status(404).json({ message: "Meeting not found or access denied." });
    const text = String(req.body.text || "").trim().slice(0, 10000);
    const existing = meeting.notes.find((n) => String(n.user) === req.user.id);
    if (existing) { existing.text = text; existing.updatedAt = new Date(); } else meeting.notes.push({ user: req.user.id, text });
    await meeting.save(); res.json({ notes: meeting.notes });
  } catch (error) { res.status(500).json({ message: "Unable to save notes." }); }
});

router.post("/:code/tasks", protect, async (req, res) => {
  try {
    const meeting = await Meeting.findOne({ meetingCode: req.params.code.toUpperCase(), participants: req.user.id });
    if (!meeting) return res.status(404).json({ message: "Meeting not found or access denied." });
    const title = String(req.body.title || "").trim().slice(0, 180); if (!title) return res.status(400).json({ message: "Task title is required." });
    meeting.tasks.push({ title, assignedTo: req.body.assignedTo || req.user.id, dueAt: req.body.dueAt || undefined }); await meeting.save();
    req.app.get("io")?.to(meeting.meetingCode).emit("tasks-state", meeting.tasks);
    res.status(201).json({ tasks: meeting.tasks });
  } catch (error) { res.status(500).json({ message: "Unable to add task." }); }
});

router.patch("/:code/tasks/:taskId", protect, async (req, res) => {
  try {
    const meeting = await Meeting.findOne({ meetingCode: req.params.code.toUpperCase(), participants: req.user.id });
    const task = meeting?.tasks.id(req.params.taskId); if (!task) return res.status(404).json({ message: "Task not found." });
    task.done = Boolean(req.body.done); await meeting.save(); req.app.get("io")?.to(meeting.meetingCode).emit("tasks-state", meeting.tasks); res.json({ tasks: meeting.tasks });
  } catch (error) { res.status(500).json({ message: "Unable to update task." }); }
});

router.post("/:code/polls", protect, async (req, res) => {
  try {
    const meeting = await Meeting.findOne({ meetingCode: req.params.code.toUpperCase(), participants: req.user.id });
    if (!meeting) return res.status(404).json({ message: "Meeting not found or access denied." });
    const options = Array.isArray(req.body.options) ? req.body.options.map((x) => String(x).trim().slice(0, 120)).filter(Boolean).slice(0, 8) : [];
    const question = String(req.body.question || "").trim().slice(0, 240);
    if (!question || options.length < 2) return res.status(400).json({ message: "A question and at least two options are required." });
    meeting.polls.push({ question, options }); await meeting.save(); req.app.get("io")?.to(meeting.meetingCode).emit("poll-state", meeting.polls); res.status(201).json({ polls: meeting.polls });
  } catch (error) { res.status(500).json({ message: "Unable to create poll." }); }
});

router.post("/:code/polls/:pollId/vote", protect, async (req, res) => {
  try {
    const meeting = await Meeting.findOne({ meetingCode: req.params.code.toUpperCase(), participants: req.user.id });
    const poll = meeting?.polls.id(req.params.pollId); if (!poll) return res.status(404).json({ message: "Poll not found." });
    const option = Number(req.body.option); if (!Number.isInteger(option) || option < 0 || option >= poll.options.length) return res.status(400).json({ message: "Invalid option." });
    const previous = poll.votes.find((v) => String(v.user) === req.user.id); if (previous) previous.option = option; else poll.votes.push({ user: req.user.id, option });
    await meeting.save(); req.app.get("io")?.to(meeting.meetingCode).emit("poll-state", meeting.polls); res.json({ polls: meeting.polls });
  } catch (error) { res.status(500).json({ message: "Unable to record vote." }); }
});

router.post("/:code/ai/agenda", protect, async (req, res) => {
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

router.post("/:code/ai/summary", protect, async (req, res) => {
  const transcript = String(req.body.transcript || "").trim().slice(0, 20000);
  if (!transcript) return res.status(400).json({ message: "Paste or enter a transcript to summarize." });
  const meeting = await Meeting.findOne({ meetingCode: req.params.code.toUpperCase(), participants: req.user.id });
  if (!meeting) return res.status(404).json({ message: "Meeting not found or access denied." });
  if (process.env.OPENAI_API_KEY) {
    try {
      const response = await fetch("https://api.openai.com/v1/responses", { method: "POST", headers: { Authorization: `Bearer ${process.env.OPENAI_API_KEY}`, "Content-Type": "application/json" }, body: JSON.stringify({ model: process.env.OPENAI_MODEL || "gpt-4.1-mini", input: `Summarize this meeting transcript. Include decisions, action items with owners if stated, and follow-up suggestions.\n\n${transcript}` }) });
      const data = await response.json(); if (!response.ok) throw new Error("AI provider request failed.");
      meeting.transcript = transcript; meeting.summary = data.output_text || ""; await meeting.save();
      return res.json({ summary: data.output_text || "Summary generated." });
    } catch (error) { return res.status(502).json({ message: "AI summary service is temporarily unavailable." }); }
  }
  const sentences = transcript.split(/(?<=[.!?])\s+/).filter(Boolean);
  const summary = `Meeting notes\n\nKey points\n${sentences.slice(0, 8).map((s) => `• ${s}`).join("\n")}\n\nNext steps\n• Review the decisions and assign an owner to each follow-up.`;
  meeting.transcript = transcript; meeting.summary = summary; await meeting.save();
  res.json({ summary });
});


module.exports = router;
