import React, { useState } from "react";
import { useNavigate } from "react-router-dom";
import { Auth } from "aws-amplify";
import "./CreateAccountPage.css";

const PASSWORD_REQUIREMENTS = [
  {
    id: "length",
    label: "At least 8 characters",
    test: (password) => password.length >= 8,
  },
  {
    id: "uppercase",
    label: "At least 1 uppercase letter",
    test: (password) => /[A-Z]/.test(password),
  },
  {
    id: "lowercase",
    label: "At least 1 lowercase letter",
    test: (password) => /[a-z]/.test(password),
  },
  {
    id: "number",
    label: "At least 1 number",
    test: (password) => /\d/.test(password),
  },
  {
    id: "special",
    label: "At least 1 special character",
    test: (password) => /[^A-Za-z0-9]/.test(password),
  },
];

function getPasswordValidationErrors(password) {
  return PASSWORD_REQUIREMENTS.filter((requirement) => !requirement.test(password));
}

function CreateAccountPage() {
  const navigate = useNavigate();
  const [formData, setFormData] = useState({
    firstName: "",
    lastName: "",
    email: "",
    password: "",
    confirmPassword: "",
  });
  const [formError, setFormError] = useState("");

  function handleChange(event) {
    const { name, value } = event.target;
    setFormError("");
    setFormData({
      ...formData,
      [name]: value,
    });
  }

  async function handleSubmit(event) {
    event.preventDefault();
    setFormError("");

    const passwordErrors = getPasswordValidationErrors(formData.password);
    if (passwordErrors.length > 0) {
      setFormError("Password does not meet the required format.");
      return;
    }

    if (formData.password !== formData.confirmPassword) {
      setFormError("Passwords do not match.");
      return;
    }

    try {
      await Auth.signUp({
        username: formData.email,
        password: formData.password,
        attributes: {
          email: formData.email,
          given_name: formData.firstName,
          family_name: formData.lastName,
        },
      });

      alert("Account Created!");
      navigate("/confirm", { state: { email: formData.email } });

    } catch (err) {
      console.error(err);

      let message = "Failed to create account.";

      if (err.code === "UsernameExistsException") {
        message = "An account with this email already exists.";
      } else if (err.code === "InvalidPasswordException") {
        message =
          "Password must include at least 8 characters, uppercase, lowercase, a number, and a special character.";
      } else if (err.message) {
        message = err.message;
      }

      setFormError(message);
    }
  }

  const unmetPasswordRequirements = getPasswordValidationErrors(formData.password);
  const hasPasswordInput = formData.password.length > 0;

  return (
    <div className="create-account-container">
      <h1>Create Account</h1>

      <form onSubmit={handleSubmit} className="create-account-form" aria-label="Create Account">
        <input
          type="text"
          name="firstName"
          placeholder="First Name"
          value={formData.firstName}
          onChange={handleChange}
          required
        />

        <input
          type="text"
          name="lastName"
          placeholder="Last Name"
          value={formData.lastName}
          onChange={handleChange}
          required
        />

        <input
          type="email"
          name="email"
          placeholder="Email Address"
          value={formData.email}
          onChange={handleChange}
          required
        />

        <input
          type="password"
          name="password"
          placeholder="Password"
          value={formData.password}
          onChange={handleChange}
          aria-describedby="password-requirements create-account-error"
          required
        />

        <div className="passwordGuidance" id="password-requirements">
          <p className="passwordGuidance__title">Password must include:</p>
          <ul className="passwordGuidance__list">
            {PASSWORD_REQUIREMENTS.map((requirement) => {
              const isMet = !unmetPasswordRequirements.some(
                (item) => item.id === requirement.id
              );

              return (
                <li
                  key={requirement.id}
                  className={`passwordGuidance__item ${
                    hasPasswordInput
                      ? isMet
                        ? "passwordGuidance__item--met"
                        : "passwordGuidance__item--unmet"
                      : ""
                  }`}
                >
                  {requirement.label}
                </li>
              );
            })}
          </ul>
        </div>

        <input
          type="password"
          name="confirmPassword"
          placeholder="Confirm Password"
          value={formData.confirmPassword}
          onChange={handleChange}
          aria-describedby="create-account-error"
          required
        />

        {formError ? (
          <p className="create-account-error" id="create-account-error" role="alert">
            {formError}
          </p>
        ) : null}

        <button type="submit">Create Account</button>
      </form>

      <p className="login">
          Already have an account?{" "}
          <span onClick={() => navigate("/login")} style={{ cursor: "pointer" }}>
            Log in
          </span>
        </p>
    </div>
  );
}

export default CreateAccountPage;
