
import React from "react";
import { Link } from "react-router-dom";

function Landing() {
  return (
    <div className="landing-page">
      <nav className="navbar">
        <Link to="/" className="logo">
          <span className="logo-icon">M</span>
          <span>MeetLite</span>
        </Link>

        <div className="nav-links">
          <a href="#features">Features</a>
          <a href="#about">About</a>
        </div>

        <div className="nav-actions">
          <Link to="/login" className="login-btn">Log in</Link>
          <Link to="/register" className="signup-btn">Get Started</Link>
        </div>
      </nav>

      <main className="hero">
        <div className="hero-content">
          <div className="announcement">
            ✦ Your space. Your people. Your meetings.
          </div>

          <h1>
            Meetings made
            <span> simple & smarter.</span>
          </h1>

          <p className="hero-description">
            Connect with your team, share ideas, and get things done.
            MeetLite brings meetings and collaboration together in one place.
          </p>

          <div className="hero-buttons">
            <Link to="/login" className="primary-btn">
              Start a Meeting ↗
            </Link>

            <Link to="/login" className="secondary-btn">
              Join a Meeting
            </Link>
          </div>

          <p className="hero-note">
            No complicated setup. Just connect and collaborate.
          </p>
        </div>

        <div className="hero-visual">
          <div className="visual-glow"></div>

          <div className="meeting-card">
            <div className="meeting-card-top">
              <span className="live-dot"></span>
              <span>MEETLITE SESSION</span>
              <span className="live-label">LIVE</span>
            </div>

            <div className="avatar-grid">
              <div className="avatar avatar-one">A</div>
              <div className="avatar avatar-two">R</div>
              <div className="avatar avatar-three">S</div>
              <div className="avatar avatar-four">M</div>
            </div>

            <h3>Your team, together.</h3>
            <p>4 participants connected</p>

            <div className="meeting-controls">
              <span>🎙️</span>
              <span>📹</span>
              <span>💬</span>
              <span className="end-call">✕</span>
            </div>
          </div>
        </div>
      </main>

      <section className="features" id="features">
        <div className="section-heading">
          <span>BUILT FOR BETTER COLLABORATION</span>
          <h2>Everything you need to connect.</h2>
          <p>Simple tools that make teamwork feel effortless.</p>
        </div>

        <div className="feature-grid">
          <div className="feature-card">
            <div className="feature-icon">📅</div>
            <h3>Smart Meetings</h3>
            <p>
              Create instant meetings or schedule them for later with unique meeting codes.
            </p>
          </div>

          <div className="feature-card">
            <div className="feature-icon">💬</div>
            <h3>Live Chat</h3>
            <p>
              Share messages and ideas with your participants during a meeting.
            </p>
          </div>

          <div className="feature-card">
            <div className="feature-icon">📊</div>
            <h3>Attendance Insights</h3>
            <p>
              Track attendance, meeting duration, and participation history.
            </p>
          </div>
        </div>
      </section>

      <footer id="about">
        <Link to="/" className="logo">
          <span className="logo-icon">M</span>
          <span>MeetLite</span>
        </Link>

        <p>Connect better. Collaborate smarter.</p>
        <span>© 2026 MeetLite. All rights reserved.</span>
      </footer>
    </div>
  );
}

export default Landing;
