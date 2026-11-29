
import React, { useState } from "react";
import { Link, useNavigate } from "react-router-dom";

function Register() {
    const navigate = useNavigate();
  const [formData, setFormData] = useState({
    fullName: "",
    username: "",
    email: "",
    password: "",
    role: "participant",
  });

  const handleChange = (e) => {
    setFormData({ ...formData, [e.target.name]: e.target.value });
  };

  
const handleSubmit = async (e) => {
  e.preventDefault();

  try {
    const response = await fetch(
      "http://localhost:5000/api/auth/register",
      {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify(formData),
      }
    );

    const data = await response.json();

    if (!response.ok) {
      alert(data.message || "Registration failed!");
      return;
    }

    alert("Account created successfully! Please log in.");

    navigate("/login");

  } catch (error) {
    console.error("Registration Error:", error);
    alert("Unable to connect to server. Please try again.");
  }
};


  return (
    <div className="auth-page">
      <Link to="/" className="auth-logo">
        <span className="logo-icon">M</span> MeetLite
      </Link>

      <div className="auth-card register-card">
        <div className="auth-heading">
          <span className="auth-tag">JOIN THE COMMUNITY</span>
          <h1>Create your account.</h1>
          <p>Start connecting and collaborating with your team.</p>
        </div>

        <form onSubmit={handleSubmit}>
          <label>Full name</label>
          <input
            type="text"
            name="fullName"
            placeholder="Your full name"
            value={formData.fullName}
            onChange={handleChange}
            required
          />

          <label>Username</label>
          <input
            type="text"
            name="username"
            placeholder="Choose a username"
            value={formData.username}
            onChange={handleChange}
            required
          />

          <label>Email address</label>
          <input
            type="email"
            name="email"
            placeholder="you@example.com"
            value={formData.email}
            onChange={handleChange}
            required
          />

          <label>Password</label>
          <input
            type="password"
            name="password"
            placeholder="Create a password"
            value={formData.password}
            onChange={handleChange}
            minLength="8"
            required
          />

          <label>Account type</label>
          <select name="role" value={formData.role} onChange={handleChange}>
            <option value="participant">Participant</option>
            <option value="host">Host</option>
          </select>

          <button type="submit" className="auth-submit">
            Create Account →
          </button>
        </form>

        <p className="auth-switch">
          Already have an account? <Link to="/login">Log in</Link>
        </p>

        <Link to="/" className="back-home">← Back to home</Link>
      </div>
    </div>
  );
}

export default Register;
