import React, { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { Amplify, Auth } from "aws-amplify";
import awsConfig from "../awsConfig";
import "./DriverProfilePage.css";

Amplify.configure(awsConfig);

export default function DriverProfilePage() {
  const [isLoading, setIsLoading] = useState(true);
  const [isSaving, setIsSaving] = useState(false);
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");
  const [email, setEmail] = useState("");
  const [firstName, setFirstName] = useState("");
  const [lastName, setLastName] = useState("");
  const [phone, setPhone] = useState("");

  useEffect(() => {
    let isMounted = true;

    async function loadProfile() {
      setError("");
      try {
        const user = await Auth.currentAuthenticatedUser();
        const attrs = user?.attributes || {};
        if (!isMounted) return;

        setEmail(attrs.email || "");
        setFirstName(attrs.given_name || "");
        setLastName(attrs.family_name || "");
        setPhone(attrs.phone_number || "");
      } catch (err) {
        if (!isMounted) return;
        setError(err?.message || "Could not load profile.");
      } finally {
        if (isMounted) {
          setIsLoading(false);
        }
      }
    }

    loadProfile();
    return () => {
      isMounted = false;
    };
  }, []);

  async function handleSave(event) {
    event.preventDefault();
    setError("");
    setSuccess("");

    setIsSaving(true);
    try {
      const user = await Auth.currentAuthenticatedUser();
      const updates = {};

      if (phone.trim()) {
        updates.phone_number = phone.trim();
      }

      if (Object.keys(updates).length > 0) {
        await Auth.updateUserAttributes(user, updates);
        setSuccess("Profile updated successfully.");
      } else {
        setSuccess("No profile changes to save.");
      }
    } catch (err) {
      setError(err?.message || "Could not save profile.");
    } finally {
      setIsSaving(false);
    }
  }

  return (
    <div className="profilePage">
      <div className="profileCard">
        <h1>Driver Profile</h1>
        <p className="profileMuted">Edit your personal details.</p>

        {isLoading ? (
          <p className="profileMuted">Loading profile...</p>
        ) : (
          <form className="profileForm" onSubmit={handleSave}>
            <label htmlFor="profile-email">Email</label>
            <input id="profile-email" type="email" value={email} disabled />

            <label htmlFor="profile-first-name">First Name</label>
            <input
              id="profile-first-name"
              type="text"
              value={firstName}
              disabled
            />

            <label htmlFor="profile-last-name">Last Name</label>
            <input
              id="profile-last-name"
              type="text"
              value={lastName}
              disabled
            />

            <label htmlFor="profile-phone">Phone Number</label>
            <input
              id="profile-phone"
              type="tel"
              placeholder="+15555555555"
              value={phone}
              onChange={(e) => setPhone(e.target.value)}
            />

            {error ? <p className="profileError">{error}</p> : null}
            {success ? <p className="profileSuccess">{success}</p> : null}

            <button className="profileSubmit" type="submit" disabled={isSaving}>
              {isSaving ? "Saving..." : "Save Profile"}
            </button>
          </form>
        )}

        <div className="profileActions">
          <Link className="profileBack" to="/settings">
            Back to Settings
          </Link>
          <Link className="profileBack" to="/home">
            Back to Home
          </Link>
        </div>
      </div>
    </div>
  );
}
