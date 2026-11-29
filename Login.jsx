
import React, { useState } from "react";
import { Link, useNavigate } from "react-router-dom";

function Login() {
  const navigate = useNavigate();
  const [formData, setFormData] = useState({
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
      "http://localhost:5000/api/auth/login",
      {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          email: formData.email,
          password: formData.password,
        }),
      }
    );

    const data = await response.json();

    if (!response.ok) {
      alert(data.message || "Login failed!");
      return;
      console.log("Login response:", response.status, data);
    }

    // Save authentication token
    sessionStorage.setItem("meetliteToken", data.token);

    // Save logged-in user details
    sessionStorage.setItem(
      "meetliteUser",
      JSON.stringify(data.user)
    );

    alert("Login successful! Welcome to MeetLite.");

    navigate("/dashboard");

  } catch (error) {
    console.error("Login Error:", error);
    alert("Unable to connect to server. Please try again.");
  }
};


  return (
    <div className="auth-page">
      <Link to="/" className="auth-logo">
        <span className="logo-icon">M</span> MeetLite
      </Link>

      <div className="auth-card">
        <div className="auth-heading">
          <span className="auth-tag">WELCOME BACK</span>
          <h1>Let's get you in.</h1>
          <p>Sign in to continue to your meetings.</p>
        </div>

        <form onSubmit={handleSubmit}>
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
            placeholder="Enter your password"
            value={formData.password}
            onChange={handleChange}
            required
          />

          <label>Continue as</label>
          <select name="role" value={formData.role} onChange={handleChange}>
            <option value="participant">Participant</option>
            <option value="host">Host</option>
          </select>

          <button type="submit" className="auth-submit">
            Log in to MeetLite →
          </button>
        </form>

        <p className="auth-switch">
          Don't have an account? <Link to="/register">Create one</Link>
        </p>

        <Link to="/" className="back-home">← Back to home</Link>
      </div>
    </div>
  );
}

export default Login;
