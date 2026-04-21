import React, { useState } from "react";
import { useLocation, useNavigate } from "react-router-dom";
import { Auth } from "aws-amplify";
import "./ForgotPasswordPage.css";

function ForgotPasswordPage() {
  const navigate = useNavigate();
  const location = useLocation();
  const initialEmail = location.state?.email ?? "";

  const [email, setEmail] = useState(initialEmail);
  const [code, setCode] = useState("");
  const [newPassword, setNewPassword] = useState("");
  const [isCodeSent, setIsCodeSent] = useState(false);
  const [error, setError] = useState("");

  async function handleRequestCode(event) {
    event.preventDefault();
    setError("");

    try {
      await Auth.forgotPassword(email);
      setIsCodeSent(true);
      alert("Password reset code sent. Check your email.");
    } catch (err) {
      let message = "Unable to start password reset.";

      if (err.code === "UserNotFoundException") {
        message = "User does not exist.";
      } else if (err.message) {
        message = err.message;
      }

      setError(message);
    }
  }

  async function handleResetPassword(event) {
    event.preventDefault();
    setError("");

    try {
      await Auth.forgotPasswordSubmit(email, code, newPassword);
      alert("Password reset successfully!");
      navigate("/login");
    } catch (err) {
      let message = "Unable to reset password.";

      if (err.code === "CodeMismatchException") {
        message = "Invalid verification code.";
      } else if (err.code === "ExpiredCodeException") {
        message = "Verification code has expired.";
      } else if (err.code === "InvalidPasswordException") {
        message = "Password does not meet requirements.";
      } else if (err.message) {
        message = err.message;
      }

      setError(message);
    }
  }

  return (
    <div className="forgot-password-container">
      <div className="forgot-password-card">
        <div className="forgot-password-brand">
          <p className="forgot-password-brand__eyebrow">Park Pro Account Recovery</p>
          <h1>Reset Your Password</h1>
          <p className="forgot-password-brand__subtitle">
            Recover access to your Park Pro account and get back to managing your parking in minutes.
          </p>
        </div>

        {!isCodeSent ? (
          <>
            <div className="forgot-password-section">
              <h2>Send Reset Code</h2>
              <p>Enter your account email and we&apos;ll send you a reset code.</p>
            </div>

            <form className="forgot-password-form" onSubmit={handleRequestCode}>
              <input
                className="forgot-password-input"
                type="email"
                placeholder="Email"
                value={email}
                onChange={(event) => setEmail(event.target.value)}
                required
              />

              <button className="forgot-password-button" type="submit">Send Reset Code</button>
            </form>
          </>
        ) : (
          <>
            <div className="forgot-password-section">
              <h2>Choose a New Password</h2>
              <p>Enter the verification code from your email and choose a new password.</p>
            </div>

            <form className="forgot-password-form" onSubmit={handleResetPassword}>
              <input
                className="forgot-password-input"
                type="email"
                placeholder="Email"
                value={email}
                onChange={(event) => setEmail(event.target.value)}
                required
              />

              <input
                className="forgot-password-input"
                type="text"
                placeholder="Verification Code"
                value={code}
                onChange={(event) => setCode(event.target.value)}
                required
              />

              <input
                className="forgot-password-input"
                type="password"
                placeholder="New Password"
                value={newPassword}
                onChange={(event) => setNewPassword(event.target.value)}
                required
              />

              <button className="forgot-password-button" type="submit">Reset Password</button>
            </form>
          </>
        )}

        {error && <p className="forgot-password-error">{error}</p>}

        <p className="forgot-password-back">
          <span onClick={() => navigate("/login")}>Back to login</span>
        </p>
      </div>
    </div>
  );
}

export default ForgotPasswordPage;
