
import React from "react";
import DashboardPage from "../components/DashboardPage";

function Analytics() {
  return (
    <DashboardPage
      title="Analytics"
      description="Understand your meeting participation and activity."
    >
      <div className="dashboard-section-heading">
        <div>
          <h2>Your meeting insights</h2>
          <p>A snapshot of your meeting performance.</p>
        </div>
      </div>

      <div className="stats-grid">
        <div className="stat-card">
          <span>Total meetings</span>
          <strong>24</strong>
          <small>Meetings attended or hosted</small>
        </div>

        <div className="stat-card">
          <span>Total meeting hours</span>
          <strong>18.5</strong>
          <small>Time spent in meetings</small>
        </div>

        <div className="stat-card">
          <span>Average duration</span>
          <strong>42m</strong>
          <small>Per meeting</small>
        </div>

        <div className="stat-card">
          <span>Attendance rate</span>
          <strong>92%</strong>
          <small>Overall participation</small>
        </div>
      </div>

      <section className="dashboard-meetings">
        <div className="dashboard-section-heading">
          <div>
            <h2>Activity summary</h2>
            <p>Your weekly meeting activity will be shown here.</p>
          </div>
        </div>

        <div className="stat-card">
          <p>
            Analytics charts and attendance reports will be connected
            to real meeting data in a later backend stage.
          </p>
        </div>
      </section>
    </DashboardPage>
  );
}

export default Analytics;
