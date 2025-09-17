const express = require("express");
const dotenv = require("dotenv");
const cors = require("cors");
const path = require("path");

const adminRoutes = require("./Master panel/routes/adminRoutes.js");
const deliveryboyRoutes = require("./Master panel/routes/deliveryboy.js");
const customerRoutes = require("./Master panel/routes/customer.js");
const productRoutes = require("./Master panel/routes/ProductPrices.js");
const milkinventory = require("./Master panel/routes/milkinventory.js");
const productinventory = require("./Master panel/routes/productInventory.js");
const salesRoutes = require("./Master panel/routes/sales.js");
const dailyReportRoutes = require("./Master panel/routes/dailyReport.js");
const invoice = require("./Master panel/routes/invoice.js");
const paymentHistoryRouter = require('./Master panel/routes/paymentHistory.js');
const paymentsRoutes = require("./Master panel/routes/payments.js");

dotenv.config();

const app = express();

// Middleware for JSON request body and file size limit
app.use(express.json({ limit: '10mb' }));
app.use(express.urlencoded({ limit: '10mb', extended: true }));

// Enable CORS with specific configurations
app.use(cors());

// Serve static files from the public directory
app.use('/public', express.static(path.join(__dirname, 'Master panel', 'public')));
app.use(express.static(path.join(__dirname, '../frontend/dist')));

// Routes
app.use("/api/admin", adminRoutes);
app.use("/api/deliveryboy", deliveryboyRoutes);
app.use("/api/customer", customerRoutes);
app.use("/api/products", productRoutes);
app.use("/api/milkinventory", milkinventory);
app.use("/api/Productinventory", productinventory);
app.use("/api/sales", salesRoutes);
app.use("/api/dailyreport", dailyReportRoutes);
app.use("/api/invoice", invoice);
app.use('/api/payment-history', paymentHistoryRouter);
app.use("/api/payments", paymentsRoutes);

// Fallback for any unmatched route (serving the frontend)
app.get('*', (req, res) => {
  res.sendFile(path.join(__dirname, '../frontend/dist', 'index.html'));
});

// Error handling middleware
app.use((err, req, res, next) => {
  console.error(err.stack);
  res.status(500).json({ success: false, error: 'Something went wrong!' });
});

// Start the server and set timeout
const server = app.listen(process.env.PORT || 5005, () => {
  console.log(`Server running on port ${process.env.PORT || 5005}`);
});

server.setTimeout(600000); // 10 minutes timeout
