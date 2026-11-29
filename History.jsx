
import React from "react";
import DashboardPage from "../components/DashboardPage";

function History() {
  const history = [
    { title: "Project Discussion", date: "Yesterday · 4:00 PM", duration: "45 min" },
    { title: "Team Catch-up", date: "25 Nov · 11:00 AM", duration: "30 min" },
    { title: "Weekly Review", date: "23 Nov · 2:30 PM", duration: "60 min" },
  ];

  return (
    <DashboardPage
      title="Meeting History"
      description="Review your previous meeting sessions."
    >
      <section className="dashboard-meetings">
        <div className="dashboard-section-heading">
          <div>
            <h2>Previous meetings</h2>
            <p>Your recent meeting activity.</p>
          </div>
        </div>

        <div className="meetings-table">
          {history.map((item, index) => (
            <div className="meeting-row" key={index}>
              <strong>{item.title}</strong>
              <span>{item.date}</span>
              <span>{item.duration}</span>
              <span className="meeting-status completed">Completed</span>
            </div>
          ))}
        </div>
      </section>
    </DashboardPage>
  );
}

export default History;
