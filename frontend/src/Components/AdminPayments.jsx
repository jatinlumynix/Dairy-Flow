import React, { useState, useEffect } from "react";
import { Table, Button, Spinner, Form, Row, Col } from "react-bootstrap";
import axios from "axios";
import { ToastContainer, toast } from "react-toastify";
import "react-toastify/dist/ReactToastify.css";
import jsPDF from "jspdf";
import autoTable from "jspdf-autotable";

const AdminPayments = () => {
  const [payments, setPayments] = useState([]);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState(null);
  const [filterDate, setFilterDate] = useState("");
  const [filterDeliveryBoy, setFilterDeliveryBoy] = useState("");
  const [deliveryBoys, setDeliveryBoys] = useState([]);

  useEffect(() => {
    const fetchData = async () => {
      try {
        // Fetch payments
        const paymentsResponse = await axios.get(
          `${import.meta.env.VITE_API_BASE_URL}/api/payments/all`
        );

        // Fetch delivery boys
        const deliveryBoysResponse = await axios.get(
          `${import.meta.env.VITE_API_BASE_URL}/api/deliveryboy/all`
        );

        if (paymentsResponse.data.success) {
          setPayments(paymentsResponse.data.data);
        } else {
          throw new Error(
            paymentsResponse.data.message || "Failed to fetch payments"
          );
        }

        if (deliveryBoysResponse.data.success) {
          setDeliveryBoys(deliveryBoysResponse.data.data);
        }
      } catch (err) {
        setError(err.message);
        toast.error("Failed to load payments");
      } finally {
        setIsLoading(false);
      }
    };

    fetchData();
  }, []);
  const handleDeletePayment = async (paymentId) => {
    if (
      window.confirm("Are you sure you want to delete this payment record?")
    ) {
      try {
        const response = await axios.delete(
          `${
            import.meta.env.VITE_API_BASE_URL
          }/api/payments/delete/${paymentId}`
        );

        if (response.data.success) {
          toast.success("Payment deleted successfully");
          setPayments(payments.filter((p) => p.id !== paymentId));
        } else {
          throw new Error(response.data.message || "Failed to delete payment");
        }
      } catch (err) {
        toast.error(err.message);
      }
    }
  };

  const handlePrintPDF = () => {
    if (payments.length === 0) {
      toast.warning("No payments to generate report");
      return;
    }

    const doc = new jsPDF();

    // Add title
    doc.setFontSize(18);
    doc.text("Payments Report", 105, 15, { align: "center" });

    // Add filter info if applied
    if (filterDate || filterDeliveryBoy) {
      doc.setFontSize(12);
      let yPos = 25;
      if (filterDate) {
        doc.text(`Date: ${filterDate}`, 14, yPos);
        yPos += 10;
      }
      if (filterDeliveryBoy) {
        doc.text(`Delivery Boy: ${filterDeliveryBoy}`, 14, yPos);
        yPos += 10;
      }
    }

    // Add payment table
    autoTable(doc, {
      startY: filterDate || filterDeliveryBoy ? 45 : 25,
      head: [
        [
          "Date",
          "Customer",
          "Phone",
          "Delivery Boy",
          "Amount",
          "Method",
          "Milk Qty",
        ],
      ],
      body: payments
        .filter((p) => {
          const matchesDate = filterDate ? p.payment_date === filterDate : true;
          const matchesBoy = filterDeliveryBoy
            ? p.delivery_boy === filterDeliveryBoy
            : true;
          return matchesDate && matchesBoy;
        })
        .map((p) => [
          p.payment_date,
          p.customer_name,
          p.phone,
          p.delivery_boy,
          `₹${p.amount}`,
          p.payment_method,
          p.milk_quantity,
        ]),
      styles: { fontSize: 9 },
      columnStyles: {
        0: { cellWidth: 20 },
        1: { cellWidth: 30 },
        2: { cellWidth: 25 },
        3: { cellWidth: 25 },
        4: { cellWidth: 15 },
        5: { cellWidth: 15 },
        6: { cellWidth: 15 },
      },
    });

    // Calculate totals
    const filteredPayments = payments.filter((p) => {
      const matchesDate = filterDate ? p.payment_date === filterDate : true;
      const matchesBoy = filterDeliveryBoy
        ? p.delivery_boy === filterDeliveryBoy
        : true;
      return matchesDate && matchesBoy;
    });

    const totalAmount = filteredPayments.reduce(
      (sum, p) => sum + parseFloat(p.amount),
      0
    );

    const finalY = doc.lastAutoTable.finalY + 10;
    doc.text(`Total Payments: ₹${totalAmount.toFixed(2)}`, 14, finalY);

    doc.save(
      `Payments_Report_${filterDate || "all"}_${filterDeliveryBoy || "all"}.pdf`
    );
  };

  const filteredPayments = payments.filter((p) => {
    const matchesDate = filterDate ? p.payment_date === filterDate : true;
    const matchesBoy = filterDeliveryBoy
      ? p.delivery_boy === filterDeliveryBoy
      : true;
    return matchesDate && matchesBoy;
  });

  const totalAmount = filteredPayments.reduce(
    (sum, p) => sum + parseFloat(p.amount),
    0
  );

  return (
    <div className="p-4">
      <h2 className="mb-4">Payments Management</h2>

      {/* Filters */}
      <Row className="mb-4">
        <Col md={4}>
          <Form.Group>
            <Form.Label>Filter by Date</Form.Label>
            <Form.Control
              type="date"
              value={filterDate}
              onChange={(e) => setFilterDate(e.target.value)}
            />
          </Form.Group>
        </Col>
        <Col md={4}>
          <Form.Group>
            <Form.Label>Filter by Delivery Boy</Form.Label>
            <Form.Select
              value={filterDeliveryBoy}
              onChange={(e) => setFilterDeliveryBoy(e.target.value)}
            >
              <option value="">All Delivery Boys</option>
              {deliveryBoys.map((boy) => (
                <option key={boy.name} value={boy.name}>
                  {boy.name}
                </option>
              ))}
            </Form.Select>
          </Form.Group>
        </Col>
        <Col md={4} className="d-flex align-items-end">
          <Button variant="primary" onClick={handlePrintPDF}>
            Print Report
          </Button>
        </Col>
      </Row>

      {/* Summary */}
      <div className="mb-3 p-3 bg-light rounded">
        <h5>
          Total Payments: ₹{totalAmount.toFixed(2)} ({filteredPayments.length}{" "}
          records)
        </h5>
      </div>

      {/* Payments Table */}
      {isLoading ? (
        <div className="text-center">
          <Spinner animation="border" role="status">
            <span className="visually-hidden">Loading...</span>
          </Spinner>
        </div>
      ) : error ? (
        <div className="alert alert-danger">{error}</div>
      ) : (
        <div className="table-responsive">
          <Table striped bordered hover>
            <thead>
              <tr>
                <th>Date</th>
                <th>Customer ID</th>
                <th>Customer Name</th>
                <th>Phone</th>
                <th>Address</th>
                <th>Delivery Boy</th>
                <th>Shift</th>
                <th>Amount</th>
                <th>Method</th>
                <th>Status</th>
                <th>Actions</th>
              </tr>
            </thead>
            <tbody>
              {filteredPayments.length > 0 ? (
                filteredPayments.map((payment) => (
                  <tr key={payment.id}>
                    <td>{payment.payment_date}</td>
                    <td>{payment.customer_id}</td>
                    <td>{payment.customer_name}</td>
                    <td>{payment.phone}</td>
                    <td>{payment.address}</td>
                    <td>{payment.delivery_boy}</td>
                    <td>{payment.shift}</td>
                    <td>₹{payment.amount}</td>
                    <td>{payment.payment_method}</td>
                    <td>{payment.status}</td>
                    <td>
                      <Button
                        variant="danger"
                        size="sm"
                        onClick={() => handleDeletePayment(payment.id)}
                      >
                        Delete
                      </Button>
                    </td>
                  </tr>
                ))
              ) : (
                <tr>
                  <td colSpan="13" className="text-center">
                    No payments found
                  </td>
                </tr>
              )}
            </tbody>
          </Table>
        </div>
      )}

      <ToastContainer />
    </div>
  );
};

export default AdminPayments;
