import React, { useState, useEffect } from "react";
import axios from "axios";
import { toast } from "react-toastify";
import { Button, Table, Modal } from "react-bootstrap";
import styles from "./PendingPayments.module.css";

export default function PendingPayments() {
  const [pendingPayments, setPendingPayments] = useState([]);
  const [loading, setLoading] = useState(false);
  const [showModal, setShowModal] = useState(false);
  const [selectedPayment, setSelectedPayment] = useState(null);
  const [paymentMethod, setPaymentMethod] = useState("Cash");

  useEffect(() => {
    fetchPendingPayments();
  }, []);

  const fetchPendingPayments = async () => {
    try {
      setLoading(true);
      const response = await axios.get(
        `${import.meta.env.VITE_API_BASE_URL}/api/sales/pending`
      );
      if (response.data.success) {
        // Convert all grand_total values to numbers
        const payments = response.data.data.map((payment) => ({
          ...payment,
          grand_total: Number(payment.grand_total) || 0,
        }));
        setPendingPayments(payments);
      }
    } catch (error) {
      toast.error("Failed to fetch pending payments");
      console.error("Error:", error);
    } finally {
      setLoading(false);
    }
  };

  const handleCompletePayment = (payment) => {
    setSelectedPayment(payment);
    setShowModal(true);
  };

  const confirmPayment = async () => {
    try {
      const response = await axios.put(
        `${import.meta.env.VITE_API_BASE_URL}/api/sales/complete-payment/${
          selectedPayment.id
        }`,
        { paymentMethod }
      );
      if (response.data.success) {
        toast.success("Payment completed successfully");
        fetchPendingPayments();
        setShowModal(false);
      }
    } catch (error) {
      toast.error("Failed to complete payment");
    }
  };

  return (
    <div className={styles.container}>
      <h3 className={styles.title}>Pending Payments</h3>

      {loading ? (
        <div className="text-center my-4">
          <div className="spinner-border text-primary" role="status">
            <span className="visually-hidden">Loading...</span>
          </div>
        </div>
      ) : pendingPayments.length === 0 ? (
        <div className="alert alert-info mt-3">No pending payments found</div>
      ) : (
        <Table striped bordered hover responsive className="mt-3">
          <thead className="table-dark">
            <tr>
              <th>Date</th>
              <th>Customer</th>
              <th>Products</th>
              <th>Amount</th>
              <th>Action</th>
            </tr>
          </thead>
          <tbody>
            {pendingPayments.map((payment) => (
              <tr key={payment.id}>
                <td>{payment.date}</td>
                <td>{payment.customer_name}</td>
                <td>{payment.products}</td>
                <td>₹{(Number(payment.grand_total) || 0).toFixed(2)}</td>
                <td>
                  <Button
                    variant="success"
                    size="sm"
                    onClick={() => handleCompletePayment(payment)}
                  >
                    Complete Payment
                  </Button>
                </td>
              </tr>
            ))}
          </tbody>
        </Table>
      )}

      <Modal show={showModal} onHide={() => setShowModal(false)}>
        <Modal.Header closeButton>
          <Modal.Title>Complete Payment</Modal.Title>
        </Modal.Header>
        <Modal.Body>
          <div className="mb-3">
            <p>
              <strong>Customer:</strong> {selectedPayment?.customer_name}
            </p>
            <p>
              <strong>Amount:</strong> ₹
              {(Number(selectedPayment?.grand_total) || 0).toFixed(2)}
            </p>

            <label className="form-label">Payment Method:</label>
            <select
              className="form-select"
              value={paymentMethod}
              onChange={(e) => setPaymentMethod(e.target.value)}
            >
              <option value="Cash">Cash</option>
              <option value="Online">Online</option>
            </select>
          </div>
        </Modal.Body>
        <Modal.Footer>
          <Button variant="secondary" onClick={() => setShowModal(false)}>
            Cancel
          </Button>
          <Button variant="primary" onClick={confirmPayment}>
            Confirm Payment
          </Button>
        </Modal.Footer>
      </Modal>
    </div>
  );
}
