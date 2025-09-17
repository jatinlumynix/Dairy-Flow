import React, { useState, useEffect } from "react";
import { useNavigate } from "react-router-dom";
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
} from "react-bootstrap";
import axios from "axios";
import styles from "./InvoiceListPage.module.css";

const InvoiceListPage = () => {
  const navigate = useNavigate();
  const [search, setSearch] = useState("");
  const [startDate, setStartDate] = useState("");
  const [endDate, setEndDate] = useState("");
  const [customers, setCustomers] = useState([]);
  const [consumptionData, setConsumptionData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [showBulkModal, setShowBulkModal] = useState(false);
  const [bulkGenerating, setBulkGenerating] = useState(false);
  const [bulkResult, setBulkResult] = useState(null);
  const [error, setError] = useState(null);
  const [alreadyGenerated, setAlreadyGenerated] = useState(false);
  const [existingInvoicePeriods, setExistingInvoicePeriods] = useState([]);
  const [printLoading, setPrintLoading] = useState(false);

  useEffect(() => {
    const fetchCustomers = async () => {
      try {
        const response = await axios.get(
          `${import.meta.env.VITE_API_BASE_URL}/api/customer/all`
        );
        // Sort customers by customer_id in ascending order
        const sortedCustomers = response.data.data.sort((a, b) => a.customer_id - b.customer_id);
        setCustomers(sortedCustomers);
        setLoading(false);
      } catch (error) {
        console.error("Error fetching customers:", error);
        setError("Failed to load customers");
        setLoading(false);
      }
    };
    fetchCustomers();

    const fetchExistingInvoices = async () => {
      try {
        const response = await axios.get(
          `${import.meta.env.VITE_API_BASE_URL}/api/invoice/existing-periods`
        );
        setExistingInvoicePeriods(response.data.periods || []);
      } catch (error) {
        console.error("Error fetching existing invoice periods:", error);
      }
    };
    fetchExistingInvoices();
  }, []);

  useEffect(() => {
    if (startDate && endDate) {
      const checkExistingInvoices = async () => {
        try {
          const response = await axios.get(
            `${
              import.meta.env.VITE_API_BASE_URL
            }/api/invoice/check-overlap?start_date=${startDate}&end_date=${endDate}`
          );
          setAlreadyGenerated(response.data.exists);
        } catch (error) {
          console.error("Error checking existing invoices:", error);
          setAlreadyGenerated(false);
        }
      };
      checkExistingInvoices();

      const fetchConsumptionData = async () => {
        try {
          setLoading(true);
          const response = await axios.get(
            `${
              import.meta.env.VITE_API_BASE_URL
            }/api/dailyreport/all-customers-consumption?start_date=${startDate}&end_date=${endDate}`
          );
          const uniqueCustomers = response.data.data.customers.reduce(
            (acc, current) => {
              const x = acc.find(
                (item) => item.customer_id === current.customer_id
              );
              if (!x) {
                return acc.concat([current]);
              } else {
                return acc;
              }
            },
            []
          );
          // Sort consumption data customers by customer_id in ascending order
          const sortedUniqueCustomers = uniqueCustomers.sort((a, b) => a.customer_id - b.customer_id);
          setConsumptionData({
            ...response.data.data,
            customers: sortedUniqueCustomers,
          });
          setLoading(false);
        } catch (error) {
          console.error("Error fetching consumption data:", error);
          setError("Failed to load consumption data");
          setConsumptionData(null);
          setLoading(false);
        }
      };
      fetchConsumptionData();
    } else {
      setConsumptionData(null);
      setAlreadyGenerated(false);
    }
  }, [startDate, endDate]);

  const isDateRangeOverlapping = (start, end) => {
    const startDate = new Date(start);
    const endDate = new Date(end);

    return existingInvoicePeriods.some((period) => {
      const periodStart = new Date(period.from_date);
      const periodEnd = new Date(period.to_date);

      return (
        (startDate >= periodStart && startDate <= periodEnd) ||
        (endDate >= periodStart && endDate <= periodEnd) ||
        (startDate <= periodStart && endDate >= periodEnd)
      );
    });
  };

  const handleBulkGenerate = async () => {
    if (!startDate || !endDate) return;

    try {
      setBulkGenerating(true);
      setError(null);

      const response = await axios.post(
        `${import.meta.env.VITE_API_BASE_URL}/api/invoice/generate-bulk`,
        {
          from_date: startDate,
          to_date: endDate,
        },
        {
          timeout: 600000,
        }
      );

      setBulkResult(response.data);
      setShowBulkModal(true);
      setAlreadyGenerated(true);

      const periodsResponse = await axios.get(
        `${import.meta.env.VITE_API_BASE_URL}/api/invoice/existing-periods`
      );
      setExistingInvoicePeriods(periodsResponse.data.periods || []);
    } catch (error) {
      console.error("Error generating bulk invoices:", error);
      let errorMessage = "Failed to generate invoices. Please try again.";

      if (error.response) {
        errorMessage = error.response.data.error || errorMessage;
        if (error.response.data.message) {
          errorMessage += ` (${error.response.data.message})`;
        }
      } else if (error.request) {
        errorMessage =
          "Server did not respond. Please check your connection and try again later.";
      }

      setError(errorMessage);
    } finally {
      setBulkGenerating(false);
    }
  };

  const handleBulkPrint = async () => {
    if (!bulkResult?.generatedInvoices) return;

    try {
      setPrintLoading(true);

      const response = await axios.post(
        `${
          import.meta.env.VITE_API_BASE_URL
        }/api/invoice/generate-combined-pdf`,
        {
          invoiceNumbers: bulkResult.generatedInvoices.map(
            (inv) => inv.invoiceNumber
          ),
          startDate,
          endDate,
        },
        { responseType: "blob" }
      );

      const pdfBlob = new Blob([response.data], { type: "application/pdf" });
      const pdfUrl = URL.createObjectURL(pdfBlob);

      const printWindow = window.open(pdfUrl, "_blank");

      if (!printWindow) {
        throw new Error(
          "Popup was blocked. Please allow popups for this site."
        );
      }

      printWindow.focus();
      printWindow.onload = function () {
        setTimeout(() => {
          printWindow.print();
          setPrintLoading(false);
        }, 1000);
      };
    } catch (error) {
      console.error("Printing failed:", error);
      setPrintLoading(false);
      alert(`Printing failed: ${error.message}`);
    }
  };

  const handleViewPDF = async (invoiceNumber) => {
    try {
      const response = await axios.get(
        `${
          import.meta.env.VITE_API_BASE_URL
        }/api/invoice/generate-pdf/${invoiceNumber}`,
        { responseType: "blob" }
      );

      const pdfBlob = new Blob([response.data], { type: "application/pdf" });
      const pdfUrl = URL.createObjectURL(pdfBlob);

      const pdfWindow = window.open(pdfUrl, "_blank");

      if (!pdfWindow) {
        throw new Error(
          "Popup was blocked. Please allow popups for this site."
        );
      }

      pdfWindow.focus();
    } catch (error) {
      console.error("Failed to view PDF:", error);
      alert(`Failed to view PDF: ${error.message}`);
    }
  };

  const filteredCustomers = customers.filter((customer) => {
    if (!search) return true;
    const searchLower = search.toLowerCase();
    return (
      customer.customer_id.toString().includes(searchLower) ||
      customer.name.toLowerCase().includes(searchLower) ||
      (customer.phone && customer.phone.includes(search))
    );
  });

  const handleStartDateChange = (e) => {
    const newStartDate = e.target.value;
    setStartDate(newStartDate);
    if (endDate && newStartDate > endDate) {
      setEndDate("");
    }
  };

  const handleEndDateChange = (e) => {
    const newEndDate = e.target.value;
    if (!startDate || newEndDate >= startDate) {
      setEndDate(newEndDate);
    }
  };

  if (loading)
    return <Spinner animation="border" className="d-block mx-auto mt-4" />;

  return (
    <div className={`container mt-4 ${styles.invoiceList}`}>
      <h3 className="mb-4 text-center">🧾 Generate Invoice</h3>

      {error && (
        <Alert variant="danger" className="mb-4">
          {error}
        </Alert>
      )}
      {alreadyGenerated && (
        <Alert variant="warning" className="mb-4">
          Invoices already generated for an overlapping period. Please select a
          date range that doesn't overlap with existing invoices.
        </Alert>
      )}

      <Card className="p-3 mb-4 shadow-sm">
        <Row>
          <Col md={3}>
            <Form.Group>
              <Form.Label>Start Date</Form.Label>
              <Form.Control
                type="date"
                value={startDate}
                onChange={handleStartDateChange}
                max={new Date().toISOString().split("T")[0]}
              />
            </Form.Group>
          </Col>
          <Col md={3}>
            <Form.Group>
              <Form.Label>End Date</Form.Label>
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
          <Col md={3} className="d-flex align-items-end">
            <Button
              variant="primary"
              className="w-100 me-2"
              disabled={
                !startDate || !endDate || bulkGenerating || alreadyGenerated
              }
              onClick={handleBulkGenerate}
            >
              {bulkGenerating ? <Spinner size="sm" /> : "Bulk Generate"}
            </Button>
          </Col>
          <Col md={3}>
            <Form.Group>
              <Form.Label>Search Customer</Form.Label>
              <InputGroup>
                <Form.Control
                  type="text"
                  placeholder="Search by ID, name or phone..."
                  value={search}
                  onChange={(e) => setSearch(e.target.value)}
                />
              </InputGroup>
            </Form.Group>
          </Col>
        </Row>
      </Card>

      <Table striped bordered hover responsive className="shadow-sm">
        <thead>
          <tr>
            <th>#</th>
            <th>Customer ID</th>
            <th>Name</th>
            <th>Address</th>
            <th>Phone</th>
            {!consumptionData && <th>Shift</th>}
            {consumptionData ? (
              <>
                <th>Total Quantity (L)</th>
                <th>Delivery Days</th>
                <th>Total Amount</th>
              </>
            ) : (
              <th>Milk Requirement</th>
            )}
            <th>History</th>
          </tr>
        </thead>
        <tbody>
          {consumptionData ? (
            <>
              {consumptionData.customers?.length > 0 ? (
                <>
                  {consumptionData.customers.map((customer, index) => (
                    <tr
                      onClick={() =>
                        navigate(
                          `/admin/invoicedetails/${customer.customer_id}`
                        )
                      }
                      key={`${customer.customer_id}-${index}-${Math.random()
                        .toString(36)
                        .substr(2, 9)}`}
                    >
                      <td>{index + 1}</td>
                      <td>{customer.customer_id}</td>
                      <td>{customer.customer_name}</td>
                      <td>{customer.customer_address}</td>
                      <td>{customer.customer_phone}</td>
                      <td>
                        {parseFloat(customer.total_quantity || 0).toFixed(2)}
                      </td>
                      <td>{customer.delivery_count || 0}</td>
                      <td>
                        ₹{parseFloat(customer.total_amount || 0).toFixed(2)}
                      </td>
                      <td>
                        <Button
                          variant="info"
                          size="sm"
                          onClick={() =>
                            navigate(
                              `/admin/customer-invoice-history/${customer.customer_id}`
                            )
                          }
                        >
                          View History
                        </Button>
                      </td>
                    </tr>
                  ))}
                  <tr className="table-info">
                    <td
                      colSpan={consumptionData ? 5 : 6}
                      className="text-end fw-bold"
                    >
                      Grand Total:
                    </td>
                    <td className="fw-bold">
                      {parseFloat(
                        consumptionData.grand_totals?.total_quantity || 0
                      ).toFixed(2)}
                    </td>
                    <td className="fw-bold">
                      {consumptionData.grand_totals?.delivery_count || 0}
                    </td>
                    <td className="fw-bold">
                      ₹
                      {parseFloat(
                        consumptionData.grand_totals?.total_amount || 0
                      ).toFixed(2)}
                    </td>
                    <td></td>
                  </tr>
                </>
              ) : (
                <tr>
                  <td colSpan="10" className="text-center">
                    No data found for selected dates
                  </td>
                </tr>
              )}
            </>
          ) : filteredCustomers.length > 0 ? (
            filteredCustomers.map((customer, index) => (
              <tr
                onClick={() =>
                  navigate(`/admin/invoicedetails/${customer.customer_id}`)
                }
                key={`${customer.customer_id}-${index}-${Math.random()
                  .toString(36)
                  .substr(2, 9)}`}
              >
                <td>{index + 1}</td>
                <td>{customer.customer_id}</td>
                <td>{customer.name}</td>
                <td>{customer.address}</td>
                <td>{customer.phone}</td>
                <td>{customer.shift || "N/A"}</td>
                <td>{customer.milk_requirement || "N/A"}</td>
                <td>
                  <Button
                    variant="info"
                    size="sm"
                    onClick={() =>
                      navigate(
                        `/admin/customer-invoice-history/${customer.customer_id}`
                      )
                    }
                  >
                    View History
                  </Button>
                </td>
              </tr>
            ))
          ) : (
            <tr>
              <td colSpan="10" className="text-center">
                No customers found
              </td>
            </tr>
          )}
        </tbody>
      </Table>
      <Modal
        show={showBulkModal}
        onHide={() => setShowBulkModal(false)}
        size="lg"
      >
        <Modal.Header closeButton>
          <Modal.Title>Bulk Invoice Generation Results</Modal.Title>
        </Modal.Header>
        <Modal.Body>
          {bulkResult && (
            <>
              <Alert variant="success">
                Successfully generated{" "}
                {bulkResult.generatedInvoices?.length || 0} invoices
              </Alert>
              <Table striped bordered hover>
                <thead>
                  <tr>
                    <th>Customer</th>
                    <th>Invoice #</th>
                    <th>Quantity (L)</th>
                    <th>Amount</th>
                    <th>Action</th>
                  </tr>
                </thead>
                <tbody>
                  {bulkResult.generatedInvoices?.map((inv) => (
                    <tr key={inv.invoiceNumber}>
                      <td>{inv.name}</td>
                      <td>{inv.invoiceNumber}</td>
                      <td>{parseFloat(inv.totalQuantity || 0).toFixed(2)}</td>
                      <td>₹{parseFloat(inv.totalAmount || 0).toFixed(2)}</td>
                      <td>
                        <Button
                          variant="secondary"
                          size="sm"
                          onClick={() => handleViewPDF(inv.invoiceNumber)}
                        >
                          View PDF
                        </Button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </Table>
            </>
          )}
        </Modal.Body>
        <Modal.Footer>
          <Button
            variant="primary"
            onClick={handleBulkPrint}
            disabled={printLoading}
          >
            {printLoading ? (
              <>
                <Spinner
                  as="span"
                  animation="border"
                  size="sm"
                  role="status"
                  aria-hidden="true"
                />
                <span className="ms-2">Preparing Print...</span>
              </>
            ) : (
              "Print All"
            )}
          </Button>
          <Button variant="secondary" onClick={() => setShowBulkModal(false)}>
            Close
          </Button>
        </Modal.Footer>
      </Modal>
    </div>
  );
};

export default InvoiceListPage;
