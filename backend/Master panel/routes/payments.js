const express = require("express");
const {db} = require("../../db");
const router = express.Router();

// Submit payment
router.post("/submit", (req, res) => {
  const {
    customer_id,
    customer_name,
    delivery_boy,
    date,
    shift,
    amount,
    payment_method,
    milk_quantity,
    bottle_500ml,
    bottle_1l,
  } = req.body;

  db.query(
    `INSERT INTO payments (
      customer_id, 
      customer_name, 
      delivery_boy, 
      payment_date, 
      shift, 
      amount, 
      payment_method, 
      milk_quantity, 
      bottle_500ml, 
      bottle_1l,
      status
    ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 'collected')`,
    [
      customer_id,
      customer_name,
      delivery_boy,
      date,
      shift,
      amount,
      payment_method,
      milk_quantity,
      bottle_500ml,
      bottle_1l,
    ],
    (err, result) => {
      if (err) {
        return res.status(500).json({
          success: false,
          error: err.message,
        });
      }
      res.json({
        success: true,
        message: "Payment recorded successfully",
        paymentId: result.insertId,
      });
    }
  );
});

// Get all payments for admin
router.get("/all", (req, res) => {
  db.query(
    `SELECT 
      p.id,
      p.customer_id,
      p.customer_name,
      p.delivery_boy,
      p.payment_date,
      p.shift,
      p.amount,
      p.payment_method,
      p.milk_quantity,
      p.bottle_500ml,
      p.bottle_1l,
      p.status,
      p.created_at,
      c.address,
      c.phone
    FROM payments p
    LEFT JOIN customers c ON p.customer_id = c.customer_id
    ORDER BY p.payment_date DESC, p.created_at DESC`,
    (err, results) => {
      if (err) {
        return res.status(500).json({
          success: false,
          error: err.message,
        });
      }
      res.json({
        success: true,
        data: results,
      });
    }
  );
});

// Add this new endpoint for deleting payments
router.delete("/delete/:id", (req, res) => {
  const paymentId = req.params.id;

  // First verify the payment exists
  db.query(
    "SELECT * FROM payments WHERE id = ?",
    [paymentId],
    (err, results) => {
      if (err) {
        return res.status(500).json({
          success: false,
          error: err.message,
        });
      }

      if (results.length === 0) {
        return res.status(404).json({
          success: false,
          message: "Payment record not found",
        });
      }

      // Delete the payment
      db.query("DELETE FROM payments WHERE id = ?", [paymentId], (err) => {
        if (err) {
          return res.status(500).json({
            success: false,
            error: err.message,
          });
        }

        res.json({
          success: true,
          message: "Payment deleted successfully",
        });
      });
    }
  );
}); 

module.exports = router;
