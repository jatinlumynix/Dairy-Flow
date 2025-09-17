const express = require("express");
const { db, pool } = require("../../db");
const router = express.Router();

// Function to determine if it's an alternative delivery day for a customer
function isAlternativeDay(registrationDate, currentDate) {
  const regDate = new Date(registrationDate);
  const currDate = new Date(currentDate);
  const diffTime = currDate - regDate;
  const diffDays = Math.floor(diffTime / (1000 * 60 * 60 * 24));
  return diffDays % 2 === 0;
}

// Get all customers for a shift
router.get("/shift-customers/:date/:shift", async (req, res) => {
  try {
    const { date, shift } = req.params;
    const reportDate = new Date(date);
    
    // First check if there's a draft report
    const [reportResults] = await pool.query(
      `SELECT id FROM daily_reports 
       WHERE report_date = ? AND shift = ? AND status = 'Draft'`,
      [date, shift]
    );
    
    const reportId = reportResults.length > 0 ? reportResults[0].id : null;
    
    // Get all ACTIVE customers for this shift with their edits
    const [customerResults] = await pool.query(
      `SELECT 
        c.customer_id, 
        c.name, 
        c.address, 
        c.phone,
        c.milk_requirement,
        c.bottle_500ml,
        c.bottle_1l,
        c.delivery_boy,
        c.delivery_type,
        c.registration_date,
        c.status,
        re.edited_bottle_500ml,
        re.edited_bottle_1l,
        COALESCE(re.delivered_status, 0) as delivered_status,
        COALESCE(re.remarks, '') as remarks
       FROM customers c
       LEFT JOIN report_edits re ON 
         c.customer_id = re.customer_id AND 
         re.report_date = ? AND 
         re.shift = ?
       WHERE c.shift = ? AND c.status = 'Active' AND c.registration_date <= ?`,
      [date, shift, shift, date]
    );
    
    // Process customers to apply delivery type logic
    const processedCustomers = customerResults.map(c => {
      let delivered_bottle_500ml = c.bottle_500ml;
      let delivered_bottle_1l = c.bottle_1l;
      let is_alternative_day = null;
      
      if (c.delivery_type === 'alternative') {
        is_alternative_day = isAlternativeDay(c.registration_date, reportDate);
        if (!is_alternative_day) {
          delivered_bottle_500ml = 0;
          delivered_bottle_1l = 0;
        }
      }
      
      // Override with edits if they exist
      if (c.edited_bottle_500ml !== null) {
        delivered_bottle_500ml = c.edited_bottle_500ml;
      }
      if (c.edited_bottle_1l !== null) {
        delivered_bottle_1l = c.edited_bottle_1l;
      }
      
      return {
        ...c,
        delivered_bottle_500ml,
        delivered_bottle_1l,
        is_alternative_day
      };
    });
    
    // If we have a draft report, get the existing details
    if (reportId) {
      const [detailResults] = await pool.query(
        `SELECT 
          customer_id,
          delivered_bottle_500ml,
          delivered_bottle_1l
         FROM daily_report_details
         WHERE report_id = ?`,
        [reportId]
      );
      
      const detailsMap = {};
      detailResults.forEach(d => {
        detailsMap[d.customer_id] = d;
      });
      
      const customers = processedCustomers.map(c => {
        const detail = detailsMap[c.customer_id] || {};
        return {
          ...c,
          delivered_bottle_500ml: detail.delivered_bottle_500ml !== undefined ? detail.delivered_bottle_500ml : c.delivered_bottle_500ml,
          delivered_bottle_1l: detail.delivered_bottle_1l !== undefined ? detail.delivered_bottle_1l : c.delivered_bottle_1l,
          delivered_status: c.delivered_status,
          remarks: c.remarks,
          is_alternative_day: c.is_alternative_day
        };
      });
      
      res.json({ success: true, data: customers, reportId });
    } else {
      res.json({ success: true, data: processedCustomers });
    }
  } catch (err) {
    console.error("Error in shift-customers:", err);
    res.status(500).json({ success: false, error: err.message });
  }
});

// Get customers for a specific delivery boy
router.get("/deliveryboy-customers/:date/:shift/:deliveryBoy", async (req, res) => {
  try {
    const { date, shift, deliveryBoy } = req.params;
    const reportDate = new Date(date);
    
    const [results] = await pool.query(
      `SELECT 
        c.customer_id, 
        c.name, 
        c.address, 
        c.phone,
        c.milk_requirement, 
        c.bottle_500ml,
        c.bottle_1l,
        c.delivery_boy,
        c.delivery_type,
        c.registration_date,
        c.status,
        re.edited_bottle_500ml,
        re.edited_bottle_1l,
        COALESCE(re.delivered_status, 0) as delivered_status,
        COALESCE(re.remarks, '') as remarks,
        CASE 
          WHEN c.delivery_type = 'alternative' THEN isAlternativeDay(c.registration_date, ?)
          ELSE NULL
        END as is_alternative_day
       FROM customers c
       LEFT JOIN report_edits re ON 
         c.customer_id = re.customer_id AND 
         re.report_date = ? AND 
         re.shift = ?
       WHERE c.shift = ? AND c.delivery_boy = ? AND c.status = 'Active' AND c.registration_date <= ?`,
      [reportDate, date, shift, shift, deliveryBoy, date]
    );
    
    // Process the results to set quantities correctly
    const processedResults = results.map(c => {
      let delivered_bottle_500ml = c.bottle_500ml;
      let delivered_bottle_1l = c.bottle_1l;
      
      if (c.delivery_type === 'alternative' && !c.is_alternative_day) {
        delivered_bottle_500ml = 0;
        delivered_bottle_1l = 0;
      }
      
      // Override with edits if they exist
      if (c.edited_bottle_500ml !== null) {
        delivered_bottle_500ml = c.edited_bottle_500ml;
      }
      if (c.edited_bottle_1l !== null) {
        delivered_bottle_1l = c.edited_bottle_1l;
      }
      
      return {
        ...c,
        delivered_bottle_500ml,
        delivered_bottle_1l
      };
    });
    
    res.json({ success: true, data: processedResults });
  } catch (err) {
    console.error("Error in deliveryboy-customers:", err);
    res.status(500).json({ success: false, error: err.message });
  }
});

router.post("/mark-delivered", async (req, res) => {
  try {
    const { date, shift, customer_id, delivery_boy, remarks } = req.body;
    
    if (!date || !shift || !customer_id || !delivery_boy) {
      return res.status(400).json({ 
        success: false, 
        error: "Missing required fields" 
      });
    }

    // First check if the customer exists and is active
    const [customerCheck] = await pool.query(
      `SELECT customer_id, status FROM customers 
       WHERE customer_id = ? AND status = 'Active'`,
      [customer_id]
    );
    
    if (customerCheck.length === 0) {
      return res.status(404).json({ 
        success: false, 
        error: "Customer not found or inactive" 
      });
    }

    // Try to insert or ignore if duplicate
    await pool.query(
      `INSERT IGNORE INTO report_edits 
       (report_date, shift, customer_id, delivery_boy, 
        edited_bottle_500ml, edited_bottle_1l, 
        delivered_status, remarks, edited_by, edited_at)
       SELECT 
         ?, ?, ?, ?,
         c.bottle_500ml, c.bottle_1l,
         1, ?, ?, NOW()
       FROM customers c
       WHERE c.customer_id = ?`,
      [date, shift, customer_id, delivery_boy, remarks, delivery_boy, customer_id]
    );

    // Update if the record already exists (in case we used IGNORE)
    await pool.query(
      `UPDATE report_edits 
       SET delivered_status = 1, 
           remarks = ?,
           edited_at = NOW()
       WHERE report_date = ? 
         AND shift = ? 
         AND customer_id = ?`,
      [remarks, date, shift, customer_id]
    );
    
    // Return the updated customer data
    const [updatedCustomer] = await pool.query(
      `SELECT 
        c.customer_id, 
        c.name, 
        c.address, 
        c.phone,
        c.milk_requirement,
        c.bottle_500ml,
        c.bottle_1l,
        c.delivery_type,
        c.registration_date,
        c.status,
        COALESCE(re.edited_bottle_500ml, c.bottle_500ml) as delivered_bottle_500ml,
        COALESCE(re.edited_bottle_1l, c.bottle_1l) as delivered_bottle_1l,
        COALESCE(re.delivered_status, 0) as delivered_status,
        COALESCE(re.remarks, '') as remarks
       FROM customers c
       LEFT JOIN report_edits re ON 
         c.customer_id = re.customer_id AND 
         re.report_date = ? AND 
         re.shift = ?
       WHERE c.customer_id = ?`,
      [date, shift, customer_id]
    );
    
    if (updatedCustomer.length === 0) {
      return res.status(404).json({ 
        success: false, 
        error: "Customer not found after update" 
      });
    }
    
    res.json({ 
      success: true, 
      data: updatedCustomer[0],
      message: "Delivery marked successfully"
    });
  } catch (err) {
    console.error("Error in mark-delivered:", err);
    res.status(500).json({ 
      success: false, 
      error: "Failed to mark as delivered",
      details: err.message 
    });
  }
});

// Save edits to customer delivery
router.post("/save-edit", async (req, res) => {
  try {
    const { 
      date, 
      shift, 
      customer_id, 
      delivery_boy, 
      bottle_500ml, 
      bottle_1l, 
      delivered_status,
      remarks,
      edited_by,
      is_alternative_day
    } = req.body;
    
    if (!date || !shift || !customer_id || !delivery_boy || 
        bottle_500ml === undefined || bottle_1l === undefined) {
      return res.status(400).json({ 
        success: false, 
        error: "Missing required fields" 
      });
    }

    // Convert null/undefined to 0
    const finalBottle500ml = bottle_500ml === null ? 0 : bottle_500ml;
    const finalBottle1l = bottle_1l === null ? 0 : bottle_1l;

    // Check if customer exists
    const [customerResults] = await pool.query(
      `SELECT delivery_type, registration_date FROM customers 
       WHERE customer_id = ?`,
      [customer_id]
    );
    
    if (customerResults.length === 0) {
      return res.status(404).json({ 
        success: false, 
        error: "Customer not found" 
      });
    }
    
    const customer = customerResults[0];
    
    // Check if edit exists
    const [existingEdits] = await pool.query(
      `SELECT id FROM report_edits 
       WHERE report_date = ? AND shift = ? AND customer_id = ?`,
      [date, shift, customer_id]
    );
    
    if (existingEdits.length > 0) {
      // Update existing edit
      await pool.query(
        `UPDATE report_edits 
         SET 
           edited_bottle_500ml = ?, 
           edited_bottle_1l = ?, 
           delivered_status = ?,
           remarks = ?,
           edited_by = ?, 
           delivery_boy = ?, 
           edited_at = NOW()
         WHERE id = ?`,
        [
          finalBottle500ml, 
          finalBottle1l, 
          delivered_status || false,
          remarks || "",
          edited_by, 
          delivery_boy, 
          existingEdits[0].id
        ]
      );
    } else {
      // Insert new edit
      await pool.query(
        `INSERT INTO report_edits 
         (report_date, shift, customer_id, delivery_boy, 
          edited_bottle_500ml, edited_bottle_1l, 
          delivered_status, remarks, edited_by, edited_at)
         VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, NOW())`,
        [
          date, 
          shift, 
          customer_id, 
          delivery_boy, 
          finalBottle500ml, 
          finalBottle1l,
          delivered_status || false,
          remarks || "",
          edited_by
        ]
      );
    }
    
    // Get customer data again for the response
    const [customerData] = await pool.query(
      `SELECT registration_date FROM customers WHERE customer_id = ?`,
      [customer_id]
    );
    
    if (customerData.length === 0) {
      return res.status(404).json({ 
        success: false, 
        error: "Customer not found" 
      });
    }
    
    const altDay = isAlternativeDay(customerData[0].registration_date, new Date(date));
    
    // Return updated customer data
    const [updatedCustomer] = await pool.query(
      `SELECT 
        c.customer_id, 
        c.name, 
        c.address, 
        c.phone,
        c.milk_requirement,
        c.bottle_500ml,
        c.bottle_1l,
        c.delivery_type,
        c.registration_date,
        c.status,
        COALESCE(re.edited_bottle_500ml, 
          CASE WHEN c.delivery_type = 'alternative' AND ? THEN c.bottle_500ml ELSE 0 END
        ) as delivered_bottle_500ml,
        COALESCE(re.edited_bottle_1l, 
          CASE WHEN c.delivery_type = 'alternative' AND ? THEN c.bottle_1l ELSE 0 END
        ) as delivered_bottle_1l,
        COALESCE(re.delivered_status, 0) as delivered_status,
        COALESCE(re.remarks, '') as remarks,
        CASE 
          WHEN c.delivery_type = 'alternative' THEN ?
          ELSE NULL
        END as is_alternative_day
       FROM customers c
       LEFT JOIN report_edits re ON 
         c.customer_id = re.customer_id AND 
         re.report_date = ? AND 
         re.shift = ?
       WHERE c.customer_id = ?`,
      [
        altDay,
        altDay,
        altDay,
        date, 
        shift, 
        customer_id
      ]
    );
    
    if (updatedCustomer.length === 0) {
      return res.status(404).json({ 
        success: false, 
        error: "Customer not found after update" 
      });
    }
    
    res.json({ 
      success: true, 
      data: updatedCustomer[0],
      message: "Edit saved successfully"
    });
  } catch (err) {
    console.error("Error in save-edit:", err);
    res.status(500).json({ 
      success: false, 
      error: "Failed to save edit",
      details: err.message 
    });
  }
});

// Submit final report
router.post("/submit", async (req, res) => {
  const { date, shift, prices } = req.body; // prices: { [customer_id]: price }
  const reportDate = new Date(date);
  
  let connection;
  try {
    connection = await pool.getConnection();
    await connection.beginTransaction();

    // First create the report header
    const [reportResult] = await connection.query(
      `INSERT INTO daily_reports (report_date, shift, status, submitted_at)
       VALUES (?, ?, 'Submitted', NOW())`,
      [date, shift]
    );
    
    const reportId = reportResult.insertId;
    
    // Get all ACTIVE customers for this shift with their latest edits
    const [customers] = await connection.query(
      `SELECT 
        c.customer_id, 
        c.name, 
        c.address, 
        c.phone,
        c.milk_requirement,
        c.bottle_500ml,
        c.bottle_1l,
        c.delivery_boy,
        c.delivery_type,
        c.registration_date,
        c.status,
        c.milkvalue,
        COALESCE(re.edited_bottle_500ml, 
          CASE 
            WHEN c.delivery_type = 'alternative' AND isAlternativeDay(c.registration_date, ?) THEN c.bottle_500ml 
            WHEN c.delivery_type = 'alternative' THEN 0
            ELSE c.bottle_500ml
          END
        ) as delivered_bottle_500ml,
        COALESCE(re.edited_bottle_1l, 
          CASE 
            WHEN c.delivery_type = 'alternative' AND isAlternativeDay(c.registration_date, ?) THEN c.bottle_1l 
            WHEN c.delivery_type = 'alternative' THEN 0
            ELSE c.bottle_1l
          END
        ) as delivered_bottle_1l,
        COALESCE(re.delivered_status, 0) as delivered_status,
        COALESCE(re.remarks, '') as remarks
       FROM customers c
       LEFT JOIN report_edits re ON 
         c.customer_id = re.customer_id AND 
         re.report_date = ? AND 
         re.shift = ?
       WHERE c.shift = ? AND c.status = 'Active' AND c.registration_date <= ?`,
      [
        reportDate,
        reportDate,
        date, 
        shift, 
        shift,
        date
      ]
    );

    // Get milk prices
    const [milkPrices] = await connection.query(
      `SELECT price, specific_milk_price FROM products WHERE product_name = 'Milk'`
    );

    const regularPrice = milkPrices[0].price;
    const specificPrice = milkPrices[0].specific_milk_price;
    
    // Prepare report details data with total price calculation
    const detailsData = customers.map(c => {
      const deliveredMilk = (c.delivered_bottle_500ml * 0.5) + c.delivered_bottle_1l;
      let pricePerLiter;
      if (c.milkvalue === 2) {
        pricePerLiter = specificPrice;
      } else {
        pricePerLiter = regularPrice;
      }
      const totalPrice = deliveredMilk * pricePerLiter;
      return [
        reportId,
        date,
        shift,
        c.customer_id,
        c.delivery_boy,
        c.name,
        c.address,
        c.phone,
        c.milk_requirement,
        deliveredMilk,
        c.bottle_500ml,
        c.bottle_1l,
        c.delivered_bottle_500ml,
        c.delivered_bottle_1l,
        pricePerLiter,
        totalPrice
      ];
    });
    
    // Insert all report details with total price
    await connection.query(
      `INSERT INTO daily_report_details 
       (report_id, delivery_date, shift, customer_id, delivery_boy, 
        customer_name, customer_address, customer_phone, 
        original_milk, delivered_milk, 
        original_bottle_500ml, original_bottle_1l,
        delivered_bottle_500ml, delivered_bottle_1l, 
        price_per_liter, total_price)
       VALUES ?`,
      [detailsData]
    );
    
    // Clean up the edits for this report
    await connection.query(
      `DELETE FROM report_edits 
       WHERE report_date = ? AND shift = ?`,
      [date, shift]
    );
    
    await connection.commit();
    res.json({ success: true, reportId });
    
  } catch (err) {
    if (connection) await connection.rollback();
    console.error("Error in submit report:", err);
    res.status(500).json({ success: false, error: err.message });
  } finally {
    if (connection) connection.release();
  }
});


// Get delivery boys for a shift
router.get("/delivery-boys/:shift", (req, res) => {
  const { shift } = req.params;
  
  db.query(
    `SELECT name FROM delivery_boys 
     WHERE shift = ?`,
    [shift],
    (err, results) => {
      if (err) {
        return res.status(500).json({ success: false, error: err.message });
      }
      
      res.json({ success: true, data: results });
    }
  );
});

// Generate PDF report for a delivery boy
router.get("/generate-pdf/:date/:shift/:deliveryBoy", (req, res) => {
  const { date, shift, deliveryBoy } = req.params;
  
  db.query(
    `SELECT 
      c.customer_id, 
      c.name, 
      c.address, 
      c.phone,
      c.milk_requirement,
      c.bottle_500ml,
      c.bottle_1l,
      COALESCE(re.edited_bottle_500ml, c.bottle_500ml) as delivered_bottle_500ml,
      COALESCE(re.edited_bottle_1l, c.bottle_1l) as delivered_bottle_1l
     FROM customers c
     LEFT JOIN report_edits re ON 
       c.customer_id = re.customer_id AND 
       re.report_date = ? AND 
       re.shift = ?
     WHERE c.shift = ? AND c.delivery_boy = ? AND c.status = 'Active'`,
    [date, shift, shift, deliveryBoy],
    (err, results) => {
      if (err) {
        return res.status(500).json({ success: false, error: err.message });
      }
      
      // Calculate totals
      const total500ml = results.reduce((sum, c) => sum + (c.delivered_bottle_500ml || 0), 0);
      const total1l = results.reduce((sum, c) => sum + (c.delivered_bottle_1l || 0), 0);
      const totalMilk = (total500ml * 0.5) + total1l;
      
      res.json({ 
        success: true, 
        data: {
          customers: results,
          totals: {
            bottle500ml: total500ml,
            bottle1l: total1l,
            totalMilk
          }
        }
      });
    }
  );
});

// Get milk consumption and price total for a specific customer within date range
router.get("/customer-consumption/:customer_id", (req, res) => {
  const { customer_id } = req.params;
  const { start_date, end_date } = req.query;

  if (!start_date || !end_date) {
    return res.status(400).json({ 
      success: false, 
      error: "start_date and end_date query parameters are required" 
    });
  }

  db.query(
    `SELECT 
       SUM(delivered_milk) as total_quantity,
       SUM(total_price) as total_amount,
       COUNT(*) as delivery_count
     FROM daily_report_details
     WHERE customer_id = ? 
       AND delivery_date BETWEEN ? AND ?`,
    [customer_id, start_date, end_date],
    (err, results) => {
      if (err) {
        return res.status(500).json({ success: false, error: err.message });
      }

      const data = {
        customer_id,
        start_date,
        end_date,
        total_quantity: results[0].total_quantity || 0,
        total_amount: results[0].total_amount || 0,
        delivery_count: results[0].delivery_count || 0
      };

      res.json({ success: true, data });
    }
  );
});

// Get milk consumption and price totals for all customers within date range
router.get("/all-customers-consumption", (req, res) => {
  const { start_date, end_date } = req.query;

  if (!start_date || !end_date) {
    return res.status(400).json({ 
      success: false, 
      error: "start_date and end_date query parameters are required" 
    });
  }

  const query = `
    SELECT 
      t.customer_id,
      c.name AS customer_name,
      c.address AS customer_address,
      c.phone AS customer_phone,
      c.milk_requirement,
      t.total_quantity,
      t.total_amount,
      t.delivery_count
    FROM (
      SELECT 
        dr.customer_id,
        SUM(dr.delivered_milk) AS total_quantity,
        SUM(dr.total_price) AS total_amount,
        COUNT(DISTINCT dr.delivery_date) AS delivery_count
      FROM daily_report_details dr
      WHERE dr.delivery_date BETWEEN ? AND ?
      GROUP BY dr.customer_id
    ) AS t
    JOIN customers c ON t.customer_id = c.customer_id
    ORDER BY c.name
  `;

  db.query(query, [start_date, end_date], (err, results) => {
    if (err) {
      return res.status(500).json({ success: false, error: err.message });
    }

    // Process and sanitize results
    const processedResults = results.map(customer => ({
      ...customer,
      total_quantity: parseFloat(customer.total_quantity || 0),
      total_amount: parseFloat(customer.total_amount || 0),
      delivery_count: parseInt(customer.delivery_count || 0)
    }));

    // Calculate grand totals
    const grandTotals = processedResults.reduce((acc, curr) => {
      return {
        total_quantity: acc.total_quantity + curr.total_quantity,
        total_amount: acc.total_amount + curr.total_amount,
        delivery_count: acc.delivery_count + curr.delivery_count
      };
    }, { total_quantity: 0, total_amount: 0, delivery_count: 0 });

    res.json({
      success: true,
      data: {
        customers: processedResults,
        grand_totals: {
          total_quantity: parseFloat(grandTotals.total_quantity.toFixed(2)),
          total_amount: parseFloat(grandTotals.total_amount.toFixed(2)),
          delivery_count: grandTotals.delivery_count
        },
        start_date,
        end_date
      }
    });
  });
});

// Get customer delivery history
router.get("/customer-delivery-history/:customer_id", (req, res) => {
  const { customer_id } = req.params;
  const { start_date, end_date } = req.query;

  if (!start_date || !end_date) {
    return res.status(400).json({ 
      success: false, 
      error: "start_date and end_date query parameters are required" 
    });
  }

  // Query to get customer details
  db.query(
    `SELECT 
      customer_id, 
      name as customer_name, 
      address as customer_address, 
      phone as customer_phone
     FROM customers
     WHERE customer_id = ?`,
    [customer_id],
    (err, customerResults) => {
      if (err) {
        return res.status(500).json({ success: false, error: err.message });
      }

      if (customerResults.length === 0) {
        return res.status(404).json({ success: false, error: "Customer not found" });
      }

      const customer = customerResults[0];

      // Query to get delivery history
      db.query(
        `SELECT 
          delivery_date,
          shift,
          delivered_milk,
          delivered_bottle_500ml,
          delivered_bottle_1l,
          price_per_liter,
          total_price
         FROM daily_report_details
         WHERE customer_id = ? 
           AND delivery_date BETWEEN ? AND ?
         ORDER BY delivery_date DESC`,
        [customer_id, start_date, end_date],
        (err, historyResults) => {
          if (err) {
            return res.status(500).json({ success: false, error: err.message });
          }

          // Calculate totals
          const totals = historyResults.reduce((acc, curr) => {
            return {
              total_milk: acc.total_milk + parseFloat(curr.delivered_milk || 0),
              total_500ml: acc.total_500ml + parseInt(curr.delivered_bottle_500ml || 0),
              total_1l: acc.total_1l + parseInt(curr.delivered_bottle_1l || 0),
              total_amount: acc.total_amount + parseFloat(curr.total_price || 0)
            };
          }, { total_milk: 0, total_500ml: 0, total_1l: 0, total_amount: 0 });

          res.json({
            success: true,
            data: {
              customer,
              deliveries: historyResults,
              totals: {
                ...totals,
                delivery_count: historyResults.length
              },
              date_range: {
                start_date,
                end_date
              }
            }
          });
        }
      );
    }
  );
});

// Get delivery info for a date and shift
router.get("/delivery-info/:date/:shift", async (req, res) => {
  try {
    const { date, shift } = req.params;

    const [results] = await pool.query(
      `SELECT 
        customer_id,
        delivered_status,
        remarks
       FROM report_edits
       WHERE report_date = ? AND shift = ?`,
      [date, shift]
    );

    res.json({ success: true, data: results });
  } catch (err) {
    console.error("Error in /delivery-info:", err);
    res.status(500).json({
      success: false,
      error: "Failed to fetch delivery information",
      details: err.message,
    });
  }
});

// Get delivery boy summary for a specific date and shift
router.get("/delivery-boy-summary/:date/:shift", async (req, res) => {
  try {
    const { date, shift } = req.params;

    // First check if there's a submitted report for this date and shift
    const [reportCheck] = await pool.query(
      `SELECT id FROM daily_reports 
       WHERE report_date = ? AND shift = ? AND status = 'Submitted'`,
      [date, shift]
    );

    if (reportCheck.length === 0) {
      return res.json({ 
        success: true, 
        data: [], 
        message: "No submitted report found for this date and shift" 
      });
    }

    // Get summary data for all delivery boys in this shift
    const [summaryResults] = await pool.query(
      `SELECT 
        drd.delivery_boy,
        SUM(drd.delivered_bottle_500ml) as total_500ml,
        SUM(drd.delivered_bottle_1l) as total_1l,
        SUM(drd.delivered_milk) as total_milk,
        COUNT(drd.customer_id) as total_customers,
        SUM(drd.total_price) as total_amount
       FROM daily_report_details drd
       JOIN daily_reports dr ON drd.report_id = dr.id
       WHERE dr.report_date = ? AND dr.shift = ?
       GROUP BY drd.delivery_boy
       ORDER BY drd.delivery_boy`,
      [date, shift]
    );

    res.json({ 
      success: true, 
      data: summaryResults,
      date,
      shift
    });

  } catch (err) {
    console.error("Error in delivery-boy-summary:", err);
    res.status(500).json({ 
      success: false, 
      error: "Failed to fetch delivery boy summary",
      details: err.message 
    });
  }
});

module.exports = router;