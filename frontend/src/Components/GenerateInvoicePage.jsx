import React, { useState, useEffect } from "react";
import { useParams, useNavigate, useLocation } from "react-router-dom";
import { Card, Table, Button, Alert, Spinner, Row, Col } from "react-bootstrap";
import axios from "axios";

const GenerateInvoicePage = () => {
  const { customer_id } = useParams();
  const location = useLocation();
  const navigate = useNavigate();
  const query = new URLSearchParams(location.search);

  const [customer, setCustomer] = useState(null);
  const [deliveries, setDeliveries] = useState([]);
  const [loading, setLoading] = useState(true);
  const [generating, setGenerating] = useState(false);
  const [invoice, setInvoice] = useState(null);
  const [error, setError] = useState(null);

  const fromDate = query.get("start");
  const toDate = query.get("end");

  useEffect(() => {
    const fetchData = async () => {
      try {
        setLoading(true);

        // Get customer details
        const customerRes = await axios.get(
          `${import.meta.env.VITE_API_BASE_URL}/api/customer/${customer_id}`
        );
        setCustomer(customerRes.data.data);

        // Get delivery data
        const deliveriesRes = await axios.get(
          `${
            import.meta.env.VITE_API_BASE_URL
          }/api/delivery/customer/${customer_id}?start=${fromDate}&end=${toDate}`
        );
        setDeliveries(deliveriesRes.data.data);

        setLoading(false);
      } catch (err) {
        setError(err.response?.data?.error || err.message);
        setLoading(false);
      }
    };

    if (fromDate && toDate) {
      fetchData();
    }
  }, [customer_id, fromDate, toDate]);

  const handleGenerateInvoice = async () => {
    try {
      setGenerating(true);
      const response = await axios.post(
        `${import.meta.env.VITE_API_BASE_URL}/api/invoice/generate`,
        {
          customer_id,
          from_date: fromDate,
          to_date: toDate,
        }
      );
      setInvoice(response.data);
    } catch (err) {
      setError(err.response?.data?.error || err.message);
    } finally {
      setGenerating(false);
    }
  };

  const calculateTotals = () => {
    const totalQuantity = deliveries.reduce(
      (sum, d) => sum + d.delivered_milk,
      0
    );
    const totalAmount = deliveries.reduce(
      (sum, d) => sum + d.delivered_milk * d.price_per_liter,
      0
    );
    return { totalQuantity, totalAmount };
  };

  const { totalQuantity, totalAmount } = calculateTotals();

  if (loading)
    return <Spinner animation="border" className="d-block mx-auto mt-4" />;
  if (error)
    return (
      <Alert variant="danger" className="mt-4">
        {error}
      </Alert>
    );
  if (!customer) return <div>Customer not found</div>;

  return (
    <div className={`container mt-4 ${styles.generateInvoice}`}>
      <h3 className="mb-4 text-center">Generate Invoice for {customer.name}</h3>

      <Card className="p-3 mb-4 shadow-sm">
        <Row>
          <Col md={4}>
            <p>
              <strong>Customer ID:</strong> {customer.customer_id}
            </p>
            <p>
              <strong>Name:</strong> {customer.name}
            </p>
          </Col>
          <Col md={4}>
            <p>
              <strong>Phone:</strong> {customer.phone}
            </p>
            <p>
              <strong>Address:</strong> {customer.address}
            </p>
          </Col>
          <Col md={4}>
            <p>
              <strong>Period:</strong> {new Date(fromDate).toLocaleDateString()}{" "}
              to {new Date(toDate).toLocaleDateString()}
            </p>
            <p>
              <strong>Total Quantity:</strong> {totalQuantity.toFixed(2)} L
            </p>
            <p>
              <strong>Total Amount:</strong> ₹{totalAmount.toFixed(2)}
            </p>
          </Col>
        </Row>
      </Card>

      {deliveries.length === 0 ? (
        <Alert variant="warning">
          No deliveries found for the selected period
        </Alert>
      ) : (
        <>
          <Table striped bordered hover responsive className="shadow-sm mb-4">
            <thead>
              <tr>
                <th>Date</th>
                <th>Shift</th>
                <th>500ml</th>
                <th>1L</th>
                <th>Qty (L)</th>
                <th>Rate</th>
                <th>Amount</th>
              </tr>
            </thead>
            <tbody>
              {deliveries.map((d, idx) => (
                <tr key={idx}>
                  <td>{new Date(d.delivery_date).toLocaleDateString()}</td>
                  <td>{d.shift}</td>
                  <td>{d.delivered_bottle_500ml}</td>
                  <td>{d.delivered_bottle_1l}</td>
                  <td>{d.delivered_milk.toFixed(2)}</td>
                  <td>₹{d.price_per_liter.toFixed(2)}</td>
                  <td>₹{(d.delivered_milk * d.price_per_liter).toFixed(2)}</td>
                </tr>
              ))}
            </tbody>
            <tfoot>
              <tr>
                <td colSpan="4" className="text-end">
                  <strong>Total:</strong>
                </td>
                <td>
                  <strong>{totalQuantity.toFixed(2)} L</strong>
                </td>
                <td></td>
                <td>
                  <strong>₹{totalAmount.toFixed(2)}</strong>
                </td>
              </tr>
            </tfoot>
          </Table>

          <div className="text-center">
            {invoice ? (
              <>
                <Alert variant="success">
                  Invoice generated successfully! Invoice #:{" "}
                  {invoice.invoiceNumber}
                </Alert>
                <Button
                  variant="primary"
                  onClick={() => window.open(invoice.pdfUrl, "_blank")}
                  className="me-3"
                >
                  View PDF
                </Button>
                <Button
                  variant="secondary"
                  onClick={() =>
                    navigate(`/admin/customer-invoice-history/${customer_id}`)
                  }
                >
                  View Invoice History
                </Button>
              </>
            ) : (
              <Button
                variant="primary"
                onClick={handleGenerateInvoice}
                disabled={generating}
              >
                {generating ? "Generating..." : "Generate Invoice"}
              </Button>
            )}
          </div>
        </>
      )}
    </div>
  );
};

export default GenerateInvoicePage;
