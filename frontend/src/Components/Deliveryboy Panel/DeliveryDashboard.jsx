import React, { useState, useEffect, useRef } from "react";
import styles from "./DeliveryDashboard.module.css";
import {
  Form,
  Row,
  Col,
  Table,
  Dropdown,
  Button,
  Spinner,
  Alert,
  Modal,
  InputGroup,
  FormControl,
  Badge,
} from "react-bootstrap";
import axios from "axios";
import { useNavigate } from "react-router-dom";
import { ToastContainer, toast } from "react-toastify";
import "react-toastify/dist/ReactToastify.css";
import jsPDF from "jspdf";
import autoTable from "jspdf-autotable";

const DeliveryDashboard = () => {
  const [date, setDate] = useState(new Date().toISOString().split("T")[0]);
  const [deliveryBoyDetails, setDeliveryBoyDetails] = useState({
    name: "",
    shift: "",
  });
  const [customers, setCustomers] = useState([]);
  const [filteredCustomers, setFilteredCustomers] = useState([]);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState(null);
  const [showPaymentModal, setShowPaymentModal] = useState(false);
  const [showDeliveryModal, setShowDeliveryModal] = useState(false);
  const [selectedCustomer, setSelectedCustomer] = useState(null);
  const [paymentAmount, setPaymentAmount] = useState("");
  const [paymentMethod, setPaymentMethod] = useState("cash");
  const [isSubmittingPayment, setIsSubmittingPayment] = useState(false);
  const [isMarkingDelivered, setIsMarkingDelivered] = useState(false);
  const [societyFilter, setSocietyFilter] = useState("");
  const [remarks, setRemarks] = useState("");
  const [editId, setEditId] = useState(null);
  const [editData, setEditData] = useState({});
  const [milkPrice, setMilkPrice] = useState(null);
  const navigate = useNavigate();
  const dashboardRef = useRef(null);
  const tableRef = useRef(null);

  // Fetch milk price
  useEffect(() => {
    const fetchMilkPrice = async () => {
      try {
        const response = await axios.get(
          `${import.meta.env.VITE_API_BASE_URL}/api/products/get-price?product_name=Milk`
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

  // Fetch delivery boy profile and customers
  useEffect(() => {
    const fetchData = async () => {
      try {
        setIsLoading(true);
        const token = localStorage.getItem("deliveryBoyToken");

        if (!token) {
          navigate("/deliveryboy/login");
          return;
        }

        // Fetch profile
        const profileResponse = await axios.get(
          `${import.meta.env.VITE_API_BASE_URL}/api/deliveryboy/profile`,
          {
            headers: {
              Authorization: `Bearer ${token}`,
            },
          }
        );

        if (profileResponse.data.success) {
          setDeliveryBoyDetails({
            name: profileResponse.data.data.name,
            shift: profileResponse.data.data.shift,
          });

          // Fetch customers
          const customersResponse = await axios.get(
            `${
              import.meta.env.VITE_API_BASE_URL
            }/api/dailyreport/deliveryboy-customers/${date}/${
              profileResponse.data.data.shift
            }/${profileResponse.data.data.name}`,
            {
              headers: {
                Authorization: `Bearer ${token}`,
              },
            }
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
            
            // Sort customers by customer_id in ascending order
            const sortedCustomers = customersWithStatus.sort((a, b) => a.customer_id - b.customer_id);
            
            setCustomers(sortedCustomers);
            setFilteredCustomers(sortedCustomers);
          } else {
            throw new Error(
              customersResponse.data.message || "Failed to fetch customers"
            );
          }
        } else {
          throw new Error(
            profileResponse.data.message || "Failed to fetch profile"
          );
        }
      } catch (err) {
        setError(err.message);
        console.error("Error fetching data:", err);
        toast.error("Failed to load data");
      } finally {
        setIsLoading(false);
      }
    };

    fetchData();
  }, [navigate, date]);

  // Apply society filter whenever customers or filter changes
  useEffect(() => {
    if (societyFilter) {
      const filtered = customers.filter((customer) =>
        customer.address.toLowerCase().includes(societyFilter.toLowerCase())
      );
      // Sort filtered customers by customer_id in ascending order
      const sortedFiltered = filtered.sort((a, b) => a.customer_id - b.customer_id);
      setFilteredCustomers(sortedFiltered);
    } else {
      // Sort all customers by customer_id in ascending order
      const sortedCustomers = customers.sort((a, b) => a.customer_id - b.customer_id);
      setFilteredCustomers(sortedCustomers);
    }
  }, [societyFilter, customers]);

  // Store scroll position before edit
  const handleEdit = (customer) => {
    // Store current scroll position
    const scrollPosition = tableRef.current?.scrollTop || 0;
    
    setEditId(customer.customer_id);
    setEditData({
      bottle_500ml: customer.delivered_bottle_500ml,
      bottle_1l: customer.delivered_bottle_1l,
    });
    
    // Restore scroll position after state update
    setTimeout(() => {
      if (tableRef.current) {
        tableRef.current.scrollTop = scrollPosition;
      }
    }, 0);
  };

  const handleSaveEdit = async () => {
    if (!editId) return;

    setIsLoading(true);
    try {
      const token = localStorage.getItem("deliveryBoyToken");
      const response = await axios.post(
        `${import.meta.env.VITE_API_BASE_URL}/api/dailyreport/save-edit`,
        {
          date,
          shift: deliveryBoyDetails.shift,
          customer_id: editId,
          delivery_boy: deliveryBoyDetails.name,
          bottle_500ml: editData.bottle_500ml,
          bottle_1l: editData.bottle_1l,
          edited_by: deliveryBoyDetails.name,
        },
        {
          headers: {
            Authorization: `Bearer ${token}`,
          },
        }
      );

      if (response.data.success) {
        toast.success("Changes saved successfully!");

        // Update the specific customer in state
        const updatedCustomers = customers.map((c) =>
          c.customer_id === response.data.data.customer_id
            ? response.data.data
            : c
        );

        // Sort updated customers by customer_id
        const sortedUpdatedCustomers = updatedCustomers.sort((a, b) => a.customer_id - b.customer_id);
        setCustomers(sortedUpdatedCustomers);
        setEditId(null);
      } else {
        throw new Error(response.data.message || "Failed to save edit");
      }
    } catch (err) {
      toast.error(err.message || "Failed to save edit");
    } finally {
      setIsLoading(false);
    }
  };

  const handleCancelEdit = () => {
    setEditId(null);
  };

  const handleLogout = () => {
    localStorage.removeItem("deliveryBoyToken");
    toast.success("Logged out successfully");
    navigate("/deliveryboy/login");
  };

  const handlePaymentClick = (customer) => {
    setSelectedCustomer(customer);
    const milkAmount = (
      (customer.delivered_bottle_500ml * 0.5 + customer.delivered_bottle_1l) *
      (milkPrice || customer.price_per_liter)
    ).toFixed(2);
    setPaymentAmount(milkAmount);
    setShowPaymentModal(true);
  };

  const handlePaymentSubmit = async () => {
    if (!selectedCustomer || !paymentAmount) {
      toast.error("Please enter payment amount");
      return;
    }

    setIsSubmittingPayment(true);
    try {
      const token = localStorage.getItem("deliveryBoyToken");
      const response = await axios.post(
        `${import.meta.env.VITE_API_BASE_URL}/api/payments/submit`,
        {
          customer_id: selectedCustomer.customer_id,
          customer_name: selectedCustomer.name,
          delivery_boy: deliveryBoyDetails.name,
          date: date,
          shift: deliveryBoyDetails.shift,
          amount: paymentAmount,
          payment_method: paymentMethod,
          milk_quantity: (
            selectedCustomer.delivered_bottle_500ml * 0.5 +
            selectedCustomer.delivered_bottle_1l
          ).toFixed(1),
          bottle_500ml: selectedCustomer.delivered_bottle_500ml,
          bottle_1l: selectedCustomer.delivered_bottle_1l,
        },
        {
          headers: {
            Authorization: `Bearer ${token}`,
          },
        }
      );

      if (response.data.success) {
        toast.success("Payment submitted successfully");
        setShowPaymentModal(false);

        // Update local state to reflect payment
        const updatedCustomers = customers.map((c) =>
          c.customer_id === selectedCustomer.customer_id
            ? { ...c, payment_status: true }
            : c
        );
        // Sort updated customers by customer_id
        const sortedUpdatedCustomers = updatedCustomers.sort((a, b) => a.customer_id - b.customer_id);
        setCustomers(sortedUpdatedCustomers);
      } else {
        throw new Error(response.data.message || "Failed to submit payment");
      }
    } catch (err) {
      toast.error(err.message);
    } finally {
      setIsSubmittingPayment(false);
    }
  };

  const handleMarkDeliveredClick = (customer) => {
    setSelectedCustomer(customer);
    setRemarks(customer.remarks || "");
    setShowDeliveryModal(true);
  };

  const handleMarkDelivered = async () => {
    if (!selectedCustomer) return;

    setIsMarkingDelivered(true);
    try {
      const token = localStorage.getItem("deliveryBoyToken");
      const response = await axios.post(
        `${import.meta.env.VITE_API_BASE_URL}/api/dailyreport/mark-delivered`,
        {
          date,
          shift: deliveryBoyDetails.shift,
          customer_id: selectedCustomer.customer_id,
          delivery_boy: deliveryBoyDetails.name,
          remarks,
        },
        {
          headers: {
            Authorization: `Bearer ${token}`,
          },
        }
      );

      if (response.data.success) {
        toast.success("Delivery marked as completed");

        // Update the specific customer in state
        const updatedCustomers = customers.map((c) =>
          c.customer_id === response.data.data.customer_id
            ? response.data.data
            : c
        );

        // Sort updated customers by customer_id
        const sortedUpdatedCustomers = updatedCustomers.sort((a, b) => a.customer_id - b.customer_id);
        setCustomers(sortedUpdatedCustomers);
        setShowDeliveryModal(false);
      } else {
        throw new Error(response.data.message || "Failed to mark delivery");
      }
    } catch (err) {
      toast.error(err.message || "Failed to mark delivery");
    } finally {
      setIsMarkingDelivered(false);
    }
  };

  const handlePrintPDF = () => {
    if (filteredCustomers.length === 0) {
      toast.warning("No customers to generate report");
      return;
    }

    const doc = new jsPDF();

    // Add title
    doc.setFontSize(18);
    doc.text("Daily Delivery Report", 105, 15, { align: "center" });

    // Add details
    doc.setFontSize(12);
    doc.text(`Date: ${date}`, 14, 25);
    doc.text(`Delivery Boy: ${deliveryBoyDetails.name}`, 14, 35);
    doc.text(`Shift: ${deliveryBoyDetails.shift}`, 14, 45);
    if (societyFilter) {
      doc.text(`Society Filter: ${societyFilter}`, 14, 55);
    }

    // Calculate totals
    const total500ml = filteredCustomers.reduce(
      (sum, c) => sum + (c.delivered_bottle_500ml || 0),
      0
    );
    const total1l = filteredCustomers.reduce(
      (sum, c) => sum + (c.delivered_bottle_1l || 0),
      0
    );
    const totalMilk = (total500ml * 0.5 + total1l).toFixed(1);

    // Add customer table
    autoTable(doc, {
      startY: societyFilter ? 65 : 55,
      head: [
        [
          "ID",
          "Name",
          "Address",
          "Phone",
          "500ml",
          "1L",
          "Total Milk",
          "Status",
          "Remarks",
        ],
      ],
      body: filteredCustomers.map((c) => [
        c.customer_id,
        c.name,
        c.address,
        c.phone,
        c.delivered_bottle_500ml,
        c.delivered_bottle_1l,
        (c.delivered_bottle_500ml * 0.5 + c.delivered_bottle_1l).toFixed(1) +
          "L",
        c.delivered_status ? "Delivered" : "Pending",
        c.remarks || "-",
      ]),
      styles: { fontSize: 9 },
      columnStyles: {
        0: { cellWidth: 15 },
        1: { cellWidth: 30 },
        2: { cellWidth: 40 },
        3: { cellWidth: 25 },
        4: { cellWidth: 15 },
        5: { cellWidth: 15 },
        6: { cellWidth: 20 },
        7: { cellWidth: 20 },
        8: { cellWidth: 30 },
      },
    });

    // Add totals
    const finalY = doc.lastAutoTable.finalY + 10;
    doc.text(`Total 500ml Bottles: ${total500ml}`, 14, finalY);
    doc.text(`Total 1L Bottles: ${total1l}`, 14, finalY + 5);
    doc.text(`Total Milk: ${totalMilk} Liters`, 14, finalY + 10);

    doc.save(
      `${deliveryBoyDetails.name}_${date}_${deliveryBoyDetails.shift}_report.pdf`
    );
  };

  // Calculate totals for display
  const totalBottle500ml = filteredCustomers.reduce(
    (sum, customer) => sum + (customer.delivered_bottle_500ml || 0),
    0
  );

  const totalBottle1L = filteredCustomers.reduce(
    (sum, customer) => sum + (customer.delivered_bottle_1l || 0),
    0
  );

  const totalMilk = (totalBottle500ml * 0.5 + totalBottle1L).toFixed(1);

  const renderCustomerRow = (customer) => {
    const isEditing = editId === customer.customer_id;
    const isAlternative = customer.delivery_type === "alternative";

    return (
      <tr
        key={customer.customer_id}
        className={`${customer.delivered_status ? styles.deliveredRow : ""} ${
          isEditing ? styles.editingRow : ""
        } ${isAlternative ? styles.alternativeCustomer : ""}`}
      >
        <td>
          {customer.customer_id}
          {isAlternative && <Badge bg="warning" className="ms-2">Alt</Badge>}
          {isAlternative && customer.is_alternative_day === false && (
            <Badge bg="secondary" className="ms-2">Non-Delivery Day</Badge>
          )}
        </td>
        <td>{customer.name}</td>
        <td>{customer.address}</td>
        <td>{customer.phone}</td>
        <td>
          {isEditing ? (
            <Form.Control
              type="number"
              value={editData.bottle_500ml}
              onChange={(e) =>
                setEditData({
                  ...editData,
                  bottle_500ml: Number(e.target.value),
                })
              }
              size="sm"
            />
          ) : (
            <>
              {customer.delivered_bottle_500ml}
              {customer.delivered_bottle_500ml !== customer.bottle_500ml && (
                <span className="text-muted ms-2">
                  (Original: {customer.bottle_500ml})
                </span>
              )}
            </>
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
                  bottle_1l: Number(e.target.value),
                })
              }
              size="sm"
            />
          ) : (
            <>
              {customer.delivered_bottle_1l}
              {customer.delivered_bottle_1l !== customer.bottle_1l && (
                <span className="text-muted ms-2">
                  (Original: {customer.bottle_1l})
                </span>
              )}
            </>
          )}
        </td>
        <td>
          {(
            customer.delivered_bottle_500ml * 0.5 +
            customer.delivered_bottle_1l
          ).toFixed(1)}
          L
        </td>
        <td>
          {customer.delivered_status ? (
            <Badge bg="success">Delivered</Badge>
          ) : (
            <Badge bg="warning">Pending</Badge>
          )}
        </td>
        <td>
          <div className="d-flex flex-wrap gap-1">
            {isEditing ? (
              <>
                <Button
                  variant="success"
                  size="sm"
                  onClick={handleSaveEdit}
                  disabled={isLoading}
                  className="flex-grow-1"
                >
                  <i className="fas fa-check"></i> Save
                </Button>
                <Button
                  variant="secondary"
                  size="sm"
                  onClick={handleCancelEdit}
                  className="flex-grow-1"
                >
                  <i className="fas fa-times"></i> Cancel
                </Button>
              </>
            ) : (
              <>
                {!customer.delivered_status && (
                  <>
                    <Button
                      variant="warning"
                      size="sm"
                      onClick={() => handleEdit(customer)}
                      className="flex-grow-1"
                    >
                      <i className="fas fa-edit"></i> Edit
                    </Button>
                    <Button
                      variant="success"
                      size="sm"
                      onClick={() => handleMarkDeliveredClick(customer)}
                      className="flex-grow-1"
                    >
                      <i className="fas fa-check"></i> Delivered
                    </Button>
                  </>
                )}
                <Button
                  variant="primary"
                  size="sm"
                  onClick={() => handlePaymentClick(customer)}
                  className="flex-grow-1"
                >
                  <i className="fas fa-rupee-sign"></i> Collect
                </Button>
              </>
            )}
          </div>
        </td>
      </tr>
    );
  };

  return (
    <div className={styles.dashboardContainer} ref={dashboardRef}>
      <Row className="align-items-center mb-3">
        <Col xs={12} md={6} className="d-flex justify-content-start">
          <h2 className={styles.title}>Delivery Boy Dashboard</h2>
        </Col>
        <Col xs={12} md={6} className="text-md-end">
          <div className="d-flex flex-wrap justify-content-end align-items-center">
            <div className="me-3 mb-2 mb-md-0">
              <Badge bg="light" text="dark" className="me-1">
                500ml: {totalBottle500ml}
              </Badge>
              <Badge bg="light" text="dark" className="me-1">
                1L: {totalBottle1L}
              </Badge>
              <Badge bg="light" text="dark">
                Milk: {totalMilk}L
              </Badge>
              {milkPrice && (
                <Badge bg="light" text="dark" className="ms-1">
                  Price: ₹{milkPrice}/L
                </Badge>
              )}
            </div>
            <Dropdown className="ms-2">
              <Dropdown.Toggle variant="light" id="dropdown-basic" size="sm">
                {deliveryBoyDetails.name}
              </Dropdown.Toggle>

              <Dropdown.Menu>
                <Dropdown.Item onClick={handleLogout}>
                  <i className="fas fa-sign-out-alt me-2"></i> Logout
                </Dropdown.Item>
              </Dropdown.Menu>
            </Dropdown>
          </div>
        </Col>
      </Row>

      <Form>
        <Row className="gy-3">
          <Col xs={12} md={3}>
            <Form.Group>
              <Form.Label>Date</Form.Label>
              <Form.Control
                type="date"
                value={date}
                onChange={(e) => setDate(e.target.value)}
              />
            </Form.Group>
          </Col>
          <Col xs={12} md={3}>
            <Form.Group>
              <Form.Label>Shift</Form.Label>
              <Form.Control
                type="text"
                value={deliveryBoyDetails.shift}
                readOnly
              />
            </Form.Group>
          </Col>
          <Col xs={12} md={3}>
            <Form.Group>
              <Form.Label>Delivery Boy</Form.Label>
              <Form.Control
                type="text"
                value={deliveryBoyDetails.name}
                readOnly
              />
            </Form.Group>
          </Col>
          <Col xs={12} md={3}>
            <Form.Group>
              <Form.Label>Filter by Society</Form.Label>
              <InputGroup>
                <FormControl
                  placeholder="Enter society name"
                  value={societyFilter}
                  onChange={(e) => setSocietyFilter(e.target.value)}
                />
                <Button
                  variant="outline-secondary"
                  onClick={() => setSocietyFilter("")}
                >
                  Clear
                </Button>
              </InputGroup>
            </Form.Group>
          </Col>
        </Row>
      </Form>

      {/* Customer Table */}
      <div className="mt-4 table-responsive" ref={tableRef}>
        {isLoading ? (
          <div className="text-center my-4">
            <Spinner animation="border" role="status">
              <span className="visually-hidden">Loading...</span>
            </Spinner>
          </div>
        ) : error ? (
          <Alert variant="danger" className="text-center">
            Error: {error}
          </Alert>
        ) : (
          <Table striped bordered hover className={styles.customerTable}>
            <thead>
              <tr>
                <th>ID</th>
                <th>Name</th>
                <th>Address</th>
                <th>Phone</th>
                <th>500ml</th>
                <th>1L</th>
                <th>Total Milk</th>
                <th>Status</th>
                <th>Actions</th>
              </tr>
            </thead>
            <tbody>
              {filteredCustomers.length > 0 ? (
                filteredCustomers.map((customer) => renderCustomerRow(customer))
              ) : (
                <tr>
                  <td colSpan="9" className="text-center">
                    {societyFilter
                      ? "No customers found for this society"
                      : "No customers assigned for this shift"}
                  </td>
                </tr>
              )}
            </tbody>
          </Table>
        )}
        <div className="d-flex justify-content-end mt-3">
          <Button
            variant="success"
            onClick={handlePrintPDF}
            disabled={isLoading || filteredCustomers.length === 0}
            className="w-100 w-md-auto"
          >
            <i className="fas fa-file-pdf me-2"></i> Print / Download PDF
          </Button>
        </div>
      </div>

      {/* Payment Modal */}
      <Modal
        show={showPaymentModal}
        onHide={() => setShowPaymentModal(false)}
        centered
      >
        <Modal.Header closeButton>
          <Modal.Title>Collect Payment</Modal.Title>
        </Modal.Header>
        <Modal.Body>
          <Form>
            <Form.Group className="mb-3">
              <Form.Label>Customer Name</Form.Label>
              <Form.Control
                type="text"
                value={selectedCustomer?.name || ""}
                readOnly
              />
            </Form.Group>
            <Form.Group className="mb-3">
              <Form.Label>Milk Quantity</Form.Label>
              <Form.Control
                type="text"
                value={
                  selectedCustomer
                    ? (
                        selectedCustomer.delivered_bottle_500ml * 0.5 +
                        selectedCustomer.delivered_bottle_1l
                      ).toFixed(1) + "L"
                    : ""
                }
                readOnly
              />
            </Form.Group>
            <Form.Group className="mb-3">
              <Form.Label>Amount (₹)</Form.Label>
              <Form.Control
                type="number"
                value={paymentAmount}
                onChange={(e) => setPaymentAmount(e.target.value)}
              />
            </Form.Group>
            <Form.Group className="mb-3">
              <Form.Label>Payment Method</Form.Label>
              <Form.Select
                value={paymentMethod}
                onChange={(e) => setPaymentMethod(e.target.value)}
              >
                <option value="cash">Cash</option>
                <option value="Online">Online</option>
              </Form.Select>
            </Form.Group>
          </Form>
        </Modal.Body>
        <Modal.Footer>
          <Button
            variant="secondary"
            onClick={() => setShowPaymentModal(false)}
          >
            Cancel
          </Button>
          <Button
            variant="primary"
            onClick={handlePaymentSubmit}
            disabled={isSubmittingPayment}
          >
            {isSubmittingPayment ? "Submitting..." : "Submit Payment"}
          </Button>
        </Modal.Footer>
      </Modal>

      {/* Delivery Confirmation Modal */}
      <Modal
        show={showDeliveryModal}
        onHide={() => setShowDeliveryModal(false)}
        centered
      >
        <Modal.Header closeButton>
          <Modal.Title>Confirm Delivery</Modal.Title>
        </Modal.Header>
        <Modal.Body>
          <Form>
            <Form.Group className="mb-3">
              <Form.Label>Customer Name</Form.Label>
              <Form.Control
                type="text"
                value={selectedCustomer?.name || ""}
                readOnly
              />
            </Form.Group>
            <Form.Group className="mb-3">
              <Form.Label>Milk Quantity</Form.Label>
              <Form.Control
                type="text"
                value={
                  selectedCustomer
                    ? (
                        selectedCustomer.delivered_bottle_500ml * 0.5 +
                        selectedCustomer.delivered_bottle_1l
                      ).toFixed(1) + "L"
                    : ""
                }
                readOnly
              />
            </Form.Group>
            <Form.Group className="mb-3">
              <Form.Label>Remarks (Optional)</Form.Label>
              <Form.Control
                as="textarea"
                rows={3}
                value={remarks}
                onChange={(e) => setRemarks(e.target.value)}
                placeholder="Any special notes about this delivery..."
              />
            </Form.Group>
          </Form>
        </Modal.Body>
        <Modal.Footer>
          <Button
            variant="secondary"
            onClick={() => setShowDeliveryModal(false)}
          >
            Cancel
          </Button>
          <Button
            variant="success"
            onClick={handleMarkDelivered}
            disabled={isMarkingDelivered}
          >
            {isMarkingDelivered ? "Processing..." : "Confirm Delivery"}
          </Button>
        </Modal.Footer>
      </Modal>

      <ToastContainer />
    </div>
  );
};

export default DeliveryDashboard;