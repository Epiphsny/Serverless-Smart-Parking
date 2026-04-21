import React, { useState } from "react";
import { useNavigate } from "react-router-dom";
import { Amplify, Auth } from "aws-amplify";
import awsConfig from "../awsConfig";
import "./LoginPage.css";

Amplify.configure(awsConfig);

function LoginPage() {
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const navigate = useNavigate();

  async function handleSubmit(event) {
    event.preventDefault();

    try {
      await Auth.signIn(email, password);

      const session = await Auth.currentSession();
      const token = session.getIdToken().getJwtToken();

      localStorage.setItem("jwt", token);

      navigate("/home");
    } catch (err) {
      let message = "Login failed.";

      if (err.code === "UserNotFoundException")
        message = "User does not exist.";
      else if (err.code === "NotAuthorizedException")
        message = "Incorrect email or password.";
      else if (err.code === "UserNotConfirmedException")
        message = "Account not confirmed. Check your email.";
      else if (err.message)
        message = err.message;

      alert(message);
    }
  }

  return (
    <div className="login-container">
      <div className="login-card">
        <div className="login-brand">
          <h1>Park Pro</h1>
          <p className="login-brand__subtitle">
            Sign in to manage reservations, find parking faster, and stay on top of your day.
          </p>
        </div>

        <div className="login-card__header">
          <h2>Log In</h2>
          <p>Welcome back. Enter your account details to continue.</p>
        </div>

        <form className="login-form" onSubmit={handleSubmit}>
          <input
            className="login-input"
            type="email"
            placeholder="Email"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            required
          />

          <input
            className="login-input"
            type="password"
            placeholder="Password"
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            required
          />

          <button className="login-button" type="submit">Log In</button>
        </form>

        <p className="forgot-password">
          <span onClick={() => navigate("/forgot-password", { state: { email } })}>
            Forgot password?
          </span>
        </p>

        <p className="create-account">
          Don’t have an account?{" "}
          <span onClick={() => navigate("/create-account")} style={{ cursor: "pointer" }}>
            Create one
          </span>
        </p>

      </div>
    </div>
  );
}

export default LoginPage;
