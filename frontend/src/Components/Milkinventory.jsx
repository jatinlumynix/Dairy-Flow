import React, { useState, useEffect } from "react";
import styles from "./Milkinventory.module.css";
import { Form, Row, Col, Button, Card } from "react-bootstrap";
import axios from "axios";
import { ToastContainer, toast } from "react-toastify";
import "react-toastify/dist/ReactToastify.css";

const Milkinventory = () => {
  const [date, setDate] = useState("");
  const [shift, setShift] = useState("morning");
  const [quantity, setQuantity] = useState("");
  const [deliveredByBoy, setDeliveredByBoy] = useState("");
  const [loading, setLoading] = useState(false);

  // Return form state
  const [returnShift, setReturnShift] = useState("morning");
  const [returnedQuantity, setReturnedQuantity] = useState("");
  const [returnLoading, setReturnLoading] = useState(false);

  const stock =
    quantity && deliveredByBoy
      ? Math.max(
          0,
          (parseFloat(quantity) - parseFloat(deliveredByBoy)).toFixed(2)
        )
      : "";

  useEffect(() => {
    const today = new Date().toISOString().split("T")[0];
    setDate(today);
  }, []);

  const handleSubmit = async (e) => {
    e.preventDefault();

    // Basic input validations
    if (
      quantity === "" ||
      deliveredByBoy === "" ||
      parseFloat(quantity) < 0 ||
      parseFloat(deliveredByBoy) < 0
    ) {
      toast.warning("Please enter valid non-negative values.");
      return;
    }

    if (parseFloat(deliveredByBoy) > parseFloat(quantity)) {
      toast.warning("Delivered amount cannot exceed total quantity.");
      return;
    }

    setLoading(true);
    try {
      const res = await axios.post(
        `${import.meta.env.VITE_API_BASE_URL}/api/milkinventory/add`,
        {
          date,
          shift,
          quantity: parseFloat(quantity),
          delivered_by_boy: parseFloat(deliveredByBoy),
        }
      );

      if (res.data.success) {
        toast.success(res.data.message);
        setQuantity("");
        setDeliveredByBoy("");
      } else {
        toast.warning(res.data.message);
      }
    } catch (err) {
      toast.error("Error submitting inventory");
      console.error(err);
    } finally {
      setLoading(false);
    }
  };

  const handleReturnSubmit = async (e) => {
    e.preventDefault();

    // Basic input validations
    if (!returnedQuantity || parseFloat(returnedQuantity) <= 0) {
      toast.warning("Please enter a valid positive quantity to return.");
      return;
    }

    setReturnLoading(true);
    try {
      const res = await axios.post(
        `${import.meta.env.VITE_API_BASE_URL}/api/milkinventory/return`,
        {
          date,
          shift: returnShift,
          returned_quantity: parseFloat(returnedQuantity),
        }
      );

      if (res.data.success) {
        toast.success(res.data.message);
        setReturnedQuantity("");
        // Refresh the form data if needed
      } else {
        toast.warning(res.data.message);
      }
    } catch (err) {
      const errorMsg = err.response?.data?.error || "Error processing return";
      toast.error(errorMsg);
      console.error(err);
    } finally {
      setReturnLoading(false);
    }
  };

  return (
    <div className={`mx-sm-5 mx-0 ${styles.inventoryContainer}`}>
      <ToastContainer position="top-right" autoClose={3000} />

      <div className={`row py-4 ${styles.header}`}>
        <div className="col-sm-6 col-12">
          <h3 className={styles.title}>Milk Inventory Management</h3>
        </div>
        <div className="col-sm-6 col-12 d-flex justify-content-sm-end">
          <input
            type="date"
            className={styles.dateInput}
            value={date}
            readOnly
          />
        </div>
      </div>

      <Form onSubmit={handleSubmit}>
        <div className={styles.section}>
          <Row>
            <Col md={3}>
              <Form.Group>
                <Form.Label>Shift</Form.Label>
                <Form.Select
                  value={shift}
                  onChange={(e) => setShift(e.target.value)}
                  className="py-3"
                >
                  <option value="morning">Morning Shift</option>
                  <option value="evening">Evening Shift</option>
                </Form.Select>
              </Form.Group>
            </Col>
            <Col md={3}>
              <Form.Group>
                <Form.Label>Quantity (Liters)</Form.Label>
                <Form.Control
                  className="py-3"
                  type="number"
                  min="0"
                  step="0.01"
                  value={quantity}
                  onChange={(e) => setQuantity(e.target.value)}
                  placeholder="Enter liters"
                  required
                />
              </Form.Group>
            </Col>
            <Col md={3}>
              <Form.Group>
                <Form.Label>Delivered by Boy (Liters)</Form.Label>
                <Form.Control
                  className="py-3"
                  type="number"
                  min="0"
                  step="0.01"
                  value={deliveredByBoy}
                  onChange={(e) => setDeliveredByBoy(e.target.value)}
                  placeholder="Enter liters"
                  required
                />
              </Form.Group>
            </Col>
            <Col md={3}>
              <Form.Group>
                <Form.Label>Stock (Liters)</Form.Label>
                <Form.Control
                  className={`py-3 fw-bold ${
                    stock === 0 ? "text-danger" : "text-success"
                  }`}
                  type="text"
                  value={stock}
                  readOnly
                />
              </Form.Group>
            </Col>
          </Row>
        </div>

        <Row className="justify-content-center justify-content-lg-end">
          <Col
            md={6}
            className="d-flex justify-content-center justify-content-lg-end"
          >
            <Button
              style={{ backgroundColor: "#3a4d6b" }}
              type="submit"
              className="my-2 p-3 border border-0 fw-bold hovered shadow-lg"
              disabled={loading}
            >
              {loading
                ? "Saving..."
                : `Add ${
                    shift === "morning" ? "Morning" : "Evening"
                  } Inventory`}
            </Button>
          </Col>
        </Row>
      </Form>

      {/* Return by Delivery Boy Form */}
      <Card className="mt-4 shadow-sm">
        <Card.Header className="fw-bold" style={{ backgroundColor: "#f8f9fa" }}>
          Return Milk by Delivery Boy
        </Card.Header>
        <Card.Body>
          <Form onSubmit={handleReturnSubmit}>
            <Row>
              <Col md={4}>
                <Form.Group>
                  <Form.Label>Shift</Form.Label>
                  <Form.Select
                    value={returnShift}
                    onChange={(e) => setReturnShift(e.target.value)}
                    className="py-3"
                  >
                    <option value="morning">Morning Shift</option>
                    <option value="evening">Evening Shift</option>
                  </Form.Select>
                </Form.Group>
              </Col>
              <Col md={4}>
                <Form.Group>
                  <Form.Label>Returned Quantity (Liters)</Form.Label>
                  <Form.Control
                    className="py-3"
                    type="number"
                    min="0.01"
                    step="0.01"
                    value={returnedQuantity}
                    onChange={(e) => setReturnedQuantity(e.target.value)}
                    placeholder="Enter returned liters"
                    required
                  />
                </Form.Group>
              </Col>
              <Col md={4} className="d-flex align-items-end">
                <Button
                  variant="outline-success"
                  type="submit"
                  className="py-3 w-100 fw-bold"
                  disabled={returnLoading}
                >
                  {returnLoading ? "Processing..." : "Submit Return"}
                </Button>
              </Col>
            </Row>
          </Form>
        </Card.Body>
      </Card>
    </div>
  );
};

export default Milkinventory;
