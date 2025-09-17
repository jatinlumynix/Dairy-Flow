const PDFDocument = require('pdfkit');
const fs = require('fs');

const generatePDFInvoice = async (pdfPath, invoiceNumber, customer, fromDate, toDate, totalAmountWithBalance) => {
  return new Promise((resolve, reject) => {
    try {
      // Create a document
      const doc = new PDFDocument({ margin: 50 });

      // Setup write stream
      const writeStream = fs.createWriteStream(pdfPath);
      doc.pipe(writeStream);

      // Header
      doc.fontSize(20).text('Milk Delivery Invoice', { align: 'center' });
      doc.moveDown();

      // Invoice info
      doc.fontSize(12);
      doc.text(`Invoice Number: ${invoiceNumber}`);
      doc.text(`Customer Name: ${customer.customer_name}`);
      doc.text(`Customer Address: ${customer.customer_address}`);
      doc.text(`Phone: ${customer.customer_phone}`);
      doc.text(`Shift: ${customer.shift}`);
      doc.moveDown();

      // Date range
      doc.text(`From: ${new Date(fromDate).toLocaleDateString()} To: ${new Date(toDate).toLocaleDateString()}`);
      doc.moveDown();

      // Summary table header
      doc.font('Helvetica-Bold');
      doc.text('Summary', { underline: true });
      doc.moveDown();

      // Summary table
      const summaryTop = doc.y;
      doc.font('Helvetica');
      
      doc.text('Total Quantity (Liters):', 50, doc.y);
      doc.text(customer.total_quantity.toFixed(2), 250, doc.y);
      doc.moveDown();

      doc.text('Total Amount:', 50, doc.y);
      doc.text(`₹${customer.total_amount.toFixed(2)}`, 250, doc.y);
      doc.moveDown();

      doc.text('Previous Balance:', 50, doc.y);
      doc.text(`₹${customer.previous_balance.toFixed(2)}`, 250, doc.y);
      doc.moveDown();

      doc.font('Helvetica-Bold');
      doc.text('Total Amount Due:', 50, doc.y);
      doc.text(`₹${totalAmountWithBalance.toFixed(2)}`, 250, doc.y, { bold: true });
      doc.moveDown(2);

      // Footer
      doc.font('Helvetica')
         .fontSize(10)
         .text('Thank you for your business!', { align: 'center' });

      // Finalize the PDF and end the stream
      doc.end();

      writeStream.on('finish', () => {
        resolve();
      });

      writeStream.on('error', (err) => {
        reject(err);
      });

    } catch (err) {
      reject(err);
    }
  });
};

module.exports = {
  generatePDFInvoice
};