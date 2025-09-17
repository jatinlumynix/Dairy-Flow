const express = require("express");
const {db} = require("../../db");
const jwt = require("jsonwebtoken");

const router = express.Router();

router.post("/register", (req, res) => {
  const { name, address, phone, shift, password } = req.body;

  if (!name || !address || !phone || !shift || !password) {
    return res.json({ success: false, message: "All fields are required" });
  }

  if (shift === "Both") {
    // Check if this phone already exists for Morning or Evening shift 
    db.query(
      "SELECT * FROM delivery_boys WHERE phone = ?",
      [phone],
      (err, result) => {
        if (err) {
          return res.json({ success: false, message: err.message });
        }

        if (result.length > 0) {
          return res.json({
            success: false,
            message: "Phone number already registered",
          });
        }

        // If not exists, insert for both shifts
        const values = [
          [name, address, phone, "Morning", password],
          [name, address, phone, "Evening", password],
        ];

        db.query(
          "INSERT INTO delivery_boys (name, address, phone, shift, password) VALUES ?",
          [values],
          (err, result) => {
            if (err) {
              return res.json({ success: false, message: err.message });
            }

            return res.json({
              success: true,
              message: "Delivery boy registered for both shifts",
              data: result,
            });
          }
        );
      }
    );
  } else {
    // Single shift registration
    db.query(
      "SELECT * FROM delivery_boys WHERE phone = ? AND shift = ?",
      [phone, shift],
      (err, result) => {
        if (err) {
          return res.json({ success: false, message: err.message });
        }

        if (result.length > 0) {
          return res.json({
            success: false,
            message: "Phone number already registered for this shift",
          });
        }

        db.query(
          "INSERT INTO delivery_boys (name, address, phone, shift, password) VALUES (?, ?, ?, ?, ?)",
          [name, address, phone, shift, password],
          (err, result) => {
            if (err) {
              return res.json({ success: false, message: err.message });
            }

            return res.json({
              success: true,
              message: "Delivery boy registered successfully",
              data: result,
            });
          }
        );
      }
    );
  }
});


// In your delivery boy routes (deliveryboy.js)
router.post("/login", (req, res) => {
  const { phone, password, shift } = req.body;

  if (!phone || !password) {
    return res.json({
      success: false,
      message: "Phone and password are required",
    });
  }

  // First check if the phone exists for any shift
  db.query(
    "SELECT id, name, phone, shift FROM delivery_boys WHERE phone = ? AND password = ?",
    [phone, password],
    (err, result) => {
      if (err) {
        return res.json({
          success: false,
          error: err.message,
        });
      }

      if (result.length === 0) {
        return res.json({
          success: false,
          message: "Invalid credentials",
        });
      }

      // If user is registered in multiple shifts
      if (result.length > 1) {
        if (!shift) {
          // Return all available shifts for this user to select
          const availableShifts = result.map((row) => row.shift);
          return res.json({
            success: false,
            needsShiftSelection: true,
            availableShifts,
            message: "Please select a shift to login",
          });
        } else {
          // Verify the selected shift is valid for this user
          const selectedShift = result.find((row) => row.shift === shift);
          if (!selectedShift) {
            return res.json({
              success: false,
              message: "Invalid shift selected",
            });
          }
          
          // Create token with the selected shift
          const token = jwt.sign(
            {
              id: selectedShift.id,
              name: selectedShift.name,
              phone: selectedShift.phone,
              shift: selectedShift.shift,
              role: "delivery",
            },
            process.env.JWT_SECRET,
            { expiresIn: "1d" }
          );

          return res.json({
            success: true,
            message: "Login successful",
            token,
            data: {
              id: selectedShift.id,
              name: selectedShift.name,
              shift: selectedShift.shift,
            },
          });
        }
      } else {
        // Single shift user - proceed normally
        const deliveryBoy = result[0];
        const token = jwt.sign(
          {
            id: deliveryBoy.id,
            name: deliveryBoy.name,
            phone: deliveryBoy.phone,
            shift: deliveryBoy.shift,
            role: "delivery",
          },
          process.env.JWT_SECRET,
          { expiresIn: "1d" }
        );

        return res.json({
          success: true,
          message: "Login successful",
          token,
          data: {
            id: deliveryBoy.id,
            name: deliveryBoy.name,
            shift: deliveryBoy.shift,
          },
        });
      }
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
        shift: verified.shift,
      },
    });
  } catch (error) {
    return res.status(400).json({
      success: false,
      message: "Invalid token",
    });
  }
});
// Get delivery boy's customers with both original and edited values
router.get("/customers", (req, res) => {
  const token = req.header("Authorization")?.split(" ")[1];

  if (!token) {
    return res.status(401).json({ success: false, message: "Access denied" });
  }

  try {
    const verified = jwt.verify(token, process.env.JWT_SECRET);
    const { name, shift } = verified;
    const today = new Date().toISOString().split("T")[0];

    db.query(
      `SELECT 
        c.customer_id,
        c.name,
        c.address,
        c.phone,
        c.bottle_500ml as original_bottle_500ml,
        c.bottle_1l as original_bottle_1l,
        COALESCE(re.edited_bottle_500ml, c.bottle_500ml) as delivered_bottle_500ml,
        COALESCE(re.edited_bottle_1l, c.bottle_1l) as delivered_bottle_1l,
        c.delivery_type,
        c.registration_date
      FROM customers c
      LEFT JOIN report_edits re ON 
        c.customer_id = re.customer_id AND 
        re.report_date = ? AND 
        re.shift = ? AND
        re.delivery_boy = ?
      WHERE c.delivery_boy = ? AND c.shift = ?`,
      [today, shift, name, name, shift],
      (err, results) => {
        if (err) {
          return res.status(500).json({ success: false, error: err.message });
        }

        // Filter alternative customers based on delivery day
        const filteredCustomers = results.filter((customer) => {
          if (customer.delivery_type === "daily") return true;

          const regDate = new Date(customer.registration_date);
          const today = new Date();
          const daysDiff = Math.floor(
            (today - regDate) / (1000 * 60 * 60 * 24)
          );
          return daysDiff % 2 === 0;
        });

        res.json({ success: true, data: filteredCustomers });
      }
    );
  } catch (error) {
    return res.status(400).json({ success: false, message: "Invalid token" });
  }
});

//  Get All Delivery Boys
router.get("/all", (req, res) => {
  db.query(
    "SELECT id, name, address, phone, shift,created_at,password FROM delivery_boys",
    (err, result) => {
      if (err) {
        return res.json({
          success: false,
          error: err.message,
        });
      }
      return res.json({
        success: true,
        data: result,
      });
    }
  );
});

//  Get Delivery Boys Based on Shift
router.get("/shift/:shift", (req, res) => {
  const { shift } = req.params; // "morning" or "evening"

  db.query(
    "SELECT id, name, address, phone , created_at FROM delivery_boys WHERE shift = ?",
    [shift],
    (err, result) => {
      if (err) {
        return res.json({
          success: false,
          error: err.message,
        });
      }
      return res.json({
        success: true,
        data: result,
      });
    }
  );
});

// delivery boy updated api
router.put("/update/:id", (req, res) => {
  const { id } = req.params;
  const { name, address, phone, shift } = req.body;

  // Check if delivery boy exists
  db.query("SELECT * FROM delivery_boys WHERE id = ?", [id], (err, result) => {
    if (err) {
      return res.json({ success: false, error: err.message });
    }
    if (result.length === 0) {
      return res.json({ success: false, message: "Delivery boy not found" });
    }

    // Update delivery boy details
    db.query(
      "UPDATE delivery_boys SET name = ?, address = ?, phone = ?, shift = ? WHERE id = ?",
      [name, address, phone, shift, id],
      (err, updateResult) => {
        if (err) {
          return res.json({ success: false, error: err.message });
        }
        return res.json({
          success: true,
          message: "Delivery boy updated successfully",
          data: updateResult,
        });
      }
    );
  });
});

module.exports = router;
