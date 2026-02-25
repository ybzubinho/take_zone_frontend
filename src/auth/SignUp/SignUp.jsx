import React, { useState } from "react";
import { useNavigate, Link } from "react-router-dom";
import { useApi } from "../../lib/hooks/useApi";
import { apis } from "../../lib/api/apis";
import { validateEmail, validateEmailRealtime, sanitizeEmail } from "../../lib/utils/emailValidator";
import "./SignUp.css";

const SignUp = () => {
  const navigate = useNavigate();
  const { Post } = useApi();
  const [formData, setFormData] = useState({
    firstName: "",
    lastName: "",
    username: "",
    email: "",
    password: "",
    confirmPassword: "",
    dateOfBirth: "",
    gender: "",
    city: "",
    state: "",
    zipCode: "",
    favoriteTeams: "",
  });
  const [showPassword, setShowPassword] = useState(false);
  const [showConfirmPassword, setShowConfirmPassword] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [emailError, setEmailError] = useState("");
  const [emailTouched, setEmailTouched] = useState(false);

  // Password strength validation
  const getPasswordStrength = (password) => {
    const hasLetter = /[a-zA-Z]/.test(password);
    const hasNumber = /\d/.test(password);
    const hasMinLength = password.length >= 6;
    
    return {
      hasLetter,
      hasNumber,
      hasMinLength,
      isValid: hasLetter && hasNumber && hasMinLength
    };
  };

  const passwordStrength = getPasswordStrength(formData.password);

  const genderOptions = [
    { value: "male", label: "Male" },
    { value: "female", label: "Female" },
    { value: "other", label: "Other" },
  ];

  const handleInputChange = (e) => {
    const { name, value } = e.target;
    
    // Handle zip code input - only allow numbers
    if (name === 'zipCode') {
      // Remove any non-numeric characters
      const numericValue = value.replace(/[^0-9]/g, '');
      setFormData((prev) => ({
        ...prev,
        [name]: numericValue,
      }));
      return;
    }
    
    // Handle name inputs - only allow letters, spaces, hyphens, and apostrophes
    if (name === 'firstName' || name === 'lastName') {
      // Allow letters, spaces, hyphens, and apostrophes for names like "Mary-Jane O'Connor"
      const nameValue = value.replace(/[^a-zA-Z\s\-']/g, '');
      setFormData((prev) => ({
        ...prev,
        [name]: nameValue,
      }));
      return;
    }
    
    // Handle username input - only allow letters, numbers, underscores, and hyphens
    if (name === 'username') {
      // Allow letters, numbers, underscores, and hyphens for usernames
      const usernameValue = value.replace(/[^a-zA-Z0-9_\-]/g, '');
      setFormData((prev) => ({
        ...prev,
        [name]: usernameValue,
      }));
      return;
    }
    
    setFormData((prev) => ({
      ...prev,
      [name]: value,
    }));
    
    // Real-time email validation
    if (name === 'email') {
      setEmailTouched(true);
      const emailValidation = validateEmailRealtime(value);
      setEmailError(emailValidation.showError ? emailValidation.message : '');
    }
  };

  const handleEmailBlur = () => {
    setEmailTouched(true);
    const emailValidation = validateEmail(formData.email);
    setEmailError(emailValidation.isValid ? '' : emailValidation.error);
  };

  const handleZipCodeKeyDown = (e) => {
    // Allow: backspace, delete, tab, escape, enter, home, end, left, right, up, down
    if ([8, 9, 27, 13, 46, 35, 36, 37, 38, 39, 40].indexOf(e.keyCode) !== -1 ||
        // Allow Ctrl+A, Ctrl+C, Ctrl+V, Ctrl+X
        (e.keyCode === 65 && e.ctrlKey === true) ||
        (e.keyCode === 67 && e.ctrlKey === true) ||
        (e.keyCode === 86 && e.ctrlKey === true) ||
        (e.keyCode === 88 && e.ctrlKey === true)) {
      return;
    }
    // Ensure that it is a number and stop the keypress
    if ((e.shiftKey || (e.keyCode < 48 || e.keyCode > 57)) && (e.keyCode < 96 || e.keyCode > 105)) {
      e.preventDefault();
    }
  };

  const handleNameKeyDown = (e) => {
    // Allow: backspace, delete, tab, escape, enter, home, end, left, right, up, down
    if ([8, 9, 27, 13, 46, 35, 36, 37, 38, 39, 40].indexOf(e.keyCode) !== -1 ||
        // Allow Ctrl+A, Ctrl+C, Ctrl+V, Ctrl+X
        (e.keyCode === 65 && e.ctrlKey === true) ||
        (e.keyCode === 67 && e.ctrlKey === true) ||
        (e.keyCode === 86 && e.ctrlKey === true) ||
        (e.keyCode === 88 && e.ctrlKey === true)) {
      return;
    }
    
    // Allow space (32), hyphen (189), and apostrophe (222)
    if (e.keyCode === 32 || e.keyCode === 189 || e.keyCode === 222) {
      return;
    }
    
    // Allow letters (A-Z: 65-90, a-z: 97-122)
    if ((e.keyCode >= 65 && e.keyCode <= 90) || (e.keyCode >= 97 && e.keyCode <= 122)) {
      return;
    }
    
    // Block everything else (numbers, special characters, etc.)
    e.preventDefault();
  };

  const handleUsernameKeyDown = (e) => {
    // Allow: backspace, delete, tab, escape, enter, home, end, left, right, up, down
    if ([8, 9, 27, 13, 46, 35, 36, 37, 38, 39, 40].indexOf(e.keyCode) !== -1 ||
        // Allow Ctrl+A, Ctrl+C, Ctrl+V, Ctrl+X
        (e.keyCode === 65 && e.ctrlKey === true) ||
        (e.keyCode === 67 && e.ctrlKey === true) ||
        (e.keyCode === 86 && e.ctrlKey === true) ||
        (e.keyCode === 88 && e.ctrlKey === true)) {
      return;
    }
    
    // Allow underscore (95) and hyphen (189)
    if (e.keyCode === 95 || e.keyCode === 189) {
      return;
    }
    
    // Allow letters (A-Z: 65-90, a-z: 97-122) and numbers (0-9: 48-57, numpad: 96-105)
    if ((e.keyCode >= 65 && e.keyCode <= 90) || 
        (e.keyCode >= 97 && e.keyCode <= 122) ||
        (e.keyCode >= 48 && e.keyCode <= 57) ||
        (e.keyCode >= 96 && e.keyCode <= 105)) {
      return;
    }
    
    // Block everything else (spaces, special characters, etc.)
    e.preventDefault();
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setLoading(true);
    setError("");
    setEmailError("");

    try {
      // Validate required fields
      if (
        !formData.firstName ||
        !formData.lastName ||
        !formData.email ||
        !formData.password ||
        !formData.confirmPassword ||
        !formData.dateOfBirth ||
        !formData.gender
      ) {
        throw new Error("Please fill in all required fields.");
      }

      // Validate email format
      const emailValidation = validateEmail(formData.email);
      if (!emailValidation.isValid) {
        setEmailError(emailValidation.error);
        throw new Error(emailValidation.error);
      }

      // Username validation (only if username is provided)
      if (formData.username && formData.username.length > 0) {
        if (formData.username.length < 3) {
          throw new Error("Username must be at least 3 characters long.");
        }
        
        if (formData.username.length > 20) {
          throw new Error("Username must be no more than 20 characters long.");
        }
      }

      // Basic password strength check
      if (formData.password.length < 6) {
        throw new Error("Password must be at least 6 characters.");
      }

      // Check for at least one letter and one number
      const hasLetter = /[a-zA-Z]/.test(formData.password);
      const hasNumber = /\d/.test(formData.password);
      
      if (!hasLetter || !hasNumber) {
        throw new Error("Password must contain at least one letter and one number.");
      }

      // Password confirmation validation
      if (formData.password !== formData.confirmPassword) {
        throw new Error("Passwords do not match.");
      }

      // Prepare data in the correct API format with sanitized email
      const registrationData = {
        firstName: formData.firstName,
        lastName: formData.lastName,
        username: formData.username,
        email: sanitizeEmail(formData.email),
        password: formData.password,
        confirmPassword: formData.confirmPassword,
        dob: formData.dateOfBirth,
        gender: formData.gender,
        city: formData.city || "",
        state: formData.state || "",
        zip: formData.zipCode || "",
        favorite_team: formData.favoriteTeams || "",
      };

      // Call the registration API
      console.log("Sending registration data:", registrationData);
      const response = await Post(apis.registration, registrationData);

      console.log("Registration successful:", response);

      if (window.showToast) {
        window.showToast("Account created successfully!", "success", 3000);
      }

      // Redirect to home after successful signup
      navigate("/");
    } catch (err) {
      console.error("Registration error:", err);
      
      // Handle backend validation errors
      if (Array.isArray(err)) {
        // Backend returns array of validation errors
        const errorMessages = err.map(error => error.message).join(', ');
        setError(errorMessages);
      } else if (err.message) {
        setError(err.message);
      } else if (err.error) {
        setError(err.error);
      } else {
        setError("Sign up failed. Please try again.");
      }
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="signup-page">
      <div className="signup-container">
        <div className="signup-card">
          <div className="signup-header">
            <h1>Join TakeZone</h1>
            <p>Create your account to get started</p>
          </div>

          <form onSubmit={handleSubmit} className="signup-form">
            <div className="form-row">
              <div className="form-group">
                <label htmlFor="firstName">First Name *</label>
                <input
                  type="text"
                  id="firstName"
                  name="firstName"
                  value={formData.firstName}
                  onChange={handleInputChange}
                  onKeyDown={handleNameKeyDown}
                  required
                  placeholder="Enter your first name"
                  className="form-input"
                  pattern="[a-zA-Z\s\-']*"
                  title="First name can only contain letters, spaces, hyphens, and apostrophes"
                />
              </div>
              <div className="form-group">
                <label htmlFor="lastName">Last Name *</label>
                <input
                  type="text"
                  id="lastName"
                  name="lastName"
                  value={formData.lastName}
                  onChange={handleInputChange}
                  onKeyDown={handleNameKeyDown}
                  required
                  placeholder="Enter your last name"
                  className="form-input"
                  pattern="[a-zA-Z\s\-']*"
                  title="Last name can only contain letters, spaces, hyphens, and apostrophes"
                />
              </div>
            </div>

            <div className="form-group">
              <label htmlFor="username">Username</label>
              <input
                type="text"
                id="username"
                name="username"
                value={formData.username}
                onChange={handleInputChange}
                onKeyDown={handleUsernameKeyDown}
                placeholder="Choose a username (optional)"
                className="form-input"
                pattern="[a-zA-Z0-9_\-]*"
                title="Username can only contain letters, numbers, underscores, and hyphens"
                minLength="3"
                maxLength="20"
              />
            </div>

            <div className="form-group">
              <label htmlFor="email">Email *</label>
              <input
                type="email"
                id="email"
                name="email"
                value={formData.email}
                onChange={handleInputChange}
                onBlur={handleEmailBlur}
                required
                placeholder="Enter your email"
                className={`form-input ${emailTouched && emailError ? 'error' : ''}`}
                autoComplete="email"
              />
              {emailTouched && emailError && (
                <div className="field-error">
                  {emailError}
                </div>
              )}
            </div>

            <div className="form-row">
              <div className="form-group">
                <label htmlFor="dateOfBirth">Date of Birth *</label>
                <input
                  type="date"
                  id="dateOfBirth"
                  name="dateOfBirth"
                  value={formData.dateOfBirth}
                  onChange={handleInputChange}
                  required
                  className="form-input"
                />
              </div>
              <div className="form-group">
                <label htmlFor="gender">Gender *</label>
                <select
                  id="gender"
                  name="gender"
                  value={formData.gender}
                  onChange={handleInputChange}
                  required
                  className="form-select"
                >
                  <option value="">Select gender</option>
                  {genderOptions.map((option) => (
                    <option key={option.value} value={option.value}>
                      {option.label}
                    </option>
                  ))}
                </select>
              </div>
            </div>

            <div className="form-row">
            <div className="form-group">
                <label htmlFor="zipCode">Zip Code</label>
                <input
                  type="text"
                  id="zipCode"
                  name="zipCode"
                  value={formData.zipCode}
                  onChange={handleInputChange}
                  onKeyDown={handleZipCodeKeyDown}
                  placeholder="Enter your zip code"
                  className="form-input"
                  inputMode="numeric"
                  pattern="[0-9]*"
                  maxLength="10"
                />
              </div>
              <div className="form-group">
                <label htmlFor="city">City</label>
                <input
                  type="text"
                  id="city"
                  name="city"
                  value={formData.city}
                  onChange={handleInputChange}
                  placeholder="Enter your city"
                  className="form-input"
                />
              </div>
          
            </div>

            <div className="form-row">
            <div className="form-group">
                <label htmlFor="state">State</label>
                <input
                  type="text"
                  id="state"
                  name="state"
                  value={formData.state}
                  onChange={handleInputChange}
                  placeholder="Enter your state"
                  className="form-input"
                />
              </div>
              <div className="form-group">
                <label htmlFor="favoriteTeams">Favorite Teams (Optional)</label>
                <input
                  type="text"
                  id="favoriteTeams"
                  name="favoriteTeams"
                  value={formData.favoriteTeams}
                  onChange={handleInputChange}
                  placeholder="Enter your favorite teams"
                  className="form-input"
                />
              </div>
            </div>
             <div className="form-group">
               <label htmlFor="password">Password *</label>
               <div className="password-input-wrapper">
                 <input
                   type={showPassword ? "text" : "password"}
                   id="password"
                   name="password"
                   value={formData.password}
                   onChange={handleInputChange}
                   required
                   placeholder="Create a password"
                   className="form-input"
                   autoComplete="new-password"
                   minLength={6}
                 />
                 <button
                   type="button"
                   className="password-toggle"
                   onClick={() => setShowPassword((prev) => !prev)}
                   aria-label={showPassword ? "Hide password" : "Show password"}
                 >
                   {showPassword ? "Hide" : "Show"}
                 </button>
               </div>
               
               {/* Password strength indicator */}
               {formData.password && (
                 <div className="password-strength">
                   <div className={`strength-item ${passwordStrength.hasMinLength ? 'valid' : 'invalid'}`}>
                     ✓ At least 6 characters
                   </div>
                   <div className={`strength-item ${passwordStrength.hasLetter ? 'valid' : 'invalid'}`}>
                     ✓ Contains a letter
                   </div>
                   <div className={`strength-item ${passwordStrength.hasNumber ? 'valid' : 'invalid'}`}>
                     ✓ Contains a number
                   </div>
                 </div>
               )}
             </div>

             <div className="form-group">
               <label htmlFor="confirmPassword">Confirm Password *</label>
               <div className="password-input-wrapper">
                 <input
                   type={showConfirmPassword ? "text" : "password"}
                   id="confirmPassword"
                   name="confirmPassword"
                   value={formData.confirmPassword}
                   onChange={handleInputChange}
                   required
                   placeholder="Confirm your password"
                   className="form-input"
                   autoComplete="new-password"
                   minLength={6}
                 />
                 <button
                   type="button"
                   className="password-toggle"
                   onClick={() => setShowConfirmPassword((prev) => !prev)}
                   aria-label={showConfirmPassword ? "Hide confirm password" : "Show confirm password"}
                 >
                   {showConfirmPassword ? "Hide" : "Show"}
                 </button>
               </div>
               
               {/* Password match indicator */}
               {formData.confirmPassword && (
                 <div className="password-strength">
                   <div className={`strength-item ${formData.password === formData.confirmPassword ? 'valid' : 'invalid'}`}>
                     {formData.password === formData.confirmPassword ? '✓ Passwords match' : '✗ Passwords do not match'}
                   </div>
                 </div>
               )}
             </div>

            {error && <div className="error-message">{error}</div>}

            <button type="submit" className="signup-button" disabled={loading}>
              {loading ? "Creating Account..." : "Sign Up"}
            </button>
          </form>

          <div className="signup-footer">
            <p>
              Already have an account?{" "}
              <Link to="/signin" className="signin-link">
                Sign In
              </Link>
            </p>
          </div>
        </div>
      </div>
    </div>
  );
};

export default SignUp;
