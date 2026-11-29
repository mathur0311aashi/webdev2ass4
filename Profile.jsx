
import React, { useState } from "react";
import DashboardPage from "../components/DashboardPage";

function Profile() {
  const [profile, setProfile] = useState({
    fullName: "MeetLite User",
    username: "meetliteuser",
    email: "user@example.com",
    bio: "",
    gender: "Prefer not to say",
  });

  const handleChange = (e) => {
    setProfile({
      ...profile,
      [e.target.name]: e.target.value,
    });
  };

  const handleSubmit = (e) => {
    e.preventDefault();
    alert("Profile form is ready. Saving to the database will be added later.");
  };

  return (
    <DashboardPage
      title="My Profile"
      description="Manage your personal information and preferences."
    >
      <div className="auth-card profile-card">
        <div className="auth-heading">
          <span className="auth-tag">YOUR ACCOUNT</span>
          <h1>Personal details</h1>
          <p>Update the information displayed on your profile.</p>
        </div>

        <form onSubmit={handleSubmit}>
          <label>Full name</label>
          <input
            name="fullName"
            value={profile.fullName}
            onChange={handleChange}
            required
          />

          <label>Username</label>
          <input
            name="username"
            value={profile.username}
            onChange={handleChange}
            required
          />

          <label>Email address</label>
          <input
            type="email"
            name="email"
            value={profile.email}
            onChange={handleChange}
            required
          />

          <label>Gender (optional)</label>
          <select
            name="gender"
            value={profile.gender}
            onChange={handleChange}
          >
            <option>Prefer not to say</option>
            <option>Woman</option>
            <option>Man</option>
            <option>Non-binary</option>
            <option>Self-describe</option>
          </select>

          <label>Bio</label>
          <textarea
            name="bio"
            value={profile.bio}
            onChange={handleChange}
            placeholder="Tell us a little about yourself"
            rows="3"
          />

          <button type="submit" className="auth-submit">
            Save Profile
          </button>
        </form>
      </div>
    </DashboardPage>
  );
}

export default Profile;
