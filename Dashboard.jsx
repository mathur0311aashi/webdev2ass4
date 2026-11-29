
import React, { useState, useEffect } from "react";
import { Link, useNavigate } from "react-router-dom";

function Dashboard() {
    const navigate = useNavigate();

    // USER AND MEETING STATES
    const [user, setUser] = useState(null);
    const [meetingCode, setMeetingCode] = useState("");

    const [meetings, setMeetings] = useState([]);
    const [isLoadingMeetings, setIsLoadingMeetings] = useState(false);
    const [meetingFetchError, setMeetingFetchError] = useState("");

    const [showScheduleForm, setShowScheduleForm] = useState(false);
    const [isScheduling, setIsScheduling] = useState(false);
    const [scheduleError, setScheduleError] = useState("");

    const [scheduleData, setScheduleData] = useState({
        title: "",
        date: "",
        time: "",
    });

    // LIVE CLOCK
    const [currentTime, setCurrentTime] = useState(new Date());

    const hour = currentTime.getHours();

    const greeting =
        hour < 12
            ? "Good Morning"
            : hour < 17
                ? "Good Afternoon"
                : hour < 21
                    ? "Good Evening"
                    : "Good Night";

    // CHECK LOGIN AUTHENTICATION
    useEffect(() => {
        const token = sessionStorage.getItem("meetliteToken");
        const savedUser = sessionStorage.getItem("meetliteUser");

        if (!token || !savedUser) {
            navigate("/login", { replace: true });
            return;
        }

        try {
            setUser(JSON.parse(savedUser));
        } catch (error) {
            localStorage.removeItem("meetliteToken");
            localStorage.removeItem("meetliteUser");
            navigate("/login", { replace: true });
        }
    }, [navigate]);

    // UPDATE CLOCK EVERY SECOND
    useEffect(() => {
        const timer = setInterval(() => {
            setCurrentTime(new Date());
        }, 1000);

        return () => clearInterval(timer);
    }, []);

    // FETCH USER'S MEETINGS
    const fetchMyMeetings = async () => {
        const token = sessionStorage.getItem("meetliteToken");

        setIsLoadingMeetings(true);
        setMeetingFetchError("");

        try {
            const response = await fetch(
                "http://localhost:5000/api/meetings/my-meetings",
                {
                    method: "GET",
                    headers: {
                        Authorization: `Bearer ${token}`,
                    },
                }
            );

            const data = await response.json();

            if (!response.ok) {
                throw new Error(data.message || "Unable to fetch meetings");
            }

            setMeetings(data.meetings || []);
        } catch (error) {
            setMeetingFetchError(error.message);
        } finally {
            setIsLoadingMeetings(false);
        }
    };

    // LOAD MEETINGS AFTER USER LOGIN
    useEffect(() => {
        if (user) {
            fetchMyMeetings();
        }
    }, [user]);

    // LOGOUT
    const handleLogout = () => {
        localStorage.removeItem("meetliteToken");
        localStorage.removeItem("meetliteUser");

        alert("You have been logged out successfully!");

        navigate("/login", { replace: true });
    };

    // CREATE INSTANT MEETING
    const handleCreateMeeting = async () => {
        const title = window.prompt("Enter your meeting title:");

        if (!title || !title.trim()) {
            return;
        }

        try {
            const token = sessionStorage.getItem("meetliteToken");

            const response = await fetch(
                "http://localhost:5000/api/meetings/create",
                {
                    method: "POST",
                    headers: {
                        "Content-Type": "application/json",
                        Authorization: `Bearer ${token}`,
                    },
                    body: JSON.stringify({
                        title: title.trim(),
                    }),
                }
            );

            const data = await response.json();

            if (!response.ok) {
                alert(data.message || "Meeting creation failed!");
                return;
            }

            alert(
                `Meeting created successfully!\n\nMeeting Title: ${data.meeting.title}\nMeeting Code: ${data.meeting.meetingCode}`
            );

            await fetchMyMeetings();

        } catch (error) {
            console.error("Create Meeting Error:", error);
            alert("Unable to connect to the server.");
        }
    };

    // OPEN SCHEDULE MEETING FORM
    const handleScheduleMeeting = () => {
        setScheduleError("");

        setScheduleData({
            title: "",
            date: "",
            time: "",
        });

        setShowScheduleForm(true);
    };

    // HANDLE SCHEDULE FORM SUBMISSION
    const handleScheduleSubmit = async (e) => {
        e.preventDefault();
        setScheduleError("");

        const { title, date, time } = scheduleData;

        if (!title.trim() || !date.trim() || !time.trim()) {
            setScheduleError("Please fill in all the required fields.");
            return;
        }

        // VALIDATE DD-MM-YYYY FORMAT
        const datePattern = /^(\d{2})-(\d{2})-(\d{4})$/;
        const match = date.match(datePattern);

        if (!match) {
            setScheduleError("Please enter the date in DD-MM-YYYY format.");
            return;
        }

        const day = Number(match[1]);
        const month = Number(match[2]);
        const year = Number(match[3]);

        const [hours, minutes] = time.split(":").map(Number);

        const meetingDate = new Date(
            year,
            month - 1,
            day,
            hours,
            minutes
        );

        // REJECT IMPOSSIBLE DATES
        if (
            meetingDate.getFullYear() !== year ||
            meetingDate.getMonth() !== month - 1 ||
            meetingDate.getDate() !== day
        ) {
            setScheduleError("Please enter a valid calendar date.");
            return;
        }

        if (meetingDate <= new Date()) {
            setScheduleError("Please select a future date and time.");
            return;
        }

        try {
            setIsScheduling(true);

            const token = sessionStorage.getItem("meetliteToken");

            const response = await fetch(
                "http://localhost:5000/api/meetings/create",
                {
                    method: "POST",
                    headers: {
                        "Content-Type": "application/json",
                        Authorization: `Bearer ${token}`,
                    },
                    body: JSON.stringify({
                        title: title.trim(),
                        scheduledAt: meetingDate.toISOString(),
                    }),
                }
            );

            const data = await response.json();

            if (!response.ok) {
                setScheduleError(
                    data.message || "Meeting scheduling failed."
                );
                return;
            }

            alert(
                `Meeting scheduled successfully!\n\n` +
                `Title: ${data.meeting.title}\n` +
                `Meeting Code: ${data.meeting.meetingCode}\n` +
                `Date: ${date}\n` +
                `Time: ${time}`
            );

            setShowScheduleForm(false);

            setScheduleData({
                title: "",
                date: "",
                time: "",
            });

            await fetchMyMeetings();

        } catch (error) {
            console.error("Schedule Meeting Error:", error);
            setScheduleError("Unable to connect to the server.");
        } finally {
            setIsScheduling(false);
        }
    };

    // JOIN MEETING
    const handleJoinMeeting = async (e) => {
        e.preventDefault();

        if (!meetingCode.trim()) {
            alert("Please enter a meeting code.");
            return;
        }

        const token = sessionStorage.getItem("meetliteToken");

        if (!token) {
            alert("Please login first.");
            navigate("/login");
            return;
        }

        try {
            const response = await fetch(
                "http://localhost:5000/api/meetings/join",
                {
                    method: "POST",
                    headers: {
                        "Content-Type": "application/json",
                        Authorization: `Bearer ${token}`,
                    },
                    body: JSON.stringify({
                        meetingCode: meetingCode.trim().toUpperCase(),
                    }),
                }
            );

            const data = await response.json();

            if (!response.ok) {
                throw new Error(
                    data.message || "Unable to join meeting"
                );
            }

            setMeetingCode("");
    navigate(`/meeting/${data.meeting.meetingCode}`);

            alert(data.message);

            setMeetingCode("");

            await fetchMyMeetings();

        } catch (error) {
            alert(error.message);
        }
    };

    // WAIT UNTIL USER INFORMATION IS LOADED
    if (!user) {
        return null;
    }

    // DYNAMIC MEETING STATISTICS
    const totalMeetings = meetings.length;

    const upcomingMeetings = meetings.filter((meeting) => {
        return (
            meeting.status === "scheduled" &&
            new Date(meeting.scheduledAt) >= new Date()
        );
    }).length;

    const completedMeetings = meetings.filter(
        (meeting) => meeting.status === "completed"
    ).length;

    return (
        <div className="dashboard-page">

            {/* SIDEBAR */}
            <aside className="dashboard-sidebar">

                <Link to="/" className="dashboard-logo">
                    <span className="logo-icon">M</span>
                    MeetLite
                </Link>

                <p className="sidebar-label">WORKSPACE</p>

                <Link to="/dashboard" className="sidebar-link active">
                    <span>▦</span> Dashboard
                </Link>

                <Link to="/meetings" className="sidebar-link">
                    <span>◷</span> My Meetings
                </Link>

                <Link to="/history" className="sidebar-link">
                    <span>▤</span> Meeting History
                </Link>

                <Link to="/analytics" className="sidebar-link">
                    <span>▥</span> Analytics
                </Link>

                <div className="sidebar-bottom">

                    <p className="sidebar-label">ACCOUNT</p>

                    <Link to="/profile" className="sidebar-link">
                        <span>◎</span> My Profile
                    </Link>

                    {/* USER INFORMATION */}
                    <div className="sidebar-user">
                        <div className="user-avatar">
                            {user.fullName?.charAt(0).toUpperCase() || "U"}
                        </div>

                        <div>
                            <strong>{user.fullName}</strong>
                            <small>{user.role}</small>
                        </div>
                    </div>

                    {/* LOGOUT */}
                    <button
                        className="sidebar-link"
                        onClick={handleLogout}
                        style={{
                            background: "none",
                            border: "none",
                            width: "100%",
                            textAlign: "left",
                            cursor: "pointer",
                            font: "inherit",
                        }}
                    >
                        <span>↪</span> Log out
                    </button>

                </div>
            </aside>

            {/* MAIN DASHBOARD */}
            <main className="dashboard-main">

                {/* GREETING AND LIVE CLOCK */}
                <div className="welcome-section">

                    <div>
                        <h1>
                            {greeting}, {user.fullName?.split(" ")[0]}! 👋
                        </h1>

                        <p>Welcome back to your workspace.</p>
                    </div>

                    <div className="welcome-time">

                        <span>◷</span>

                        <div>
                            <strong>
                                {currentTime.toLocaleTimeString("en-IN", {
                                    hour: "2-digit",
                                    minute: "2-digit",
                                    second: "2-digit",
                                })}
                            </strong>

                            <small>
                                {currentTime.toLocaleDateString("en-IN", {
                                    weekday: "long",
                                    day: "numeric",
                                    month: "long",
                                    year: "numeric",
                                })}
                            </small>
                        </div>

                    </div>
                </div>

                {/* WELCOME BANNER */}
                <section className="dashboard-welcome">

                    <div>
                        <span className="welcome-tag">
                            LET'S GET CONNECTED
                        </span>

                        <h2>Make every meeting count.</h2>

                        <p>
                            Create a new meeting, schedule your next session,
                            or join your team with a meeting code.
                        </p>
                    </div>

                    <div className="welcome-decoration">M</div>

                </section>

                {/* SCHEDULE MEETING MODAL */}
                {showScheduleForm && (
                    <div className="schedule-modal-overlay">

                        <div className="schedule-modal">

                            <button
                                type="button"
                                className="schedule-close"
                                onClick={() => setShowScheduleForm(false)}
                            >
                                ×
                            </button>

                            <span className="schedule-modal-tag">
                                MEETLITE PLANNER
                            </span>

                            <h2>Schedule a meeting</h2>

                            <p className="schedule-description">
                                Plan your next session and invite your team.
                            </p>

                            <form onSubmit={handleScheduleSubmit}>

                                <div className="schedule-field">

                                    <label>Meeting title *</label>

                                    <input
                                        type="text"
                                        placeholder="e.g. Project Discussion"
                                        value={scheduleData.title}
                                        onChange={(e) =>
                                            setScheduleData({
                                                ...scheduleData,
                                                title: e.target.value,
                                            })
                                        }
                                        maxLength={100}
                                        required
                                    />

                                </div>

                                <div className="schedule-field">

                                    <label>Host</label>

                                    <input
                                        type="text"
                                        value={user.fullName}
                                        disabled
                                    />

                                </div>

                                <div className="schedule-form-row">

                                    <div className="schedule-field">

                                        <label>Date *</label>

                                        <input
                                            type="text"
                                            placeholder="DD-MM-YYYY"
                                            value={scheduleData.date}
                                            onChange={(e) =>
                                                setScheduleData({
                                                    ...scheduleData,
                                                    date: e.target.value,
                                                })
                                            }
                                            maxLength={10}
                                            required
                                        />

                                    </div>

                                    <div className="schedule-field">

                                        <label>Time *</label>

                                        <input
                                            type="time"
                                            value={scheduleData.time}
                                            onChange={(e) =>
                                                setScheduleData({
                                                    ...scheduleData,
                                                    time: e.target.value,
                                                })
                                            }
                                            required
                                        />

                                    </div>

                                </div>

                                <small className="schedule-hint">
                                    Enter the date as DD-MM-YYYY. The time uses your local timezone.
                                </small>

                                {scheduleError && (
                                    <p className="schedule-error">
                                        {scheduleError}
                                    </p>
                                )}

                                <div className="schedule-form-buttons">

                                    <button
                                        type="button"
                                        className="schedule-cancel"
                                        onClick={() => setShowScheduleForm(false)}
                                    >
                                        Cancel
                                    </button>

                                    <button
                                        type="submit"
                                        className="schedule-submit"
                                        disabled={isScheduling}
                                    >
                                        {isScheduling
                                            ? "Scheduling..."
                                            : "Schedule Meeting"}
                                    </button>

                                </div>

                            </form>

                        </div>

                    </div>
                )}

                {/* QUICK ACTIONS */}
                <section className="quick-actions">

                    <div className="dashboard-section-heading">
                        <div>
                            <h2>Quick actions</h2>
                            <p>Get started with one click.</p>
                        </div>
                    </div>

                    <div className="action-grid">

                        {/* CREATE MEETING */}
                        <button
                            className="action-card create-action"
                            onClick={handleCreateMeeting}
                        >
                            <span className="action-icon">＋</span>

                            <strong>Start an instant meeting</strong>

                            <small>
                                Create a meeting and invite your team.
                            </small>

                            <span className="action-arrow">↗</span>
                        </button>

                        {/* SCHEDULE MEETING */}
                        <button
                            className="action-card"
                            onClick={handleScheduleMeeting}
                        >
                            <span className="action-icon">▦</span>

                            <strong>Schedule a meeting</strong>

                            <small>
                                Plan a meeting for a later date and time.
                            </small>

                            <span className="action-arrow">↗</span>
                        </button>

                        {/* JOIN MEETING */}
                        <form
                            className="action-card join-action"
                            onSubmit={handleJoinMeeting}
                        >
                            <span className="action-icon">↗</span>

                            <strong>Join a meeting</strong>

                            <small>
                                Enter the meeting code shared with you.
                            </small>

                            <div className="join-input-group">

                                <input
                                    type="text"
                                    placeholder="Enter meeting code"
                                    value={meetingCode}
                                    onChange={(e) =>
                                        setMeetingCode(e.target.value)
                                    }
                                />

                                <button type="submit">Join</button>

                            </div>
                        </form>

                    </div>
                </section>

                {/* DASHBOARD STATISTICS */}
                <section className="dashboard-stats">

                    <div className="dashboard-section-heading">
                        <div>
                            <h2>Your activity</h2>
                            <p>A quick look at your meeting activity.</p>
                        </div>
                    </div>

                    <div className="stats-grid">

                        <div className="stat-card">
                            <span>Total meetings</span>
                            <strong>{totalMeetings}</strong>
                            <small>All-time meetings</small>
                        </div>

                        <div className="stat-card">
                            <span>Upcoming meetings</span>
                            <strong>
                                {String(upcomingMeetings).padStart(2, "0")}
                            </strong>
                            <small>Scheduled sessions</small>
                        </div>

                        <div className="stat-card">
                            <span>Completed meetings</span>
                            <strong>{completedMeetings}</strong>
                            <small>Finished sessions</small>
                        </div>

                        <div className="stat-card">
                            <span>Hours in meetings</span>
                            <strong>—</strong>
                            <small>Attendance tracking not added yet</small>
                        </div>

                    </div>
                </section>

                {/* RECENT MEETINGS */}
                <section className="dashboard-meetings">

                    <div className="dashboard-section-heading">
                        <div>
                            <h2>Recent meetings</h2>
                            <p>Keep track of your latest sessions.</p>
                        </div>

                        <Link to="/history" className="view-all">
                            View history →
                        </Link>
                    </div>

                    <div className="meetings-table">

                        <div className="meeting-table-header">
                            <span>MEETING</span>
                            <span>DATE & TIME</span>
                            <span>HOST</span>
                            <span>STATUS</span>
                        </div>

                        {isLoadingMeetings ? (
                            <p className="meetings-message">
                                Loading your meetings...
                            </p>
                        ) : meetingFetchError ? (
                            <p className="meetings-message">
                                {meetingFetchError}
                            </p>
                        ) : meetings.length === 0 ? (
                            <p className="meetings-message">
                                No meetings scheduled yet. Create your first meeting!
                            </p>
                        ) : (
                            meetings.map((meeting) => (
                                <div className="meeting-row" key={meeting._id}>

                                    <div className="meeting-title-cell">
                                        <strong>{meeting.title}</strong>
                                        <small>
                                            Code: {meeting.meetingCode}
                                        </small>
                                    </div>

                                    <span>
                                        {meeting.scheduledAt
                                            ? new Date(meeting.scheduledAt).toLocaleString(
                                                "en-IN",
                                                {
                                                    day: "2-digit",
                                                    month: "short",
                                                    year: "numeric",
                                                    hour: "2-digit",
                                                    minute: "2-digit",
                                                    hour12: true,
                                                }
                                            )
                                            : "Not scheduled"}
                                    </span>

                                    <span>
                                        {meeting.host?.fullName ||
                                            meeting.host?.username ||
                                            "You"}
                                    </span>

                                    <span>
                                        <span
                                            className={`meeting-status ${(meeting.status || "scheduled").toLowerCase()}`}
                                        >
                                            {meeting.status || "Scheduled"}
                                        </span>
                                    </span>

                                </div>
                            ))
                        )}

                    </div>
                </section>

                {/* FOOTER */}
                <footer className="dashboard-footer">
                    <span>© 2026 MeetLite</span>
                    <span>Connect better. Collaborate smarter.</span>
                </footer>

            </main>
        </div>
    );
}

export default Dashboard;
