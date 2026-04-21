import React, { useState } from "react";
import { useNavigate, useLocation } from "react-router-dom";
import { Auth } from "aws-amplify";
import "./ConfirmAccountPage.css";

function ConfirmAccountPage() {
  const [code, setCode] = useState("");
  const [error, setError] = useState("");

  const navigate = useNavigate();
  const location = useLocation();

  const email = location.state?.email;

  async function handleConfirm(e) {
    e.preventDefault();
    setError("");

    try {
      await Auth.confirmSignUp(email, code);

      alert("Account confirmed!");

      navigate("/login");

    } catch (err) {
      setError(err.message);
    }
  }

  return (
    <div className="confirm-container">
      <h2>Confirm Your Account</h2>

      <p>Enter the verification code sent to:</p>
      <strong>{email}</strong>

      <form onSubmit={handleConfirm}>
        <input
          type="text"
          placeholder="Verification Code"
          value={code}
          onChange={(e) => setCode(e.target.value)}
          required
        />

        <button type="submit">Confirm Account</button>
      </form>

      {error && <p style={{ color: "red" }}>{error}</p>}
    </div>
  );
}

export default ConfirmAccountPage;