
import React, { useEffect, useState } from "react";
import { useParams, useNavigate } from "react-router-dom";
import { io } from "socket.io-client";

const MeetingRoom = () => {
  const { meetingCode } = useParams();
  const navigate = useNavigate();

  const [user, setUser] = useState(null);
  const [participants, setParticipants] = useState([]);
  const [connectionStatus, setConnectionStatus] = useState("Connecting...");
  const [activity, setActivity] = useState([]);

  useEffect(() => {
    const savedUser = sessionStorage.getItem("meetliteUser");
    const token = sessionStorage.getItem("meetliteToken");

    if (!savedUser || !token) {
      navigate("/login");
      return;
    }

    try {
      setUser(JSON.parse(savedUser));
    } catch {
      navigate("/login");
    }
  }, [navigate]);

  useEffect(() => {
    if (!user || !meetingCode) return;

    const socket = io("http://localhost:5000");

    socket.on("connect", () => {
      setConnectionStatus("Connected");

      socket.emit("join-room", {
        meetingCode: meetingCode.toUpperCase(),
        userName: user.fullName || user.username
      });

      setParticipants([
        {
          id: socket.id,
          name: user.fullName || user.username
        }
      ]);
    });

    socket.on("user-joined", (data) => {
      setParticipants((previous) => {
        if (previous.some((person) => person.id === data.socketId)) {
          return previous;
        }

        return [
          ...previous,
          {
            id: data.socketId,
            name: data.userName
          }
        ];
      });

      setActivity((previous) => [
        ...previous,
        `${data.userName} joined the meeting`
      ]);
    });


socket.on("room-users", (users) => {
  setParticipants([
    {
      id: socket.id,
      name: user.fullName || user.username
    },
    ...users
  ]);
});

socket.on("user-left", (data) => {
  setParticipants((previous) =>
    previous.filter((person) => person.id !== data.socketId)
  );

  setActivity((previous) => [
    ...previous,
    `${data.userName} left the meeting`
  ]);
});


    socket.on("disconnect", () => {
      setConnectionStatus("Disconnected");
    });

    return () => {
      socket.disconnect();
    };
  }, [user, meetingCode]);

  if (!user) return null;

  return (
    <div className="meeting-room">
      <header className="meeting-header">
        <div>
          <h2>MeetLite Room</h2>
          <p>Meeting Code: {meetingCode}</p>
        </div>

        <span className="connection-status">
          {connectionStatus}
        </span>

        <button onClick={() => navigate("/dashboard")}>
          Leave Room
        </button>
      </header>

      <main className="meeting-content">
        <section className="participants-section">
          <h2>Participants ({participants.length})</h2>

          {participants.map((person) => (
            <div className="participant-card" key={person.id}>
              <div className="participant-avatar">
                {person.name.charAt(0).toUpperCase()}
              </div>
              <span>{person.name}</span>
            </div>
          ))}
        </section>

        <section className="meeting-activity">
          <h2>Meeting Activity</h2>

          {activity.length === 0 ? (
            <p>No new activity yet.</p>
          ) : (
            activity.map((item, index) => (
              <p key={index}>{item}</p>
            ))
          )}
        </section>
      </main>
    </div>
  );
};

export default MeetingRoom;
