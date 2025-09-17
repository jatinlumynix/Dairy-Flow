import React, { useState, useEffect } from "react";
import { useParams, useNavigate } from "react-router-dom";
import {
  Button,
  Container,
  Row,
  Col,
  Form,
  Table,
  Card,
  Alert,
} from "react-bootstrap";
import axios from "axios";
import DatePicker from "react-datepicker";
import "react-datepicker/dist/react-datepicker.css";

const CustomerInvoiceDetail = () => {
  const { customer_id } = useParams();
  const navigate = useNavigate();

  const [customerData, setCustomerData] = useState(null);
  const [deliveries, setDeliveries] = useState([]);
  const [totals, setTotals] = useState({});
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  const [startDate, setStartDate] = useState(new Date());
  const [endDate, setEndDate] = useState(new Date());

  useEffect(() => {
    // Set default date range (last 30 days)
    const defaultEndDate = new Date();
    const defaultStartDate = new Date();
    defaultStartDate.setDate(defaultStartDate.getDate() - 30);

    setStartDate(defaultStartDate);
    setEndDate(defaultEndDate);

    fetchCustomerData(customer_id, defaultStartDate, defaultEndDate);
  }, [customer_id]);

  const fetchCustomerData = (customerId, start, end) => {
    setLoading(true);
    setError("");

    const startDateStr = start.toISOString().split("T")[0];
    const endDateStr = end.toISOString().split("T")[0];

    axios
      .get(
       `${import.meta.env.VITE_API_BASE_URL}/api/dailyreport/customer-delivery-history/${customerId}`
,
        {
          params: {
            start_date: startDateStr,
            end_date: endDateStr,
          },
        }
      )
      .then((response) => {
        setCustomerData(response.data.data.customer);
        setDeliveries(response.data.data.deliveries);
        setTotals(response.data.data.totals);
        setLoading(false);
      })
      .catch((err) => {
        setError(err.response?.data?.error || "Failed to fetch customer data");
        setLoading(false);
      });
  };

  const handleDateSubmit = (e) => {
    e.preventDefault();
    fetchCustomerData(customer_id, startDate, endDate);
  };

  return (
    <Container className="mt-4">
      <Button
        variant="secondary"
        onClick={() =>
          navigate(`/admin/customer-invoice-history/${customer_id}`)
        }
        className="mb-3"
      >
        Invoices
      </Button>

      {error && <Alert variant="danger">{error}</Alert>}

      {customerData && (
        <Card className="mb-4">
          <Card.Body>
            <Card.Title>Customer Information</Card.Title>
            <Row>
              <Col md={4}>
                <p>
                  <strong>Customer ID:</strong> {customerData.customer_id}
                </p>
                <p>
                  <strong>Name:</strong> {customerData.customer_name}
                </p>
              </Col>
              <Col md={4}>
                <p>
                  <strong>Address:</strong> {customerData.customer_address}
                </p>
              </Col>
              <Col md={4}>
                <p>
                  <strong>Phone:</strong> {customerData.customer_phone}
                </p>
              </Col>
            </Row>
          </Card.Body>
        </Card>
      )}

      <Card className="mb-4">
        <Card.Body>
          <Card.Title>Select Date Range</Card.Title>
          <Form onSubmit={handleDateSubmit}>
            <Row>
              <Col md={3}>
                <Form.Group controlId="startDate">
                  <Form.Label>Start Date</Form.Label>
                  <DatePicker
                    selected={startDate}
                    onChange={(date) => setStartDate(date)}
                    selectsStart
                    startDate={startDate}
                    endDate={endDate}
                    className="form-control"
                  />
                </Form.Group>
              </Col>
              <Col md={3}>
                <Form.Group controlId="endDate">
                  <Form.Label>End Date</Form.Label>
                  <DatePicker
                    selected={endDate}
                    onChange={(date) => setEndDate(date)}
                    selectsEnd
                    startDate={startDate}
                    endDate={endDate}
                    minDate={startDate}
                    className="form-control"
                  />
                </Form.Group>
              </Col>
              <Col md={2} className="d-flex align-items-end">
                <Button variant="primary" type="submit" disabled={loading}>
                  {loading ? "Loading..." : "Get History"}
                </Button>
              </Col>
            </Row>
          </Form>
        </Card.Body>
      </Card>

      {deliveries.length > 0 ? (
        <>
          <Table striped bordered hover responsive className="mt-4">
            <thead>
              <tr>
                <th>#</th>
                <th>Date</th>
                <th>Shift</th>
                <th>Milk (Liters)</th>
                <th>500ml Bottles</th>
                <th>1L Bottles</th>
                <th>Price/Liter</th>
                <th>Total Amount</th>
              </tr>
            </thead>
            <tbody>
              {deliveries.map((delivery, index) => (
                <tr key={`${delivery.delivery_date}-${index}`}>
                  <td>{index + 1}</td>
                  <td>
                    {new Date(delivery.delivery_date).toLocaleDateString()}
                  </td>
                  <td>{delivery.shift}</td>
                  <td>{parseFloat(delivery.delivered_milk || 0).toFixed(2)}</td>
                  <td>{delivery.delivered_bottle_500ml || 0}</td>
                  <td>{delivery.delivered_bottle_1l || 0}</td>
                  <td>
                    ₹{parseFloat(delivery.price_per_liter || 0).toFixed(2)}
                  </td>
                  <td>₹{parseFloat(delivery.total_price || 0).toFixed(2)}</td>
                </tr>
              ))}
              <tr className="table-info">
                <td colSpan={3} className="text-end fw-bold">
                  Totals:
                </td>
                <td className="fw-bold">
                  {parseFloat(totals.total_milk || 0).toFixed(2)}
                </td>
                <td className="fw-bold">{totals.total_500ml || 0}</td>
                <td className="fw-bold">{totals.total_1l || 0}</td>
                <td></td>
                <td className="fw-bold">
                  ₹{parseFloat(totals.total_amount || 0).toFixed(2)}
                </td>
              </tr>
            </tbody>
          </Table>

          <div className="d-flex justify-content-between mt-3">
            <div>
              <strong>Total Deliveries:</strong> {totals.delivery_count || 0}
            </div>
            <div>
              <strong>Total Milk:</strong>{" "}
              {parseFloat(totals.total_milk || 0).toFixed(2)} liters
            </div>
            <div>
              <strong>Total Amount:</strong> ₹
              {parseFloat(totals.total_amount || 0).toFixed(2)}
            </div>
          </div>
        </>
      ) : (
        !loading && (
          <Alert variant="info" className="mt-4">
            No delivery records found for the selected date range.
          </Alert>
        )
      )}
    </Container>
  );
};

export default CustomerInvoiceDetail;
