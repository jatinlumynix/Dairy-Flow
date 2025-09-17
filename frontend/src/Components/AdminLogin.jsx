import React, { useState } from "react";
import styles from "./AdminLogin.module.css";
import { Form, Button, Alert, Modal } from "react-bootstrap";
import axios from "axios";
import { useNavigate } from "react-router-dom";

const AdminLogin = () => {
  const [phone, setPhone] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState("");
  const [showForgotPassword, setShowForgotPassword] = useState(false);
  const [forgotPhone, setForgotPhone] = useState("");
  const [otp, setOtp] = useState("");
  const [newPassword, setNewPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [step, setStep] = useState(1);
  const [otpSent, setOtpSent] = useState(false);
  const navigate = useNavigate();
  const [resetToken, setResetToken] = useState("");
  const [loginType, setLoginType] = useState("admin"); // 'admin' or 'deliveryBoy'
  const [availableShifts, setAvailableShifts] = useState([]);
  const [needsShiftSelection, setNeedsShiftSelection] = useState(false);
  const [selectedShift, setSelectedShift] = useState("");

  const handleLogin = async (e) => {
    if (e && e.preventDefault) e.preventDefault();
    setError("");
  
    try {
      let response;
      if (loginType === "admin") {
        response = await axios.post(`${import.meta.env.VITE_API_BASE_URL}/api/admin/login`, {
          phone,
          password,
        });
      } else {
        // For delivery boy, include the selected shift if available
        response = await axios.post(
         `${import.meta.env.VITE_API_BASE_URL}/api/deliveryboy/login`
,
          {
            phone,
            password,
            shift: selectedShift,
          }
        );
      }
  
      if (response.data.success) {
        if (loginType === "admin") {
          localStorage.setItem("adminToken", response.data.token);
          navigate("/admin/dashboard");
        } else {
          localStorage.setItem("deliveryBoyToken", response.data.token);
          navigate("/deliveryboy/dashboard");
        }
      } else if (response.data.needsShiftSelection) {
        // Show shift selection UI
        setNeedsShiftSelection(true);
        setAvailableShifts(response.data.availableShifts);
      } else {
        setError(response.data.message || "Login failed");
      }
    } catch (error) {
      setError(
        error.response?.data?.message || "Something went wrong. Please try again."
      );
    }
  };
  
  const handleShiftSelection = async (shift) => {
    setSelectedShift(shift);
    setNeedsShiftSelection(false);
    
    // Immediately attempt login with the selected shift
    try {
      const response = await axios.post(
      `${import.meta.env.VITE_API_BASE_URL}/api/deliveryboy/login`
,
        {
          phone,
          password,
          shift,
        }
      );
  
      if (response.data.success) {
        localStorage.setItem("deliveryBoyToken", response.data.token);
        navigate("/deliveryboy/dashboard");
      } else {
        setError(response.data.message || "Login failed after shift selection");
      }
    } catch (error) {
      setError(
        error.response?.data?.message || "Failed to login after shift selection"
      );
    }
  };

  const handleForgotPassword = () => {
    setShowForgotPassword(true);
    setStep(1);
    setOtpSent(false);
  };

  const handleSendOtp = async () => {
    if (!forgotPhone) {
      setError("Please enter your phone number");
      return;
    }

    try {
      const endpoint =
      loginType === "admin"
      ? `${import.meta.env.VITE_API_BASE_URL}/api/admin/forgot-password`
      : `${import.meta.env.VITE_API_BASE_URL}/api/deliveryboy/forgot-password`;
    

      const response = await axios.post(endpoint, {
        phone: forgotPhone,
      });

      if (response.data.success) {
        setOtpSent(true);
        setStep(2);
        setError("");
      } else {
        setError(response.data.message || "Failed to send OTP");
      }
    } catch (error) {
      setError(
        error.response?.data?.message || "Failed to send OTP. Please try again."
      );
    }
  };

  const handleVerifyOtp = async () => {
    if (!otp) {
      setError("Please enter the OTP");
      return;
    }

    try {
      const endpoint =
      loginType === "admin"
      ? `${import.meta.env.VITE_API_BASE_URL}/api/admin/verify-otp`
      : `${import.meta.env.VITE_API_BASE_URL}/api/deliveryboy/verify-otp`;
    

      const response = await axios.post(endpoint, {
        phone: forgotPhone,
        otp,
      });

      if (response.data.success) {
        setStep(3);
        setResetToken(response.data.token);
        setError("");
      } else {
        setError(response.data.message || "Invalid OTP");
      }
    } catch (error) {
      setError(
        error.response?.data?.message ||
          "Failed to verify OTP. Please try again."
      );
    }
  };

  const handleResetPassword = async () => {
    if (!newPassword || !confirmPassword) {
      setError("Please enter and confirm your new password");
      return;
    }

    if (newPassword !== confirmPassword) {
      setError("Passwords do not match");
      return;
    }

    try {
      const endpoint =
      loginType === "admin"
      ? `${import.meta.env.VITE_API_BASE_URL}/api/admin/reset-password`
      : `${import.meta.env.VITE_API_BASE_URL}/api/deliveryboy/reset-password`;
    
      const response = await axios.post(endpoint, {
        phone: forgotPhone,
        newPassword,
        token: resetToken,
      });

      if (response.data.success) {
        setShowForgotPassword(false);
        setError("");
        alert(
          "Password reset successfully. Please login with your new password."
        );
      } else {
        setError(response.data.message || "Failed to reset password");
      }
    } catch (error) {
      setError(
        error.response?.data?.message ||
          "Failed to reset password. Please try again."
      );
    }
  };

  return (
    <div className={styles.container}>
      <div className={styles.leftPanel}></div>
      <div className={styles.rightPanel}>
        <h2 className="mb-2">Welcome</h2>
        <p className="mb-4">Please select login type</p>
        <div className="row">
          <div
            className={`my-3 col-md-6 col-12 d-flex align-items-center ${styles.loginTypeButtons}`}
          >
            <Button
              variant={loginType === "admin" ? "warning" : "outline-warning"}
              onClick={() => setLoginType("admin")}
              className={`text-white py-md-3 border-2 ${styles.loginTypeButton}`}
            >
              Admin Login
            </Button>
          </div>
          <div className={`my-3 col-md-6 col-12 ${styles.loginTypeButtons}`}>
            <Button
              variant={
                loginType === "deliveryBoy" ? "warning" : "outline-warning"
              }
              onClick={() => setLoginType("deliveryBoy")}
              className={`text-white border-2 ${styles.loginTypeButton}`}
            >
              Delivery Boy Login
            </Button>
          </div>
        </div>

        {error && <Alert variant="danger">{error}</Alert>}

        <Form className={styles.form} onSubmit={handleLogin}>
          <Form.Group controlId="phone">
            <Form.Control
              type="text"
              placeholder="Phone Number"
              value={phone}
              onChange={(e) => setPhone(e.target.value)}
              required
            />
          </Form.Group>

          <Form.Group controlId="password">
            <Form.Control
              type="password"
              placeholder="Password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              required
            />
          </Form.Group>

          <Button type="submit" className={styles.loginButton}>
            {loginType === "admin" ? "Admin Login" : "Delivery Boy Login"}
          </Button>

          {/* Only show forgot password for admin */}
          {loginType === "admin" && (
            <p className={styles.forgotPassword} onClick={handleForgotPassword}>
              Forgotten Your Password?
            </p>
          )}
        </Form>
      </div>

      {/* Forgot Password Modal - Only show for admin */}
      {loginType === "admin" && (
        <Modal
          show={showForgotPassword}
          onHide={() => setShowForgotPassword(false)}
        >
          <Modal.Header closeButton>
            <Modal.Title>Reset Password</Modal.Title>
          </Modal.Header>
          <Modal.Body>
            {step === 1 && (
              <div>
                <p>Enter your registered phone number to receive OTP</p>
                <Form.Control
                  type="text"
                  placeholder="Phone Number"
                  value={forgotPhone}
                  onChange={(e) => setForgotPhone(e.target.value)}
                  className="mb-3"
                />
                <Button variant="warning" onClick={handleSendOtp}>
                  Send OTP
                </Button>
              </div>
            )}

            {step === 2 && (
              <div>
                <p>
                  OTP has been sent to {forgotPhone}. Please enter it below:
                </p>
                <Form.Control
                  type="text"
                  placeholder="Enter OTP"
                  value={otp}
                  onChange={(e) => setOtp(e.target.value)}
                  className="mb-3"
                />
                <Button variant="warning" onClick={handleVerifyOtp}>
                  Verify OTP
                </Button>
              </div>
            )}

            {step === 3 && (
              <div>
                <p>Enter your new password</p>
                <Form.Control
                  type="password"
                  placeholder="New Password"
                  value={newPassword}
                  onChange={(e) => setNewPassword(e.target.value)}
                  className="mb-3"
                />
                <Form.Control
                  type="password"
                  placeholder="Confirm New Password"
                  value={confirmPassword}
                  onChange={(e) => setConfirmPassword(e.target.value)}
                  className="mb-3"
                />
                <Button variant="success" onClick={handleResetPassword}>
                  Reset Password
                </Button>
              </div>
            )}
          </Modal.Body>
        </Modal>
      )}
      {needsShiftSelection && !selectedShift && (
        <Modal
          show={needsShiftSelection && !selectedShift}
          onHide={() => {
            setNeedsShiftSelection(false);
            setSelectedShift("");
          }}
          centered
          backdrop="static" // Prevent closing by clicking outside
        >
          <Modal.Header closeButton>
            <Modal.Title>Select Shift</Modal.Title>
          </Modal.Header>
          <Modal.Body>
            <p>Please select which shift you want to log in to:</p>
            <div className="d-flex flex-column gap-2">
              {availableShifts.map((shift) => (
                <Button
                  key={shift}
                  variant="outline-primary"
                  onClick={() => handleShiftSelection(shift)}
                >
                  {shift}
                </Button>
              ))}
            </div>
          </Modal.Body>
        </Modal>
      )}
    </div>
  );
};

export default AdminLogin;
