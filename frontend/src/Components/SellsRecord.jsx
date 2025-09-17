import React, { useState } from "react";
import axios from "axios";
import styles from "./SellsRecord.module.css";
import "bootstrap/dist/css/bootstrap.min.css";
import jsPDF from "jspdf";
import autoTable from "jspdf-autotable";
import * as XLSX from "xlsx";

const SellsRecord = () => {
  const [startDate, setStartDate] = useState("");
  const [endDate, setEndDate] = useState("");
  const [selectedDate, setSelectedDate] = useState("");
  const [selectedProduct, setSelectedProduct] = useState("");
  const [filteredRecords, setFilteredRecords] = useState([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  const allowedProducts = [
    "Milk",
    "Ghee",
    "Buttermilk",
    "Butter",
    "Cheese",
    "Lassi",
    "Paneer",
    "Cow Dung - Chhana",
    "Gomutra Ark",
    "Nasya Ark",
    "Khatar",
    "Mattho - Rajbhog",
    "Mattho - American Nut",
    "Mattho - Kesar Elaichi",
    "Ice Cream - Butter Scotch",
    "Ice Cream - American Nut",
    "Ice Cream - Rajbhog",
    "Ice Cream - Chocolate",
    "Ice Cream - Kesar Badam"
  ];

  const filterData = async () => {
    if (!selectedDate && (!startDate || !endDate) && !selectedProduct) {
      setError("Please select at least a date or product to filter.");
      setFilteredRecords([]);
      return;
    }
    setError("");
    setLoading(true);
    try {
      const response = await axios.get(
        `${import.meta.env.VITE_API_BASE_URL}/api/sales/filter`,
        {
          params: {
            selectedDate,
            startDate,
            endDate,
            product: selectedProduct,
          },
        }
      );
      if (response.data.success && response.data.data.length > 0) {
        setFilteredRecords(response.data.data);
      } else {
        setFilteredRecords([]);
        setError("No records found for the selected filter.");
      }
    } catch (error) {
      setFilteredRecords([]);
      setError("Error fetching filtered sales.");
      console.error("Error fetching filtered sales:", error);
    }
    setLoading(false);
  };

  const groupRecords = (records) => {
    const grouped = {};
    records.forEach((record) => {
      const key = `${record.date}-${record.product}-${record.payment_method}`;
      if (!grouped[key]) {
        grouped[key] = {
          date: record.date,
          product: record.product,
          payment_method: record.payment_method,
          quantity: 0,
          amount: 0,
        };
      }
      const quantity = isNaN(Number(record.quantity)) ? 0 : Number(record.quantity);
      grouped[key].quantity += quantity;
      grouped[key].amount += Number(record.amount);
    });
    return Object.values(grouped);
  };

  const groupedCashRecords = groupRecords(
    filteredRecords.filter((record) => record.payment_method === "Cash")
  );
  const groupedOnlineRecords = groupRecords(
    filteredRecords.filter((record) => record.payment_method === "Online")
  );
  const groupedPendingRecords = groupRecords(
    filteredRecords.filter((record) => record.payment_method === "Pending")
  );

  const totalCash = groupedCashRecords.reduce((acc, record) => acc + record.amount, 0);
  const totalOnline = groupedOnlineRecords.reduce((acc, record) => acc + record.amount, 0);
  const totalPending = groupedPendingRecords.reduce((acc, record) => acc + record.amount, 0);

  const totalQuantities = filteredRecords.reduce((acc, record) => {
    const quantity = isNaN(Number(record.quantity)) ? 0 : Number(record.quantity);
    acc[record.product] = (acc[record.product] || 0) + quantity;
    return acc;
  }, {});

  const formatCurrency = (amount) => `${Number(amount).toFixed(2)}`;
  const formatQuantity = (quantity) => {
    const num = isNaN(Number(quantity)) ? 0 : Number(quantity);
    return num % 1 === 0 ? num.toString() : num.toFixed(2);
  };

  const generatePDF = () => {
    const doc = new jsPDF();
    doc.setFontSize(18);
    doc.text("Sales Record Report", 14, 15);
    doc.setFontSize(11);
    doc.setTextColor(100);

    if (startDate && endDate) {
      doc.text(`Date Range: ${startDate} to ${endDate}`, 14, 25);
    } else if (selectedDate) {
      doc.text(`Date: ${selectedDate}`, 14, 25);
    }

    autoTable(doc, {
      startY: 35,
      theme: "grid",
      head: [["Cash Sales"]],
      body: [],
      styles: { halign: "center", fontStyle: "bold" },
    });

    autoTable(doc, {
      head: [["Date", "Product", "Quantity", "Amount"]],
      body: groupedCashRecords.map((r) => [
        r.date,
        r.product,
        formatQuantity(r.quantity),
        formatCurrency(r.amount),
      ]),
    });

    autoTable(doc, {
      theme: "grid",
      head: [["Online Sales"]],
      body: [],
      styles: { halign: "center", fontStyle: "bold" },
    });

    autoTable(doc, {
      head: [["Date", "Product", "Quantity", "Amount"]],
      body: groupedOnlineRecords.map((r) => [
        r.date,
        r.product,
        formatQuantity(r.quantity),
        formatCurrency(r.amount),
      ]),
    });

    autoTable(doc, {
      theme: "grid",
      head: [["Pending Payments"]],
      body: [],
      styles: { halign: "center", fontStyle: "bold" },
    });

    autoTable(doc, {
      head: [["Date", "Product", "Quantity", "Amount"]],
      body: groupedPendingRecords.map((r) => [
        r.date,
        r.product,
        formatQuantity(r.quantity),
        formatCurrency(r.amount),
      ]),
    });

    autoTable(doc, {
      theme: "grid",
      head: [["Product Quantities"]],
      body: [],
      styles: { halign: "center", fontStyle: "bold" },
    });

    autoTable(doc, {
      head: [["Product", "Total Quantity"]],
      body: Object.entries(totalQuantities).map(([product, quantity]) => [
        product,
        formatQuantity(quantity),
      ]),
    });

    autoTable(doc, {
      theme: "grid",
      head: [["Sales Totals"]],
      body: [
        [`Total Cash Sales: ${formatCurrency(totalCash)}`],
        [`Total Online Sales: ${formatCurrency(totalOnline)}`],
        [`Total Pending Payments: ${formatCurrency(totalPending)}`],
        [
          `Grand Total: ${formatCurrency(
            totalCash + totalOnline + totalPending
          )}`,
        ],
      ],
    });

    doc.save("SalesRecord.pdf");
  };

  const generateExcel = () => {
    const workbook = XLSX.utils.book_new();
    const mainData = [
      ["Sales Record Report"],
      [""],
      startDate && endDate
        ? [`Date Range: ${startDate} to ${endDate}`]
        : selectedDate
        ? [`Date: ${selectedDate}`]
        : [""],
      [""],
      ["Cash Sales"],
      ["Date", "Product", "Quantity", "Amount"],
      ...groupedCashRecords.map((r) => [
        r.date,
        r.product,
        formatQuantity(r.quantity),
        formatCurrency(r.amount),
      ]),
      ["", "", "Total Cash Sales:", formatCurrency(totalCash)],
      [""],
      ["Online Sales"],
      ["Date", "Product", "Quantity", "Amount"],
      ...groupedOnlineRecords.map((r) => [
        r.date,
        r.product,
        formatQuantity(r.quantity),
        formatCurrency(r.amount),
      ]),
      ["", "", "Total Online Sales:", formatCurrency(totalOnline)],
      [""],
      ["Pending Payments"],
      ["Date", "Product", "Quantity", "Amount"],
      ...groupedPendingRecords.map((r) => [
        r.date,
        r.product,
        formatQuantity(r.quantity),
        formatCurrency(r.amount),
      ]),
      ["", "", "Total Pending Payments:", formatCurrency(totalPending)],
      [""],
      ["Product Quantities"],
      ["Product", "Total Quantity Sold"],
      ...Object.entries(totalQuantities).map(([product, quantity]) => [
        product,
        formatQuantity(quantity),
      ]),
      [""],
      ["Sales Totals"],
      [`Total Cash Sales: ${formatCurrency(totalCash)}`],
      [`Total Online Sales: ${formatCurrency(totalOnline)}`],
      [`Total Pending Payments: ${formatCurrency(totalPending)}`],
      [
        `Grand Total: ${formatCurrency(
          totalCash + totalOnline + totalPending
        )}`,
      ],
    ];

    const mainWS = XLSX.utils.aoa_to_sheet(mainData);
    XLSX.utils.book_append_sheet(workbook, mainWS, "Sales Report");

    if (mainWS["!cols"] === undefined) mainWS["!cols"] = [];
    const colWidths = [
      { wch: 15 },
      { wch: 20 },
      { wch: 12 },
      { wch: 15 },
    ];
    mainWS["!cols"] = colWidths;

    // Add borders and styling (as much as ExcelJS allows)
    const range = XLSX.utils.decode_range(mainWS["!ref"]);
    for (let R = range.s.r; R <= range.e.r; ++R) {
      for (let C = range.s.c; C <= range.e.c; ++C) {
        const cell_address = { c: C, r: R };
        const cell_ref = XLSX.utils.encode_cell(cell_address);

        if (!mainWS[cell_ref]) continue;

        // Style headers and section titles
        if (
          R <= 4 ||
          mainWS[cell_ref].v === "Cash Sales" ||
          mainWS[cell_ref].v === "Online Sales" ||
          mainWS[cell_ref].v === "Pending Payments" ||
          mainWS[cell_ref].v === "Product Quantities" ||
          mainWS[cell_ref].v === "Sales Totals"
        ) {
          mainWS[cell_ref].s = {
            font: { bold: true },
            alignment: { horizontal: "center" },
          };
        }

        // Style totals
        if (
          typeof mainWS[cell_ref].v === "string" &&
          (mainWS[cell_ref].v.includes("Total Cash Sales") ||
            mainWS[cell_ref].v.includes("Total Online Sales") ||
            mainWS[cell_ref].v.includes("Total Pending Payments") ||
            mainWS[cell_ref].v.includes("Grand Total"))
        ) {
          mainWS[cell_ref].s = {
            font: { bold: true },
            fill: { fgColor: { rgb: "FFCCFFCC" } }, // Light green background
          };
        }
      }
    }

    XLSX.writeFile(workbook, "SalesRecord.xlsx");
  };

  return (
    <div className={styles.container}>
      <h2 className="text-center">Sells Record</h2>
      <div className="row mb-3">
        <div className="col-md-3">
          <label>Selected Date:</label>
          <input
            type="date"
            className="form-control"
            value={selectedDate}
            onChange={(e) => setSelectedDate(e.target.value)}
          />
        </div>
        <div className="col-md-2">
          <label>Start Date:</label>
          <input
            type="date"
            className="form-control"
            value={startDate}
            onChange={(e) => setStartDate(e.target.value)}
          />
        </div>
        <div className="col-md-2">
          <label>End Date:</label>
          <input
            type="date"
            className="form-control"
            value={endDate}
            onChange={(e) => setEndDate(e.target.value)}
          />
        </div>
        <div className="col-md-2">
          <label>Product:</label>
          <select
            className="form-control"
            value={selectedProduct}
            onChange={(e) => setSelectedProduct(e.target.value)}
          >
            <option value="">All</option>
            {allowedProducts.map((product) => (
              <option key={product} value={product}>
                {product}
              </option>
            ))}
          </select>
        </div>
        <div className="col-md-3 d-flex align-items-end">
          <button className="btn btn-primary me-2" onClick={filterData} disabled={loading}>
            {loading ? "Loading..." : "Filter Data"}
          </button>
          <button className="btn btn-danger me-2" onClick={generatePDF} disabled={filteredRecords.length === 0}>
            PDF
          </button>
          <button className="btn btn-success" onClick={generateExcel} disabled={filteredRecords.length === 0}>
            Excel
          </button>
        </div>
      </div>
      {error && <div className="alert alert-warning">{error}</div>}

      <h4>Cash Sales</h4>
      <table className="table table-bordered table-striped">
        <thead className="table-light">
          <tr>
            <th>Date</th>
            <th>Product</th>
            <th>Quantity</th>
            <th>Amount</th>
          </tr>
        </thead>
        <tbody>
          {groupedCashRecords.length > 0 ? (
            groupedCashRecords.map((record, index) => (
              <tr key={`cash-${index}`}>
                <td>{record.date}</td>
                <td>{record.product}</td>
                <td>{formatQuantity(record.quantity)}</td>
                <td>{formatCurrency(record.amount)}</td>
              </tr>
            ))
          ) : (
            <tr>
              <td colSpan="4" className="text-center">No cash sales found.</td>
            </tr>
          )}
        </tbody>
        <tfoot>
          <tr className="table-success">
            <td colSpan="3" className="text-end">
              <b>Total Cash Sales:</b>
            </td>
            <td>
              <b>{formatCurrency(totalCash)}</b>
            </td>
          </tr>
        </tfoot>
      </table>

      <h4>Online Sales</h4>
      <table className="table table-bordered table-striped">
        <thead className="table-light">
          <tr>
            <th>Date</th>
            <th>Product</th>
            <th>Quantity</th>
            <th>Amount</th>
          </tr>
        </thead>
        <tbody>
          {groupedOnlineRecords.length > 0 ? (
            groupedOnlineRecords.map((record, index) => (
              <tr key={`online-${index}`}>
                <td>{record.date}</td>
                <td>{record.product}</td>
                <td>{formatQuantity(record.quantity)}</td>
                <td>{formatCurrency(record.amount)}</td>
              </tr>
            ))
          ) : (
            <tr>
              <td colSpan="4" className="text-center">No online sales found.</td>
            </tr>
          )}
        </tbody>
        <tfoot>
          <tr className="table-success">
            <td colSpan="3" className="text-end">
              <b>Total Online Sales:</b>
            </td>
            <td>
              <b>{formatCurrency(totalOnline)}</b>
            </td>
          </tr>
        </tfoot>
      </table>

      <h4>Pending Payments</h4>
      <table className="table table-bordered table-striped">
        <thead className="table-light">
          <tr>
            <th>Date</th>
            <th>Product</th>
            <th>Quantity</th>
            <th>Amount</th>
          </tr>
        </thead>
        <tbody>
          {groupedPendingRecords.length > 0 ? (
            groupedPendingRecords.map((record, index) => (
              <tr key={`pending-${index}`}>
                <td>{record.date}</td>
                <td>{record.product}</td>
                <td>{formatQuantity(record.quantity)}</td>
                <td>{formatCurrency(record.amount)}</td>
              </tr>
            ))
          ) : (
            <tr>
              <td colSpan="4" className="text-center">No pending payments found.</td>
            </tr>
          )}
        </tbody>
        <tfoot>
          <tr className="table-success">
            <td colSpan="3" className="text-end">
              <b>Total Pending Payments:</b>
            </td>
            <td>
              <b>{formatCurrency(totalPending)}</b>
            </td>
          </tr>
        </tfoot>
      </table>

      <h4 className="text-center mt-4">Overall Total</h4>
      <table className="table table-bordered table-striped">
        <thead className="table-light">
          <tr>
            <th>Product</th>
            <th>Total Quantity Sold</th>
          </tr>
        </thead>
        <tbody>
          {Object.entries(totalQuantities).length > 0 ? (
            Object.entries(totalQuantities).map(([product, quantity], index) => (
              <tr key={index}>
                <td>{product}</td>
                <td>{formatQuantity(quantity)}</td>
              </tr>
            ))
          ) : (
            <tr>
              <td colSpan="2" className="text-center">No sales data found.</td>
            </tr>
          )}
        </tbody>
      </table>

      <table className="table table-bordered table-striped mt-3">
        <thead className="table-light">
          <tr>
            <th>Total Cash Sales</th>
            <th>Total Online Sales</th>
            <th>Total Pending Payments</th>
            <th>Grand Total</th>
          </tr>
        </thead>
        <tbody>
          <tr className="table-success">
            <td>{formatCurrency(totalCash)}</td>
            <td>{formatCurrency(totalOnline)}</td>
            <td>{formatCurrency(totalPending)}</td>
            <td>
              <b>{formatCurrency(totalCash + totalOnline + totalPending)}</b>
            </td>
          </tr>
        </tbody>
      </table>
    </div>
  );
};

export default SellsRecord;
