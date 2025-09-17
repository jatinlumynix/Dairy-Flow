const express = require("express");
const router = express.Router();
const { pool } = require("../../db");

// Get all customers with their balances
router.get("/customers", async (req, res) => {
  try {
    const [results] = await pool.query(`
            SELECT
                c.customer_id,
                c.name,
                c.phone,
                CAST(COALESCE((
                    SELECT SUM(i.total_amount)
                    FROM invoices i
                    WHERE i.customer_id = c.customer_id
                ), 0) AS DECIMAL(10,2)) as total_billed,
                CAST(COALESCE((
                    SELECT SUM(ph.payment_amount)
                    FROM payment_history ph
                    WHERE ph.customer_id = c.customer_id
                ), 0) AS DECIMAL(10,2)) as total_paid,
                CAST(COALESCE((
                    SELECT SUM(ph.credit_used)
                    FROM payment_history ph
                    WHERE ph.customer_id = c.customer_id
                ), 0) AS DECIMAL(10,2)) as total_credit_used,
                CAST(c.credit_balance AS DECIMAL(10,2)) as credit_balance,
                (
                    SELECT i.total_amount
                    FROM invoices i
                    WHERE i.customer_id = c.customer_id
                    ORDER BY i.created_at DESC
                    LIMIT 1
                ) as last_invoice_amount,
                (
                    SELECT MAX(ph.payment_date)
                    FROM payment_history ph
                    WHERE ph.customer_id = c.customer_id
                ) as last_payment_date,
                (
                    SELECT pm.method_name
                    FROM payment_history ph
                    JOIN payment_methods pm ON ph.payment_method_id = pm.payment_method_id
                    WHERE ph.customer_id = c.customer_id
                    ORDER BY ph.payment_date DESC, ph.payment_id DESC
                    LIMIT 1
                ) as last_payment_method
            FROM customers c
            ORDER BY c.name
        `);

    // Calculate current balance for each customer
    const customersWithBalance = results.map((customer) => {
      const totalBilled = Number(customer.total_billed);
      const totalPaid = Number(customer.total_paid);
      const totalCreditUsed = Number(customer.total_credit_used);
      const currentBalance = totalBilled - (totalPaid + totalCreditUsed);
      return {
        ...customer,
        current_balance: parseFloat(currentBalance.toFixed(2)),
      };
    });

    res.json({ success: true, data: customersWithBalance });
  } catch (err) {
    console.error("Error fetching customer balances:", err);
    res
      .status(500)
      .json({ success: false, error: "Failed to fetch customer balances" });
  }
});

// Get payment methods
router.get("/methods", async (req, res) => {
  try {
    const [results] = await pool.query(
      "SELECT * FROM payment_methods ORDER BY method_name"
    );
    res.json({ success: true, data: results });
  } catch (err) {
    console.error("Error fetching payment methods:", err);
    res
      .status(500)
      .json({ success: false, error: "Failed to fetch payment methods" });
  }
});

// Create a new payment
router.post("/", async (req, res) => {
  const {
    customer_id,
    invoice_id,
    payment_amount,
    payment_date,
    payment_method_id,
    reference_number,
    notes,
  } = req.body;

  // Validate required fields
  if (!customer_id || !payment_amount || !payment_date || !payment_method_id) {
    return res.status(400).json({
      success: false,
      error: "Customer ID, payment amount, date, and method are required",
    });
  }

  const paymentAmount = parseFloat(payment_amount);
  if (isNaN(paymentAmount)) {
    return res.status(400).json({
      success: false,
      error: "Invalid payment amount",
    });
  }

  let connection;
  try {
    connection = await pool.getConnection();
    await connection.beginTransaction();

    try {
      // Get customer's current balance and credit balance
      const [customerData] = await connection.query(
        `
                SELECT
                    COALESCE((
                        SELECT SUM(i.total_amount) - COALESCE(SUM(ph.payment_amount), 0) - COALESCE(SUM(ph.credit_used), 0)
                        FROM invoices i
                        LEFT JOIN payment_history ph ON i.invoice_id = ph.invoice_id
                        WHERE i.customer_id = ?
                        GROUP BY i.customer_id
                    ), 0) as outstanding_balance,
                    COALESCE(credit_balance, 0) as credit_balance
                FROM customers
                WHERE customer_id = ?`,
        [customer_id, customer_id]
      );

      const outstandingBalance =
        parseFloat(customerData[0]?.outstanding_balance) || 0;
      const creditBalance = parseFloat(customerData[0]?.credit_balance) || 0;

      let creditUsed = 0;
      let remainingPayment = paymentAmount;
      let paymentApplied = 0;

      // First apply to outstanding balance
      if (outstandingBalance > 0) {
        if (remainingPayment > outstandingBalance) {
          paymentApplied = outstandingBalance;
          remainingPayment -= outstandingBalance;
        } else {
          paymentApplied = remainingPayment;
          remainingPayment = 0;
        }
      }

      // If payment is more than outstanding balance and credit is available
      if (remainingPayment > 0 && creditBalance > 0) {
        if (remainingPayment > creditBalance) {
          creditUsed = creditBalance;
          remainingPayment -= creditBalance;
        } else {
          creditUsed = remainingPayment;
          remainingPayment = 0;
        }
      }

      // Insert payment record
      const [result] = await connection.query(
        `INSERT INTO payment_history
                (customer_id, invoice_id, payment_amount, payment_date,
                 payment_method_id, reference_number, notes, credit_used)
                VALUES (?, ?, ?, ?, ?, ?, ?, ?)`,
        [
          customer_id,
          invoice_id || null,
          paymentAmount,
          payment_date,
          payment_method_id,
          reference_number || null,
          notes || null,
          creditUsed,
        ]
      );

      // Update customer credit balance if credit was used
      if (creditUsed > 0) {
        await connection.query(
          `UPDATE customers SET credit_balance = credit_balance - ? WHERE customer_id = ?`,
          [creditUsed, customer_id]
        );
      }

      // If there's remaining payment, add to credit balance
      if (remainingPayment > 0) {
        await connection.query(
          `UPDATE customers SET credit_balance = credit_balance + ? WHERE customer_id = ?`,
          [remainingPayment, customer_id]
        );
      }

      await connection.commit();

      // Get updated customer data
      const [updatedCustomer] = await connection.query(
        `
                SELECT
                    COALESCE((
                        SELECT SUM(i.total_amount)
                        FROM invoices i
                        WHERE i.customer_id = ?
                    ), 0) as total_billed,
                    COALESCE((
                        SELECT SUM(ph.payment_amount)
                        FROM payment_history ph
                        WHERE ph.customer_id = ?
                    ), 0) as total_paid,
                    COALESCE((
                        SELECT SUM(ph.credit_used)
                        FROM payment_history ph
                        WHERE ph.customer_id = ?
                    ), 0) as total_credit_used,
                    credit_balance
                FROM customers
                WHERE customer_id = ?`,
        [customer_id, customer_id, customer_id, customer_id]
      );

      const updatedTotalBilled = Number(updatedCustomer[0].total_billed);
      const updatedTotalPaid = Number(updatedCustomer[0].total_paid);
      const updatedTotalCreditUsed = Number(
        updatedCustomer[0].total_credit_used
      );
      const updatedCreditBalance = Number(updatedCustomer[0].credit_balance);

      const currentBalanceAfterPayment =
        updatedTotalBilled - (updatedTotalPaid + updatedTotalCreditUsed);

      res.json({
        success: true,
        message: "Payment recorded successfully",
        payment_id: result.insertId,
        credit_used: creditUsed,
        remaining_credit: updatedCreditBalance,
        current_balance: parseFloat(currentBalanceAfterPayment.toFixed(2)),
      });
    } catch (err) {
      await connection.rollback();
      console.error("Error in payment transaction:", err);
      res
        .status(500)
        .json({ success: false, error: "Failed to record payment" });
    }
  } catch (err) {
    console.error("Error in payment process:", err);
    res
      .status(500)
      .json({ success: false, error: "Failed to process payment" });
  } finally {
    if (connection) connection.release();
  }
});

// Get payment transactions
router.get("/transactions", async (req, res) => {
  const { customer_id, start_date, end_date } = req.query;

  let query = `
        SELECT
            ph.payment_id,
            ph.payment_date,
            c.customer_id,
            c.name as customer_name,
            i.invoice_number,
            ph.payment_amount,
            ph.credit_used,
            pm.method_name as payment_method,
            ph.reference_number,
            ph.notes,
            ph.created_at
        FROM payment_history ph
        JOIN customers c ON ph.customer_id = c.customer_id
        JOIN payment_methods pm ON ph.payment_method_id = pm.payment_method_id
        LEFT JOIN invoices i ON ph.invoice_id = i.invoice_id
    `;

  const params = [];
  const conditions = [];

  if (customer_id) {
    conditions.push("ph.customer_id = ?");
    params.push(customer_id);
  }

  if (start_date) {
    conditions.push("ph.payment_date >= ?");
    params.push(start_date);
  }

  if (end_date) {
    conditions.push("ph.payment_date <= ?");
    params.push(end_date);
  }

  if (conditions.length > 0) {
    query += " WHERE " + conditions.join(" AND ");
  }

  query += " ORDER BY ph.payment_date DESC, ph.created_at DESC";

  try {
    const [results] = await pool.query(query, params);
    res.json({ success: true, data: results });
  } catch (err) {
    console.error("Error fetching payment transactions:", err);
    res
      .status(500)
      .json({ success: false, error: "Failed to fetch payment transactions" });
  }
});
router.get("/today-summary", async (req, res) => {
  try {
    const today = new Date().toISOString().split('T')[0];
    
    const [results] = await pool.query(`
      SELECT 
        pm.method_name,
        SUM(ph.payment_amount) as total_amount,
        COUNT(ph.payment_id) as transaction_count
      FROM payment_history ph
      JOIN payment_methods pm ON ph.payment_method_id = pm.payment_method_id
      WHERE DATE(ph.payment_date) = ?
      AND ph.payment_amount > 0
      GROUP BY pm.method_name
      ORDER BY total_amount DESC
    `, [today]);

    // Calculate overall total
    const overallTotal = results.reduce((sum, method) => sum + parseFloat(method.total_amount), 0);

    res.json({
      success: true,
      data: {
        methods: results,
        overall_total: overallTotal,
        date: today
      }
    });
  } catch (err) {
    console.error("Error fetching today's payment summary:", err);
    res.status(500).json({ success: false, error: "Failed to fetch payment summary" });
  }
});
router.get("/recent", async (req, res) => {
  try {
    const [results] = await pool.query(`
      SELECT 
        ph.payment_id,
        ph.payment_date,
        c.customer_id,
        c.name as customer_name,
        pm.method_name,
        ph.payment_amount,
        ph.reference_number
      FROM payment_history ph
      JOIN customers c ON ph.customer_id = c.customer_id
      JOIN payment_methods pm ON ph.payment_method_id = pm.payment_method_id
      WHERE ph.payment_amount > 0
      ORDER BY ph.payment_date DESC, ph.payment_id DESC
      LIMIT 10
    `);

    res.json({ success: true, data: results });
  } catch (err) {
    console.error("Error fetching recent payments:", err);
    res.status(500).json({ success: false, error: "Failed to fetch recent payments" });
  }
});

// Get monthly earnings (combined retail and payments)
router.get("/monthly-earnings", async (req, res) => {
  try {
    const now = new Date();
    const currentMonth = now.getMonth() + 1;
    const currentYear = now.getFullYear();
    const monthStart = `${currentYear}-${String(currentMonth).padStart(2, '0')}-01`;

    // Get only POSITIVE payments from payment_history for current month
    const [paymentResults] = await pool.query(`
      SELECT SUM(payment_amount) AS total_payments
      FROM payment_history
      WHERE payment_date >= ? 
      AND payment_amount > 0
    `, [monthStart]);

    // Get sales from sales table for current month
    const [salesResults] = await pool.query(`
      SELECT SUM(grand_total) AS total_sales
      FROM sales
      WHERE date >= ?
    `, [monthStart]);

    const totalPayments = parseFloat(paymentResults[0]?.total_payments || 0);
    const totalSales = parseFloat(salesResults[0]?.total_sales || 0);
    const combinedTotal = totalPayments + totalSales;

    res.json({
      success: true,
      data: {
        payments: totalPayments,
        sales: totalSales,
        combined: combinedTotal,
        month: currentMonth,
        year: currentYear
      }
    });
  } catch (err) {
    console.error("Error fetching monthly earnings:", err);
    res.status(500).json({ success: false, error: "Failed to fetch monthly earnings" });
  }
});

module.exports = router;
