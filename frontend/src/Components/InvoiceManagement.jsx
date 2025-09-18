import React, { useState, useEffect } from "react";
import axios from "axios";
import {
  Table,
  Button,
  Form,
  Row,
  Col,
  Spinner,
  Pagination,
  Badge,
} from "react-bootstrap";
import { toast } from "react-toastify";
import jsPDF from "jspdf";
import autoTable from "jspdf-autotable";
import * as XLSX from "xlsx";
import styles from "./InvoiceManagement.module.css";
import logog from "../assets/gaukunjlogo.png";

const InvoiceManagement = () => {
  const [invoices, setInvoices] = useState([]);
  const [allInvoices, setAllInvoices] = useState([]);
  const [loading, setLoading] = useState(false);
  const [exportLoading, setExportLoading] = useState(false);
  const [searchParams, setSearchParams] = useState({
    customer_name: "",
    invoice_number: "",
    start_date: "",
    end_date: "",
  });
  const [currentPage, setCurrentPage] = useState(1);
  const [invoicesPerPage] = useState(10);
  const [totalInvoices, setTotalInvoices] = useState(0);
  const [productFilter, setProductFilter] = useState("");
  const [editInvoiceNumber, setEditInvoiceNumber] = useState('');
  const [editPaymentMethod, setEditPaymentMethod] = useState('');
  const [editLoading, setEditLoading] = useState(false);
  const paymentMethods = ['Cash', 'Online', 'Pending'];

  // Product units mapping
const productUnits = {
  Milk: "liter",
  Ghee: "kg",
  Buttermilk: "liter",
  Butter: "kg",
  Cheese: "kg",
  "Mattho - Rajbhog": "kg",
  "Mattho - American Nut": "kg",
  "Mattho - Kesar Elaichi": "kg",
  "Ice Cream - Butter Scotch": "kg",
  "Ice Cream - American Nut": "kg",
  "Ice Cream - Rajbhog": "kg",
  "Ice Cream - Chocolate": "kg",
  "Ice Cream - Kesar Badam": "kg",
  Lassi: "liter",
  Paneer: "kg",
  "Cow Dung - Chhana": "Nos",
  "Gomutra Ark": "liter",
  "Nasya Ark": "(10ml)",
  Khatar: "kg"
};

  useEffect(() => {
    fetchInvoices();
    fetchAllInvoicesForExport();
  }, [currentPage, searchParams]);

  useEffect(() => {
    setCurrentPage(1); // Reset to first page when filter/search changes
  }, [searchParams, productFilter]);

  const fetchInvoices = async () => {
    setLoading(true);
    try {
      const params = {
        page: currentPage,
        limit: invoicesPerPage,
        ...searchParams,
      };
      const response = await axios.get(
        `${import.meta.env.VITE_API_BASE_URL}/api/sales/invoices`,
        { params }
      );
      setInvoices(response.data.data || []);
      setTotalInvoices(response.data.total || 0);
    } catch (error) {
      toast.error("Failed to fetch invoices");
    } finally {
      setLoading(false);
    }
  };

  const fetchAllInvoicesForExport = async () => {
    setExportLoading(true);
    try {
      const params = {
        ...searchParams,
        limit: 10000,
      };
      const response = await axios.get(
        `${import.meta.env.VITE_API_BASE_URL}/api/sales/invoices`,
        { params }
      );
      setAllInvoices(response.data.data || []);
    } catch (error) {
      console.error("Failed to fetch all invoices for export", error);
    } finally {
      setExportLoading(false);
    }
  };

  const handleSearchChange = (e) => {
    const { name, value } = e.target;
    setSearchParams((prev) => ({ ...prev, [name]: value }));
    setCurrentPage(1);
  };

  const handleSearchSubmit = (e) => {
    e.preventDefault();
    fetchInvoices();
    fetchAllInvoicesForExport();
  };

  const handleResetSearch = () => {
    setSearchParams({
      customer_name: "",
      invoice_number: "",
      start_date: "",
      end_date: "",
    });
    setCurrentPage(1);
  };

  const calculateRoundOff = (invoiceData) => {
    const netAmount =
      invoiceData.subtotal -
      (invoiceData.subtotal * (invoiceData.discount || 0)) / 100;
    const preRoundedTotal = netAmount + (invoiceData.total_gst || 0);
    const roundedTotal = Math.round(preRoundedTotal);
    return Number((preRoundedTotal - roundedTotal).toFixed(2));
  };

  const generateSalesReportPDF = () => {
    if (filteredAllInvoices.length === 0) {
      toast.warning("No invoices to generate report");
      return;
    }

    const doc = new jsPDF({
      orientation: "landscape",
      unit: "mm",
      format: "a4",
    });

    const date = new Date().toISOString().split("T")[0];
    const pageWidth = doc.internal.pageSize.getWidth();
    const margin = 15;
    const lineHeight = 7;
    let yPos = margin;

    doc.setFontSize(18);
    doc.text("Dairy Flow Dairy Farm - Sales Report", pageWidth / 2, yPos, {
      align: "center",
    });
    yPos += lineHeight;

    doc.setFontSize(12);
    doc.text(`Date: ${date}`, pageWidth / 2, yPos, { align: "center" });
    yPos += lineHeight * 2;

    const checkPageBreak = (requiredSpace) => {
      const pageHeight = doc.internal.pageSize.getHeight();
      if (yPos + requiredSpace > pageHeight - margin) {
        doc.addPage();
        yPos = margin;
      }
    };

    const tableData = filteredAllInvoices.map((invoice) => {
      const invoiceData = invoice.invoice_data || invoice;
      const roundOff = calculateRoundOff(invoiceData);
      const products = invoiceData.products || [];
      let productCol = "";
      let quantityCol = "";
      if (products.length === 1) {
        const p = products[0];
        productCol = p.name;
        quantityCol = `${p.quantity} ${productUnits[p.name] || ""}`;
      } else if (products.length > 1) {
        productCol = products
          .map((p) => `${p.name}(${p.quantity} ${productUnits[p.name] || ""})`)
          .join(", ");
        quantityCol = ""; // For multi-product, leave quantity column empty
      }
      return [
        invoice.invoice_number || invoiceData.invoice_number,
        invoiceData.date
          ? new Date(invoiceData.date).toLocaleDateString("en-IN")
          : "",
        invoiceData.customer_name || "",
        invoiceData.payment_method || "",
        productCol,
        quantityCol,
        (invoiceData.subtotal || 0).toFixed(2),
        invoiceData.discount > 0
          ? (
              ((invoiceData.subtotal || 0) * (invoiceData.discount || 0)) /
              100
            ).toFixed(2)
          : "0",
        (invoiceData.total_gst || 0).toFixed(2),
        (invoiceData.grand_total || 0).toFixed(2),
        invoiceData.payment_status === "paid" ? "Paid" : "Pending",
      ];
    });
    const cashTotal = filteredAllInvoices.reduce((sum, invoice) => {
      const invoiceData = invoice.invoice_data || invoice;
      return invoiceData.payment_method?.toLowerCase() === "cash" &&
        invoiceData.payment_status === "paid"
        ? sum + (invoiceData.grand_total || 0)
        : sum;
    }, 0);

    const onlineTotal = filteredAllInvoices.reduce((sum, invoice) => {
      const invoiceData = invoice.invoice_data || invoice;
      return invoiceData.payment_method?.toLowerCase() !== "cash" &&
        invoiceData.payment_status === "paid"
        ? sum + (invoiceData.grand_total || 0)
        : sum;
    }, 0);

    const pendingTotal = filteredAllInvoices.reduce((sum, invoice) => {
      const invoiceData = invoice.invoice_data || invoice;
      return invoiceData.payment_status !== "paid"
        ? sum + (invoiceData.grand_total || 0)
        : sum;
    }, 0);

    checkPageBreak(100);

    autoTable(doc, {
      startY: yPos,
      head: [
        [
          "Invoice #",
          "Date",
          "Customer",
          "Payment",
          "Products",
          "Quantity",
          "Subtotal",
          "Discount",
          "GST",
          // "Round Off",
          "Total",
          "Status",
        ],
      ],
      body: tableData,
      margin: { top: yPos, left: margin, right: margin },
      styles: {
        cellPadding: 3,
        fontSize: 8,
        overflow: "linebreak",
        minCellHeight: 5,
      },
      columnStyles: {
        4: { cellWidth: "auto", fontStyle: "italic" },
      },
      tableWidth: "auto",
      pageBreak: "auto",
    });
    yPos = doc.lastAutoTable.finalY + lineHeight * 2;

    doc.setFontSize(14);
    doc.text("Sales Totals", margin, yPos);
    yPos += lineHeight;

    checkPageBreak(30);

    autoTable(doc, {
      startY: yPos,
      body: [
        ["", "", "", "", "", "", "", "", ""],
        [
          "",
          "",
          "",
          "",
          "Cash:",
          `${cashTotal.toFixed(2)}`,
          "",
          "Online:",
          `${onlineTotal.toFixed(2)}`,
        ],
        ["", "", "", "", "Pending:", `${pendingTotal.toFixed(2)}`, "", "", ""],
        [
          "",
          "",
          "",
          "",
          "Grand Total:",
          `${(cashTotal + onlineTotal + pendingTotal).toFixed(2)}`,
          "",
          "",
          "",
        ],
      ],
      margin: { top: yPos, left: margin, right: margin },
      styles: {
        cellPadding: 3,
        fontSize: 10,
        fontStyle: "bold",
      },
      tableWidth: "auto",
    });

    doc.save(`Gaukunj_Sales_Report_${date}.pdf`);
  };

  const exportToExcel = () => {
    if (filteredAllInvoices.length === 0) {
      toast.warning("No invoices to export");
      return;
    }

    const excelData = filteredAllInvoices.map((invoice) => {
      const invoiceData = invoice.invoice_data || invoice;
      const roundOff = calculateRoundOff(invoiceData);
      const products = invoiceData.products || [];
      let productCol = "";
      let quantityCol = "";
      if (products.length === 1) {
        const p = products[0];
        productCol = p.name;
        quantityCol = `${p.quantity} ${productUnits[p.name] || ""}`;
      } else if (products.length > 1) {
        productCol = products
          .map((p) => `${p.name}(${p.quantity} ${productUnits[p.name] || ""})`)
          .join(", ");
        quantityCol = ""; // For multi-product, leave quantity column empty
      }
      return {
        "Invoice #": invoice.invoice_number || invoiceData.invoice_number,
        Date: invoiceData.date
          ? new Date(invoiceData.date).toLocaleDateString("en-IN")
          : "",
        Customer: invoiceData.customer_name || "",
        Payment: invoiceData.payment_method || "",
        Products: productCol,
        Quantity: quantityCol,
        Subtotal: invoiceData.subtotal || 0,
        Discount:
          invoiceData.discount > 0
            ? ((invoiceData.subtotal * invoiceData.discount) / 100).toFixed(2)
            : 0,
        GST: invoiceData.total_gst || 0,
        "Round Off": roundOff,
        Total: invoiceData.grand_total || 0,
        Status: invoiceData.payment_status === "paid" ? "Paid" : "Pending",
      };
    });

    // Calculate totals
    const cashTotal = filteredAllInvoices.reduce((sum, invoice) => {
      const invoiceData = invoice.invoice_data || invoice;
      return invoiceData.payment_method?.toLowerCase() === "cash" &&
        invoiceData.payment_status === "paid"
        ? sum + (invoiceData.grand_total || 0)
        : sum;
    }, 0);

    const onlineTotal = filteredAllInvoices.reduce((sum, invoice) => {
      const invoiceData = invoice.invoice_data || invoice;
      return invoiceData.payment_method?.toLowerCase() !== "cash" &&
        invoiceData.payment_status === "paid"
        ? sum + (invoiceData.grand_total || 0)
        : sum;
    }, 0);

    const pendingTotal = filteredAllInvoices.reduce((sum, invoice) => {
      const invoiceData = invoice.invoice_data || invoice;
      return invoiceData.payment_status !== "paid"
        ? sum + (invoiceData.grand_total || 0)
        : sum;
    }, 0);

    // Add empty rows before totals
    excelData.push({});
    excelData.push({});

    // Add totals rows
    excelData.push({
      "Invoice #": "",
      Date: "",
      Customer: "",
      Payment: "",
      Products: "Cash:",
      Subtotal: `₹${cashTotal.toFixed(2)}`,
      Discount: "",
      GST: "",
      "Round Off": "Online:",
      Total: `₹${onlineTotal.toFixed(2)}`,
      Status: "",
    });

    excelData.push({
      "Invoice #": "",
      Date: "",
      Customer: "",
      Payment: "",
      Products: "Pending:",
      Subtotal: `₹${pendingTotal.toFixed(2)}`,
      Discount: "",
      GST: "",
      "Round Off": "",
      Total: "",
      Status: "",
    });

    excelData.push({
      "Invoice #": "",
      Date: "",
      Customer: "",
      Payment: "",
      Products: "Grand Total:",
      Subtotal: `₹${(cashTotal + onlineTotal + pendingTotal).toFixed(2)}`,
      Discount: "",
      GST: "",
      "Round Off": "",
      Total: "",
      Status: "",
    });

    // Create worksheet with all data
    const worksheet = XLSX.utils.json_to_sheet(excelData);

    // Set column widths
    const wscols = [
      { wch: 12 }, // Invoice #
      { wch: 10 }, // Date
      { wch: 15 }, // Customer
      { wch: 10 }, // Payment
      { wch: 30 }, // Products
      { wch: 15 }, // Quantity
      { wch: 10 }, // Subtotal
      { wch: 10 }, // Discount
      { wch: 10 }, // GST
      { wch: 10 }, // Round Off
      { wch: 10 }, // Total
      { wch: 10 }, // Status
    ];
    worksheet["!cols"] = wscols;

    // Create workbook and save
    const workbook = XLSX.utils.book_new();
    XLSX.utils.book_append_sheet(workbook, worksheet, "Sales Report");

    const dateStr = new Date().toISOString().split("T")[0];
    XLSX.writeFile(workbook, `Gaukunj_Sales_Report_${dateStr}.xlsx`);
  };

  const printInvoice = (invoice) => {
    if (!invoice) {
      toast.error("No invoice data to print");
      return;
    }

    const invoiceData = invoice.invoice_data || invoice;
    const invoiceNumber =
      invoice.invoice_number || invoiceData.invoice_number || "-";
    const roundOff = calculateRoundOff(invoiceData);

    const invoiceElement = document.createElement("div");
    invoiceElement.style.fontFamily = "Arial, sans-serif";
    invoiceElement.style.maxWidth = "700px";
    invoiceElement.style.margin = "0 auto";
    invoiceElement.style.padding = "10px";
    invoiceElement.style.border = "1px solid #000";
    invoiceElement.style.fontSize = "12px";

    // Header section
    const header = document.createElement("div");
    header.style.textAlign = "center";
    header.style.marginBottom = "10px";

    // Logo and title container
    const logoTitleContainer = document.createElement("div");
    logoTitleContainer.style.display = "flex";
    logoTitleContainer.style.justifyContent = "space-between";
    logoTitleContainer.style.alignItems = "center";
    logoTitleContainer.style.marginBottom = "10px";

    // Logo
    const logoContainer = document.createElement("div");
    logoContainer.style.textAlign = "left";

    const logo = document.createElement("img");
    logo.src = logog;
    logo.alt = "Dairy Flow Logo";
    logo.style.height = "10vh";
    logo.style.width = "auto";
    logoContainer.appendChild(logo);

    // Title
    const titleContainer = document.createElement("div");
    titleContainer.style.textAlign = "right";

    const title = document.createElement("h1");
    title.textContent = "Dairy Flow Dairy Farm";
    title.style.margin = "0";
    title.style.fontSize = "24px";
    title.style.fontWeight = "bold";
    title.style.color = "#8B4513";

    const subtitle = document.createElement("p");
    subtitle.textContent = "(Motera)";
    subtitle.style.margin = "0";
    subtitle.style.fontSize = "16px";

    titleContainer.appendChild(title);
    titleContainer.appendChild(subtitle);

    logoTitleContainer.appendChild(logoContainer);
    logoTitleContainer.appendChild(titleContainer);

    // GST
    const gst = document.createElement("p");
    gst.textContent = "GST.No:24AAWF62819B1ZH";
    gst.style.margin = "5px 0";
    gst.style.fontSize = "14px";
    gst.style.textAlign = "right";

    // Invoice title
    const invoiceTitle = document.createElement("h2");
    invoiceTitle.textContent = "TAX INVOICE";
    invoiceTitle.style.margin = "10px 0";
    invoiceTitle.style.fontSize = "20px";
    invoiceTitle.style.textAlign = "center";

    header.appendChild(logoTitleContainer);
    header.appendChild(gst);
    header.appendChild(invoiceTitle);

    // Customer info
    const invoiceTo = document.createElement("div");
    invoiceTo.style.marginBottom = "10px";

    const partyName = document.createElement("h4");
    partyName.textContent = `Customer Name: ${invoiceData.customer_name || ""}`;
    partyName.style.margin = "5px 0";
    partyName.style.fontSize = "14px";
    partyName.style.fontWeight = "bold";

    const address = document.createElement("p");
    address.textContent = "Address: ";
    address.style.margin = "2px 0";
    address.style.fontSize = "12px";

    invoiceTo.appendChild(partyName);
    invoiceTo.appendChild(address);

    // Invoice details
    const detailsRow = document.createElement("div");
    detailsRow.style.display = "flex";
    detailsRow.style.justifyContent = "space-between";
    detailsRow.style.marginBottom = "10px";

    const leftDetails = document.createElement("div");

    const invoiceNo = document.createElement("p");
    invoiceNo.textContent = `Bill No: ${invoiceNumber}`;
    invoiceNo.style.margin = "2px 0";
    invoiceNo.style.fontSize = "12px";

    const invoiceDate = document.createElement("p");
    invoiceDate.textContent = `Date: ${
      invoiceData.date
        ? new Date(invoiceData.date).toLocaleDateString("en-IN")
        : ""
    }`;
    invoiceDate.style.margin = "2px 0";
    invoiceDate.style.fontSize = "12px";

    leftDetails.appendChild(invoiceNo);
    leftDetails.appendChild(invoiceDate);

    const rightDetails = document.createElement("div");
    rightDetails.style.textAlign = "right";

    const gstNo = document.createElement("p");
    gstNo.textContent = "GSTNo: ";
    gstNo.style.marginRight = "10vh";
    gstNo.style.fontSize = "12px";

    const state = document.createElement("p");
    state.textContent = "State: ";
    state.style.marginRight = "10vh";
    state.style.fontSize = "12px";

    const mobile = document.createElement("p");
    mobile.textContent = "M.No.";
    mobile.style.marginRight = "10vh";
    mobile.style.fontSize = "12px";

    rightDetails.appendChild(gstNo);
    rightDetails.appendChild(state);
    rightDetails.appendChild(mobile);

    detailsRow.appendChild(leftDetails);
    detailsRow.appendChild(rightDetails);

    // Products table
    const table = document.createElement("table");
    table.style.width = "100%";
    table.style.borderCollapse = "collapse";
    table.style.marginBottom = "10px";

    // Table header
    const thead = document.createElement("thead");

    const headerRow = document.createElement("tr");
    headerRow.style.borderBottom = "1px solid #000";

    const headers = ["St.No.", "Item Description", "Qty.", "Price", "Total"];
    headers.forEach((headerText) => {
      const th = document.createElement("th");
      th.textContent = headerText;
      th.style.padding = "8px";
      th.style.textAlign = "left";
      th.style.fontWeight = "bold";
      headerRow.appendChild(th);
    });

    thead.appendChild(headerRow);
    table.appendChild(thead);

    // Table body
    const tbody = document.createElement("tbody");

    (invoiceData.products || []).forEach((product, index) => {
      const row = document.createElement("tr");
      row.style.borderBottom = "1px solid #ddd";

      const productUnit = productUnits[product.name] || "";

      const cells = [
        (index + 1).toString(),
        `${product.name.toUpperCase()}`,
        `${product.quantity} ${productUnit}`,
        `${product.unit_price.toFixed(2)}`,
        `${(product.unit_price * product.quantity).toFixed(2)}`,
      ];

      cells.forEach((cellText) => {
        const td = document.createElement("td");
        td.textContent = cellText;
        td.style.padding = "8px";
        row.appendChild(td);
      });

      tbody.appendChild(row);
    });

    // Add empty rows if needed to maintain consistent height
    for (let i = (invoiceData.products || []).length; i < 3; i++) {
      const emptyRow = document.createElement("tr");
      emptyRow.style.borderBottom = "1px solid #ddd";

      for (let j = 0; j < headers.length; j++) {
        const td = document.createElement("td");
        td.style.padding = "8px";
        td.style.height = "25px";
        emptyRow.appendChild(td);
      }

      tbody.appendChild(emptyRow);
    }

    table.appendChild(tbody);

    // Totals table
    const totalsTable = document.createElement("table");
    totalsTable.style.width = "100%";
    totalsTable.style.marginBottom = "20px";

    // Subtotal row
    const subtotalRow = document.createElement("tr");

    const subtotalLabel = document.createElement("td");
    subtotalLabel.textContent = "Sub Total";
    subtotalLabel.style.padding = "5px";
    subtotalLabel.style.textAlign = "right";

    const subtotalValue = document.createElement("td");
    subtotalValue.textContent = `${invoiceData.subtotal.toFixed(2)}`;
    subtotalValue.style.padding = "5px";
    subtotalValue.style.textAlign = "right";

    subtotalRow.appendChild(subtotalLabel);
    subtotalRow.appendChild(subtotalValue);
    totalsTable.appendChild(subtotalRow);

    // Discount row if applicable
    if (invoiceData.discount > 0) {
      const discountRow = document.createElement("tr");

      const discountLabel = document.createElement("td");
      discountLabel.textContent = "Discount";
      discountLabel.style.padding = "5px";
      discountLabel.style.textAlign = "right";

      const discountValue = document.createElement("td");
      discountValue.textContent = `${(
        (invoiceData.subtotal * invoiceData.discount) /
        100
      ).toFixed(2)}`;
      discountValue.style.padding = "5px";
      discountValue.style.textAlign = "right";

      discountRow.appendChild(discountLabel);
      discountRow.appendChild(discountValue);
      totalsTable.appendChild(discountRow);
    }

    // Net total row
    const netTotalRow = document.createElement("tr");

    const netTotalLabel = document.createElement("td");
    netTotalLabel.textContent = "Net Total";
    netTotalLabel.style.padding = "5px";
    netTotalLabel.style.textAlign = "right";
    netTotalLabel.style.fontWeight = "bold";

    const netTotalValue = document.createElement("td");
    netTotalValue.textContent = `${(
      invoiceData.subtotal -
      (invoiceData.subtotal * invoiceData.discount) / 100
    ).toFixed(2)}`;
    netTotalValue.style.padding = "5px";
    netTotalValue.style.textAlign = "right";
    netTotalValue.style.fontWeight = "bold";

    netTotalRow.appendChild(netTotalLabel);
    netTotalRow.appendChild(netTotalValue);
    totalsTable.appendChild(netTotalRow);

    // GST rows
    const gstRow = document.createElement("tr");

    const gstLabel = document.createElement("td");
    gstLabel.textContent = "SGST";
    gstLabel.style.padding = "5px";
    gstLabel.style.textAlign = "right";

    const gstValue = document.createElement("td");
    gstValue.textContent = `${invoiceData.sgst.toFixed(2)}`;
    gstValue.style.padding = "5px";
    gstValue.style.textAlign = "right";

    gstRow.appendChild(gstLabel);
    gstRow.appendChild(gstValue);
    totalsTable.appendChild(gstRow);

    const cgstRow = document.createElement("tr");

    const cgstLabel = document.createElement("td");
    cgstLabel.textContent = "CGST";
    cgstLabel.style.padding = "5px";
    cgstLabel.style.textAlign = "right";

    const cgstValue = document.createElement("td");
    cgstValue.textContent = `${invoiceData.cgst.toFixed(2)}`;
    cgstValue.style.padding = "5px";
    cgstValue.style.textAlign = "right";

    cgstRow.appendChild(cgstLabel);
    cgstRow.appendChild(cgstValue);
    totalsTable.appendChild(cgstRow);

    // Round off row
    const roundOffRow = document.createElement("tr");

    const roundOffLabel = document.createElement("td");
    roundOffLabel.textContent = "Round Off";
    roundOffLabel.style.padding = "5px";
    roundOffLabel.style.textAlign = "right";

    const roundOffValue = document.createElement("td");
    roundOffValue.textContent = `${roundOff.toFixed(2)}`;
    roundOffValue.style.padding = "5px";
    roundOffValue.style.textAlign = "right";

    roundOffRow.appendChild(roundOffLabel);
    roundOffRow.appendChild(roundOffValue);
    totalsTable.appendChild(roundOffRow);

    // Total row
    const totalRow = document.createElement("tr");

    const totalLabel = document.createElement("td");
    totalLabel.textContent = "TOTAL";
    totalLabel.style.padding = "5px";
    totalLabel.style.textAlign = "right";
    totalLabel.style.fontWeight = "bold";

    const totalValue = document.createElement("td");
    totalValue.textContent = `${invoiceData.grand_total.toFixed(2)}`;
    totalValue.style.padding = "5px";
    totalValue.style.textAlign = "right";
    totalValue.style.fontWeight = "bold";

    totalRow.appendChild(totalLabel);
    totalRow.appendChild(totalValue);
    totalsTable.appendChild(totalRow);

    // Payment method
    const bankDetails = document.createElement("div");
    bankDetails.style.marginTop = "20px";

    const bankTitle = document.createElement("h4");
    bankTitle.textContent = "PAYMENT METHOD";
    bankTitle.style.margin = "0 0 10px 0";
    bankTitle.style.fontSize = "14px";

    const bankName = document.createElement("p");
    bankName.textContent = "Bank Name: Baroda Gujarat Gramin Bank ";
    bankName.style.margin = "2px 0 5px 0";
    bankName.style.fontSize = "12px";

    const acNo = document.createElement("p");
    acNo.textContent = "A/C No: 747811050133";
    acNo.style.margin = "2px 0 5px 0";
    acNo.style.fontSize = "12px";

    const branch = document.createElement("p");
    branch.textContent = "Branch: Chandkeda";
    branch.style.margin = "2px 0 5px 0";
    branch.style.fontSize = "12px";

    const ifsc = document.createElement("p");
    ifsc.textContent = "IFS CODE: BARBOBGGBXX";
    ifsc.style.margin = "2px 0 5px 0";
    ifsc.style.fontSize = "12px";
    ifsc.style.fontWeight = "bold";

    bankDetails.appendChild(bankTitle);
    bankDetails.appendChild(bankName);
    bankDetails.appendChild(acNo);
    bankDetails.appendChild(branch);
    bankDetails.appendChild(ifsc);

    // Footer
    const footer = document.createElement("div");
    footer.style.marginTop = "20px";
    footer.style.padding = "10px";
    footer.style.backgroundColor = "#f5f5f5";
    footer.style.borderRadius = "5px";

    const addressFooter = document.createElement("p");
    addressFooter.textContent =
      "Dairy Flow Dairy Farm, B/h Motera gam, Motera, Sabarmati, Ahmedabad, 380005 Gujarat.";
    addressFooter.style.margin = "2px 0";
    addressFooter.style.fontSize = "12px";

    const contact = document.createElement("p");
    contact.textContent = "+919081411182 | dairyflow@gmail.com | www.dairyflow.in";
    contact.style.margin = "2px 0";
    contact.style.fontSize = "12px";

    footer.appendChild(addressFooter);
    footer.appendChild(contact);

    // Signature
    const signature = document.createElement("div");
    signature.style.textAlign = "right";
    signature.style.marginTop = "30px";

    const signText = document.createElement("p");
    signText.textContent = "For, Dairy Flow Dairy Farm";
    signText.style.margin = "0";
    signText.style.fontWeight = "bold";

    const signLine = document.createElement("div");
    signLine.style.borderTop = "1px solid #000";
    signLine.style.width = "200px";
    signLine.style.marginLeft = "auto";
    signLine.style.marginTop = "20px";

    const signLabel = document.createElement("p");
    signLabel.textContent = "Authorised Signatory";
    signLabel.style.margin = "5px 0 0 0";

    signature.appendChild(signText);
    signature.appendChild(signLine);
    signature.appendChild(signLabel);

    // Assemble all elements
    invoiceElement.appendChild(header);
    invoiceElement.appendChild(invoiceTo);
    invoiceElement.appendChild(detailsRow);
    invoiceElement.appendChild(table);
    invoiceElement.appendChild(totalsTable);
    invoiceElement.appendChild(bankDetails);
    invoiceElement.appendChild(footer);
    invoiceElement.appendChild(signature);

    // Print window setup
    const printWindow = window.open("", "_blank");
    printWindow.document.write(`
      <html>
        <head>
          <title>Invoice ${invoiceNumber}</title>
          <style>
            @media print {
              body { 
                margin: 0; 
                padding: 0; 
                font-family: Arial, sans-serif;
              }
              @page {
                size: auto;
                margin: 5mm;
              }
            }
            body {
              color: #000;
            }
          </style>
        </head>
        <body>
          ${invoiceElement.outerHTML}
          <script>
            window.onload = function() {
              setTimeout(function() {
                window.print();
                window.close();
              }, 200);
            };
          </script>
        </body>
      </html>
    `);
    printWindow.document.close();
  };

  const handleEditPaymentMethod = async () => {
    if (!editInvoiceNumber || !editPaymentMethod) {
      toast.error('Please enter invoice number and select payment method.');
      return;
    }
    setEditLoading(true);
    try {
      await axios.patch(
        `${import.meta.env.VITE_API_BASE_URL}/api/sales/update-payment-method`,
        {
          invoice_number: editInvoiceNumber,
          payment_method: editPaymentMethod,
        }
      );
      toast.success('Payment method updated!');
      setEditInvoiceNumber('');
      setEditPaymentMethod('');
      fetchInvoices();
      fetchAllInvoicesForExport();
    } catch (err) {
      toast.error(
        err.response?.data?.message || 'Failed to update payment method.'
      );
    } finally {
      setEditLoading(false);
    }
  };

  // Filter invoices by product if productFilter is set
  const filteredAllInvoices = productFilter
    ? allInvoices.filter(inv => {
        const invoiceData = inv.invoice_data || inv;
        return (invoiceData.products || []).some(p =>
          p.name.trim().toLowerCase() === productFilter.trim().toLowerCase()
        );
      })
    : allInvoices;

  // Pagination logic on filteredAllInvoices
  const indexOfLastInvoice = currentPage * invoicesPerPage;
  const indexOfFirstInvoice = indexOfLastInvoice - invoicesPerPage;
  const currentInvoices = filteredAllInvoices.slice(indexOfFirstInvoice, indexOfLastInvoice);

  const pageNumbers = [];
  for (let i = 1; i <= Math.ceil(totalInvoices / invoicesPerPage); i++) {
    pageNumbers.push(i);
  }

  return (
    <div className={styles.container}>
      <h2 className={styles.header}>
        <i className="fas fa-file-invoice me-2"></i>
        Invoice Management
      </h2>

      <div className="mb-4 p-3 border rounded bg-light">
        <h5>Edit Payment Method by Invoice Number</h5>
        <div className="row align-items-end">
          <div className="col-md-4">
            <label>Invoice Number</label>
            <input
              type="text"
              className="form-control"
              value={editInvoiceNumber}
              onChange={e => setEditInvoiceNumber(e.target.value)}
              placeholder="Enter invoice number"
            />
          </div>
          <div className="col-md-4">
            <label>Payment Method</label>
            <select
              className="form-control"
              value={editPaymentMethod}
              onChange={e => setEditPaymentMethod(e.target.value)}
            >
              <option value="">Select payment method</option>
              {paymentMethods.map(method => (
                <option key={method} value={method}>{method}</option>
              ))}
            </select>
          </div>
          <div className="col-md-4">
            <button
              className="btn btn-primary mt-2"
              onClick={handleEditPaymentMethod}
              disabled={editLoading}
              type="button"
            >
              {editLoading ? 'Updating...' : 'Edit'}
            </button>
          </div>
        </div>
      </div>

      <Form onSubmit={handleSearchSubmit} className={styles.searchForm}>
        <Row>
          <Col md={3}>
            <Form.Group>
              <Form.Label>Customer Name</Form.Label>
              <Form.Control
                type="text"
                name="customer_name"
                value={searchParams.customer_name}
                onChange={handleSearchChange}
                placeholder="Search by customer"
              />
            </Form.Group>
          </Col>
          <Col md={3}>
            <Form.Group>
              <Form.Label>Invoice Number</Form.Label>
              <Form.Control
                type="text"
                name="invoice_number"
                value={searchParams.invoice_number}
                onChange={handleSearchChange}
                placeholder="Search by invoice #"
              />
            </Form.Group>
          </Col>
          <Col md={2}>
            <Form.Group>
              <Form.Label>From Date</Form.Label>
              <Form.Control
                type="date"
                name="start_date"
                value={searchParams.start_date}
                onChange={handleSearchChange}
              />
            </Form.Group>
          </Col>
          <Col md={2}>
            <Form.Group>
              <Form.Label>To Date</Form.Label>
              <Form.Control
                type="date"
                name="end_date"
                value={searchParams.end_date}
                onChange={handleSearchChange}
              />
            </Form.Group>
          </Col>
          <Col md={2}>
            <Form.Group>
              <Form.Label>Product Filter</Form.Label>
              <Form.Select
                value={productFilter}
                onChange={e => setProductFilter(e.target.value)}
              >
                <option value="">All Products</option>
                {Object.keys(productUnits).map((prod) => (
                  <option key={prod} value={prod}>{prod}</option>
                ))}
              </Form.Select>
            </Form.Group>
          </Col>
        </Row>
        <Row className="mt-3">
          <Col md={12} className="d-flex justify-content-end">
            <Button
              variant="secondary"
              onClick={handleResetSearch}
              className="me-2"
            >
              Reset
            </Button>
            <Button
              variant="success"
              onClick={exportToExcel}
              disabled={exportLoading || filteredAllInvoices.length === 0}
              className="me-2"
            >
              {exportLoading ? (
                <>
                  <Spinner
                    as="span"
                    animation="border"
                    size="sm"
                    role="status"
                    aria-hidden="true"
                    className="me-2"
                  />
                  Loading...
                </>
              ) : (
                <>
                  <i className="fas fa-file-excel me-1"></i> Excel
                </>
              )}
            </Button>
            <Button
              variant="primary"
              onClick={generateSalesReportPDF}
              disabled={exportLoading || filteredAllInvoices.length === 0}
            >
              <i className="fas fa-file-pdf me-1"></i> PDF
            </Button>
          </Col>
        </Row>
      </Form>

      {loading ? (
        <div className={styles.loadingContainer}>
          <Spinner animation="border" variant="primary" />
          <span className="ms-2">Loading invoices...</span>
        </div>
      ) : (
        <>
          <div className="table-responsive">
            <Table striped bordered hover className="mt-4">
              <thead className="table-dark">
                <tr>
                  <th>Invoice #</th>
                  <th>Date</th>
                  <th>Customer</th>
                  <th>Payment</th>
                  <th>Items</th>
                  <th>Quantity</th>
                  <th>Subtotal</th>
                  <th>Discount</th>
                  <th>GST</th>
                  <th>Round Off</th>
                  <th>Total</th>
                  <th>Status</th>
                  <th>Actions</th>
                </tr>
              </thead>
              <tbody>
                {currentInvoices && currentInvoices.length > 0 ? (
                  currentInvoices.map((invoice) => {
                    const invoiceData = invoice.invoice_data || invoice;
                    const roundOff = calculateRoundOff(invoiceData);
                    const products = invoiceData.products || [];
                    let productCol = "";
                    let quantityCol = "";
                    if (products.length === 1) {
                      const p = products[0];
                      productCol = p.name;
                      quantityCol = `${p.quantity} ${productUnits[p.name] || ""}`;
                    } else if (products.length > 1) {
                      // Show each product with quantity and unit in the format: name(quantity unit)
                      productCol = products
                        .map((p) => `${p.name}(${p.quantity} ${productUnits[p.name] || ""})`)
                        .join(", ");
                      quantityCol = ""; // For multi-product, leave quantity column empty
                    }
                    return (
                      <tr key={invoice.id || invoiceData.invoice_number}>
                        <td>{invoice.invoice_number || invoiceData.invoice_number}</td>
                        <td>
                          {invoiceData.date
                            ? new Date(invoiceData.date).toLocaleDateString("en-IN")
                            : ""}
                        </td>
                        <td>{invoiceData.customer_name || ""}</td>
                        <td>{invoiceData.payment_method || ""}</td>
                        <td><small>{productCol}</small></td>
                        <td><small>{quantityCol}</small></td>
                        <td>₹{(invoiceData.subtotal || 0).toFixed(2)}</td>
                        <td>
                          {invoiceData.discount > 0 ? (
                            <Badge bg="warning" text="dark">
                              ₹
                              {(
                                ((invoiceData.subtotal || 0) * (invoiceData.discount || 0)) /
                                100
                              ).toFixed(2)}
                            </Badge>
                          ) : (
                            "-"
                          )}
                        </td>
                        <td>₹{(invoiceData.total_gst || 0).toFixed(2)}</td>
                        <td>₹{roundOff.toFixed(2)}</td>
                        <td className="fw-bold">
                          ₹{(invoiceData.grand_total || 0).toFixed(2)}
                        </td>
                        <td>
                          <Badge
                            bg={invoiceData.payment_status === "paid" ? "success" : "warning"}
                          >
                            {invoiceData.payment_status === "paid" ? "Paid" : "Pending"}
                          </Badge>
                        </td>
                        <td>
                          <Button
                            variant="success"
                            size="sm"
                            onClick={() => printInvoice(invoice)}
                            className="mb-1"
                          >
                            <i className="fas fa-print"></i> Print
                          </Button>
                        </td>
                      </tr>
                    );
                  })
                ) : (
                  <tr>
                    <td colSpan="13" className="text-center py-4">
                      <i className="fas fa-file-invoice fa-2x text-muted mb-2"></i>
                      <p>No invoices found</p>
                      <Button variant="primary" onClick={handleResetSearch}>
                        Reset Search
                      </Button>
                    </td>
                  </tr>
                )}
              </tbody>
            </Table>
          </div>
          {currentInvoices && currentInvoices.length > 0 && (
            <div className="d-flex justify-content-between align-items-center mt-3">
              <div>
                Showing {(indexOfFirstInvoice + 1)} to{" "}
                {Math.min(indexOfLastInvoice, totalInvoices)} of{" "}
                {totalInvoices} invoices
              </div>
              <Pagination>
                <Pagination.Prev
                  onClick={() =>
                    setCurrentPage((prev) => Math.max(prev - 1, 1))
                  }
                  disabled={currentPage === 1}
                />

                {/* Always show first page */}
                <Pagination.Item
                  active={1 === currentPage}
                  onClick={() => setCurrentPage(1)}
                >
                  1
                </Pagination.Item>

                {/* Show ellipsis if needed */}
                {currentPage > 4 && <Pagination.Ellipsis disabled />}

                {/* Show current page and surrounding pages */}
                {[
                  currentPage - 2,
                  currentPage - 1,
                  currentPage,
                  currentPage + 1,
                  currentPage + 2,
                ].map(
                  (page) =>
                    page > 1 &&
                    page < pageNumbers.length && (
                      <Pagination.Item
                        key={page}
                        active={page === currentPage}
                        onClick={() => setCurrentPage(page)}
                      >
                        {page}
                      </Pagination.Item>
                    )
                )}

                {/* Show ellipsis if needed */}
                {currentPage < pageNumbers.length - 3 && (
                  <Pagination.Ellipsis disabled />
                )}

                {/* Always show last page if more than 1 page */}
                {pageNumbers.length > 1 && (
                  <Pagination.Item
                    active={pageNumbers.length === currentPage}
                    onClick={() => setCurrentPage(pageNumbers.length)}
                  >
                    {pageNumbers.length}
                  </Pagination.Item>
                )}

                <Pagination.Next
                  onClick={() =>
                    setCurrentPage((prev) =>
                      Math.min(prev + 1, pageNumbers.length)
                    )
                  }
                  disabled={currentPage === pageNumbers.length}
                />
              </Pagination>
            </div>
          )}
        </>
      )}
    </div>
  );
};

export default InvoiceManagement;
