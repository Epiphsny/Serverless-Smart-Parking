import React, { useState } from "react";
import { Link } from "react-router-dom";
import { Amplify, Auth } from "aws-amplify";
import awsConfig from "../awsConfig";
import "./SettingsPage.css";

Amplify.configure(awsConfig);

export default function SettingsPage() {
  const [currentPassword, setCurrentPassword] = useState("");
  const [newPassword, setNewPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [isSaving, setIsSaving] = useState(false);
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");

  async function handleChangePassword(event) {
    event.preventDefault();
    setError("");
    setSuccess("");

    if (!currentPassword || !newPassword || !confirmPassword) {
      setError("Please fill out all password fields.");
      return;
    }

    if (newPassword.length < 8) {
      setError("New password must be at least 8 characters long.");
      return;
    }

    if (newPassword !== confirmPassword) {
      setError("New password and confirm password do not match.");
      return;
    }

    if (currentPassword === newPassword) {
      setError("New password must be different from your current password.");
      return;
    }

    setIsSaving(true);
    try {
      const user = await Auth.currentAuthenticatedUser();
      await Auth.changePassword(user, currentPassword, newPassword);

      setCurrentPassword("");
      setNewPassword("");
      setConfirmPassword("");
      setSuccess("Password updated successfully.");
    } catch (err) {
      const message =
        err?.message || "Could not update password. Please try again.";
      setError(message);
    } finally {
      setIsSaving(false);
    }
  }

  return (
    <div className="settingsPage">
      <div className="settingsCard">
        <h1>Settings</h1>
        <p className="settingsMuted">Manage your driver profile and account security.</p>

        <div className="settingsSection">
          <h2>Driver Profile</h2>
          <p className="settingsMuted">
            Update your name and contact info.
          </p>
          <Link className="settingsLink" to="/settings/profile">
            Open Driver Profile
          </Link>
        </div>

        <div className="settingsSection">
          <h2>Change Password</h2>
          <p className="settingsMuted">Change your account password below.</p>

          <form className="settingsForm" onSubmit={handleChangePassword}>
            <label htmlFor="current-password">Current Password</label>
            <input
              id="current-password"
              type="password"
              value={currentPassword}
              onChange={(e) => setCurrentPassword(e.target.value)}
              autoComplete="current-password"
              required
            />

            <label htmlFor="new-password">New Password</label>
            <input
              id="new-password"
              type="password"
              value={newPassword}
              onChange={(e) => setNewPassword(e.target.value)}
              autoComplete="new-password"
              required
            />

            <label htmlFor="confirm-password">Confirm New Password</label>
            <input
              id="confirm-password"
              type="password"
              value={confirmPassword}
              onChange={(e) => setConfirmPassword(e.target.value)}
              autoComplete="new-password"
              required
            />

            {error ? <p className="settingsError">{error}</p> : null}
            {success ? <p className="settingsSuccess">{success}</p> : null}

            <button className="settingsSubmit" type="submit" disabled={isSaving}>
              {isSaving ? "Updating..." : "Change Password"}
            </button>
          </form>
        </div>

        <div className="settingsActions">
          <Link className="settingsBack" to="/home">
            Back to Home
          </Link>
        </div>
      </div>
    </div>
  );
}
