const express = require("express");
const bcrypt = require("bcryptjs");
const { db } = require("../../db");
const router = express.Router();
const jwt = require("jsonwebtoken");
const twilio = require("twilio");
const crypto = require("node:crypto");
const twilioClient = new twilio(
  process.env.TWILIO_SID,
  process.env.TWILIO_AUTH_TOKEN
);

// Admin Register API
router.post("/register", async (req, res) => {
  const { name, phone, password } = req.body;

  // Check if phone already exists
  db.query(
    "SELECT * FROM admin_users WHERE phone = ?",
    [phone],
    async (err, result) => {
      if (err) {
        return res.json({
          success: false,
          error: err.message,
        });
      }
      if (result.length > 0) {
        return res.json({
          success: false,
          message: "Phone number already exists",
        });
      }

      // Hash password
      const hashedPassword = await bcrypt.hash(password, 10);

      // Insert new admin
      db.query(
        "INSERT INTO admin_users (name, phone, password) VALUES (?, ?, ?)",
        [name, phone, hashedPassword],
        (err, result) => {
          if (err) {
            return res.json({
              success: false,
              error: err.message,
            });
          }
          return res.json({
            success: true,
            message: "Admin registered successfully",
            data: result,
          });
        }
      );
    }
  );
});

// Admin Login API
router.post("/login", (req, res) => {
  const { phone, password } = req.body;

  db.query(
    "SELECT * FROM admin_users WHERE phone = ?",
    [phone],
    async (err, result) => {
      if (err) {
        return res.json({
          success: false,
          error: err.message,
        });
      }
      if (result.length === 0)
        return res.json({
          success: false,
          message: "Invalid phone or password",
        });

      const admin = result[0];

      try {
        const isMatch = await bcrypt.compare(password, admin.password);
        if (!isMatch) throw new Error();
      } catch {
        return res.json({
          success: false,
          message: "Invalid phone or password",
        });
      }

      const token = jwt.sign(
        { id: admin.id, name: admin.name, phone: admin.phone, role: "admin" },
        process.env.JWT_SECRET,
        { expiresIn: "1d" }
      );

      return res.json({
        success: true,
        message: "Login successful",
        token,
      });
    }
  );
});

//  Get All Admin Users
router.get("/all", (req, res) => {
  db.query(
    "SELECT id, name, phone ,created_at FROM admin_users",
    (err, result) => {
      if (err) {
        return res.json({
          success: false,
          error: err.message,
        });
      }
      return res.json(result);
    }
  );
});

router.get("/profile", (req, res) => {
  const token = req.header("Authorization")?.split(" ")[1];

  if (!token) {
    return res.status(401).json({
      success: false,
      message: "Access denied",
    });
  }

  try {
    const verified = jwt.verify(token, process.env.JWT_SECRET);

    return res.json({
      success: true,
      data: {
        name: verified.name,
      },
    });
  } catch (error) {
    return res.status(400).json({
      success: false,
      message: "Invalid token",
    });
  }
});

// Temporary OTP storage
const otpStore = new Map();

// Generate 6-digit OTP
const generateOTP = () => crypto.randomInt(100000, 999999).toString();

// Forgot Password - Send OTP
router.post("/forgot-password", (req, res) => {
  const { phone } = req.body;

  // Check if admin exists
  db.query(
    "SELECT id FROM admin_users WHERE phone = ?",
    [phone],
    (err, result) => {
      if (err) {
        return res.status(500).json({
          success: false,
          error: err.message,
        });
      }
      if (result.length === 0) {
        return res.status(404).json({
          success: false,
          message: "Admin not found",
        });
      }

      // Generate OTP
      const otp = generateOTP();
      const expiresAt = new Date(Date.now() + 10 * 60 * 1000); // 10 mins expiry

      // Store OTP temporarily
      otpStore.set(phone, { otp, expiresAt });

      // Format phone number for India (+91)
      const formattedPhone = `+91${phone.replace(/^0+/, "")}`;

      // Send SMS via Twilio
      twilioClient.messages
        .create({
          body: `Your Dairy Flow OTP for Forgot Password is ${otp}. Valid for 10 minutes.`,
          from: process.env.TWILIO_PHONE_NUMBER,
          to: formattedPhone,
        })
        .then(() => {
          return res.json({
            success: true,
            message: "OTP sent successfully",
          });
        })
        .catch((error) => {
          console.error("Twilio error:", error);
          return res.status(500).json({
            success: false,
            message: "Failed to send OTP",
            error: error.message,
          });
        });
    }
  );
});

// Verify OTP
router.post("/verify-otp", (req, res) => {
  const { phone, otp } = req.body;

  // Check if OTP exists and is not expired
  const storedOtp = otpStore.get(phone);
  if (!storedOtp || storedOtp.expiresAt < new Date()) {
    return res.status(400).json({
      success: false,
      message: "OTP expired or invalid",
    });
  }

  // Verify OTP
  if (storedOtp.otp !== otp) {
    return res.status(400).json({
      success: false,
      message: "Invalid OTP",
    });
  }

  // Generate reset token (valid for 10 minutes)
  const resetToken = jwt.sign(
    { phone, purpose: "password_reset" },
    process.env.JWT_SECRET,
    { expiresIn: "10m" }
  );

  // Remove OTP from store
  otpStore.delete(phone);

  return res.json({
    success: true,
    message: "OTP verified successfully",
    token: resetToken,
  });
});

// Reset Password
router.post("/reset-password", (req, res) => {
  const { phone, newPassword, token } = req.body;

  // Verify token first
  try {
    const decoded = jwt.verify(token, process.env.JWT_SECRET);
    if (decoded.purpose !== "password_reset" || decoded.phone !== phone) {
      return res.status(401).json({
        success: false,
        message: "Invalid token",
      });
    }
  } catch (error) {
    return res.status(401).json({
      success: false,
      message: "Token expired or invalid",
    });
  }

  // Hash the new password
  bcrypt.hash(newPassword, 10, (err, hashedPassword) => {
    if (err) {
      return res.status(500).json({
        success: false,
        error: err.message,
      });
    }

    // Update password in database
    db.query(
      "UPDATE admin_users SET password = ? WHERE phone = ?",
      [hashedPassword, phone],
      (err, result) => {
        if (err) {
          return res.status(500).json({
            success: false,
            error: err.message,
          });
        }

        if (result.affectedRows === 0) {
          return res.status(404).json({
            success: false,
            message: "Admin not found",
          });
        }

        return res.json({
          success: true,
          message: "Password reset successfully",
        });
      }
    );
  });
});
module.exports = router;
