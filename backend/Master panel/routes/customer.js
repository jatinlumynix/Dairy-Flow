const express = require("express");
const { db, pool } = require("../../db");

const router = express.Router();

// Register a Customer
router.post("/register", (req, res) => {
  const {
    name,
    address,
    phone,
    customer_id,
    shift,
    delivery_boy_morning,
    delivery_boy_evening,
    delivery_boy,
    milk_requirement_morning,
    milk_requirement_evening,
    milk_requirement,
    bottle_500ml,
    bottle_1l,
    bottle_500ml_morning,
    bottle_1l_morning,
    bottle_500ml_evening,
    bottle_1l_evening,
    delivery_type = "daily", // Default to daily
    status = "Active", // Default to Active
    milkvalue = 1 // Default to 1 (regular price)
  } = req.body;

  // Check if phone already exists
  db.query(
    "SELECT * FROM customers WHERE phone = ?",
    [phone],
    (err, phoneResult) => {
      if (err) {
        return res.json({ success: false, error: err.message });
      }

      if (phoneResult.length > 0) {
        return res.json({
          success: false,
          message: "Phone number already registered",
        });
      }

      // Check customer_id based on shift type
      const customerIdCheckQuery =
        shift === "All Shift"
          ? "SELECT * FROM customers WHERE customer_id = ? AND shift IN ('Morning', 'Evening')"
          : "SELECT * FROM customers WHERE customer_id = ?";

      db.query(customerIdCheckQuery, [customer_id], (err, customerIdResult) => {
        if (err) {
          return res.json({ success: false, error: err.message });
        }

        // For All Shift, allow same customer_id only if it's the same customer in both shifts
        if (shift === "All Shift" && customerIdResult.length > 0) {
          const uniqueNames = new Set(customerIdResult.map((c) => c.name));
          if (
            uniqueNames.size > 1 ||
            (uniqueNames.size === 1 && customerIdResult[0].name !== name)
          ) {
            return res.json({
              success: false,
              message: "Customer ID already registered to a different customer",
            });
          }
        }
        // For single shift, customer_id must be unique
        else if (shift !== "All Shift" && customerIdResult.length > 0) {
          return res.json({
            success: false,
            message: "Customer ID already registered",
          });
        }

        const queries = [];

        if (shift === "All Shift") {
          queries.push([
            name,
            address,
            phone,
            customer_id,
            delivery_boy_morning,
            "Morning",
            milk_requirement_morning,
            bottle_500ml_morning || 0,
            bottle_1l_morning || 0,
            delivery_type,
            status,
            new Date(), // registration_date
            milkvalue
          ]);
          queries.push([
            name,
            address,
            phone,
            customer_id,
            delivery_boy_evening,
            "Evening",
            milk_requirement_evening,
            bottle_500ml_evening || 0,
            bottle_1l_evening || 0,
            delivery_type,
            status,
            new Date(), // registration_date
            milkvalue
          ]);
        } else {
          queries.push([
            name,
            address,
            phone,
            customer_id,
            delivery_boy,
            shift,
            milk_requirement,
            bottle_500ml || 0,
            bottle_1l || 0,
            delivery_type,
            status,
            new Date(), // registration_date
            milkvalue
          ]);
        }

        let insertCount = 0;
        let hasError = false;

        queries.forEach((data) => {
          db.query(
            "INSERT INTO customers (name, address, phone, customer_id, delivery_boy, shift, milk_requirement, bottle_500ml, bottle_1l, delivery_type, status, registration_date, milkvalue) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)",
            data,
            (err, result) => {
              if (err) {
                hasError = true;
                return res.json({
                  success: false,
                  error: err.message,
                });
              }
              insertCount++;
              if (insertCount === queries.length && !hasError) {
                return res.json({
                  success: true,
                  message: "Customer registered successfully",
                });
              }
            }
          );
        });
      });
    }
  );
});

// Get All Customers (updated to include bottle quantities)
router.get("/all", (req, res) => {
  db.query(
    "SELECT id, name, address, phone, customer_id, delivery_boy, shift, milk_requirement, bottle_500ml, bottle_1l, delivery_type, status, milkvalue FROM customers",
    (err, result) => {
      if (err) {
        return res.json({ success: false, error: err.message });
      }
      return res.json({ success: true, data: result });
    }
  );
});

// Get Customers Assigned to a Specific Delivery Boy
router.get("/deliveryboy/:name", (req, res) => {
  const { name } = req.params;

  db.query(
    "SELECT id, name, address, phone, customer_id, shift, milk_requirement, bottle_500ml, bottle_1l FROM customers WHERE delivery_boy = ?",
    [name],
    (err, result) => {
      if (err) {
        return res.json({ success: false, error: err.message });
      }
      return res.json({ success: true, data: result });
    }
  );
});

// Delete a Customer
router.delete("/delete/:id", (req, res) => {
  const { id } = req.params;

  db.query("SELECT * FROM customers WHERE id = ?", [id], (err, result) => {
    if (err) {
      return res.json({ success: false, error: err.message });
    }
    if (result.length === 0) {
      return res.json({ success: false, message: "Customer not found" });
    }

    db.query("DELETE FROM customers WHERE id = ?", [id], (err) => {
      if (err) {
        return res.json({ success: false, error: err.message });
      }
      return res.json({
        success: true,
        message: "Customer deleted successfully",
      });
    });
  });
});

// Updated Update Customer API
router.put("/update/:id", async (req, res) => {
  const { id } = req.params;
  const {
    name,
    address,
    phone,
    milk_requirement,
    bottle_500ml,
    bottle_1l,
    delivery_type,
    delivery_boy,
    status,
    shift, // Added shift to the request body
    milkvalue = 1 // Default to 1 (regular price)
  } = req.body;

  try {
    // Start transaction
    await pool.query("START TRANSACTION");

    // 1. First get the current customer data
    const [currentCustomer] = await pool.query("SELECT * FROM customers WHERE id = ?", [id]);
    
    if (currentCustomer.length === 0) {
      await pool.query("ROLLBACK");
      return res.status(404).json({ 
        success: false, 
        message: "Customer not found" 
      });
    }

    const currentData = currentCustomer[0];
    const customerId = currentData.customer_id;

    // 2. Check if phone is being used by another customer (excluding same customer_id records)
    const [phoneCheck] = await pool.query(
      `SELECT * FROM customers 
       WHERE phone = ? 
       AND id != ? 
       AND customer_id != ?`,
      [phone, id, customerId]
    );

    if (phoneCheck.length > 0) {
      await pool.query("ROLLBACK");
      return res.status(400).json({
        success: false,
        message: "Phone number already registered to another customer",
      });
    }

    // 3. If shift is being changed, validate the new shift
    if (shift && shift !== currentData.shift) {
      // Check if customer_id already exists in the new shift
      const [shiftCheck] = await pool.query(
        `SELECT * FROM customers 
         WHERE customer_id = ? 
         AND shift = ? 
         AND id != ?`,
        [customerId, shift, id]
      );

      if (shiftCheck.length > 0) {
        await pool.query("ROLLBACK");
        return res.status(400).json({
          success: false,
          message: `Customer ID already exists in ${shift} shift`,
        });
      }
    }

    // 4. Update the customer record
    const [updateResult] = await pool.query(
      `UPDATE customers SET 
        name = ?, 
        address = ?, 
        phone = ?, 
        milk_requirement = ?, 
        bottle_500ml = ?, 
        bottle_1l = ?,
        delivery_type = ?,
        delivery_boy = ?,
        status = ?,
        shift = ?,
        milkvalue = ?
       WHERE id = ?`,
      [
        name,
        address,
        phone,
        milk_requirement,
        bottle_500ml,
        bottle_1l,
        delivery_type,
        delivery_boy,
        status,
        shift || currentData.shift, // Use new shift or keep current if not provided
        milkvalue,
        id
      ]
    );

    await pool.query("COMMIT");

    return res.json({
      success: true,
      message: "Customer updated successfully",
      data: updateResult,
    });

  } catch (error) {
    await pool.query("ROLLBACK");
    console.error("Error updating customer:", error);
    return res.status(500).json({ 
      success: false, 
      error: error.message,
      message: "Failed to update customer" 
    });
  }
});

// Get Customers by Shift
router.get("/shift/:shift", (req, res) => {
  const { shift } = req.params;

  db.query(
    "SELECT id, name, address, phone, customer_id, shift, milk_requirement, bottle_500ml, bottle_1l,	delivery_type FROM customers WHERE shift = ?",
    [shift],
    (err, result) => {
      if (err) {
        return res.json({ success: false, error: err.message });
      }
      return res.json({ success: true, data: result });
    }
  );
});

// Get Customer by Customer ID
router.get("/customer_id/:customer_id", (req, res) => {
  const { customer_id } = req.params;

  db.query(
    "SELECT id, name, address, phone, customer_id, shift, milk_requirement, bottle_500ml, bottle_1l ,	delivery_type FROM customers WHERE customer_id = ?",
    [customer_id],
    (err, result) => {
      if (err) {
        return res.json({ success: false, error: err.message });
      }
      return res.json({ success: true, data: result });
    }
  );
});
// Update customer delivery_boy when delivery boy name changes
router.put("/update-delivery-boy", (req, res) => {
  const { oldName, newName, shift } = req.body;

  if (!oldName || !newName) {
    return res.json({
      success: false,
      message: "Old name and new name are required",
    });
  }

  let query = "UPDATE customers SET delivery_boy = ? WHERE delivery_boy = ?";
  const params = [newName, oldName];

  if (shift) {
    query += " AND shift = ?";
    params.push(shift);
  }

  db.query(query, params, (err, result) => {
    if (err) {
      return res.json({
        success: false,
        error: err.message,
      });
    }
    return res.json({
      success: true,
      message: `Updated ${result.affectedRows} customer(s)`,
      affectedRows: result.affectedRows,
    });
  });
});
// Enhanced Delete Customer API
router.delete("/delete/:customer_id", async (req, res) => {
  const { customer_id } = req.params;

  try {
    // Start transaction
    await pool.query("START TRANSACTION");

    // 1. First delete from daily_report_details
    await pool.query("DELETE FROM daily_report_details WHERE customer_id = ?", [
      customer_id,
    ]);

    // 2. Then delete from any other related tables
    // Example: await db.query("DELETE FROM other_related_table WHERE customer_id = ?", [customer_id]);

    // 3. Finally delete from customers table
    const [result] = await db.query(
      "DELETE FROM customers WHERE customer_id = ?",
      [customer_id]
    );

    if (result.affectedRows === 0) {
      await pool.query("ROLLBACK");
      return res.status(404).json({
        success: false,
        message: "Customer not found",
      });
    }

    await pool.query("COMMIT");
    return res.json({
      success: true,
      message: "Customer and all related data deleted successfully",
      affectedRows: result.affectedRows,
    });
  } catch (error) {
    await pool.query("ROLLBACK");
    return res.status(500).json({
      success: false,
      error: error.message,
      message: "Failed to delete customer due to database constraints",
    });
  }
});
// Update customer in all shifts (for customers registered in both shifts)
router.put("/update-all-shifts/:customer_id", async (req, res) => {
  const { customer_id } = req.params;
  const { name, address, phone, delivery_type, status } = req.body;

  try {
    // Start transaction
    await pool.query("START TRANSACTION");

    // Update all records with this customer_id
    const [result] = await pool.query(
      `UPDATE customers 
       SET name = ?, address = ?, phone = ?, delivery_type = ?, status = ?
       WHERE customer_id = ?`,
      [name, address, phone, delivery_type, status, customer_id]
    );

    await pool.query("COMMIT");

    return res.json({
      success: true,
      message: `Updated ${result.affectedRows} customer record(s)`,
      affectedRows: result.affectedRows,
    });
  } catch (error) {
    await pool.query("ROLLBACK");
    return res.status(500).json({
      success: false,
      error: error.message,
      message: "Failed to update customer in all shifts",
    });
  }
});

module.exports = router;
