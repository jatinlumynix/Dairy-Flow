const express = require("express");
const { db } = require("../../db");

const router = express.Router();

// Initialize default prices if not exists
router.post("/set-default-prices", (req, res) => {
  const defaultProducts = [
    {
      product_name: "Milk",
      unit: "liter",
      price: 0,
      specific_milk_price: 0,
      gst_percentage: 0,
      sgst_percentage: 0,
      cgst_percentage: 0,
    },
    {
      product_name: "Ghee",
      unit: "kg",
      price: 0,
      gst_percentage: 0,
      sgst_percentage: 0,
      cgst_percentage: 0,
    },
    {
      product_name: "Buttermilk",
      unit: "liter",
      price: 0,
      gst_percentage: 0,
      sgst_percentage: 0,
      cgst_percentage: 0,
    },
    {
      product_name: "Butter",
      unit: "kg",
      price: 0,
      gst_percentage: 0,
      sgst_percentage: 0,
      cgst_percentage: 0,
    },
    {
      product_name: "Cheese",
      unit: "kg",
      price: 0,
      gst_percentage: 0,
      sgst_percentage: 0,
      cgst_percentage: 0,
    },
   {
      product_name: "Mattho - Rajbhog",
      unit: "kg",
      price: 0,
      gst_percentage: 5.00,
      sgst_percentage: 2.50,
      cgst_percentage: 2.50,
    },
    {
      product_name: "Mattho - American Nut",
      unit: "kg",
      price: 0,
      gst_percentage: 5.00,
      sgst_percentage: 2.50,
      cgst_percentage: 2.50,
    },
    {
      product_name: "Mattho - Kesar Elaichi",
      unit: "kg",
      price: 0,
      gst_percentage: 5.00,
      sgst_percentage: 2.50,
      cgst_percentage: 2.50,
    },
    {
      product_name: "Ice Cream - Butter Scotch",
      unit: "kg",
      price: 0,
      gst_percentage: 5.00,
      sgst_percentage: 2.50,
      cgst_percentage: 2.50,
    },
    {
      product_name: "Ice Cream - American Nut",
      unit: "kg",
      price: 0,
      gst_percentage: 5.00,
      sgst_percentage: 2.50,
      cgst_percentage: 2.50,
    },
    {
      product_name: "Ice Cream - Rajbhog",
      unit: "kg",
      price: 0,
      gst_percentage: 5.00,
      sgst_percentage: 2.50,
      cgst_percentage: 2.50,
    },
    {
      product_name: "Ice Cream - Chocolate",
      unit: "kg",
      price: 0,
      gst_percentage: 5.00,
      sgst_percentage: 2.50,
      cgst_percentage: 2.50,
    },
    {
      product_name: "Ice Cream - Kesar Badam",
      unit: "kg",
      price: 0,
      gst_percentage: 5.00,
      sgst_percentage: 2.50,
      cgst_percentage: 2.50,
    },
    {
      product_name: "Lassi",
      unit: "liter",
      price: 0,
      gst_percentage: 0,
      sgst_percentage: 0,
      cgst_percentage: 0,
    },
    {
      product_name: "Paneer",
      unit: "kg",
      price: 0,
      gst_percentage: 0,
      sgst_percentage: 0,
      cgst_percentage: 0,
    },
    {
      product_name: "Cow Dung - Chhana",
      unit: "kg",
      price: 0,
      gst_percentage: 0,
      sgst_percentage: 0,
      cgst_percentage: 0,
    },
    {
      product_name: "Gomutra Ark",
      unit: "liter",
      price: 0,
      gst_percentage: 0,
      sgst_percentage: 0,
      cgst_percentage: 0,
    },
    {
      product_name: "Nasya Ark",
      unit: "liter",
      price: 0,
      gst_percentage: 0,
      sgst_percentage: 0,
      cgst_percentage: 0,
    },
    {
      product_name: "Khatar",
      unit: "kg",
      price: 0,
      gst_percentage: 0,
      sgst_percentage: 0,
      cgst_percentage: 0,
    },
  ];

  const queries = defaultProducts.map((product) => {
    return new Promise((resolve, reject) => {
      db.query(
        `INSERT INTO products (product_name, unit, price, specific_milk_price, gst_percentage, sgst_percentage, cgst_percentage) 
         VALUES (?, ?, ?, ?, ?, ?, ?) 
         ON DUPLICATE KEY UPDATE 
           product_name = VALUES(product_name), 
           unit = VALUES(unit)`,
        [
          product.product_name,
          product.unit,
          product.price,
          product.specific_milk_price || 0,
          product.gst_percentage,
          product.sgst_percentage,
          product.cgst_percentage,
        ],
        (err, result) => {
          if (err) reject(err);
          else resolve(result);
        }
      );
    });
  });

  Promise.all(queries)
    .then(() => {
      res.json({
        success: true,
        message: "Default prices initialized successfully",
      });
    })
    .catch((err) => {
      res.status(500).json({
        success: false,
        message: "Error initializing default prices",
        error: err.message,
      });
    });
});

// Update prices and GST
router.post("/update-prices", (req, res) => {
  const products = [
    {
      name: "Milk",
      price: req.body.milk_price,
      specific_milk_price: req.body.milk_specific_price || 0,
      gst: req.body.milk_gst,
      sgst: req.body.milk_sgst,
      cgst: req.body.milk_cgst,
    },
    {
      name: "Ghee",
      price: req.body.ghee_price,
      specific_milk_price: 0, // Always 0 for non-milk products
      gst: req.body.ghee_gst,
      sgst: req.body.ghee_sgst,
      cgst: req.body.ghee_cgst,
    },
    {
      name: "Buttermilk",
      price: req.body.buttermilk_price,
      specific_milk_price: 0, // Always 0 for non-milk products
      gst: req.body.buttermilk_gst,
      sgst: req.body.buttermilk_sgst,
      cgst: req.body.buttermilk_cgst,
    },
    {
      name: "Butter",
      price: req.body.butter_price,
      specific_milk_price: 0, // Always 0 for non-milk products
      gst: req.body.butter_gst,
      sgst: req.body.butter_sgst,
      cgst: req.body.butter_cgst,
    },
    {
      name: "Cheese",
      price: req.body.cheese_price,
      specific_milk_price: 0, // Always 0 for non-milk products
      gst: req.body.cheese_gst,
      sgst: req.body.cheese_sgst,
      cgst: req.body.cheese_cgst,
    },
   {
      name: "Mattho - Rajbhog",
      price: req.body.mattho_rajbhog_price,
      specific_milk_price: 0, // Always 0 for non-milk products
      gst: req.body.mattho_rajbhog_gst,
      sgst: req.body.mattho_rajbhog_sgst,
      cgst: req.body.mattho_rajbhog_cgst,
    },
    {
      name: "Mattho - American Nut",
      price: req.body.mattho_american_nut_price,
      specific_milk_price: 0, // Always 0 for non-milk products
      gst: req.body.mattho_american_nut_gst,
      sgst: req.body.mattho_american_nut_sgst,
      cgst: req.body.mattho_american_nut_cgst,
    },
    {
      name: "Mattho - Kesar Elaichi",
      price: req.body.mattho_kesar_elaichi_price,
      specific_milk_price: 0, // Always 0 for non-milk products
      gst: req.body.mattho_kesar_elaichi_gst,
      sgst: req.body.mattho_kesar_elaichi_sgst,
      cgst: req.body.mattho_kesar_elaichi_cgst,
    },
    {
      name: "Ice Cream - Butter Scotch",
      price: req.body.ice_cream_butter_scotch_price,
      specific_milk_price: 0, // Always 0 for non-milk products
      gst: req.body.ice_cream_butter_scotch_gst,
      sgst: req.body.ice_cream_butter_scotch_sgst,
      cgst: req.body.ice_cream_butter_scotch_cgst,
    },
    {
      name: "Ice Cream - American Nut",
      price: req.body.ice_cream_american_nut_price,
      specific_milk_price: 0, // Always 0 for non-milk products
      gst: req.body.ice_cream_american_nut_gst,
      sgst: req.body.ice_cream_american_nut_sgst,
      cgst: req.body.ice_cream_american_nut_cgst,
    },
    {
      name: "Ice Cream - Rajbhog",
      price: req.body.ice_cream_rajbhog_price,
      specific_milk_price: 0, // Always 0 for non-milk products
      gst: req.body.ice_cream_rajbhog_gst,
      sgst: req.body.ice_cream_rajbhog_sgst,
      cgst: req.body.ice_cream_rajbhog_cgst,
    },
    {
      name: "Ice Cream - Chocolate",
      price: req.body.ice_cream_chocolate_price,
      specific_milk_price: 0, // Always 0 for non-milk products
      gst: req.body.ice_cream_chocolate_gst,
      sgst: req.body.ice_cream_chocolate_sgst,
      cgst: req.body.ice_cream_chocolate_cgst,
    },
    {
      name: "Ice Cream - Kesar Badam",
      price: req.body.ice_cream_kesar_badam_price,
      specific_milk_price: 0, // Always 0 for non-milk products
      gst: req.body.ice_cream_kesar_badam_gst,
      sgst: req.body.ice_cream_kesar_badam_sgst,
      cgst: req.body.ice_cream_kesar_badam_cgst,
    },
    {
      name: "Lassi",
      price: req.body.lassi_price,
      specific_milk_price: 0, // Always 0 for non-milk products
      gst: req.body.lassi_gst,
      sgst: req.body.lassi_sgst,
      cgst: req.body.lassi_cgst,
    },
    {
      name: "Paneer",
      price: req.body.paneer_price,
      specific_milk_price: 0, // Always 0 for non-milk products
      gst: req.body.paneer_gst,
      sgst: req.body.paneer_sgst,
      cgst: req.body.paneer_cgst,
    },
    {
      name: "Cow Dung - Chhana",
      price: req.body.cow_dung_chhana_price,
      specific_milk_price: 0, // Always 0 for non-milk products
      gst: req.body.cow_dung_chhana_gst,
      sgst: req.body.cow_dung_chhana_sgst,
      cgst: req.body.cow_dung_chhana_cgst,
    },
    {
      name: "Gomutra Ark",
      price: req.body.gomutra_ark_price,
      specific_milk_price: 0, // Always 0 for non-milk products
      gst: req.body.gomutra_ark_gst,
      sgst: req.body.gomutra_ark_sgst,
      cgst: req.body.gomutra_ark_cgst,
    },
    {
      name: "Nasya Ark",
      price: req.body.nasya_ark_price,
      specific_milk_price: 0, // Always 0 for non-milk products
      gst: req.body.nasya_ark_gst,
      sgst: req.body.nasya_ark_sgst,
      cgst: req.body.nasya_ark_cgst,
    },
    {
      name: "Khatar",
      price: req.body.khatar_price,
      specific_milk_price: 0, // Always 0 for non-milk products
      gst: req.body.khatar_gst,
      sgst: req.body.khatar_sgst,
      cgst: req.body.khatar_cgst,
    },
  ];

  const updatePromises = products.map((product) => {
    return new Promise((resolve, reject) => {
      // First get current values
      db.query(
        "SELECT price, specific_milk_price, gst_percentage, sgst_percentage, cgst_percentage FROM products WHERE product_name = ?",
        [product.name],
        (err, results) => {
          if (err) return reject(err);

          if (results.length === 0) {
            return reject(new Error(`Product ${product.name} not found`));
          }

          const current = results[0];

          // Insert into history if price or GST changed
          if (
            current.price != product.price ||
            current.specific_milk_price != product.specific_milk_price ||
            current.gst_percentage != product.gst ||
            current.sgst_percentage != product.sgst ||
            current.cgst_percentage != product.cgst
          ) {
            db.query(
              `INSERT INTO price_history 
               (product_name, old_price, new_price, old_specific_milk_price, new_specific_milk_price, old_gst, new_gst, old_sgst, new_sgst, old_cgst, new_cgst) 
               VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
              [
                product.name,
                current.price,
                product.price,
                current.specific_milk_price,
                product.specific_milk_price,
                current.gst_percentage,
                product.gst,
                current.sgst_percentage,
                product.sgst,
                current.cgst_percentage,
                product.cgst,
              ],
              (err, result) => {
                if (err) return reject(err);
              }
            );
          }

          // Update the product
          const specificMilkPrice = product.specific_milk_price !== undefined ? product.specific_milk_price : 0;
          db.query(
            "UPDATE products SET price = ?, specific_milk_price = ?, gst_percentage = ?, sgst_percentage = ?, cgst_percentage = ? WHERE product_name = ?",
            [
              product.price,
              specificMilkPrice,
              product.gst,
              product.sgst,
              product.cgst,
              product.name,
            ],
            (err, result) => {
              if (err) return reject(err);
              resolve(result);
            }
          );
        }
      );
    });
  });

  Promise.all(updatePromises)
    .then(() => {
      res.json({
        success: true,
        message: "Prices and GST updated successfully",
      });
    })
    .catch((err) => {
      res.status(500).json({
        success: false,
        message: "Error updating prices and GST",
        error: err.message,
      });
    });
});

// Get all prices
router.get("/get-all-prices", (req, res) => {
  db.query(
    "SELECT product_name, unit, COALESCE(price, 0) as price, COALESCE(specific_milk_price, 0) as specific_milk_price, COALESCE(gst_percentage, 0) as gst_percentage, COALESCE(sgst_percentage, 0) as sgst_percentage, COALESCE(cgst_percentage, 0) as cgst_percentage FROM products",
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

// Get price history
router.get("/price-history", (req, res) => {
  db.query(
    "SELECT * FROM price_history ORDER BY changed_at DESC LIMIT 50",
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

router.get("/get-price", (req, res) => {
  const productName = req.query.product_name;

  if (!productName) {
    return res.status(400).json({
      success: false,
      message: "Product name is required",
    });
  }

  db.query(
    "SELECT price, gst_percentage, sgst_percentage, cgst_percentage FROM products WHERE product_name = ?",
    [productName],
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
          message: "Product not found",
        });
      }

      res.json({
        success: true,
        data: results[0],
      });
    }
  );
});

module.exports = router;
