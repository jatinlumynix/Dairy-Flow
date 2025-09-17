import React, { useState, useEffect } from "react";
import { useParams, useNavigate } from "react-router-dom";
import {
  Card,
  Table,
  Button,
  Spinner,
  Alert,
  Row,
  Col,
  Modal,
} from "react-bootstrap";
import axios from "axios";
import { PDFDownloadLink, PDFViewer } from "@react-pdf/renderer";
import { saveAs } from "file-saver";

const CustomerInvoiceHistory = () => {
  const { customer_id } = useParams();
  const navigate = useNavigate();
  const [customer, setCustomer] = useState(null);
  const [invoices, setInvoices] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [pdfModalShow, setPdfModalShow] = useState(false);
  const [currentInvoice, setCurrentInvoice] = useState(null);
  const [pdfLoading, setPdfLoading] = useState(false);
  const [pdfError, setPdfError] = useState(null);
  const [pdfBlob, setPdfBlob] = useState(null);

  useEffect(() => {
    const fetchData = async () => {
      try {
        setLoading(true);
        setError(null);

        // Get customer details
        const customerRes = await axios.get(
          `${
            import.meta.env.VITE_API_BASE_URL
          }/api/customer/customer_id/${customer_id}`
        );
        setCustomer(customerRes.data.data[0]);

        // Get invoice history
        const invoicesRes = await axios.get(
          `${
            import.meta.env.VITE_API_BASE_URL
          }/api/invoice/history/${customer_id}`
        );
        setInvoices(invoicesRes.data.data);

        setLoading(false);
      } catch (err) {
        setError(err.response?.data?.error || err.message);
        setLoading(false);
      }
    };

    fetchData();
  }, [customer_id]);

  const handleViewPdf = async (invoice) => {
    try {
      setPdfLoading(true);
      setPdfError(null);
      setCurrentInvoice(invoice);

      // Fetch the PDF from the server
      const response = await axios.get(
        `${import.meta.env.VITE_API_BASE_URL}/api/invoice/generate-pdf/${
          invoice.invoice_number
        }`,
        {
          responseType: "blob",
        }
      );

      const blob = new Blob([response.data], { type: "application/pdf" });
      setPdfBlob(blob);
      setPdfModalShow(true);
    } catch (err) {
      setPdfError(err.response?.data?.error || err.message);
    } finally {
      setPdfLoading(false);
    }
  };

  const handleDownloadPdf = () => {
    if (pdfBlob && currentInvoice) {
      saveAs(pdfBlob, `invoice_${currentInvoice.invoice_number}.pdf`);
    }
  };

  const formatDate = (dateStr) => {
    const date = new Date(dateStr);
    return date.toLocaleDateString("en-GB");
  };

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
    <div className="container mt-4">
      <h3 className="mb-4 text-center">
        📋 Invoice History for {customer.name}
      </h3>

      <Card className="p-3 mb-4 shadow-sm">
        <Row>
          <Col md={6}>
            <p>
              <strong>Customer ID:</strong> {customer.customer_id}
            </p>
            <p className="text-black">
              <strong>Name:</strong> {customer.name}
            </p>
          </Col>
          <Col md={6}>
            <p>
              <strong>Phone:</strong> {customer.phone}
            </p>
            <p>
              <strong>Address:</strong> {customer.address}
            </p>
          </Col>
        </Row>
      </Card>

      {invoices.length === 0 ? (
        <Alert variant="info">No invoices found for this customer</Alert>
      ) : (
        <>
          <Table striped bordered hover responsive className="shadow-sm">
            <thead>
              <tr>
                <th>Invoice #</th>
                <th>Period</th>
                <th>Quantity (L)</th>
                <th>Amount</th>
                <th>Date</th>
                <th>Actions</th>
              </tr>
            </thead>
            <tbody>
              {invoices.map((invoice) => (
                <tr key={invoice.invoice_id}>
                  <td>{invoice.invoice_number}</td>
                  <td>
                    {formatDate(invoice.from_date)} -{" "}
                    {formatDate(invoice.to_date)}
                  </td>
                  <td>{parseFloat(invoice.total_quantity || 0).toFixed(2)}</td>
                  <td>₹{parseFloat(invoice.total_amount || 0).toFixed(2)}</td>
                  <td>{formatDate(invoice.created_at)}</td>
                  <td>
                    <Button
                      variant="info"
                      size="sm"
                      onClick={() => handleViewPdf(invoice)}
                      className="me-2"
                      disabled={pdfLoading}
                    >
                      {pdfLoading &&
                      currentInvoice?.invoice_number ===
                        invoice.invoice_number ? (
                        <Spinner size="sm" animation="border" />
                      ) : (
                        "View"
                      )}
                    </Button>
                  </td>
                </tr>
              ))}
            </tbody>
          </Table>

          {/* PDF Modal */}
          <Modal
            show={pdfModalShow}
            onHide={() => setPdfModalShow(false)}
            size="lg"
            centered
          >
            <Modal.Header closeButton>
              <Modal.Title>
                Invoice #{currentInvoice?.invoice_number}
              </Modal.Title>
            </Modal.Header>
            <Modal.Body style={{ height: "80vh" }}>
              {pdfError ? (
                <Alert variant="danger">{pdfError}</Alert>
              ) : pdfBlob ? (
                <PDFViewer width="100%" height="100%">
                  <embed
                    src={URL.createObjectURL(pdfBlob)}
                    type="application/pdf"
                    width="100%"
                    height="100%"
                  />
                </PDFViewer>
              ) : (
                <Spinner animation="border" className="d-block mx-auto" />
              )}
            </Modal.Body>
            <Modal.Footer>
              <Button
                variant="secondary"
                onClick={() => setPdfModalShow(false)}
              >
                Close
              </Button>
              <Button
                variant="primary"
                onClick={handleDownloadPdf}
                disabled={!pdfBlob}
              >
                Download PDF
              </Button>
            </Modal.Footer>
          </Modal>
        </>
      )}
    </div>
  );
};

export default CustomerInvoiceHistory;
