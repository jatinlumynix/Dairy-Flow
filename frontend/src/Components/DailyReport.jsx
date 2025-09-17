import React, { useState, useEffect } from "react";
import styles from "./DailyReport.module.css";
import {
  Form,
  Row,
  Col,
  Button,
  Table,
  Tabs,
  Tab,
  Badge,
} from "react-bootstrap";
import jsPDF from "jspdf";
import autoTable from "jspdf-autotable";
import axios from "axios";
import { ToastContainer, toast } from "react-toastify";
import "react-toastify/dist/ReactToastify.css";
import * as XLSX from "xlsx";

const DailyReport = () => {
  const [date, setDate] = useState(new Date().toISOString().split("T")[0]);
  const [shift, setShift] = useState("");
  const [deliveryBoy, setDeliveryBoy] = useState("");
  const [editId, setEditId] = useState(null);
  const [editData, setEditData] = useState({});
  const [allCustomers, setAllCustomers] = useState([]);
  const [deliveryBoyCustomers, setDeliveryBoyCustomers] = useState([]);
  const [deliveryBoys, setDeliveryBoys] = useState([]);
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState(null);
  const [isSubmitted, setIsSubmitted] = useState(false);
  const [milkPrice, setMilkPrice] = useState(null);
  const [activeTab, setActiveTab] = useState("all");
  const [reportId, setReportId] = useState(null);
  const [customerPrices, setCustomerPrices] = useState({});

  // Fetch milk price
  useEffect(() => {
    const fetchMilkPrice = async () => {
      try {
        const response = await axios.get(
          `${
            import.meta.env.VITE_API_BASE_URL
          }/api/products/get-price?product_name=Milk`
        );
        if (response.data.success) {
          setMilkPrice(response.data.data.price);
        }
      } catch (err) {
        console.error("Failed to fetch milk price:", err);
      }
    };

    fetchMilkPrice();
  }, []);

  // Fetch delivery boys when shift changes
  useEffect(() => {
    const fetchDeliveryBoys = async () => {
      if (!shift) {
        setDeliveryBoys([]);
        setDeliveryBoy("");
        return;
      }

      setIsLoading(true);
      setError(null);

      try {
        const response = await axios.get(
          `${
            import.meta.env.VITE_API_BASE_URL
          }/api/dailyreport/delivery-boys/${shift}`
        );

        if (!response.data.success) {
          throw new Error(
            response.data.message || "Failed to fetch delivery boys"
          );
        }

        setDeliveryBoys(response.data.data || []);
        setDeliveryBoy("");
      } catch (err) {
        setError(err.message);
        setDeliveryBoys([]);
      } finally {
        setIsLoading(false);
      }
    };

    fetchDeliveryBoys();
  }, [shift]);

  // Fetch all customers for the shift when date or shift changes
  useEffect(() => {
    const fetchAllCustomers = async () => {
      if (!date || !shift) {
        setAllCustomers([]);
        setDeliveryBoyCustomers([]);
        setIsSubmitted(false);
        return;
      }

      setIsLoading(true);
      setError(null);

      try {
        const response = await axios.get(
          `${
            import.meta.env.VITE_API_BASE_URL
          }/api/dailyreport/shift-customers/${date}/${shift}`
        );

        if (!response.data.success) {
          throw new Error(response.data.message || "Failed to fetch customers");
        }

        // Also fetch delivery status and remarks
        const deliveryInfoResponse = await axios.get(
          `${
            import.meta.env.VITE_API_BASE_URL
          }/api/dailyreport/delivery-info/${date}/${shift}`
        );

        const deliveryInfoMap = {};
        if (deliveryInfoResponse.data.success) {
          deliveryInfoResponse.data.data.forEach((info) => {
            deliveryInfoMap[info.customer_id] = {
              delivered_status: info.delivered_status,
              remarks: info.remarks,
            };
          });
        }

        const customersWithStatus = response.data.data.map((customer) => ({
          ...customer,
          delivered_bottle_500ml: customer.delivered_bottle_500ml || 0,
          delivered_bottle_1l: customer.delivered_bottle_1l || 0,
          delivered_status:
            deliveryInfoMap[customer.customer_id]?.delivered_status || false,
          remarks: deliveryInfoMap[customer.customer_id]?.remarks || "",
          is_alternative_day: customer.is_alternative_day || false,
        }));

        // Sort customers by customer_id in ascending order
        const sortedCustomers = customersWithStatus.sort((a, b) => a.customer_id - b.customer_id);

        setAllCustomers(sortedCustomers);
        setReportId(response.data.reportId || null);

        if (response.data.reportId) {
          setIsSubmitted(true);
        } else {
          setIsSubmitted(false);
        }
      } catch (err) {
        setError(err.message);
        setAllCustomers([]);
        setDeliveryBoyCustomers([]);
      } finally {
        setIsLoading(false);
      }
    };

    fetchAllCustomers();
  }, [date, shift]);

  // Fetch customers for specific delivery boy when delivery boy changes
  useEffect(() => {
    const fetchDeliveryBoyCustomers = async () => {
      if (!date || !shift || !deliveryBoy) {
        setDeliveryBoyCustomers([]);
        return;
      }

      setIsLoading(true);
      setError(null);

      try {
        const response = await axios.get(
          `${
            import.meta.env.VITE_API_BASE_URL
          }/api/dailyreport/deliveryboy-customers/${date}/${shift}/${deliveryBoy}`
        );

        if (!response.data.success) {
          throw new Error(response.data.message || "Failed to fetch customers");
        }

        // Also fetch delivery status and remarks
        const deliveryInfoResponse = await axios.get(
          `${
            import.meta.env.VITE_API_BASE_URL
          }/api/dailyreport/delivery-info/${date}/${shift}`
        );

        const deliveryInfoMap = {};
        if (deliveryInfoResponse.data.success) {
          deliveryInfoResponse.data.data.forEach((info) => {
            deliveryInfoMap[info.customer_id] = {
              delivered_status: info.delivered_status,
              remarks: info.remarks,
            };
          });
        }

        const customersWithStatus = response.data.data.map((customer) => ({
          ...customer,
          delivered_bottle_500ml: customer.delivered_bottle_500ml || 0,
          delivered_bottle_1l: customer.delivered_bottle_1l || 0,
          delivered_status:
            deliveryInfoMap[customer.customer_id]?.delivered_status || false,
          remarks: deliveryInfoMap[customer.customer_id]?.remarks || "",
          is_alternative_day: customer.is_alternative_day || false,
        }));

        // Sort customers by customer_id in ascending order
        const sortedCustomers = customersWithStatus.sort((a, b) => a.customer_id - b.customer_id);

        setDeliveryBoyCustomers(sortedCustomers);
      } catch (err) {
        setError(err.message);
        setDeliveryBoyCustomers([]);
      } finally {
        setIsLoading(false);
      }
    };

    fetchDeliveryBoyCustomers();
  }, [date, shift, deliveryBoy]);

  // Calculate totals for all customers
  const totalAllBottle500ml = allCustomers.reduce(
    (sum, customer) => sum + (customer.delivered_bottle_500ml || 0),
    0
  );

  const totalAllBottle1L = allCustomers.reduce(
    (sum, customer) => sum + (customer.delivered_bottle_1l || 0),
    0
  );

  const totalAllMilk = totalAllBottle500ml * 0.5 + totalAllBottle1L;

  // Calculate totals for delivery boy customers
  const totalDeliveryBoyBottle500ml = deliveryBoyCustomers.reduce(
    (sum, customer) => sum + (customer.delivered_bottle_500ml || 0),
    0
  );

  const totalDeliveryBoyBottle1L = deliveryBoyCustomers.reduce(
    (sum, customer) => sum + (customer.delivered_bottle_1l || 0),
    0
  );

  const totalDeliveryBoyMilk =
    totalDeliveryBoyBottle500ml * 0.5 + totalDeliveryBoyBottle1L;

  const handleEdit = (customer, source) => {
    setEditId(customer.customer_id);
    setEditData({
      ...customer,
      source, // 'all' or 'deliveryBoy'
      bottle_500ml: customer.delivered_bottle_500ml,
      bottle_1l: customer.delivered_bottle_1l,
      delivered_status: customer.delivered_status,
      remarks: customer.remarks || "",
      is_alternative_day: customer.is_alternative_day,
    });
  };

  const handleSave = async () => {
    if (!editId) return;

    setIsLoading(true);
    setError(null);

    try {
      const response = await axios.post(
        `${import.meta.env.VITE_API_BASE_URL}/api/dailyreport/save-edit`,
        {
          date,
          shift,
          customer_id: editId,
          delivery_boy: editData.delivery_boy,
          bottle_500ml: editData.bottle_500ml || 0,
          bottle_1l: editData.bottle_1l || 0,
          delivered_status: editData.delivered_status,
          remarks: editData.remarks,
          edited_by: "admin",
          is_alternative_day: editData.is_alternative_day,
        }
      );

      if (!response.data.success) {
        throw new Error(response.data.message || "Failed to save edit");
      }

      // Update both all customers and delivery boy customers
      const updateCustomer = (customer) => {
        if (customer.customer_id === editId) {
          return {
            ...customer,
            delivered_bottle_500ml: editData.bottle_500ml || 0,
            delivered_bottle_1l: editData.bottle_1l || 0,
            delivered_status: editData.delivered_status,
            remarks: editData.remarks,
            is_alternative_day: editData.is_alternative_day,
          };
        }
        return customer;
      };

      setAllCustomers((prev) => prev.map(updateCustomer));

      // Update delivery boy customers if the customer exists in that view
      setDeliveryBoyCustomers((prev) => {
        const customerExists = prev.some((c) => c.customer_id === editId);
        if (customerExists) {
          return prev.map(updateCustomer);
        }
        return prev;
      });

      toast.success("Changes saved successfully!");
      setEditId(null);

      // Refresh data to ensure consistency
      const allCustomersResponse = await axios.get(
        `${
          import.meta.env.VITE_API_BASE_URL
        }/api/dailyreport/shift-customers/${date}/${shift}`
      );
      if (allCustomersResponse.data.success) {
        const customersWithStatus = allCustomersResponse.data.data.map((customer) => ({
          ...customer,
          delivered_bottle_500ml: customer.delivered_bottle_500ml || 0,
          delivered_bottle_1l: customer.delivered_bottle_1l || 0,
          delivered_status: customer.delivered_status || false,
          remarks: customer.remarks || "",
          is_alternative_day: customer.is_alternative_day || false,
        }));
        const sortedCustomers = customersWithStatus.sort((a, b) => a.customer_id - b.customer_id);
        setAllCustomers(sortedCustomers);
      }

      if (deliveryBoy) {
        const deliveryBoyResponse = await axios.get(
          `${
            import.meta.env.VITE_API_BASE_URL
          }/api/dailyreport/deliveryboy-customers/${date}/${shift}/${deliveryBoy}`
        );
        if (deliveryBoyResponse.data.success) {
          const customersWithStatus = deliveryBoyResponse.data.data.map((customer) => ({
            ...customer,
            delivered_bottle_500ml: customer.delivered_bottle_500ml || 0,
            delivered_bottle_1l: customer.delivered_bottle_1l || 0,
            delivered_status: customer.delivered_status || false,
            remarks: customer.remarks || "",
            is_alternative_day: customer.is_alternative_day || false,
          }));
          const sortedCustomers = customersWithStatus.sort((a, b) => a.customer_id - b.customer_id);
          setDeliveryBoyCustomers(sortedCustomers);
        }
      }
    } catch (err) {
      setError(err.message);
      toast.error("Failed to save changes");
    } finally {
      setIsLoading(false);
    }
  };

  const handleCancel = () => {
    setEditId(null);
  };

  const handleSubmit = async () => {
    if (!date || !shift || !milkPrice) {
      toast.error("Please fill all required fields");
      return;
    }

    setIsLoading(true);
    setError(null);

    try {
      const prices = {};
      allCustomers.forEach(c => {
        if (c.milkvalue === 2 && customerPrices[c.customer_id]) {
          prices[c.customer_id] = parseFloat(customerPrices[c.customer_id]);
        }
      });

      const response = await axios.post(
        `${import.meta.env.VITE_API_BASE_URL}/api/dailyreport/submit`,
        {
          date,
          shift,
          price: milkPrice,
          prices // send prices object for milkvalue==2
        }
      );

      if (!response.data.success) {
        throw new Error(response.data.message || "Failed to submit report");
      }

      toast.success("Report submitted successfully!");
      setIsSubmitted(true);
      setReportId(response.data.reportId);

      // Refresh the customer list to reflect the submission
      const customersResponse = await axios.get(
        `${
          import.meta.env.VITE_API_BASE_URL
        }/api/dailyreport/shift-customers/${date}/${shift}`
      );
      if (customersResponse.data.success) {
        const customersWithStatus = customersResponse.data.data.map((customer) => ({
          ...customer,
          delivered_bottle_500ml: customer.delivered_bottle_500ml || 0,
          delivered_bottle_1l: customer.delivered_bottle_1l || 0,
          delivered_status: customer.delivered_status || false,
          remarks: customer.remarks || "",
          is_alternative_day: customer.is_alternative_day || false,
        }));
        const sortedCustomers = customersWithStatus.sort((a, b) => a.customer_id - b.customer_id);
        setAllCustomers(sortedCustomers);
      }
    } catch (err) {
      setError(err.message);
      toast.error("Failed to submit report");
    } finally {
      setIsLoading(false);
    }
  };

  const handlePrintAllCustomers = () => {
    const doc = new jsPDF();

    // Report Header
    doc.setFontSize(16);
    doc.text("Daily Milk Delivery Report - All Customers", 105, 10, {
      align: "center",
    });
    doc.setFontSize(12);
    doc.text(`Date: ${date}`, 14, 20);
    doc.text(`Shift: ${shift}`, 14, 30);

    // Customer Details Table
    autoTable(doc, {
      startY: 40,
      head: [
        [
          "ID",
          "Name",
          "Delivery Boy",
          "500ml",
          "1L",
          "Status",
          "Remarks",
          "Total Milk",
        ],
      ],
      body: allCustomers.map((c) => [
        c.customer_id,
        c.name,
        c.delivery_boy,
        c.delivered_bottle_500ml,
        c.delivered_bottle_1l,
        c.delivered_status ? "Delivered" : "Pending",
        c.remarks || "-",
        (c.delivered_bottle_500ml * 0.5 + c.delivered_bottle_1l).toFixed(1) +
          "L",
      ]),
      styles: { fontSize: 9, cellPadding: 2 },
      columnStyles: {
        0: { cellWidth: 15 },
        1: { cellWidth: 30 },
        2: { cellWidth: 25 },
        3: { cellWidth: 15 },
        4: { cellWidth: 15 },
        5: { cellWidth: 20 },
        6: { cellWidth: 30 },
        7: { cellWidth: 20 },
      },
    });

    // Summary Section
    const finalY = doc.lastAutoTable.finalY + 10;
    doc.setFontSize(12);
    doc.text(`Total 500ml Bottles: ${totalAllBottle500ml}`, 14, finalY);
    doc.text(`Total 1L Bottles: ${totalAllBottle1L}`, 14, finalY + 5);
    doc.text(`Total Milk: ${totalAllMilk.toFixed(1)} Liters`, 14, finalY + 10);

    // Save PDF
    doc.save(`All_Customers_${date}_${shift}_report.pdf`);
  };

  const handlePrintDeliveryBoy = () => {
    if (!deliveryBoy) return;

    const doc = new jsPDF();

    // Report Header
    doc.setFontSize(16);
    doc.text("Daily Milk Delivery Report", 105, 10, { align: "center" });
    doc.setFontSize(12);
    doc.text(`Date: ${date}`, 14, 20);
    doc.text(`Shift: ${shift}`, 14, 30);
    doc.text(`Delivery Boy: ${deliveryBoy}`, 14, 40);

    // Customer Details Table (without status and remarks)
    autoTable(doc, {
      startY: 50,
      head: [["ID", "Name", "Address", "Phone", "500ml", "1L", "Total Milk"]],
      body: deliveryBoyCustomers.map((c) => [
        c.customer_id,
        c.name,
        c.address,
        c.phone,
        c.delivered_bottle_500ml,
        c.delivered_bottle_1l,
        (c.delivered_bottle_500ml * 0.5 + c.delivered_bottle_1l).toFixed(1) +
          "L",
      ]),
      styles: { fontSize: 9, cellPadding: 2 },
      columnStyles: {
        0: { cellWidth: 15 },
        1: { cellWidth: 25 },
        2: { cellWidth: 35 },
        3: { cellWidth: 20 },
        4: { cellWidth: 15 },
        5: { cellWidth: 15 },
        6: { cellWidth: 20 },
      },
    });

    // Summary Section
    const finalY = doc.lastAutoTable.finalY + 10;
    doc.setFontSize(12);
    doc.text(`Total 500ml Bottles: ${totalDeliveryBoyBottle500ml}`, 14, finalY);
    doc.text(`Total 1L Bottles: ${totalDeliveryBoyBottle1L}`, 14, finalY + 5);
    doc.text(
      `Total Milk: ${totalDeliveryBoyMilk.toFixed(1)} Liters`,
      14,
      finalY + 10
    );

    // Save PDF
    doc.save(`${deliveryBoy}_${date}_${shift}_report.pdf`);
  };

  const handleExportAllCustomersExcel = () => {
    const wsData = [
      [
        "ID",
        "Name",
        "Delivery Boy",
        "500ml",
        "1L",
        "Status",
        "Remarks",
        "Total Milk",
      ],
      ...allCustomers.map((c) => [
        c.customer_id,
        c.name,
        c.delivery_boy,
        c.delivered_bottle_500ml,
        c.delivered_bottle_1l,
        c.delivered_status ? "Delivered" : "Pending",
        c.remarks || "-",
        (c.delivered_bottle_500ml * 0.5 + c.delivered_bottle_1l).toFixed(1) + "L",
      ]),
      [],
      [
        `Total 500ml Bottles:`, totalAllBottle500ml
      ],
      [
        `Total 1L Bottles:`, totalAllBottle1L
      ],
      [
        `Total Milk:`, `${totalAllMilk.toFixed(1)} Liters`
      ],
    ];
    const ws = XLSX.utils.aoa_to_sheet(wsData);
    const wb = XLSX.utils.book_new();
    XLSX.utils.book_append_sheet(wb, ws, "All Customers");
    XLSX.writeFile(wb, `All_Customers_${date}_${shift}_report.xlsx`);
  };

  const renderCustomerRow = (customer, source) => {
    const isEditing = editId === customer.customer_id && editData.source === source;
    const isAlternative = customer.delivery_type === "alternative";

    return (
      <tr
        key={customer.customer_id}
        className={isAlternative ? styles.alternativeCustomer : ""}
      >
        <td>
          {customer.customer_id}
          {isAlternative && <span className="badge bg-warning ms-2">Alt</span>}
          {isAlternative && customer.is_alternative_day === false && (
            <span className="badge bg-secondary ms-2">Non-Delivery Day</span>
          )}
        </td>
        <td>{customer.name}</td>
        <td>{customer.address}</td>
        <td>{customer.phone}</td>
        <td>
          {customer.milkvalue === 2 ? (
            <input
              type="number"
              min="0"
              step="0.01"
              value={customerPrices[customer.customer_id] || ""}
              onChange={e => setCustomerPrices(prev => ({ ...prev, [customer.customer_id]: e.target.value }))}
              placeholder="Enter price"
              style={{ width: "80px" }}
            />
          ) : (
            milkPrice
          )}
        </td>
        <td>
          {isEditing ? (
            <Form.Control
              type="number"
              value={editData.bottle_500ml}
              onChange={(e) =>
                setEditData({
                  ...editData,
                  bottle_500ml: e.target.value === "" ? null : Number(e.target.value),
                })
              }
              size="sm"
              min="0"
            />
          ) : (
            customer.delivered_bottle_500ml
          )}
        </td>
        <td>
          {isEditing ? (
            <Form.Control
              type="number"
              value={editData.bottle_1l}
              onChange={(e) =>
                setEditData({
                  ...editData,
                  bottle_1l: e.target.value === "" ? null : Number(e.target.value),
                })
              }
              size="sm"
              min="0"
            />
          ) : (
            customer.delivered_bottle_1l
          )}
        </td>
        <td>
          {isEditing ? (
            <Form.Check
              type="checkbox"
              label="Delivered"
              checked={editData.delivered_status}
              onChange={(e) =>
                setEditData({ ...editData, delivered_status: e.target.checked })
              }
            />
          ) : (
            <Badge bg={customer.delivered_status ? "success" : "warning"}>
              {customer.delivered_status ? "Delivered" : "Pending"}
            </Badge>
          )}
        </td>
        <td>
          {isEditing ? (
            <Form.Control
              as="textarea"
              rows={1}
              value={editData.remarks}
              onChange={(e) =>
                setEditData({ ...editData, remarks: e.target.value })
              }
              size="sm"
            />
          ) : (
            customer.remarks || "-"
          )}
        </td>
        <td>
          {(
            (customer.delivered_bottle_500ml || 0) * 0.5 +
            (customer.delivered_bottle_1l || 0)
          ).toFixed(1)}
          L
        </td>
        <td>
          {isEditing ? (
            <div className="d-flex gap-1">
              <Button variant="success" onClick={handleSave} size="sm">
                Save
              </Button>
              <Button variant="secondary" onClick={handleCancel} size="sm">
                Cancel
              </Button>
            </div>
          ) : (
            <Button
              variant="warning"
              onClick={() => handleEdit(customer, source)}
              size="sm"
            >
              Edit
            </Button>
          )}
        </td>
      </tr>
    );
  };

  return (
    <div className={styles.reportContainer}>
      <Row>
        <Col md={6}>
          <h2 className={styles.title}>Daily Report</h2>
        </Col>
        <Col md={6} className="d-flex justify-content-start px-4">
          <h6>
            {milkPrice && <span>Milk Price: ₹{milkPrice}/L </span>}
            {activeTab === "all" && (
              <>
                <span className="ps-3">500ml: {totalAllBottle500ml}</span>
                <span className="ps-3">1L: {totalAllBottle1L}</span>
                <span className="ps-3">Total: {totalAllMilk.toFixed(1)}L</span>
              </>
            )}
            {activeTab === "deliveryBoy" && deliveryBoy && (
              <>
                <span className="ps-3">
                  500ml: {totalDeliveryBoyBottle500ml}
                </span>
                <span className="ps-3">1L: {totalDeliveryBoyBottle1L}</span>
                <span className="ps-3">
                  Total: {totalDeliveryBoyMilk.toFixed(1)}L
                </span>
              </>
            )}
          </h6>
        </Col>
      </Row>

      {error && <div className="alert alert-danger mb-3">Error: {error}</div>}

      <Form>
        <Row>
          <Col md={3}>
            <Form.Group>
              <Form.Label>Date</Form.Label>
              <Form.Control
                type="date"
                value={date}
                onChange={(e) => setDate(e.target.value)}
                size="sm"
              />
            </Form.Group>
          </Col>
          <Col md={3}>
            <Form.Group>
              <Form.Label>Shift</Form.Label>
              <Form.Control
                as="select"
                value={shift}
                onChange={(e) => setShift(e.target.value)}
                size="sm"
              >
                <option value="">Select Shift</option>
                <option value="Morning">Morning</option>
                <option value="Evening">Evening</option>
              </Form.Control>
            </Form.Group>
          </Col>
          <Col md={3}>
            <Form.Group>
              <Form.Label>Delivery Boy</Form.Label>
              <Form.Control
                as="select"
                value={deliveryBoy}
                onChange={(e) => setDeliveryBoy(e.target.value)}
                disabled={!shift || isLoading}
                size="sm"
              >
                <option value="">Select Delivery Boy</option>
                {deliveryBoys.map((boy) => (
                  <option key={boy.name} value={boy.name}>
                    {boy.name}
                  </option>
                ))}
              </Form.Control>
            </Form.Group>
          </Col>
          <Col md={3} className="d-flex align-items-center mt-4">
            {activeTab === "all" && (
              <Button
                variant="primary"
                onClick={handleSubmit}
                disabled={isSubmitted || isLoading || !shift || !date}
                className="w-75"
                size="sm"
              >
                {isSubmitted ? "Submitted" : "Submit Final Report"}
              </Button>
            )}

            {activeTab === "deliveryBoy" && (
              <Button
                variant="success"
                onClick={handlePrintDeliveryBoy}
                disabled={isLoading || !deliveryBoy}
                className="w-75"
                size="sm"
              >
                Print
              </Button>
            )}
          </Col>
        </Row>
      </Form>

      <Tabs
        activeKey={activeTab}
        onSelect={(k) => setActiveTab(k)}
        className="mb-3 mt-3"
      >
        <Tab eventKey="all" title="All Customers">
          <div className="d-flex justify-content-end mb-2">
            <Button
              variant="info"
              onClick={handlePrintAllCustomers}
              disabled={isLoading || !shift || !date}
              size="sm"
              className="me-2"
            >
              Print All Customers
            </Button>
            <Button
              variant="success"
              onClick={handleExportAllCustomersExcel}
              disabled={isLoading || !shift || !date}
              size="sm"
              className={`me-2 ${styles.exportExcelBtn}`}
            >
              Export to Excel
            </Button>
          </div>

          <div className={styles.tableContainer}>
            {isLoading ? (
              <div className="text-center">Loading...</div>
            ) : (
              <Table striped bordered hover className={styles.customerTable}>
                <thead>
                  <tr>
                    <th>Customer ID</th>
                    <th>Name</th>
                    <th>Address</th>
                    <th>Phone</th>
                    <th>Price</th>
                    <th>500ml Bottles</th>
                    <th>1L Bottles</th>
                    <th>Status</th>
                    <th>Remarks</th>
                    <th>Total Milk</th>
                    <th>Action</th>
                  </tr>
                </thead>
                <tbody>
                  {allCustomers.length > 0 ? (
                    allCustomers.map((customer) =>
                      renderCustomerRow(customer, "all")
                    )
                  ) : (
                    <tr>
                      <td colSpan="10" className="text-center">
                        {shift
                          ? "No customers found for this shift"
                          : "Please select shift"}
                      </td>
                    </tr>
                  )}
                </tbody>
              </Table>
            )}
          </div>
        </Tab>
        <Tab
          eventKey="deliveryBoy"
          title="Delivery Boy Customers"
          disabled={!deliveryBoy}
        >
          <div className={styles.tableContainer}>
            {isLoading ? (
              <div className="text-center">Loading...</div>
            ) : (
              <Table striped bordered hover className={styles.customerTable}>
                <thead>
                  <tr>
                    <th>Customer ID</th>
                    <th>Name</th>
                    <th>Address</th>
                    <th>Phone</th>
                    <th>500ml Bottles</th>
                    <th>1L Bottles</th>
                    <th>Status</th>
                    <th>Remarks</th>
                    <th>Total Milk</th>
                    <th>Action</th>
                  </tr>
                </thead>
                <tbody>
                  {deliveryBoyCustomers.length > 0 ? (
                    deliveryBoyCustomers.map((customer) =>
                      renderCustomerRow(customer, "deliveryBoy")
                    )
                  ) : (
                    <tr>
                      <td colSpan="10" className="text-center">
                        {deliveryBoy
                          ? "No customers assigned to this delivery boy"
                          : "Please select delivery boy"}
                      </td>
                    </tr>
                  )}
                </tbody>
              </Table>
            )}
          </div>
        </Tab>
      </Tabs>

      <ToastContainer />
    </div>
  );
};

export default DailyReport;