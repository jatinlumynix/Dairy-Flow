import React, { useState, useEffect } from "react";
import {
  Card,
  Form,
  Row,
  Col,
  InputGroup,
  Table,
  Button,
  Alert,
  Modal,
  Spinner,
  Badge,
  Dropdown,
  ButtonGroup,
} from "react-bootstrap";
import axios from "axios";
import { format } from "date-fns";
import * as XLSX from "xlsx";
import { saveAs } from "file-saver";
import styles from "./PaymentHistoryPage.module.css";

// Currency formatting utility
const formatCurrency = (value) => {
  const num = Number(value);
  if (isNaN(num)) return "₹0.00";
  return `₹${num.toFixed(2)}`;
};

const PaymentHistoryPage = () => {
  const [customers, setCustomers] = useState([]);
  const [paymentMethods, setPaymentMethods] = useState([]);
  const [transactions, setTransactions] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [searchTerm, setSearchTerm] = useState("");
  const [startDate, setStartDate] = useState("");
  const [endDate, setEndDate] = useState("");
  const [showPaymentModal, setShowPaymentModal] = useState(false);
  const [currentPayment, setCurrentPayment] = useState({
    customer_id: "",
    payment_amount: "",
    payment_date: format(new Date(), "yyyy-MM-dd"),
    payment_method_id: "",
    reference_number: "",
    notes: "",
  });
  const [formErrors, setFormErrors] = useState({});
  const [selectedCustomer, setSelectedCustomer] = useState(null);
  const [customerSearchInput, setCustomerSearchInput] = useState("");
  const [showCustomerDropdown, setShowCustomerDropdown] = useState(false);

  useEffect(() => {
    const fetchData = async () => {
      try {
        setLoading(true);
        const [customersRes, methodsRes, transactionsRes] = await Promise.all([
          axios.get(
            `${import.meta.env.VITE_API_BASE_URL}/api/payment-history/customers`
          ),
          axios.get(
            `${import.meta.env.VITE_API_BASE_URL}/api/payment-history/methods`
          ),
          axios.get(
            `${
              import.meta.env.VITE_API_BASE_URL
            }/api/payment-history/transactions`
          ),
        ]);

        // Remove duplicate customers by ID
        const uniqueCustomers = customersRes.data.data.reduce((acc, current) => {
          const existingCustomer = acc.find(
            (c) => c.customer_id === current.customer_id
          );
          if (!existingCustomer) {
            return [...acc, current];
          }
          return acc;
        }, []);

        setCustomers(uniqueCustomers);
        setPaymentMethods(methodsRes.data.data);

        // Remove duplicate transactions by payment_id
        const uniqueTransactions = transactionsRes.data.data.reduce(
          (acc, current) => {
            const existingTransaction = acc.find(
              (t) => t.payment_id === current.payment_id
            );
            if (!existingTransaction) {
              return [...acc, current];
            }
            return acc;
          },
          []
        );

        setTransactions(uniqueTransactions);
        setLoading(false);
      } catch (error) {
        console.error("Error fetching data:", error);
        setError("Failed to load payment data");
        setLoading(false);
      }
    };

    fetchData();
  }, []);

  useEffect(() => {
    const fetchFilteredTransactions = async () => {
      try {
        setLoading(true);
        const params = new URLSearchParams();

        if (startDate) params.append("start_date", startDate);
        if (endDate) params.append("end_date", endDate);

        const response = await axios.get(
          `${
            import.meta.env.VITE_API_BASE_URL
          }/api/payment-history/transactions?${params.toString()}`
        );

        // Remove duplicate transactions by payment_id
        const uniqueTransactions = response.data.data.reduce((acc, current) => {
          const existingTransaction = acc.find(
            (t) => t.payment_id === current.payment_id
          );
          if (!existingTransaction) {
            return [...acc, current];
          }
          return acc;
        }, []);

        setTransactions(uniqueTransactions);
        setLoading(false);
      } catch (error) {
        console.error("Error fetching filtered transactions:", error);
        setError("Failed to load filtered transactions");
        setLoading(false);
      }
    };

    if (startDate || endDate) {
      fetchFilteredTransactions();
    }
  }, [startDate, endDate]);

  const handleSearchChange = (e) => {
    setSearchTerm(e.target.value);
  };

  const handleStartDateChange = (e) => {
    setStartDate(e.target.value);
    if (endDate && e.target.value > endDate) {
      setEndDate("");
    }
  };

  const handleEndDateChange = (e) => {
    if (!startDate || e.target.value >= startDate) {
      setEndDate(e.target.value);
    }
  };

  const handleNewPayment = () => {
    setCurrentPayment({
      customer_id: "",
      payment_amount: "",
      payment_date: format(new Date(), "yyyy-MM-dd"),
      payment_method_id: "",
      reference_number: "",
      notes: "",
    });
    setSelectedCustomer(null);
    setCustomerSearchInput("");
    setFormErrors({});
    setShowPaymentModal(true);
  };

  const handleInputChange = (e) => {
    const { name, value } = e.target;
    setCurrentPayment((prev) => ({
      ...prev,
      [name]: value,
    }));
  };

  const handleCustomerSearchChange = (e) => {
    setCustomerSearchInput(e.target.value);
    setShowCustomerDropdown(true);
  };

  const handleCustomerSelect = (customer) => {
    setSelectedCustomer(customer);
    setCurrentPayment((prev) => ({
      ...prev,
      customer_id: customer.customer_id,
    }));
    setCustomerSearchInput(`${customer.name} (ID: ${customer.customer_id})`);
    setShowCustomerDropdown(false);
  };

  const validateForm = () => {
    const errors = {};

    if (!currentPayment.customer_id)
      errors.customer_id = "Customer is required";
    if (
      !currentPayment.payment_amount ||
      isNaN(currentPayment.payment_amount)
    ) {
      errors.payment_amount = "Valid payment amount is required";
    }
    if (!currentPayment.payment_date)
      errors.payment_date = "Payment date is required";
    if (!currentPayment.payment_method_id)
      errors.payment_method_id = "Payment method is required";

    setFormErrors(errors);
    return Object.keys(errors).length === 0;
  };

  const handleSubmit = async (e) => {
    e.preventDefault();

    if (!validateForm()) return;

    try {
      const response = await axios.post(
        `${import.meta.env.VITE_API_BASE_URL}/api/payment-history`,
        {
          ...currentPayment,
          payment_amount: parseFloat(currentPayment.payment_amount),
        }
      );

      // Refresh data
      const [customersRes, transactionsRes] = await Promise.all([
        axios.get(
          `${import.meta.env.VITE_API_BASE_URL}/api/payment-history/customers`
        ),
        axios.get(
          `${
            import.meta.env.VITE_API_BASE_URL
          }/api/payment-history/transactions?start_date=${
            startDate || ""
          }&end_date=${endDate || ""}`
        ),
      ]);

      // Remove duplicates again when refreshing data
      const uniqueCustomers = customersRes.data.data.reduce((acc, current) => {
        const existingCustomer = acc.find(
          (c) => c.customer_id === current.customer_id
        );
        if (!existingCustomer) {
          return [...acc, current];
        }
        return acc;
      }, []);

      // Remove duplicate transactions
      const uniqueTransactions = transactionsRes.data.data.reduce(
        (acc, current) => {
          const existingTransaction = acc.find(
            (t) => t.payment_id === current.payment_id
          );
          if (!existingTransaction) {
            return [...acc, current];
          }
          return acc;
        },
        []
      );

      setCustomers(uniqueCustomers);
      setTransactions(uniqueTransactions);
      setShowPaymentModal(false);

      // Show success message
      let message = "Payment recorded successfully";
      if (response.data.credit_used > 0) {
        message += `. ${formatCurrency(
          response.data.credit_used
        )} credit was used.`;
      }
      if (response.data.remaining_credit > 0) {
        message += ` Remaining credit: ${formatCurrency(
          response.data.remaining_credit
        )}`;
      }
      alert(message);
    } catch (error) {
      console.error("Error saving payment:", error);
      setError(error.response?.data?.error || "Failed to save payment");
    }
  };

  const exportToExcel = () => {
    const data = filteredCustomers.map((customer) => {
      const balance = customer.current_balance;
      const isPositiveBalance = balance < 0;
      const displayBalance = Math.abs(balance);
      const balanceSign = isPositiveBalance ? "+" : "-";

      return {
        "Customer ID": customer.customer_id,
        Name: customer.name,
        Phone: customer.phone,
        "Total Billed": formatCurrency(customer.total_billed),
        "Total Paid": formatCurrency(customer.total_paid),
        "Outstanding Amount": `${balanceSign}${formatCurrency(displayBalance)}`,
        "Last Invoice Amount": customer.last_invoice_amount
          ? formatCurrency(customer.last_invoice_amount)
          : "N/A",
        "Last Payment Date": customer.last_payment_date
          ? format(new Date(customer.last_payment_date), "dd/MM/yyyy")
          : "N/A",
        "Last Payment Method": customer.last_payment_method || "N/A",
      };
    });

    const worksheet = XLSX.utils.json_to_sheet(data);
    const workbook = XLSX.utils.book_new();
    XLSX.utils.book_append_sheet(workbook, worksheet, "Customer Balances");

    // Generate Excel file
    const excelBuffer = XLSX.write(workbook, {
      bookType: "xlsx",
      type: "array",
    });
    const blob = new Blob([excelBuffer], {
      type: "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
    });
    saveAs(
      blob,
      `customer_balances_${new Date().toISOString().split("T")[0]}.xlsx`
    );
  };

  const printCustomerBalances = () => {
    const printContent = `
      <html>
        <head>
          <title>Customer Balances Report</title>
          <style>
            @media print {
              body { margin: 0; padding: 20px; font-family: Arial; }
              .header { text-align: center; margin-bottom: 20px; }
              .header h2 { margin: 0; }
              .header p { margin: 5px 0 0; }
              table { width: 100%; border-collapse: collapse; }
              th, td { border: 1px solid #ddd; padding: 8px; text-align: left; }
              th { background-color: #f2f2f2; }
              .positive { color: green; }
              .negative { color: red; }
              .footer { text-align: center; margin-top: 20px; font-size: 12px; }
          </style>
        </head>
        <body>
          <div class="header">
            <h2>Customer Balances Report</h2>
            <p>Generated on: ${new Date().toLocaleDateString()}</p>
          </div>
          <table>
            <thead>
              <tr>
                <th>ID</th>
                <th>Name</th>
                <th>Phone</th>
                <th>Total Billed</th>
                <th>Total Paid</th>
                <th>OutStanding Amount</th>
                <th>Last Invoice Amount</th>
                <th>Last Payment</th>
                <th>Last Method</th>
              </tr>
            </thead>
            <tbody>
              ${filteredCustomers
                .map((customer) => {
                  const balance = customer.current_balance;
                  const isPositiveBalance = balance < 0;
                  const displayBalance = Math.abs(balance);
                  const balanceClass = isPositiveBalance
                    ? "positive"
                    : balance > 0
                    ? "negative"
                    : "";
                  const balanceSign = isPositiveBalance ? "+" : "-";

                  return `
                  <tr>
                    <td>${customer.customer_id}</td>
                    <td>${customer.name}</td>
                    <td>${customer.phone}</td>
                    <td>${formatCurrency(customer.total_billed)}</td>
                    <td>${formatCurrency(customer.total_paid)}</td>
                    <td class="${balanceClass}">${balanceSign}${formatCurrency(
                    displayBalance
                  )}</td>
                    <td>${
                      customer.last_invoice_amount
                        ? formatCurrency(customer.last_invoice_amount)
                        : "N/A"
                    }</td>
                    <td>${
                      customer.last_payment_date
                        ? new Date(
                            customer.last_payment_date
                          ).toLocaleDateString()
                        : "N/A"
                    }</td>
                    <td>${customer.last_payment_method || "N/A"}</td>
                  </tr>
                `;
                })
                .join("")}
            </tbody>
          </table>
          <div class="footer">
            Generated by Milk Management System
          </div>
        </body>
      </html>
    `;

    const printWindow = window.open("", "_blank");
    printWindow.document.write(printContent);
    printWindow.document.close();
    setTimeout(() => {
      printWindow.print();
      printWindow.close();
    }, 500);
  };

  const filteredCustomers = customers
    .filter((customer) => {
      if (!searchTerm) return true;
      const searchLower = searchTerm.toLowerCase();
      return (
        customer.customer_id.toString().includes(searchLower) ||
        customer.name.toLowerCase().includes(searchLower) ||
        (customer.phone && customer.phone.includes(searchTerm))
      );
    })
    // Additional safeguard against duplicates
    .filter(
      (customer, index, self) =>
        index === self.findIndex((c) => c.customer_id === customer.customer_id)
    )
    // Sort by customer_id in ascending order
    .sort((a, b) => a.customer_id - b.customer_id);

  const filteredTransactions = transactions
    .filter((transaction) => {
      if (!searchTerm) return true;
      const searchLower = searchTerm.toLowerCase();
      return (
        transaction.customer_id.toString().includes(searchLower) ||
        transaction.customer_name.toLowerCase().includes(searchLower) ||
        (transaction.invoice_number &&
          transaction.invoice_number.toLowerCase().includes(searchLower)) ||
        (transaction.reference_number &&
          transaction.reference_number.toLowerCase().includes(searchLower))
      );
    })
    // Sort by payment date descending
    .sort((a, b) => new Date(b.payment_date) - new Date(a.payment_date));

  const searchedCustomers = customers.filter((customer) => {
    if (!customerSearchInput) return false;
    const searchLower = customerSearchInput.toLowerCase();
    return (
      customer.customer_id.toString().includes(searchLower) ||
      customer.name.toLowerCase().includes(searchLower) ||
      (customer.phone && customer.phone.includes(customerSearchInput))
    );
  });

  if (loading)
    return <Spinner animation="border" className="d-block mx-auto mt-4" />;

  return (
    <div className={`container mt-4 ${styles.paymentHistory}`}>
      <h3 className="mb-4 text-center">💵 Payment History</h3>

      {error && (
        <Alert variant="danger" className="mb-4">
          {error}
        </Alert>
      )}

      <Card className="p-3 mb-4 shadow-sm">
        <Row>
          <Col md={4}>
            <Form.Group>
              <Form.Label>Search Customer</Form.Label>
              <Form.Control
                type="text"
                placeholder="Search by ID, name or phone"
                value={searchTerm}
                onChange={handleSearchChange}
              />
            </Form.Group>
          </Col>
          <Col md={2}>
            <Form.Group>
              <Form.Label>From Date</Form.Label>
              <Form.Control
                type="date"
                value={startDate}
                onChange={handleStartDateChange}
                max={new Date().toISOString().split("T")[0]}
              />
            </Form.Group>
          </Col>
          <Col md={2}>
            <Form.Group>
              <Form.Label>To Date</Form.Label>
              <Form.Control
                type="date"
                value={endDate}
                onChange={handleEndDateChange}
                min={startDate}
                max={new Date().toISOString().split("T")[0]}
                disabled={!startDate}
              />
            </Form.Group>
          </Col>
          <Col md={4} className="d-flex align-items-end">
            <ButtonGroup className="w-100">
              <Button
                variant="warning"
                className="flex-grow-1"
                onClick={handleNewPayment}
              >
                Add Payment
              </Button>
              <Dropdown>
                <Dropdown.Toggle variant="success" id="dropdown-export">
                  Export
                </Dropdown.Toggle>
                <Dropdown.Menu>
                  <Dropdown.Item onClick={printCustomerBalances}>
                    Print PDF
                  </Dropdown.Item>
                  <Dropdown.Item onClick={exportToExcel}>
                    Export Excel
                  </Dropdown.Item>
                </Dropdown.Menu>
              </Dropdown>
            </ButtonGroup>
          </Col>
        </Row>
      </Card>

      {/* Print-only header (hidden on screen) */}
      <div className="d-none d-print-block text-center mb-3">
        <h2>Customer Balances Report</h2>
        <p>Generated on: {format(new Date(), "dd/MM/yyyy hh:mm a")}</p>
      </div>

      <Card className="mb-4 shadow-sm">
        <Card.Header>
          <div className="d-flex justify-content-between align-items-center">
            <h5>Customer Balances</h5>
            <div className="d-none d-print-block">
              <small>Page {window.location.href}</small>
            </div>
          </div>
        </Card.Header>
        <Card.Body>
          <Table striped bordered hover responsive>
            <thead>
              <tr>
                <th>ID</th>
                <th>Name</th>
                <th>Phone</th>
                <th>Total Billed</th>
                <th>Total Paid</th>
                <th>OutStanding Amount</th>
                <th>Last Invoice Amount</th>
                <th>Last Payment</th>
                <th>Last Method</th>
              </tr>
            </thead>
            <tbody>
              {filteredCustomers.length > 0 ? (
                filteredCustomers.map((customer) => {
                  const balance = customer.current_balance;
                  const isPositiveBalance = balance < 0;
                  const displayBalance = Math.abs(balance);

                  return (
                    <tr key={`${customer.customer_id}-${customer.name}`}>
                      <td>{customer.customer_id}</td>
                      <td>{customer.name}</td>
                      <td>{customer.phone}</td>
                      <td className="text-end">
                        {formatCurrency(customer.total_billed)}
                      </td>
                      <td className="text-end">
                        {formatCurrency(customer.total_paid)}
                      </td>
                      <td className="text-end">
                        {isPositiveBalance ? (
                          <Badge bg="success">
                            +{formatCurrency(displayBalance)}
                          </Badge>
                        ) : balance > 0 ? (
                          <Badge bg="danger">
                            {formatCurrency(displayBalance)}
                          </Badge>
                        ) : (
                          <Badge bg="secondary">{formatCurrency(0)}</Badge>
                        )}
                      </td>
                      <td className="text-end">
                        {customer.last_invoice_amount
                          ? formatCurrency(customer.last_invoice_amount)
                          : "N/A"}
                      </td>
                      <td>
                        {customer.last_payment_date
                          ? format(
                              new Date(customer.last_payment_date),
                              "dd/MM/yyyy"
                            )
                          : "N/A"}
                      </td>
                      <td>{customer.last_payment_method || "N/A"}</td>
                    </tr>
                  );
                })
              ) : (
                <tr>
                  <td colSpan="9" className="text-center">
                    No customers found
                  </td>
                </tr>
              )}
            </tbody>
          </Table>
        </Card.Body>
      </Card>

      <Card className="shadow-sm d-print-none">
        <Card.Header>
          <h5>Payment Transactions</h5>
        </Card.Header>
        <Card.Body>
          <Table striped bordered hover responsive>
            <thead>
              <tr>
                <th>#</th>
                <th>Date</th>
                <th>Customer</th>
                <th>Amount</th>
                <th>Method</th>
                <th>Notes</th>
              </tr>
            </thead>
            <tbody>
              {filteredTransactions.length > 0 ? (
                filteredTransactions.map((transaction, index) => (
                  <tr key={transaction.payment_id}>
                    <td>{index + 1}</td>
                    <td>
                      {format(new Date(transaction.payment_date), "dd/MM/yyyy")}
                    </td>
                    <td className="text-black">
                      {transaction.customer_name}
                      <br />
                      <small className="text-dark fw-bold">
                        ID: {transaction.customer_id}
                      </small>
                    </td>
                    <td className="text-end">
                      {transaction.payment_amount < 0 ? (
                        <Badge bg="danger">
                          {formatCurrency(transaction.payment_amount)}
                        </Badge>
                      ) : (
                        <Badge bg="success">
                          {formatCurrency(transaction.payment_amount)}
                        </Badge>
                      )}
                    </td>
                    <td>{transaction.payment_method}</td>
                    <td>{transaction.notes || "-"}</td>
                  </tr>
                ))
              ) : (
                <tr>
                  <td colSpan="6" className="text-center">
                    No transactions found
                  </td>
                </tr>
              )}
            </tbody>
          </Table>
        </Card.Body>
      </Card>

      {/* Payment Modal */}
      <Modal
        show={showPaymentModal}
        onHide={() => setShowPaymentModal(false)}
        size="lg"
      >
        <Modal.Header closeButton>
          <Modal.Title>New Payment</Modal.Title>
        </Modal.Header>
        <Form onSubmit={handleSubmit}>
          <Modal.Body>
            <Row>
              <Col md={6}>
                <Form.Group className="mb-3">
                  <Form.Label>Customer *</Form.Label>
                  <Dropdown show={showCustomerDropdown}>
                    <Form.Control
                      type="text"
                      placeholder="Search customer by ID, name or phone"
                      value={customerSearchInput}
                      onChange={handleCustomerSearchChange}
                      onClick={() => setShowCustomerDropdown(true)}
                      isInvalid={!!formErrors.customer_id}
                    />
                    <Dropdown.Menu style={{ width: "100%" }}>
                      {searchedCustomers.map((customer) => (
                        <Dropdown.Item
                          key={customer.customer_id}
                          onClick={() => handleCustomerSelect(customer)}
                        >
                          {customer.name} (ID: {customer.customer_id}, Balance:{" "}
                          {customer.current_balance < 0
                            ? `+${formatCurrency(
                                Math.abs(customer.current_balance)
                              )}`
                            : formatCurrency(customer.current_balance)}
                          )
                        </Dropdown.Item>
                      ))}
                      {searchedCustomers.length === 0 && (
                        <Dropdown.Item disabled>
                          No customers found
                        </Dropdown.Item>
                      )}
                    </Dropdown.Menu>
                  </Dropdown>
                  <Form.Control.Feedback type="invalid">
                    {formErrors.customer_id}
                  </Form.Control.Feedback>
                </Form.Group>
              </Col>
              <Col md={6}>
                <Form.Group className="mb-3">
                  <Form.Label>Payment Amount *</Form.Label>
                  <InputGroup>
                    <InputGroup.Text>₹</InputGroup.Text>
                    <Form.Control
                      type="number"
                      name="payment_amount"
                      placeholder="0.00"
                      value={currentPayment.payment_amount}
                      onChange={handleInputChange}
                      isInvalid={!!formErrors.payment_amount}
                      step="0.01"
                    />
                  </InputGroup>
                  <Form.Control.Feedback type="invalid">
                    {formErrors.payment_amount}
                  </Form.Control.Feedback>
                  {selectedCustomer && (
                    <Form.Text className="text-muted">
                      Current balance:{" "}
                      {selectedCustomer.current_balance < 0
                        ? `+${formatCurrency(
                            Math.abs(selectedCustomer.current_balance)
                          )}`
                        : formatCurrency(selectedCustomer.current_balance)}
                      {selectedCustomer.current_balance > 0 && (
                        <span> (Customer owes you money)</span>
                      )}
                      {selectedCustomer.current_balance < 0 && (
                        <span> (You owe customer money)</span>
                      )}
                    </Form.Text>
                  )}
                </Form.Group>
              </Col>
            </Row>

            <Row>
              <Col md={6}>
                <Form.Group className="mb-3">
                  <Form.Label>Payment Date *</Form.Label>
                  <Form.Control
                    type="date"
                    name="payment_date"
                    value={currentPayment.payment_date}
                    onChange={handleInputChange}
                    isInvalid={!!formErrors.payment_date}
                    max={new Date().toISOString().split("T")[0]}
                  />
                  <Form.Control.Feedback type="invalid">
                    {formErrors.payment_date}
                  </Form.Control.Feedback>
                </Form.Group>
              </Col>
              <Col md={6}>
                <Form.Group className="mb-3">
                  <Form.Label>Payment Method *</Form.Label>
                  <Form.Select
                    name="payment_method_id"
                    value={currentPayment.payment_method_id}
                    onChange={handleInputChange}
                    isInvalid={!!formErrors.payment_method_id}
                  >
                    <option value="">Select Method</option>
                    {paymentMethods.map((method) => (
                      <option
                        key={method.payment_method_id}
                        value={method.payment_method_id}
                      >
                        {method.method_name}
                      </option>
                    ))}
                  </Form.Select>
                  <Form.Control.Feedback type="invalid">
                    {formErrors.payment_method_id}
                  </Form.Control.Feedback>
                </Form.Group>
              </Col>
            </Row>

            <Row>
              <Col md={6}>
                <Form.Group className="mb-3">
                  <Form.Label>Reference Number (optional)</Form.Label>
                  <Form.Control
                    type="text"
                    name="reference_number"
                    placeholder="e.g. UPI reference, cheque number"
                    value={currentPayment.reference_number}
                    onChange={handleInputChange}
                  />
                </Form.Group>
              </Col>
              <Col md={6}>
                <Form.Group className="mb-3">
                  <Form.Label>Notes (optional)</Form.Label>
                  <Form.Control
                    as="textarea"
                    rows={2}
                    name="notes"
                    placeholder="Additional notes..."
                    value={currentPayment.notes}
                    onChange={handleInputChange}
                  />
                </Form.Group>
              </Col>
            </Row>
          </Modal.Body>
          <Modal.Footer>
            <Button
              variant="secondary"
              onClick={() => setShowPaymentModal(false)}
            >
              Cancel
            </Button>
            <Button variant="primary" type="submit">
              Record Payment
            </Button>
          </Modal.Footer>
        </Form>
      </Modal>
    </div>
  );
};

export default PaymentHistoryPage;