const express = require("express");
const { db } = require("../../db");

const router = express.Router();

// Helper function to get all product fields
function getAllProductFields() {
  return [
    "ghee",
    "buttermilk",
    "butter",
    "cheese",
    "mattho_rajbhog",
    "mattho_american_nut",
    "mattho_kesar_elaichi",
    "ice_cream_butter_scotch",
    "ice_cream_american_nut",
    "ice_cream_rajbhog",
    "ice_cream_chocolate",
    "ice_cream_kesar_badam",
    "lassi",
    "paneer",
    "cow_dung_chhana",
    "gomutra_ark",
    "nasya_ark",
    "khatar",
  ];
}

// Helper function to generate SQL update strings
function generateUpdateSQL(fields) {
  const quantityUpdates = fields
    .map((field) => `${field}_quantity = ?`)
    .join(", ");
  const stockUpdates = fields
    .map((field) => `${field}_total_stock = ?`)
    .join(", ");
  return { quantityUpdates, stockUpdates };
}

// Helper function to generate SQL insert strings
function generateInsertSQL(fields) {
  const columns = fields
    .map((field) => `${field}_quantity, ${field}_total_stock`)
    .join(", ");
  const placeholders = fields.map(() => "?, ?").join(", ");
  return { columns, placeholders };
}

// Add inventory for all products with decimal support
router.post("/add-inventory", (req, res) => {
  const { date, ...quantities } = req.body;

  if (!date) return res.status(400).json({ error: "Date is required" });

  const productFields = getAllProductFields();

  // Prepare quantity values with defaults and parse as floats
  const quantityValues = productFields.map(
    (field) => parseFloat(quantities[`${field}_quantity`]) || 0
  );

  db.query(
    "SELECT * FROM product_inventory WHERE date = ?",
    [date],
    (err, existingResults) => {
      if (err) return res.status(500).json({ error: "Internal server error" });

      if (existingResults.length > 0) {
        const existing = existingResults[0];

        // Calculate updated quantities and stocks with decimal precision
        const updatedQuantities = productFields.map(
          (field, i) =>
            parseFloat(existing[`${field}_quantity`]) +
            parseFloat(quantityValues[i] || 0)
        );

        const updatedStocks = productFields.map(
          (field, i) =>
            parseFloat(existing[`${field}_total_stock`]) +
            parseFloat(quantityValues[i] || 0)
        );

        const { quantityUpdates, stockUpdates } =
          generateUpdateSQL(productFields);

        const updateQuery = `
          UPDATE product_inventory 
          SET ${quantityUpdates}, ${stockUpdates} 
          WHERE date = ?
        `;

        const updateParams = [...updatedQuantities, ...updatedStocks, date];

        db.query(updateQuery, updateParams, (err) => {
          if (err)
            return res.status(500).json({ error: "Internal server error" });

          updateSubsequentStocks(date, updatedStocks, res);
        });
      } else {
        // No existing inventory for date, so get last available stock
        const lastStockFields = productFields
          .map((field) => `${field}_total_stock`)
          .join(", ");

        db.query(
          `SELECT ${lastStockFields} FROM product_inventory WHERE date < ? ORDER BY date DESC LIMIT 1`,
          [date],
          (err, lastResults) => {
            if (err)
              return res.status(500).json({ error: "Internal server error" });

            const lastStocks = lastResults.length ? lastResults[0] : {};

            // Calculate new stocks by adding quantities to last stocks with decimal precision
            const newStocks = productFields.map((field, i) => {
              const lastStock =
                parseFloat(lastStocks[`${field}_total_stock`]) || 0;
              const quantity = parseFloat(quantityValues[i]) || 0;
              return lastStock + quantity;
            });

            const { columns, placeholders } = generateInsertSQL(productFields);

            const insertQuery = `
              INSERT INTO product_inventory 
              (date, ${columns}) 
              VALUES (?, ${placeholders})
            `;

            // Flatten the arrays: date followed by interleaved quantities and stocks
            const insertParams = [date];
            productFields.forEach((field, i) => {
              insertParams.push(quantityValues[i]);
              insertParams.push(newStocks[i]);
            });

            db.query(insertQuery, insertParams, (err) => {
              if (err)
                return res.status(500).json({ error: "Internal server error" });

              updateSubsequentStocks(date, newStocks, res);
            });
          }
        );
      }
    }
  );
});

// Helper function to update subsequent inventory records with decimal support
function updateSubsequentStocks(currentDate, currentStocks, res) {
  const productFields = getAllProductFields();

  db.query(
    `SELECT id, date, ${productFields.map((f) => `${f}_quantity`).join(", ")} 
     FROM product_inventory WHERE date > ? ORDER BY date ASC`,
    [currentDate],
    (err, subsequentRecords) => {
      if (err) {
        console.error("Error fetching subsequent records:", err);
        return res.status(500).json({ error: "Internal server error" });
      }

      if (subsequentRecords.length === 0) {
        const responseObj = { message: "Inventory updated successfully" };
        productFields.forEach((field, i) => {
          responseObj[`${field}_total_stock`] = currentStocks[i];
        });
        return res.json(responseObj);
      }

      let lastStocks = [...currentStocks];
      let updatePromises = [];

      subsequentRecords.forEach((record) => {
        updatePromises.push(
          new Promise((resolve, reject) => {
            // Calculate new stocks by adding the day's quantities to the previous day's stocks
            const newStocks = productFields.map((field, i) => {
              const quantity = parseFloat(record[`${field}_quantity`]) || 0;
              return parseFloat(lastStocks[i]) + quantity;
            });

            const updateFields = productFields
              .map((f) => `${f}_total_stock = ?`)
              .join(", ");

            db.query(
              `UPDATE product_inventory SET ${updateFields} WHERE id = ?`,
              [...newStocks, record.id],
              (err) => {
                if (err) return reject(err);
                lastStocks = newStocks;
                resolve();
              }
            );
          })
        );
      });

      Promise.all(updatePromises)
        .then(() => {
          const responseObj = { message: "Inventory updated successfully" };
          productFields.forEach((field, i) => {
            responseObj[`${field}_total_stock`] = currentStocks[i];
          });
          res.json(responseObj);
        })
        .catch((err) => {
          console.error("Error updating subsequent records:", err);
          res.status(500).json({ error: "Internal server error" });
        });
    }
  );
}

// Get Last Inventory Entry (for stock reference) with decimal support
router.get("/inventory/last", (req, res) => {
  const productFields = getAllProductFields();
  const stockFields = productFields.map((f) => `${f}_total_stock`).join(", ");

  db.query(
    `SELECT ${stockFields} FROM product_inventory ORDER BY date DESC LIMIT 1`,
    (err, results) => {
      if (err) {
        console.error("Error fetching last inventory:", err);
        return res.status(500).json({ error: "Internal server error" });
      }

      if (results.length === 0) {
        return res.status(404).json({ message: "No previous stock available" });
      }

      // Convert all stock values to numbers with decimal support
      const response = {};
      productFields.forEach((field) => {
        response[`${field}_total_stock`] =
          parseFloat(results[0][`${field}_total_stock`]) || 0;
      });

      res.json(response);
    }
  );
});

// Get Inventory for a Specific Date with decimal support
router.get("/inventory/:date", (req, res) => {
  const { date } = req.params;
  const productFields = getAllProductFields();
  const allFields = productFields.flatMap((f) => [
    `${f}_quantity`,
    `${f}_total_stock`,
  ]);

  db.query(
    `SELECT ${allFields.join(", ")} FROM product_inventory WHERE date = ?`,
    [date],
    (err, results) => {
      if (err) {
        console.error("Error fetching inventory:", err);
        return res.status(500).json({ error: "Internal server error" });
      }

      if (results.length === 0) {
        return res
          .status(404)
          .json({ message: "No inventory found for this date" });
      }

      // Convert all numeric fields to numbers with decimal support
      const response = {};
      allFields.forEach((field) => {
        response[field] = parseFloat(results[0][field]) || 0;
      });

      res.json(response);
    }
  );
});

// Get inventory for a date range with decimal support
router.get("/inventory-range", (req, res) => {
  const { start, end } = req.query;
  const productFields = getAllProductFields();
  const allFields = [
    "date",
    ...productFields.flatMap((f) => [`${f}_quantity`, `${f}_total_stock`]),
  ];

  db.query(
    `SELECT ${allFields.join(
      ", "
    )} FROM product_inventory WHERE date BETWEEN ? AND ? ORDER BY date`,
    [start, end],
    (err, results) => {
      if (err)
        return res.status(500).json({ success: false, error: err.message });

      // Convert all numeric fields to numbers with decimal support
      const data = results.map((row) => {
        const converted = { date: row.date };
        productFields.forEach((field) => {
          converted[`${field}_quantity`] =
            parseFloat(row[`${field}_quantity`]) || 0;
          converted[`${field}_total_stock`] =
            parseFloat(row[`${field}_total_stock`]) || 0;
        });
        return converted;
      });

      return res.json({ success: true, data });
    }
  );
});

// Get product range stock summary with decimal support
router.get("/range-stock", (req, res) => {
  const { start, end } = req.query;
  const productFields = getAllProductFields();
  const sumFields = productFields
    .map((f) => `SUM(${f}_quantity) AS ${f}_total`)
    .join(", ");

  const query = `
    SELECT 
      ${sumFields}
    FROM product_inventory
    WHERE date BETWEEN ? AND ?
  `;

  db.query(query, [start, end], (err, result) => {
    if (err) return res.status(500).json({ error: err.message });

    const data = result[0] || {};

    // Convert all sum fields to numbers with decimal support
    const response = {};
    productFields.forEach((field) => {
      response[`${field}_total`] = parseFloat(data[`${field}_total`]) || 0;
    });

    res.json(response);
  });
});

module.exports = router;
