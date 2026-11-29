
import React from "react";
import { Link } from "react-router-dom";

function DashboardPage({ title, description, children }) {
  return (
    <div className="dashboard-page">
      <aside className="dashboard-sidebar">
        <Link to="/dashboard" className="dashboard-logo">
          <span className="logo-icon">M</span>
          MeetLite
        </Link>

        <p className="sidebar-label">WORKSPACE</p>

        <Link to="/dashboard" className="sidebar-link">▦ Dashboard</Link>
        <Link to="/meetings" className="sidebar-link">◷ My Meetings</Link>
        <Link to="/history" className="sidebar-link">▤ Meeting History</Link>
        <Link to="/analytics" className="sidebar-link">▥ Analytics</Link>

        <div className="sidebar-bottom">
          <p className="sidebar-label">ACCOUNT</p>
          <Link to="/profile" className="sidebar-link">◎ My Profile</Link>
          <Link to="/" className="sidebar-link">↪ Back to Home</Link>
        </div>
      </aside>

      <main className="dashboard-main">
        <header className="dashboard-header">
          <div>
            <p className="dashboard-date">MEETLITE WORKSPACE</p>
            <h1>{title}</h1>
            <p className="dashboard-subtitle">{description}</p>
          </div>

          <Link to="/dashboard" className="view-all">
            ← Dashboard
          </Link>
        </header>

        {children}
      </main>
    </div>
  );
}

export default DashboardPage;
