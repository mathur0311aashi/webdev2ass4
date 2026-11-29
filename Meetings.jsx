
import React from "react";
import DashboardPage from "../components/DashboardPage";

function Meetings() {
  return (
    <DashboardPage
      title="My Meetings"
      description="Manage your upcoming and scheduled meetings."
    >
      <div className="dashboard-welcome">
        <div>
          <span className="welcome-tag">YOUR MEETING SPACE</span>
          <h2>Stay connected with your team.</h2>
          <p>Your created and joined meetings will appear here.</p>
        </div>
      </div>

      <section className="dashboard-stats">
        <div className="dashboard-section-heading">
          <h2>Meeting overview</h2>
        </div>

        <div className="stats-grid">
          <div className="stat-card">
            <span>Upcoming</span>
            <strong>03</strong>
            <small>Scheduled meetings</small>
          </div>
          <div className="stat-card">
            <span>Hosted</span>
            <strong>12</strong>
            <small>Meetings created by you</small>
          </div>
          <div className="stat-card">
            <span>Joined</span>
            <strong>09</strong>
            <small>Meetings you attended</small>
          </div>
          <div className="stat-card">
            <span>Completed</span>
            <strong>21</strong>
            <small>Finished meetings</small>
          </div>
        </div>
      </section>
    </DashboardPage>
  );
}

export default Meetings;
