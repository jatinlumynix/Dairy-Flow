const express = require("express");
const router = express.Router();
const { pool } = require("../../db");
const PDFDocument = require("pdfkit");
const fs = require("fs");
const path = require("path");

// Check if invoices already exist for a date range
router.get("/check-existing", async (req, res) => {
  const { start_date, end_date } = req.query;

  try {
    const [existingInvoices] = await pool.query(
      `SELECT COUNT(*) as count FROM invoices 
       WHERE from_date = ? AND to_date = ?`,
      [start_date, end_date]
    );
    res.json({ exists: existingInvoices[0].count > 0 });
  } catch (error) {
    console.error("Error checking existing invoices:", error);
    res.status(500).json({
      success: false,
      error: error.message,
    });
  }
});

router.get("/existing-periods", async (req, res) => {
  try {
    const [periods] = await pool.query(
      `SELECT DISTINCT from_date, to_date 
       FROM invoices 
       ORDER BY from_date DESC`
    );
    res.json({ periods });
  } catch (error) {
    console.error("Error fetching existing invoice periods:", error);
    res.status(500).json({
      success: false,
      error: error.message,
    });
  }
});

// Check for overlapping invoice periods
router.get("/check-overlap", async (req, res) => {
  const { start_date, end_date } = req.query;

  try {
    const [existingInvoices] = await pool.query(
      `SELECT COUNT(*) as count FROM invoices 
       WHERE (from_date <= ? AND to_date >= ?) 
          OR (from_date <= ? AND to_date >= ?) 
          OR (from_date >= ? AND to_date <= ?)`,
      [end_date, start_date, start_date, end_date, start_date, end_date]
    );

    res.json({ exists: existingInvoices[0].count > 0 });
  } catch (error) {
    console.error("Error checking existing invoices:", error);
    res.status(500).json({
      success: false,
      error: error.message,
    });
  }
});

router.post("/generate-bulk", async (req, res) => {
  const { from_date, to_date } = req.body;

  if (!from_date || !to_date) {
    return res.status(400).json({
      success: false,
      error: "Both from_date and to_date are required",
    });
  }

  try {
    const fromDate = new Date(from_date);
    const toDate = new Date(to_date);

    if (isNaN(fromDate.getTime())) {
      return res.status(400).json({
        success: false,
        error: "Invalid start date format",
      });
    }

    if (isNaN(toDate.getTime())) {
      return res.status(400).json({
        success: false,
        error: "Invalid end date format",
      });
    }

    if (fromDate > toDate) {
      return res.status(400).json({
        success: false,
        error: "Start date cannot be after end date",
      });
    }

    // Check if invoices already exist for this period
    const [existingInvoices] = await pool.query(
      `SELECT COUNT(*) as count FROM invoices 
       WHERE from_date = ? AND to_date = ?`,
      [from_date, to_date]
    );

    if (existingInvoices[0].count > 0) {
      return res.status(400).json({
        success: false,
        error: "Invoices already generated for this period",
      });
    }

    // Start transaction
    const connection = await pool.getConnection();
    await connection.beginTransaction();

    try {
      // Get all customers with consumption data and shift information
      const [customers] = await connection.query(
        `SELECT 
          drd.customer_id,
          MAX(c.name) as customer_name,
          MAX(c.address) as customer_address,
          MAX(c.phone) as customer_phone,
          SUM(drd.delivered_milk) as total_quantity,
          SUM(drd.total_price) as total_amount,
          COUNT(DISTINCT DATE(drd.delivery_date)) as delivery_count,
          GROUP_CONCAT(DISTINCT c.shift) as shifts,
          COALESCE(MAX(cb.current_balance), 0) as previous_balance,
          COALESCE(MAX(c.credit_balance), 0) as credit_balance
        FROM daily_report_details drd
        JOIN customers c ON drd.customer_id = c.customer_id
        LEFT JOIN customer_balance cb ON drd.customer_id = cb.customer_id
        WHERE drd.delivery_date BETWEEN ? AND ?
        GROUP BY drd.customer_id
        HAVING SUM(drd.delivered_milk) > 0
        ORDER BY MAX(c.name)
        LIMIT 800`,
        [from_date, to_date]
      );

      if (customers.length === 0) {
        await connection.rollback();
        connection.release();
        return res.status(400).json({
          success: false,
          error: "No delivery data found for the selected period",
        });
      }

      const generatedInvoices = [];
      const year = new Date().getFullYear().toString().slice(-2);
      const month = (new Date().getMonth() + 1).toString().padStart(2, "0");
      const prefix = `${year}${month}`;

      // Get the last invoice number for this prefix
      const [lastInvoice] = await connection.query(
        "SELECT invoice_number FROM invoices WHERE invoice_number LIKE ? ORDER BY invoice_id DESC LIMIT 1",
        [`${prefix}%`]
      );

      let sequence = 1;
      if (lastInvoice.length > 0) {
        const lastNumber = lastInvoice[0].invoice_number;
        sequence = parseInt(lastNumber.slice(-4)) + 1;
      }

      const batchSize = 30;
      const totalBatches = Math.ceil(customers.length / batchSize);

      for (let batch = 0; batch < totalBatches; batch++) {
        const startIdx = batch * batchSize;
        const endIdx = Math.min((batch + 1) * batchSize, customers.length);
        const batchCustomers = customers.slice(startIdx, endIdx);

        for (const customer of batchCustomers) {
          try {
            const hasBothShifts =
              customer.shifts &&
              customer.shifts.includes("Morning") &&
              customer.shifts.includes("Evening");

            const adjustedQuantity = hasBothShifts
              ? Number(customer.total_quantity) / 2
              : Number(customer.total_quantity);

            const adjustedAmount = hasBothShifts
              ? Number(customer.total_amount) / 2
              : Number(customer.total_amount);

            const previousBalance = Number(customer.previous_balance) || 0;
            const totalAmountWithBalance = adjustedAmount + previousBalance;
            const unitPrice =
              adjustedQuantity > 0 ? adjustedAmount / adjustedQuantity : 0;

            // Generate invoice number
            const invoiceNumber = `${prefix}${sequence
              .toString()
              .padStart(4, "0")}`;
            sequence++;

            // Save invoice to database (main invoices table)
            const [result] = await connection.query(
              `INSERT INTO invoices 
              (invoice_number, customer_id, from_date, to_date, total_quantity, 
               total_amount, delivery_count, previous_balance, total_amount_with_balance, has_both_shifts)
              VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
              [
                invoiceNumber,
                customer.customer_id,
                from_date,
                to_date,
                adjustedQuantity,
                adjustedAmount,
                customer.delivery_count,
                previousBalance,
                totalAmountWithBalance,
                hasBothShifts ? 1 : 0,
              ]
            );

            // Save complete invoice data to new invoice_data table
            await connection.query(
              `INSERT INTO invoice_data 
              (invoice_number, customer_id, customer_name, customer_address, customer_phone,
               from_date, to_date, total_quantity, unit_price, total_amount,
               previous_balance, total_amount_with_balance, delivery_count, shifts, has_both_shifts)
              VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
              [
                invoiceNumber,
                customer.customer_id,
                customer.customer_name,
                customer.customer_address,
                customer.customer_phone,
                from_date,
                to_date,
                adjustedQuantity,
                unitPrice,
                adjustedAmount,
                previousBalance,
                totalAmountWithBalance,
                customer.delivery_count,
                customer.shifts,
                hasBothShifts ? 1 : 0,
              ]
            );

            generatedInvoices.push({
              invoiceNumber,
              name: customer.customer_name,
              totalQuantity: adjustedQuantity,
              totalAmount: adjustedAmount,
              previousBalance: previousBalance,
              totalAmountWithBalance: totalAmountWithBalance,
              hasBothShifts: hasBothShifts,
            });
          } catch (error) {
            console.error(
              `Error generating invoice for customer ${customer.customer_id}:`,
              error
            );
          }
        }

        if (batch < totalBatches - 1) {
          await new Promise((resolve) => setTimeout(resolve, 1000));
        }
      }

      await connection.commit();
      connection.release();

      res.json({
        success: true,
        generatedInvoices,
        message: `Successfully processed ${generatedInvoices.length} invoices out of ${customers.length} customers`,
      });
    } catch (error) {
      await connection.rollback();
      connection.release();
      console.error("Transaction error:", error);
      res.status(500).json({
        success: false,
        error: "Transaction failed: " + error.message,
      });
    }
  } catch (error) {
    console.error("Error generating bulk invoices:", error);
    res.status(500).json({
      success: false,
      error: error.message,
    });
  }
});

// Generate PDF on demand — aligned "Total" with Online Payment + English notes
router.get("/generate-pdf/:invoice_number", async (req, res) => {
  const { invoice_number } = req.params;

  try {
    // Get invoice data from database
    const [invoiceData] = await pool.query(
      `SELECT * FROM invoice_data WHERE invoice_number = ?`,
      [invoice_number]
    );
    if (invoiceData.length === 0) {
      return res.status(404).json({ success: false, error: "Invoice data not found" });
    }

    const invoice = invoiceData[0];

    // Convert numeric fields to numbers
    const processedInvoice = {
      ...invoice,
      total_quantity: Number(invoice.total_quantity) || 0,
      total_amount: Number(invoice.total_amount) || 0, // Subtotal
      previous_balance: Number(invoice.previous_balance) || 0,
      total_amount_with_balance: Number(invoice.total_amount_with_balance) || 0, // Total
      unit_price: Number(invoice.unit_price) || 0,
    };

    // ---------- CONFIG ----------
    const PAGE_MARGIN = 24;
    const PANEL_HEIGHT = 380;       // two panels on one page
    const PANEL_GAP = 20;
    const BORDER_RADIUS = 6;
    const LINE_GRAY = "#cfcfcf";
    const TEXT_GRAY = "#333333";
    const ACCENT = "#d2a34a";
    // ----------------------------

    // Helpers
    const INR = (n) =>
      (isNaN(n) ? 0 : n).toLocaleString("en-IN", {
        style: "currency",
        currency: "INR",
        minimumFractionDigits: 2,
      });
    const safe = (v) => (v == null ? "" : String(v));

    const drawLabel = (doc, label, value, x, y, opts = {}) => {
      const gap = opts.gap ?? 6;
      const labelW = opts.labelW ?? 70;
      const w = opts.w ?? 220;
      doc.font("Helvetica-Bold").fontSize(opts.fontSize ?? 10).fillColor(TEXT_GRAY);
      doc.text(label, x, y, { width: labelW, continued: true });
      doc.font("Helvetica").text(value, x + labelW + gap, y, { width: w - labelW - gap });
      return y + (opts.lineGap ?? 16);
    };

    const drawHRule = (doc, x1, x2, y) => {
      doc.save().moveTo(x1, y).lineTo(x2, y).lineWidth(0.8).strokeColor(LINE_GRAY).stroke().restore();
    };

    const drawPanelBorder = (doc, x, y, w, h) => {
      doc.save().lineWidth(1).roundedRect(x, y, w, h, BORDER_RADIUS).strokeColor(LINE_GRAY).stroke().restore();
    };

    const pdfDoc = new PDFDocument({
      size: "A4",
      margin: PAGE_MARGIN,
      layout: "portrait",
    });

    // Headers
    res.setHeader("Content-Type", "application/pdf");
    res.setHeader("Content-Disposition", `inline; filename="${invoice_number}.pdf"`);
    pdfDoc.pipe(res);

    const pageW = pdfDoc.page.width;
    const pageH = pdfDoc.page.height;
    const contentW = pageW - PAGE_MARGIN * 2;
    const panelW = contentW;

    const logoPath = path.join(__dirname, "../public/dairyflowlogo.png");

    function drawInvoicePanel(topY) {
      const leftX = PAGE_MARGIN;
      const rightX = PAGE_MARGIN + panelW;

      // Border
      drawPanelBorder(pdfDoc, leftX, topY, panelW, PANEL_HEIGHT);

      // Header
      const headerPad = 16;
      const headerTop = topY + headerPad;
      const headerLeft = leftX + headerPad;
      const headerRight = rightX - headerPad;

      if (fs.existsSync(logoPath)) {
        pdfDoc.image(logoPath, headerLeft, headerTop, { width: 140 });
      }

      pdfDoc.font("Helvetica-Bold").fontSize(20).fillColor(TEXT_GRAY)
        .text("INVOICE", leftX, headerTop + 8, { width: panelW, align: "center" });

      // Company info (right)
      const companyW = 230;
      const companyX = headerRight - companyW;
      const companyY = headerTop;
      pdfDoc.font("Helvetica").fontSize(10).fillColor(TEXT_GRAY)
        .text("+91 9081411182", companyX, companyY, { width: companyW, align: "right" })
        .text("www.dairyflow.in", companyX, companyY + 14, { width: companyW, align: "right" })
        .text("dairyflow@gmail.com", companyX, companyY + 28, { width: companyW, align: "right" })
        .text("Motera Gam, Sabarmati,", companyX, companyY + 42, { width: companyW, align: "right" })
        .text("Ahmedabad-380005", companyX, companyY + 56, { width: companyW, align: "right" });

      drawHRule(pdfDoc, leftX + 10, rightX - 10, headerTop + 90);

      // Bill-to (left) & Invoice details (right)
      const bodyTop = headerTop + 100;
      const colGap = 20;
      const leftColX = leftX + 16;
      const rightColX = leftX + panelW / 2 + colGap;
      const colW = panelW / 2 - colGap - 16;

      // Left labels
      let yLeft = bodyTop;
      pdfDoc.font("Helvetica-Bold").fontSize(11).fillColor(TEXT_GRAY).text("Name:", leftColX, yLeft);
      pdfDoc.font("Helvetica").fontSize(11).text(` ${safe(processedInvoice.customer_name)}`, leftColX + 48, yLeft);
      yLeft += 18;
      pdfDoc.font("Helvetica-Bold").text("Address:", leftColX, yLeft);
      pdfDoc.font("Helvetica").text(` ${safe(processedInvoice.customer_address).replace(/_/g, " ")}`, leftColX + 58, yLeft, { width: colW - 58 });
      yLeft += 18;
      pdfDoc.font("Helvetica-Bold").text("Customer.No:", leftColX, yLeft);
      pdfDoc.font("Helvetica").text(` ${safe(processedInvoice.customer_id)}`, leftColX + 92, yLeft);

      // Right labels
      let yRight = bodyTop;
      yRight = drawLabel(pdfDoc, "Date:", new Date().toLocaleDateString("en-IN"), rightColX, yRight, { w: colW, labelW: 40, fontSize: 11, lineGap: 18 });
      yRight = drawLabel(pdfDoc, "Bill.No:", safe(processedInvoice.invoice_number), rightColX, yRight, { w: colW, labelW: 50, fontSize: 11, lineGap: 18 });

      // Table
      const tableTop = bodyTop + 60;
      drawHRule(pdfDoc, leftX + 10, rightX - 10, tableTop - 10);
      pdfDoc.font("Helvetica-Bold").fontSize(10);
      const col1X = leftX + 16;
      const col2X = col1X + 220;
      const col3X = col2X + 120;
      const col4X = col3X + 120;
      pdfDoc.text("Item", col1X, tableTop);
      pdfDoc.text("Quantity", col2X, tableTop, { width: 50, align: "right" });
      pdfDoc.text("Unit Price", col3X, tableTop, { width: 50, align: "right" });
      pdfDoc.text("Total", col4X, tableTop, { width: 50, align: "right" });
      drawHRule(pdfDoc, leftX + 10, rightX - 10, tableTop + 14);

      // Row
      const rowY = tableTop + 22;
      pdfDoc.font("Helvetica").fontSize(10);
      pdfDoc.text("Milk", col1X, rowY);
      pdfDoc.text(processedInvoice.total_quantity.toFixed(2), col2X, rowY, { width: 50, align: "right" });
      pdfDoc.text(processedInvoice.unit_price.toFixed(2), col3X, rowY, { width: 50, align: "right" });
      pdfDoc.text(processedInvoice.total_amount.toFixed(2), col4X, rowY, { width: 50, align: "right" });

      // Optional previous balance
      let sumTop = rowY + 24;
      if (processedInvoice.previous_balance > 0) {
        pdfDoc.font("Helvetica").text("Previous Balance", col3X, sumTop, { width: 100, align: "right" });
        pdfDoc.text(processedInvoice.previous_balance.toFixed(2), col4X, sumTop, { width: 80, align: "right" });
        sumTop += 18;
      }

      // Subtotal
      drawHRule(pdfDoc, leftX + 10, rightX - 10, sumTop + 6);
      pdfDoc.font("Helvetica-Bold").text("Subtotal", col3X, sumTop + 14, { width: 50, align: "right" });
      pdfDoc.font("Helvetica").text(processedInvoice.total_amount.toFixed(2), col4X, sumTop + 14, { width: 50, align: "right" });

      // Payment section
      const payTop = sumTop + 30;
      pdfDoc.font("Helvetica-Bold").fontSize(11).text("PAYMENT METHOD", col1X, payTop);
      pdfDoc.font("Helvetica").fontSize(10);
      let py = payTop + 16;
      pdfDoc.text("Baroda Gujarat Gramin Bank", col1X, py); py += 16;
      pdfDoc.text("Account No.: 74781050133", col1X, py);   py += 16;
      pdfDoc.text("Account Type: Current Account", col1X, py); py += 16;
      pdfDoc.text("IFSC Code: BARDBGGBXX", col1X, py);       py += 16;
      pdfDoc.text("Branch: Chandkheda", col1X, py);

      // Online payment (right)
      const onlineY = payTop;
      pdfDoc.font("Helvetica-Bold").fontSize(11).text("Online Payment", col2X, onlineY, { width: 180, align: "left" });
      pdfDoc.font("Helvetica").fontSize(10).text("Google Pay : 6355818873", col2X, onlineY + 18, { width: 180, align: "left" });

      // ===== Total aligned with Online Payment (same baseline as GPay row) =====
      const totalY = onlineY + 18;  // align with "Google Pay" line

      pdfDoc.font("Helvetica-Bold").fontSize(12).fillColor(TEXT_GRAY)
        .text("Total", rightX - 180, totalY, { width: 80, align: "left" });

      const totalStr = INR(processedInvoice.total_amount_with_balance);
      const totalFontSize = 14;
      pdfDoc.font("Helvetica-Bold").fontSize(totalFontSize);
      const totalTextWidth = pdfDoc.widthOfString(totalStr);
      const totalRightEdge = rightX - 24; // inside border
      const totalX = Math.max(rightX - 180 + 90, totalRightEdge - totalTextWidth);
      pdfDoc.text(totalStr, totalX, totalY - 2); // -2 for optical alignment with label

      // ===== English notes — safely inside the panel =====
      const notesBottomPadding = 20;
      const notesY = topY + PANEL_HEIGHT - notesBottomPadding - 20;
      pdfDoc.font("Helvetica").fontSize(9).fillColor(TEXT_GRAY)
        .text("Make cheque payable to: DAIRY FLOW", leftX, notesY, { width: panelW, align: "center" })
        .text("We kindly request you to obtain your monthly milk payment between the 1st and 7th of each month.", leftX, notesY + 14, { width: panelW, align: "center" });

      // ----- golden accent above signature -----
      const signTextY = topY + PANEL_HEIGHT - 58;
      const sigAccentLeft = rightX - 180;
      const sigAccentRight = rightX - 24;
      pdfDoc.save()
        .moveTo(sigAccentLeft, signTextY - 12)
        .lineTo(sigAccentRight, signTextY - 12)
        .lineWidth(3)
        .strokeColor(ACCENT)
        .stroke()
        .restore();

      // Authorized Signed — unchanged
      pdfDoc.font("Helvetica").fontSize(11).fillColor(TEXT_GRAY)
        .text("Authorized Signed", leftX, signTextY, { width: panelW - 16, align: "right" });
    }

    // Draw the two copies
    const topPanelY = PAGE_MARGIN;
    drawInvoicePanel(topPanelY);

    const secondY = topPanelY + PANEL_HEIGHT + PANEL_GAP;
    if (secondY + PANEL_HEIGHT <= pageH - PAGE_MARGIN) {
      drawInvoicePanel(secondY);
    } else {
      pdfDoc.addPage();
      drawInvoicePanel(PAGE_MARGIN);
    }

    pdfDoc.end();
  } catch (error) {
    console.error("Error generating PDF:", error);
    if (!res.headersSent) {
      res.status(500).json({ success: false, error: error.message });
    }
  }
});

// Get invoice history for customer
router.get("/history/:customer_id", async (req, res) => {
  const { customer_id } = req.params;

  try {
    const [invoices] = await pool.query(
      `SELECT * FROM invoices 
       WHERE customer_id = ?
       ORDER BY created_at DESC`,
      [customer_id]
    );

    // Convert numeric fields to numbers
    const processedInvoices = invoices.map((invoice) => ({
      ...invoice,
      total_quantity: Number(invoice.total_quantity) || 0,
      total_amount: Number(invoice.total_amount) || 0,
      previous_balance: Number(invoice.previous_balance) || 0,
      total_amount_with_balance: Number(invoice.total_amount_with_balance) || 0,
    }));

    res.json({
      success: true,
      data: processedInvoices,
    });
  } catch (error) {
    console.error("Error fetching invoice history:", error);
    res.status(500).json({
      success: false,
      error: error.message,
    });
  }
});

// Get invoice PDF
router.get("/:invoice_number.pdf", (req, res) => {
  const { invoice_number } = req.params;
  const pdfPath = path.join(
    __dirname,
    "../public/invoices",
    `${invoice_number}.pdf`
  );

  if (fs.existsSync(pdfPath)) {
    res.sendFile(pdfPath);
  } else {
    res.status(404).json({
      success: false,
      error: "Invoice not found",
    });
  }
});

// Get single invoice details
router.get("/details/:invoice_id", async (req, res) => {
  const { invoice_id } = req.params;

  try {
    const [invoice] = await pool.query(
      `SELECT i.*, c.name as customer_name, c.address, c.phone, c.shift
       FROM invoices i
       JOIN customers c ON i.customer_id = c.customer_id
       WHERE i.invoice_id = ?`,
      [invoice_id]
    );

    if (invoice.length === 0) {
      return res.status(404).json({
        success: false,
        error: "Invoice not found",
      });
    }

    // Convert numeric fields to numbers
    const processedInvoice = {
      ...invoice[0],
      total_quantity: Number(invoice[0].total_quantity) || 0,
      total_amount: Number(invoice[0].total_amount) || 0,
      previous_balance: Number(invoice[0].previous_balance) || 0,
      total_amount_with_balance:
        Number(invoice[0].total_amount_with_balance) || 0,
    };

    res.json({
      success: true,
      data: processedInvoice,
    });
  } catch (error) {
    console.error("Error fetching invoice details:", error);
    res.status(500).json({
      success: false,
      error: error.message,
    });
  }
});

router.post("/generate-combined-pdf", async (req, res) => {
  const { invoiceNumbers, startDate, endDate } = req.body;

  try {
    if (!invoiceNumbers || !Array.isArray(invoiceNumbers)) {
      return res.status(400).json({
        success: false,
        error: "Invalid invoice numbers provided",
      });
    }

    const combinedPdf = new PDFDocument({
      size: "A4",
      margin: 40,
      layout: "portrait",
    });

    res.setHeader("Content-Type", "application/pdf");
    res.setHeader(
      "Content-Disposition",
      `attachment; filename="invoices_${startDate}_to_${endDate}.pdf"`
    );

    combinedPdf.pipe(res);

    // Add Cover Page
    combinedPdf
      .fontSize(18)
      .font("Helvetica-Bold")
      .text("GAUKUNI DAIRY FARM", { align: "center" })
      .moveDown(1)
      .text("INVOICE BATCH", { align: "center", underline: true })
      .moveDown(2)
      .fontSize(14)
      .text(`Period: ${startDate} to ${endDate}`, { align: "center" })
      .text(`Total Invoices: ${invoiceNumbers.length}`, { align: "center" })
      .moveDown(3)
      .fontSize(10)
      .text("Generated on: " + new Date().toLocaleDateString("en-IN"), {
        align: "center",
      });

    const [invoices] = await pool.query(
      `SELECT DISTINCT i.invoice_id, i.invoice_number, i.customer_id, 
              i.from_date, i.to_date, i.total_quantity, i.total_amount,
              i.previous_balance, i.total_amount_with_balance,
              i.created_at,
              c.name as customer_name, c.address as customer_address, 
              c.phone as customer_phone, c.shift, c.credit_balance,
              cb.current_balance as previous_balance
       FROM invoices i
       JOIN customers c ON i.customer_id = c.customer_id
       LEFT JOIN customer_balance cb ON i.customer_id = cb.customer_id
       WHERE i.invoice_number IN (?) 
       ORDER BY i.invoice_number`,
      [invoiceNumbers]
    );

    const processedInvoices = new Set();
    const logoPath = path.join(__dirname, "../public/gaukunjlogo.png");
    const logoExists = fs.existsSync(logoPath);

    for (const invoice of invoices) {
      if (processedInvoices.has(invoice.invoice_number)) continue;
      processedInvoices.add(invoice.invoice_number);

      combinedPdf.addPage();

      if (logoExists) {
        combinedPdf.image(logoPath, 40, 30, { width: 150 });
      }

      combinedPdf
        .fontSize(18)
        .font("Helvetica-Bold")
        .text("INVOICE", { align: "center", underline: true });

      const infoX = 370;
      const infoY = 60;
      const lineGap = 16;

      combinedPdf
        .fontSize(10)
        .font("Helvetica")
        .text("+919081411182", infoX, infoY, { align: "right" })
        .text("www.dairyflow.in", infoX, infoY + lineGap, { align: "right" })
        .text(" dairyflow@gmail.com", infoX, infoY + lineGap * 2, {
          align: "right",
        })
        .text("Motera Gam, Sabarmati,", infoX, infoY + lineGap * 3, {
          align: "right",
        })
        .text("Ahmedabad-380005", infoX, infoY + lineGap * 4, {
          align: "right",
        })
        .text(
          `Date: ${new Date(invoice.created_at).toLocaleDateString("en-IN")}`,
          infoX,
          infoY + lineGap * 7,
          { align: "right" }
        )
        .text("Bill No:", infoX, infoY + lineGap * 8)
        .font("Helvetica-Bold")
        .text(invoice.invoice_number, infoX + 50, infoY + lineGap * 8, {
          align: "right",
        })
        .font("Helvetica")
        .text("Duration:", infoX, infoY + lineGap * 9)
        .font("Helvetica-Bold")
        .text(
          `${invoice.from_date} to ${invoice.to_date}`,
          infoX + 60,
          infoY + lineGap * 9,
          { align: "right" }
        );

      const customerLeft = 40;
      const customerY = 140;

      combinedPdf
        .fontSize(12)
        .font("Helvetica")
        .text(`Name: ${invoice.customer_name}`, customerLeft, customerY)
        .text(
          `Address: ${(invoice.customer_address || "").replace(/_/g, " ")}`,
          customerLeft,
          customerY + 20
        )
        .text(
          `Customer No: ${invoice.customer_id}`,
          customerLeft,
          customerY + 40
        );

      const tableY = customerY + 100;
      combinedPdf
        .font("Helvetica-Bold")
        .text("Item", 40, tableY)
        .text("Quantity", 240, tableY)
        .text("Unit Price", 340, tableY)
        .text("Total", 440, tableY);

      combinedPdf
        .moveTo(40, tableY + 15)
        .lineTo(550, tableY + 15)
        .stroke();

      const totalQuantity = Number(invoice.total_quantity) || 0;
      const totalAmount = Number(invoice.total_amount) || 0;
      const unitPrice =
        totalQuantity > 0 ? (totalAmount / totalQuantity).toFixed(2) : "0.00";
      const previousBalance = Number(invoice.previous_balance) || 0;
      const totalAmountWithBalance =
        Number(invoice.total_amount_with_balance) || totalAmount;

      combinedPdf
        .font("Helvetica")
        .text("Milk", 40, tableY + 25)
        .text(totalQuantity.toFixed(2), 240, tableY + 25)
        .text(unitPrice, 340, tableY + 25)
        .text(totalAmount.toFixed(2), 440, tableY + 25);

      if (previousBalance) {
        combinedPdf
          .text("Previous Balance", 340, tableY + 45)
          .text(previousBalance.toFixed(2), 440, tableY + 45);
      }

      combinedPdf
        .moveTo(40, tableY + 65)
        .lineTo(550, tableY + 65)
        .stroke();

      combinedPdf
        .font("Helvetica-Bold")
        .text("Total Amount", 340, tableY + 75)
        .text(totalAmountWithBalance.toFixed(2), 440, tableY + 75);

      const payY = tableY + 100;
      combinedPdf.font("Helvetica-Bold").text("PAYMENT METHOD", 40, payY);

      combinedPdf
        .font("Helvetica")
        .fontSize(10)
        .text("Baroda Gujarat Gramin Bank", 40, payY + 20)
        .text("Google Pay: 6355818873", 40, payY + 40)
        .text("Account No.: 74781050133", 40, payY + 60)
        .text("Account Type: Current Account", 40, payY + 80)
        .text("IFSC Code: BARDBGGBXX", 40, payY + 100)
        .text("Branch: Chandkheda", 40, payY + 120);

      combinedPdf
        .font("Helvetica-Bold")
        .text("Online Payment", 250, payY)
        .font("Helvetica")
        .text("GooglePay:6355818873", 250, payY + 20);

      combinedPdf
        .fontSize(10)
        .text("Made a Cheque Of Name GAUKUNI DAIRY FARM", 0, payY + 160, {
          align: "center",
        })
        .text(
          "We kindly request you to obtain your monthly milk payment between the 1st and 7th of each month.",
          0,
          payY + 180,
          { align: "center" }
        );

      combinedPdf
        .font("Helvetica")
        .text("Authorized Signed", 0, payY + 210, { align: "right" });
    }

    combinedPdf.end();
  } catch (error) {
    console.error("Error generating combined PDF:", error);
    res.status(500).json({
      success: false,
      error: error.message,
    });
  }
});

module.exports = router;
