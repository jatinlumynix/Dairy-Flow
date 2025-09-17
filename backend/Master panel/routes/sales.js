const express = require("express");
const { db, pool, getConnection } = require("../../db");
const router = express.Router();

// Helper function to generate invoice number
const generateInvoiceNumber = async () => {
  const year = new Date().getFullYear().toString().slice(-2);
  const month = (new Date().getMonth() + 1).toString().padStart(2, "0");

  // Get the last invoice number
  const [result] = await pool.query(
    "SELECT invoice_number FROM sales WHERE invoice_number LIKE ? ORDER BY id DESC LIMIT 1",
    [`${year}${month}%`]
  );

  let sequence = 1;
  if (result.length > 0) {
    const lastNumber = result[0].invoice_number;
    sequence = parseInt(lastNumber.slice(-4)) + 1;
  }

  return `${year}${month}${sequence.toString().padStart(4, "0")}`;
};

router.post("/add", async (req, res) => {
  const {
    date,
    name,
    products,
    paymentMethod,
    subtotal,
    total_gst,
    sgst,
    cgst,
    discount,
    grand_total,
  } = req.body;

  // Validate required fields
  if (
    !date ||
    !name ||
    !products ||
    !paymentMethod ||
    subtotal === undefined ||
    total_gst === undefined ||
    sgst === undefined ||
    cgst === undefined ||
    discount === undefined ||
    grand_total === undefined
  ) {
    return res.status(400).json({
      success: false,
      error: "Missing required fields",
    });
  }

  // Determine payment status
  const payment_status = paymentMethod === "Pending" ? "pending" : "paid";
  let invoice_number;

  let connection;
  try {
    // Get a connection from the pool
    connection = await getConnection();
    await connection.beginTransaction();

    // Generate invoice number
    invoice_number = await generateInvoiceNumber();

    // 1. Record the sale
    const [saleResult] = await connection.execute(
      `INSERT INTO sales
            (date, customer_name, payment_method, subtotal, total_gst, sgst, cgst, discount, grand_total, payment_status, invoice_number)
            VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
      [
        date,
        name,
        paymentMethod,
        subtotal,
        total_gst,
        sgst,
        cgst,
        discount,
        grand_total,
        payment_status,
        invoice_number,
      ]
    );

    const saleId = saleResult.insertId;

    // Process each product
    for (const product of products) {
      // Insert sale item with GST details
      await connection.execute(
        `INSERT INTO sale_items
                (sale_id, product_name, quantity, unit_price, gst_percentage, sgst_percentage, cgst_percentage, gst_amount, total_price)
                VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)`,
        [
          saleId,
          product.name,
          product.quantity,
          product.unit_price,
          product.gst_percentage,
          product.sgst_percentage,
          product.cgst_percentage,
          product.gst_amount,
          product.total,
        ]
      );

      // Update stock based on product type
      let stockQuery, stockParams;
      switch (product.name) {
        case "Milk":
          stockQuery =
            "UPDATE milk_inventory SET stock = stock - ? WHERE date = ? AND shift = ''";
          stockParams = [product.quantity, date];
          break;
        case "Ghee":
          stockQuery =
            "UPDATE product_inventory SET ghee_total_stock = ghee_total_stock - ? WHERE date = ?";
          stockParams = [product.quantity, date];
          break;
        case "Buttermilk":
          stockQuery =
            "UPDATE product_inventory SET buttermilk_total_stock = buttermilk_total_stock - ? WHERE date = ?";
          stockParams = [product.quantity, date];
          break;
        case "Butter":
          stockQuery =
            "UPDATE product_inventory SET butter_total_stock = butter_total_stock - ? WHERE date = ?";
          stockParams = [product.quantity, date];
          break;
        case "Cheese":
          stockQuery =
            "UPDATE product_inventory SET cheese_total_stock = cheese_total_stock - ? WHERE date = ?";
          stockParams = [product.quantity, date];
          break;
        case "Lassi":
          stockQuery =
            "UPDATE product_inventory SET lassi_total_stock = lassi_total_stock - ? WHERE date = ?";
          stockParams = [product.quantity, date];
          break;
        case "Paneer":
          stockQuery =
            "UPDATE product_inventory SET paneer_total_stock = paneer_total_stock - ? WHERE date = ?";
          stockParams = [product.quantity, date];
          break;
        case "Cow Dung - Chhana":
          stockQuery =
            "UPDATE product_inventory SET cow_dung_chhana_total_stock = cow_dung_chhana_total_stock - ? WHERE date = ?";
          stockParams = [product.quantity, date];
          break;
        case "Gomutra Ark":
          stockQuery =
            "UPDATE product_inventory SET gomutra_ark_total_stock = gomutra_ark_total_stock - ? WHERE date = ?";
          stockParams = [product.quantity, date];
          break;
        case "Nasya Ark":
          stockQuery =
            "UPDATE product_inventory SET nasya_ark_total_stock = nasya_ark_total_stock - ? WHERE date = ?";
          stockParams = [product.quantity, date];
          break;
        case "Khatar":
          stockQuery =
            "UPDATE product_inventory SET khatar_total_stock = khatar_total_stock - ? WHERE date = ?";
          stockParams = [product.quantity, date];
          break;
        case "Mattho - Rajbhog":
          stockQuery =
            "UPDATE product_inventory SET mattho_rajbhog_total_stock = mattho_rajbhog_total_stock - ? WHERE date = ?";
          stockParams = [product.quantity, date];
          break;
        case "Mattho - American Nut":
          stockQuery =
            "UPDATE product_inventory SET mattho_american_nut_total_stock = mattho_american_nut_total_stock - ? WHERE date = ?";
          stockParams = [product.quantity, date];
          break;
        case "Mattho - Kesar Elaichi":
          stockQuery =
            "UPDATE product_inventory SET mattho_kesar_elaichi_total_stock = mattho_kesar_elaichi_total_stock - ? WHERE date = ?";
          stockParams = [product.quantity, date];
          break;
        case "Ice Cream - Butter Scotch":
          stockQuery =
            "UPDATE product_inventory SET ice_cream_butter_scotch_total_stock = ice_cream_butter_scotch_total_stock - ? WHERE date = ?";
          stockParams = [product.quantity, date];
          break;
        case "Ice Cream - American Nut":
          stockQuery =
            "UPDATE product_inventory SET ice_cream_american_nut_total_stock = ice_cream_american_nut_total_stock - ? WHERE date = ?";
          stockParams = [product.quantity, date];
          break;
        case "Ice Cream - Rajbhog":
          stockQuery =
            "UPDATE product_inventory SET ice_cream_rajbhog_total_stock = ice_cream_rajbhog_total_stock - ? WHERE date = ?";
          stockParams = [product.quantity, date];
          break;
        case "Ice Cream - Chocolate":
          stockQuery =
            "UPDATE product_inventory SET ice_cream_chocolate_total_stock = ice_cream_chocolate_total_stock - ? WHERE date = ?";
          stockParams = [product.quantity, date];
          break;
        case "Ice Cream - Kesar Badam":
          stockQuery =
            "UPDATE product_inventory SET ice_cream_kesar_badam_total_stock = ice_cream_kesar_badam_total_stock - ? WHERE date = ?";
          stockParams = [product.quantity, date];
          break;
        default:
          throw new Error(`Unknown product: ${product.name}`);
      }

      await connection.execute(stockQuery, stockParams);
    }

    // Store invoice data
    const invoiceData = {
      customer_name: name,
      date,
      products,
      subtotal,
      total_gst,
      sgst,
      cgst,
      discount,
      grand_total,
      payment_method: paymentMethod,
      payment_status,
    };

    await connection.execute(
      `INSERT INTO invoice_retail (invoice_number, sale_id, customer_name, date, invoice_data)
             VALUES (?, ?, ?, ?, ?)`,
      [invoice_number, saleId, name, date, JSON.stringify(invoiceData)]
    );

    await connection.commit();

    res.json({
      success: true,
      message: "Sale recorded and stock updated successfully",
      invoice_number,
    });
  } catch (err) {
    if (connection) await connection.rollback();
    console.error("Error in sale transaction:", err);
    res.status(500).json({
      success: false,
      error: err.message,
    });
  } finally {
    if (connection) connection.release();
  }
});

// All other routes remain unchanged using db.query()
router.get("/pending", (req, res) => {
  db.query(
    `SELECT * FROM pending_payments ORDER BY date DESC`,
    (err, result) => {
      if (err) return res.json({ success: false, error: err.message });
      return res.json({ success: true, data: result });
    }
  );
});

router.put("/complete-payment/:id", (req, res) => {
  const { id } = req.params;
  const { paymentMethod } = req.body;

  // First, update the sales table as before
  db.query(
    `UPDATE sales
        SET payment_method = ?, payment_status = 'paid'
        WHERE id = ? AND payment_status = 'pending'`,
    [paymentMethod, id],
    (err, result) => {
      if (err) return res.json({ success: false, error: err.message });
      if (result.affectedRows === 0) {
        return res.json({
          success: false,
          message: "No pending payment found with that ID",
        });
      }

      // Now, update the invoice_retail table's invoice_data JSON
      db.query(
        `SELECT invoice_number FROM sales WHERE id = ?`,
        [id],
        (err2, saleRows) => {
          if (err2 || !saleRows || saleRows.length === 0) {
            return res.json({
              success: true, // Payment is completed in sales, but invoice_retail update failed
              message: "Payment completed, but invoice_retail not found.",
            });
          }
          const invoice_number = saleRows[0].invoice_number;
          db.query(
            `SELECT invoice_data FROM invoice_retail WHERE invoice_number = ?`,
            [invoice_number],
            (err3, invoiceRows) => {
              if (!err3 && invoiceRows && invoiceRows.length > 0) {
                let invoiceData;
                try {
                  invoiceData = JSON.parse(invoiceRows[0].invoice_data);
                  invoiceData.payment_method = paymentMethod;
                  invoiceData.payment_status = 'paid';
                } catch (e) {
                  invoiceData = { payment_method: paymentMethod, payment_status: 'paid' };
                }
                db.query(
                  `UPDATE invoice_retail SET invoice_data = ? WHERE invoice_number = ?`,
                  [JSON.stringify(invoiceData), invoice_number],
                  (err4) => {
                    // Ignore error, just return success for payment completion
                    return res.json({
                      success: true,
                      message: "Payment completed successfully",
                    });
                  }
                );
              } else {
                // No invoice_retail found, but payment completed
                return res.json({
                  success: true,
                  message: "Payment completed, but invoice_retail not found.",
                });
              }
            }
          );
        }
      );
    }
  );
});

router.get("/all", (req, res) => {
  db.query(
    `SELECT
            s.id, s.date, s.customer_name, s.payment_method,
            s.subtotal, s.total_gst, s.grand_total,
            GROUP_CONCAT(
                CONCAT(
                    i.product_name, ' (', i.quantity, ' ',
                    (SELECT unit FROM products WHERE product_name = i.product_name LIMIT 1),
                    ')'
                ) SEPARATOR ', '
            ) as products
        FROM sales s
        JOIN sale_items i ON s.id = i.sale_id
        GROUP BY s.id
        ORDER BY s.date DESC, s.id DESC`,
    (err, result) => {
      if (err) return res.json({ success: false, error: err.message });
      return res.json({ success: true, data: result });
    }
  );
});

router.get("/date/:date", (req, res) => {
  const { date } = req.params;

  db.query(
    `SELECT
            s.id, s.date, s.customer_name, s.payment_method,
            s.subtotal, s.total_gst, s.grand_total,
            GROUP_CONCAT(
                CONCAT(
                    i.product_name, ' (', i.quantity, ' ',
                    (SELECT unit FROM products WHERE product_name = i.product_name LIMIT 1),
                    ')'
                ) SEPARATOR ', '
            ) as products
        FROM sales s
        JOIN sale_items i ON s.id = i.sale_id
        WHERE s.date = ?
        GROUP BY s.id
        ORDER BY s.id DESC`,
    [date],
    (err, result) => {
      if (err) return res.json({ success: false, error: err.message });
      return res.json({ success: true, data: result });
    }
  );
});

router.get("/details/:id", (req, res) => {
  const { id } = req.params;

  db.query(
    `SELECT
            s.*,
            i.product_name, i.quantity, i.unit_price,
            i.gst_percentage, i.gst_amount, i.total_price,
            p.unit
        FROM sales s
        JOIN sale_items i ON s.id = i.sale_id
        LEFT JOIN products p ON i.product_name = p.product_name
        WHERE s.id = ?`,
    [id],
    (err, result) => {
      if (err) return res.json({ success: false, error: err.message });
      if (result.length === 0) {
        return res.json({ success: false, message: "Sale not found" });
      }

      const saleDetails = {
        id: result[0].id,
        date: result[0].date,
        customer_name: result[0].customer_name,
        payment_method: result[0].payment_method,
        subtotal: result[0].subtotal,
        total_gst: result[0].total_gst,
        grand_total: result[0].grand_total,
        products: result.map((item) => ({
          name: item.product_name,
          quantity: item.quantity,
          unit: item.unit,
          unit_price: item.unit_price,
          gst_percentage: item.gst_percentage,
          gst_amount: item.gst_amount,
          total_price: item.total_price,
        })),
      };

      return res.json({ success: true, data: saleDetails });
    }
  );
});

router.get("/filter", (req, res) => {
  const { startDate, endDate, selectedDate, product } = req.query;
  let query = `SELECT
                    s.date,
                    i.product_name as product,
                    i.quantity,
                    i.unit_price,
                    i.gst_percentage,
                    i.gst_amount,
                    i.total_price as amount,
                    s.payment_method,
                    s.subtotal,
                    s.total_gst,
                    s.grand_total
                FROM sales s
                JOIN sale_items i ON s.id = i.sale_id
                WHERE 1`;
  const values = [];

  if (selectedDate) {
    query += " AND s.date = ?";
    values.push(selectedDate);
  }
  if (startDate) {
    query += " AND s.date >= ?";
    values.push(startDate);
  }
  if (endDate) {
    query += " AND s.date <= ?";
    values.push(endDate);
  }
  if (product) {
    query += " AND i.product_name = ?";
    values.push(product);
  }

  query += " ORDER BY s.date DESC, s.id DESC";

  db.query(query, values, (err, result) => {
    if (err) return res.json({ success: false, error: err.message });
    return res.json({ success: true, data: result });
  });
});

router.get("/today-earnings", (req, res) => {
  const today = new Date().toISOString().split("T")[0];

  db.query(
    `SELECT
            SUM(CASE WHEN payment_method = 'Cash' THEN grand_total ELSE 0 END) AS cash,
            SUM(CASE WHEN payment_method = 'Online' THEN grand_total ELSE 0 END) AS online
        FROM sales
        WHERE date = ?`,
    [today],
    (err, result) => {
      if (err) return res.json({ success: false, error: err.message });
      return res.json({ success: true, data: result[0] });
    }
  );
});

router.get("/monthly-earnings", (req, res) => {
  const now = new Date();
  const monthStart = `${now.getFullYear()}-${String(
    now.getMonth() + 1
  ).padStart(2, "0")}-01`;

  db.query(
    `SELECT SUM(grand_total) AS total FROM sales WHERE date >= ?`,
    [monthStart],
    (err, result) => {
      if (err) return res.json({ success: false, error: err.message });
      return res.json({ success: true, total: result[0].total || 0 });
    }
  );
});

router.get("/summary", (req, res) => {
  const today = new Date().toISOString().split("T")[0];

  db.query(
    `SELECT
            (SELECT SUM(grand_total) FROM sales WHERE date = ? AND payment_status = 'paid') as today_sales,
            (SELECT SUM(total_gst) FROM sales WHERE date = ? AND payment_status = 'paid') as today_gst,
            (SELECT SUM(grand_total) FROM sales WHERE payment_status = 'pending') as pending_sales,
            (SELECT SUM(total_gst) FROM sales WHERE payment_status = 'pending') as pending_gst,
            (SELECT SUM(grand_total) FROM sales WHERE MONTH(date) = MONTH(CURRENT_DATE())
             AND YEAR(date) = YEAR(CURRENT_DATE()) AND payment_status = 'paid') as monthly_sales,
            (SELECT SUM(total_gst) FROM sales WHERE MONTH(date) = MONTH(CURRENT_DATE())
             AND YEAR(date) = YEAR(CURRENT_DATE()) AND payment_status = 'paid') as monthly_gst,
            (SELECT SUM(grand_total) FROM sales WHERE payment_status = 'paid') as total_sales,
            (SELECT SUM(total_gst) FROM sales WHERE payment_status = 'paid') as total_gst`,
    [today, today],
    (err, result) => {
      if (err) {
        return res.status(500).json({
          success: false,
          error: err.message,
        });
      }

      const summary = {
        today: {
          sales: result[0].today_sales || 0,
          gst: result[0].today_gst || 0,
        },
        pending: {
          sales: result[0].pending_sales || 0,
          gst: result[0].pending_gst || 0,
        },
        monthly: {
          sales: result[0].monthly_sales || 0,
          gst: result[0].monthly_gst || 0,
        },
        total: {
          sales: result[0].total_sales || 0,
          gst: result[0].total_gst || 0,
        },
      };

      res.json({
        success: true,
        data: summary,
      });
    }
  );
});

// New route to get invoice by number
router.get("/invoice/:invoice_number", async (req, res) => {
  try {
    const [results] = await pool.query(
      "SELECT * FROM invoice_retail WHERE invoice_number = ?",
      [req.params.invoice_number]
    );

    if (results.length === 0) {
      return res.status(404).json({
        success: false,
        message: "Invoice not found",
      });
    }

    res.json({
      success: true,
      data: {
        ...results[0],
        invoice_data: JSON.parse(results[0].invoice_data),
      },
    });
  } catch (err) {
    res.status(500).json({
      success: false,
      error: err.message,
    });
  }
});

// New route to search invoices
router.get("/invoices/search", async (req, res) => {
  try {
    const { customer_name, date, invoice_number } = req.query;
    let query = "SELECT * FROM invoice_retail WHERE 1";
    const params = [];

    if (customer_name) {
      query += " AND customer_name LIKE ?";
      params.push(`%${customer_name}%`);
    }

    if (date) {
      query += " AND date = ?";
      params.push(date);
    }

    if (invoice_number) {
      query += " AND invoice_number LIKE ?";
      params.push(`%${invoice_number}%`);
    }

    query += " ORDER BY date DESC, created_at DESC";

    const [results] = await pool.query(query, params);

    res.json({
      success: true,
      data: results.map((invoice) => ({
        ...invoice,
        invoice_data: JSON.parse(invoice.invoice_data),
      })),
    });
  } catch (err) {
    res.status(500).json({
      success: false,
      error: err.message,
    });
  }
});

// Get all invoices with pagination and filtering
router.get("/invoices", async (req, res) => {
  try {
    const {
      page = 1,
      limit = 10,
      customer_name,
      invoice_number,
      start_date,
      end_date,
    } = req.query;
    const offset = (page - 1) * limit;

    let query = `
      SELECT 
        id, 
        invoice_number, 
        customer_name, 
        date, 
        invoice_data,
        created_at
      FROM invoice_retail 
      WHERE 1=1
    `;
    const params = [];

    if (customer_name) {
      query += " AND customer_name LIKE ?";
      params.push(`%${customer_name}%`);
    }

    if (invoice_number) {
      query += " AND invoice_number LIKE ?";
      params.push(`%${invoice_number}%`);
    }

    if (start_date) {
      query += " AND date >= ?";
      params.push(start_date);
    }

    if (end_date) {
      query += " AND date <= ?";
      params.push(end_date);
    }

    query += " ORDER BY date DESC, created_at DESC LIMIT ? OFFSET ?";
    params.push(parseInt(limit), parseInt(offset));

    // Get total count for pagination
    let countQuery = "SELECT COUNT(*) as total FROM invoice_retail WHERE 1=1";
    const countParams = [...params.slice(0, -2)]; // Remove limit and offset for count

    if (customer_name) {
      countQuery += " AND customer_name LIKE ?";
    }

    if (invoice_number) {
      countQuery += " AND invoice_number LIKE ?";
    }

    if (start_date) {
      countQuery += " AND date >= ?";
    }

    if (end_date) {
      countQuery += " AND date <= ?";
    }

    const [invoices] = await pool.query(query, params);
    const [countResult] = await pool.query(countQuery, countParams);

    // Parse invoice_data JSON
    const parsedInvoices = invoices.map((invoice) => ({
      ...invoice,
      invoice_data: JSON.parse(invoice.invoice_data),
    }));

    res.json({
      success: true,
      data: parsedInvoices,
      total: countResult[0].total,
    });
  } catch (err) {
    console.error("Error fetching invoices:", err);
    res.status(500).json({
      success: false,
      error: err.message,
    });
  }
});

// PATCH: Update payment method by invoice number
router.patch('/update-payment-method', async (req, res) => {
  const { invoice_number, payment_method } = req.body;
  if (!invoice_number || !payment_method) {
    return res.status(400).json({ message: 'Invoice number and payment method are required.' });
  }
  let connection;
  try {
    connection = await getConnection();
    await connection.beginTransaction();

    // Update sales table
    const [salesResult] = await connection.execute(
      'UPDATE sales SET payment_method = ? WHERE invoice_number = ?',
      [payment_method, invoice_number]
    );

    // Update invoice_retail table (invoice_data JSON)
    const [invoiceRows] = await connection.execute(
      'SELECT invoice_data FROM invoice_retail WHERE invoice_number = ?',
      [invoice_number]
    );
    if (invoiceRows.length === 0) {
      await connection.commit();
      return res.status(404).json({ message: 'Invoice not found in invoice_retail.' });
    }
    let invoiceData = JSON.parse(invoiceRows[0].invoice_data);
    invoiceData.payment_method = payment_method;
    await connection.execute(
      'UPDATE invoice_retail SET invoice_data = ? WHERE invoice_number = ?',
      [JSON.stringify(invoiceData), invoice_number]
    );

    await connection.commit();
    res.json({ message: 'Payment method updated successfully.' });
  } catch (error) {
    if (connection) await connection.rollback();
    console.error('Error updating payment method:', error);
    res.status(500).json({ message: 'Server error.' });
  } finally {
    if (connection) connection.release();
  }
});

module.exports = router;
