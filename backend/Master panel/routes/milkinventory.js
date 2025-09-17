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
    "lassi",
    "paneer",
    "cow_dung_chhana",
    "gomutra_ark",
    "nasya_ark",
    "khatar",
    // New mattho flavors
    "mattho_rajbhog",
    "mattho_american_nut",
    "mattho_kesar_elaichi",
    // New ice cream flavors
    "ice_cream_butter_scotch",
    "ice_cream_american_nut",
    "ice_cream_rajbhog",
    "ice_cream_chocolate",
    "ice_cream_kesar_badam",
  ];
}

// Add/Update Inventory (Accumulative)
router.post("/add", (req, res) => {
  const { date, shift, quantity, delivered_by_boy } = req.body;

  db.query(
    "SELECT quantity, delivered_by_boy, stock FROM milk_inventory WHERE date = ? AND shift = ?",
    [date, shift],
    (err, existingRecords) => {
      if (err) return res.json({ success: false, error: err.message });

      const inputQuantity = parseFloat(quantity);
      const inputDelivered = parseFloat(delivered_by_boy);

      let existingQuantity = 0;
      let existingDelivered = 0;
      let existingStock = 0;

      if (existingRecords.length > 0) {
        existingQuantity = parseFloat(existingRecords[0].quantity);
        existingDelivered = parseFloat(existingRecords[0].delivered_by_boy);
        existingStock = parseFloat(existingRecords[0].stock);
      }

      const updatedQuantity = existingQuantity + inputQuantity;
      const updatedDelivered = existingDelivered + inputDelivered;
      const updatedStock = updatedQuantity - updatedDelivered;

      // Insert or update the specific shift inventory
      const insertSql = `
        INSERT INTO milk_inventory (date, shift, quantity, delivered_by_boy, stock)
        VALUES (?, ?, ?, ?, ?)
        ON DUPLICATE KEY UPDATE
          quantity = VALUES(quantity),
          delivered_by_boy = VALUES(delivered_by_boy),
          stock = VALUES(stock)
      `;

      const values = [
        date,
        shift,
        updatedQuantity,
        updatedDelivered,
        updatedStock,
      ];

      db.query(insertSql, values, (err, result) => {
        if (err) return res.json({ success: false, error: err.message });

        // Get existing total stock value (shift = '')
        db.query(
          `SELECT stock FROM milk_inventory WHERE date = ? AND shift = ''`,
          [date],
          (err, totalResult) => {
            if (err) return res.json({ success: false, error: err.message });

            const totalBefore = totalResult[0]?.stock || 0;
            const totalAfter = totalBefore - existingStock + updatedStock;

            // Update total row
            const updateTotalSql = `
              INSERT INTO milk_inventory (date, shift, quantity, delivered_by_boy, stock)
              VALUES (?, '', 0, 0, ?)
              ON DUPLICATE KEY UPDATE stock = VALUES(stock)
            `;

            db.query(updateTotalSql, [date, totalAfter], (err) => {
              if (err) return res.json({ success: false, error: err.message });

              return res.json({
                success: true,
                message: `${shift} inventory updated successfully and total stock adjusted`,
                data: {
                  date,
                  shift,
                  quantity: updatedQuantity,
                  delivered_by_boy: updatedDelivered,
                  stock: updatedStock,
                  total_stock: totalAfter,
                },
              });
            });
          }
        );
      });
    }
  );
});

// Return Milk by Delivery Boy
router.post("/return", (req, res) => {
  const { date, shift, returned_quantity } = req.body;

  // Validate input
  if (
    !date ||
    !shift ||
    returned_quantity === undefined ||
    returned_quantity <= 0
  ) {
    return res.status(400).json({
      success: false,
      error:
        "Invalid input. Please provide date, shift, and a positive returned quantity.",
    });
  }

  db.query(
    "SELECT quantity, delivered_by_boy, stock FROM milk_inventory WHERE date = ? AND shift = ?",
    [date, shift],
    (err, existingRecords) => {
      if (err) return res.json({ success: false, error: err.message });

      if (existingRecords.length === 0) {
        return res.status(404).json({
          success: false,
          error: `No ${shift} shift inventory found for ${date}`,
        });
      }

      const existingRecord = existingRecords[0];
      const currentDelivered = parseFloat(existingRecord.delivered_by_boy);
      const inputReturned = parseFloat(returned_quantity);

      if (inputReturned > currentDelivered) {
        return res.status(400).json({
          success: false,
          error: `Returned quantity (${inputReturned}) cannot exceed delivered quantity (${currentDelivered})`,
        });
      }

      const updatedDelivered = currentDelivered - inputReturned;
      const updatedStock = parseFloat(existingRecord.stock) + inputReturned;

      // Update the specific shift inventory
      const updateSql = `
        UPDATE milk_inventory 
        SET delivered_by_boy = ?, stock = ?
        WHERE date = ? AND shift = ?
      `;

      db.query(
        updateSql,
        [updatedDelivered, updatedStock, date, shift],
        (err, result) => {
          if (err) return res.json({ success: false, error: err.message });

          // Get existing total stock value (shift = '')
          db.query(
            `SELECT stock FROM milk_inventory WHERE date = ? AND shift = ''`,
            [date],
            (err, totalResult) => {
              if (err) return res.json({ success: false, error: err.message });

              const totalBefore = totalResult[0]?.stock || 0;
              const totalAfter = totalBefore + inputReturned;

              // Update total row
              const updateTotalSql = `
              UPDATE milk_inventory 
              SET stock = ?
              WHERE date = ? AND shift = ''
            `;

              db.query(updateTotalSql, [totalAfter, date], (err) => {
                if (err)
                  return res.json({ success: false, error: err.message });

                return res.json({
                  success: true,
                  message: `${shift} shift inventory updated with returned milk`,
                  data: {
                    date,
                    shift,
                    quantity: existingRecord.quantity,
                    delivered_by_boy: updatedDelivered,
                    stock: updatedStock,
                    total_stock: totalAfter,
                    returned_quantity: inputReturned,
                  },
                });
              });
            }
          );
        }
      );
    }
  );
});

// Get Inventory in Date Range
router.get("/range", (req, res) => {
  const { start, end } = req.query;

  db.query(
    "SELECT * FROM milk_inventory WHERE date BETWEEN ? AND ? ORDER BY date, shift",
    [start, end],
    (err, result) => {
      if (err) return res.json({ success: false, error: err.message });
      return res.json({ success: true, data: result });
    }
  );
});

// Get range stock summary
router.get("/range-stock", (req, res) => {
  const { start, end } = req.query;

  const query = `
    SELECT 
      SUM(CASE WHEN shift = 'morning' THEN quantity ELSE 0 END) AS morning_total,
      SUM(CASE WHEN shift = 'evening' THEN quantity ELSE 0 END) AS evening_total,
      SUM(quantity) AS all_shift_total,
      SUM(delivered_by_boy) AS delivered_total,
      SUM(quantity) - SUM(delivered_by_boy) AS milk_left
    FROM milk_inventory
    WHERE date BETWEEN ? AND ? AND shift IN ('morning', 'evening')
  `;

  db.query(query, [start, end], (err, result) => {
    if (err) return res.status(500).json({ error: err.message });

    const data = result[0] || {
      morning_total: 0,
      evening_total: 0,
      all_shift_total: 0,
      delivered_total: 0,
      milk_left: 0,
    };

    res.json({
      morning_total: Number(data.morning_total),
      evening_total: Number(data.evening_total),
      all_shift_total: Number(data.all_shift_total),
      delivered_total: Number(data.delivered_total),
      milk_left: Number(data.milk_left),
    });
  });
});

// Get Inventory by Date
router.get("/:date", (req, res) => {
  const { date } = req.params;

  db.query(
    "SELECT * FROM milk_inventory WHERE date = ? ORDER BY shift",
    [date],
    (err, result) => {
      if (err) return res.json({ success: false, error: err.message });
      return res.json({ success: true, data: result });
    }
  );
});

// Get Total Stock for a Date (updated for all products)
router.get("/total/:date", (req, res) => {
  const { date } = req.params;

  db.query(
    `SELECT stock AS total_milk FROM milk_inventory WHERE date = ? AND shift = ''`,
    [date],
    (err, totalResult) => {
      if (err) return res.status(500).json({ error: "Total milk fetch error" });

      const totalMilk = totalResult[0]?.total_milk || 0;

      db.query(
        `SELECT 
          SUM(CASE WHEN shift = 'morning' THEN stock ELSE 0 END) AS morning_stock,
          SUM(CASE WHEN shift = 'evening' THEN stock ELSE 0 END) AS evening_stock
         FROM milk_inventory
         WHERE date = ? AND shift IN ('morning', 'evening')`,
        [date],
        (err, milkResult) => {
          if (err) return res.status(500).json({ error: "Milk fetch error" });

          db.query(
            `SELECT 
              ghee_total_stock, 
              buttermilk_total_stock,
              butter_total_stock,
              cheese_total_stock,
              lassi_total_stock,
              paneer_total_stock,
              cow_dung_chhana_total_stock,
              gomutra_ark_total_stock,
              nasya_ark_total_stock,
              khatar_total_stock,
              mattho_rajbhog_total_stock,
              mattho_american_nut_total_stock,
              mattho_kesar_elaichi_total_stock,
              ice_cream_butter_scotch_total_stock,
              ice_cream_american_nut_total_stock,
              ice_cream_rajbhog_total_stock,
              ice_cream_chocolate_total_stock,
              ice_cream_kesar_badam_total_stock
            FROM product_inventory WHERE date = ?`,
            [date],
            (err, productResult) => {
              if (err)
                return res.status(500).json({ error: "Product fetch error" });

              const milkData = milkResult[0] || {
                morning_stock: 0,
                evening_stock: 0,
              };

              const productData = productResult[0] || {
                ghee_total_stock: 0,
                buttermilk_total_stock: 0,
                butter_total_stock: 0,
                cheese_total_stock: 0,
                lassi_total_stock: 0,
                paneer_total_stock: 0,
                cow_dung_chhana_total_stock: 0,
                gomutra_ark_total_stock: 0,
                nasya_ark_total_stock: 0,
                khatar_total_stock: 0,
                mattho_rajbhog_total_stock: 0,
                mattho_american_nut_total_stock: 0,
                mattho_kesar_elaichi_total_stock: 0,
                ice_cream_butter_scotch_total_stock: 0,
                ice_cream_american_nut_total_stock: 0,
                ice_cream_rajbhog_total_stock: 0,
                ice_cream_chocolate_total_stock: 0,
                ice_cream_kesar_badam_total_stock: 0,
              };

              return res.json({
                success: true,
                stock: {
                  morning_milk: Number(milkData.morning_stock),
                  evening_milk: Number(milkData.evening_stock),
                  total_milk: Number(totalMilk),
                  // Basic products
                  ghee: Number(productData.ghee_total_stock),
                  buttermilk: Number(productData.buttermilk_total_stock),
                  butter: Number(productData.butter_total_stock),
                  cheese: Number(productData.cheese_total_stock),
                  lassi: Number(productData.lassi_total_stock),
                  paneer: Number(productData.paneer_total_stock),
                  cow_dung_chhana: Number(
                    productData.cow_dung_chhana_total_stock
                  ),
                  gomutra_ark: Number(productData.gomutra_ark_total_stock),
                  nasya_ark: Number(productData.nasya_ark_total_stock),
                  khatar: Number(productData.khatar_total_stock),
                  // Mattho flavors
                  mattho_rajbhog: Number(
                    productData.mattho_rajbhog_total_stock
                  ),
                  mattho_american_nut: Number(
                    productData.mattho_american_nut_total_stock
                  ),
                  mattho_kesar_elaichi: Number(
                    productData.mattho_kesar_elaichi_total_stock
                  ),
                  // Ice cream flavors
                  ice_cream_butter_scotch: Number(
                    productData.ice_cream_butter_scotch_total_stock
                  ),
                  ice_cream_american_nut: Number(
                    productData.ice_cream_american_nut_total_stock
                  ),
                  ice_cream_rajbhog: Number(
                    productData.ice_cream_rajbhog_total_stock
                  ),
                  ice_cream_chocolate: Number(
                    productData.ice_cream_chocolate_total_stock
                  ),
                  ice_cream_kesar_badam: Number(
                    productData.ice_cream_kesar_badam_total_stock
                  ),
                },
              });
            }
          );
        }
      );
    }
  );
});

// Update Daily Stocks for all products
router.post("/update-daily-stocks", (req, res) => {
  const {
    date,
    milk_total_stock,
    ghee_total_stock,
    buttermilk_total_stock,
    butter_total_stock,
    cheese_total_stock,
    lassi_total_stock,
    paneer_total_stock,
    cow_dung_chhana_total_stock,
    gomutra_ark_total_stock,
    nasya_ark_total_stock,
    khatar_total_stock,
    // New mattho flavors
    mattho_rajbhog_total_stock,
    mattho_american_nut_total_stock,
    mattho_kesar_elaichi_total_stock,
    // New ice cream flavors
    ice_cream_butter_scotch_total_stock,
    ice_cream_american_nut_total_stock,
    ice_cream_rajbhog_total_stock,
    ice_cream_chocolate_total_stock,
    ice_cream_kesar_badam_total_stock,
  } = req.body;

  if (!date) {
    return res.status(400).json({
      success: false,
      error: "Date is required",
    });
  }

  db.beginTransaction((err) => {
    if (err)
      return res
        .status(500)
        .json({ success: false, error: "Transaction failed to start" });

    // Update milk stock if provided
    if (milk_total_stock !== undefined) {
      const updateMilkSql = `
        UPDATE milk_inventory 
        SET stock = ?
        WHERE date = ? AND shift = ''
      `;

      db.query(updateMilkSql, [milk_total_stock, date], (err, milkResult) => {
        if (err) {
          return db.rollback(() => {
            res
              .status(500)
              .json({
                success: false,
                error: "Milk stock update failed: " + err.message,
              });
          });
        }

        if (milkResult.affectedRows === 0) {
          return db.rollback(() => {
            res.status(404).json({
              success: false,
              error:
                "No total milk entry found for this date. Please add milk data first.",
            });
          });
        }
      });
    }

    // Update all product stocks
    const updateProductsSql = `
      UPDATE product_inventory 
      SET 
        ghee_total_stock = ?,
        buttermilk_total_stock = ?,
        butter_total_stock = ?,
        cheese_total_stock = ?,
        lassi_total_stock = ?,
        paneer_total_stock = ?,
        cow_dung_chhana_total_stock = ?,
        gomutra_ark_total_stock = ?,
        nasya_ark_total_stock = ?,
        khatar_total_stock = ?,
        mattho_rajbhog_total_stock = ?,
        mattho_american_nut_total_stock = ?,
        mattho_kesar_elaichi_total_stock = ?,
        ice_cream_butter_scotch_total_stock = ?,
        ice_cream_american_nut_total_stock = ?,
        ice_cream_rajbhog_total_stock = ?,
        ice_cream_chocolate_total_stock = ?,
        ice_cream_kesar_badam_total_stock = ?
      WHERE date = ?
    `;

    const productParams = [
      ghee_total_stock || 0,
      buttermilk_total_stock || 0,
      butter_total_stock || 0,
      cheese_total_stock || 0,
      lassi_total_stock || 0,
      paneer_total_stock || 0,
      cow_dung_chhana_total_stock || 0,
      gomutra_ark_total_stock || 0,
      nasya_ark_total_stock || 0,
      khatar_total_stock || 0,
      mattho_rajbhog_total_stock || 0,
      mattho_american_nut_total_stock || 0,
      mattho_kesar_elaichi_total_stock || 0,
      ice_cream_butter_scotch_total_stock || 0,
      ice_cream_american_nut_total_stock || 0,
      ice_cream_rajbhog_total_stock || 0,
      ice_cream_chocolate_total_stock || 0,
      ice_cream_kesar_badam_total_stock || 0,
      date,
    ];

    db.query(updateProductsSql, productParams, (err, productResult) => {
      if (err) {
        return db.rollback(() => {
          res
            .status(500)
            .json({
              success: false,
              error: "Product stock update failed: " + err.message,
            });
        });
      }

      if (productResult.affectedRows === 0) {
        // If no product entry exists, create one
        const createProductsSql = `
          INSERT INTO product_inventory (
            date,
            ghee_total_stock,
            buttermilk_total_stock,
            butter_total_stock,
            cheese_total_stock,
            lassi_total_stock,
            paneer_total_stock,
            cow_dung_chhana_total_stock,
            gomutra_ark_total_stock,
            nasya_ark_total_stock,
            khatar_total_stock,
            mattho_rajbhog_total_stock,
            mattho_american_nut_total_stock,
            mattho_kesar_elaichi_total_stock,
            ice_cream_butter_scotch_total_stock,
            ice_cream_american_nut_total_stock,
            ice_cream_rajbhog_total_stock,
            ice_cream_chocolate_total_stock,
            ice_cream_kesar_badam_total_stock
          ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
        `;

        db.query(createProductsSql, productParams, (err, createResult) => {
          if (err) {
            return db.rollback(() => {
              res
                .status(500)
                .json({
                  success: false,
                  error: "Product stock creation failed: " + err.message,
                });
            });
          }

          db.commit((err) => {
            if (err) {
              return db.rollback(() => {
                res
                  .status(500)
                  .json({
                    success: false,
                    error: "Commit failed: " + err.message,
                  });
              });
            }

            res.json({
              success: true,
              message: "Daily stocks updated successfully (new entry created)",
              updated: {
                date,
                milk_total_stock,
                ghee_total_stock,
                buttermilk_total_stock,
                butter_total_stock,
                cheese_total_stock,
                lassi_total_stock,
                paneer_total_stock,
                cow_dung_chhana_total_stock,
                gomutra_ark_total_stock,
                nasya_ark_total_stock,
                khatar_total_stock,
                mattho_rajbhog_total_stock,
                mattho_american_nut_total_stock,
                mattho_kesar_elaichi_total_stock,
                ice_cream_butter_scotch_total_stock,
                ice_cream_american_nut_total_stock,
                ice_cream_rajbhog_total_stock,
                ice_cream_chocolate_total_stock,
                ice_cream_kesar_badam_total_stock,
              },
            });
          });
        });
      } else {
        db.commit((err) => {
          if (err) {
            return db.rollback(() => {
              res
                .status(500)
                .json({
                  success: false,
                  error: "Commit failed: " + err.message,
                });
            });
          }

          res.json({
            success: true,
            message: "Daily stocks updated successfully",
            updated: {
              date,
              milk_total_stock,
              ghee_total_stock,
              buttermilk_total_stock,
              butter_total_stock,
              cheese_total_stock,
              lassi_total_stock,
              paneer_total_stock,
              cow_dung_chhana_total_stock,
              gomutra_ark_total_stock,
              nasya_ark_total_stock,
              khatar_total_stock,
              mattho_rajbhog_total_stock,
              mattho_american_nut_total_stock,
              mattho_kesar_elaichi_total_stock,
              ice_cream_butter_scotch_total_stock,
              ice_cream_american_nut_total_stock,
              ice_cream_rajbhog_total_stock,
              ice_cream_chocolate_total_stock,
              ice_cream_kesar_badam_total_stock,
            },
          });
        });
      }
    });
  });
});

module.exports = router;
