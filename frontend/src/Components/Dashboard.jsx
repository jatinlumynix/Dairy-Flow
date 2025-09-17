import React, { useEffect, useState } from "react";
import {
  Card,
  Container,
  Row,
  Col,
  Table,
  ProgressBar,
  Badge,
} from "react-bootstrap";
import {
  PeopleFill,
  Truck,
  PlusCircle,
  CreditCard,
  CashCoin,
  Bank,
  Wallet,
  CurrencyRupee,
} from "react-bootstrap-icons";
import styles from "./Dashboard.module.css";
import { Doughnut } from "react-chartjs-2";
import {
  Chart as ChartJS,
  ArcElement,
  Tooltip,
  Legend,
  CategoryScale,
  LinearScale,
  BarElement,
} from "chart.js";
import { Link } from "react-router-dom";
import axios from "axios";
import dayjs from "dayjs";
import MilkInventoryChart from "./MilkInventoryChart";
import { CircularProgressbar, buildStyles } from "react-circular-progressbar";
import "react-circular-progressbar/dist/styles.css";

// Register ChartJS components
ChartJS.register(
  ArcElement,
  Tooltip,
  Legend,
  CategoryScale,
  LinearScale,
  BarElement
);

const Dashboard = () => {
  const [customerCount, setCustomerCount] = useState(0);
  const [deliveryBoyCount, setDeliveryBoyCount] = useState(0);
  const [loading, setLoading] = useState(true);
  const [todaySummary, setTodaySummary] = useState(null);
  const [recentPayments, setRecentPayments] = useState([]);
  const [monthlyEarnings, setMonthlyEarnings] = useState({
    payments: 0,
    sales: 0,
    combined: 0,
  });
  const [dailyEarnings, setDailyEarnings] = useState({
    cash: 0,
    online: 0,
    total: 0,
  });

  useEffect(() => {
    const fetchData = async () => {
      try {
        const [
          customersRes,
          deliveryRes,
          todaySummaryRes,
          recentPaymentsRes,
          monthlyEarningsRes,
          dailyEarningsRes,
        ] = await Promise.all([
          axios.get(`${import.meta.env.VITE_API_BASE_URL}/api/customer/all`),
          axios.get(`${import.meta.env.VITE_API_BASE_URL}/api/deliveryboy/all`),
          axios.get(
            `${
              import.meta.env.VITE_API_BASE_URL
            }/api/payment-history/today-summary`
          ),
          axios.get(
            `${import.meta.env.VITE_API_BASE_URL}/api/payment-history/recent`
          ),
          axios.get(
            `${
              import.meta.env.VITE_API_BASE_URL
            }/api/payment-history/monthly-earnings`
          ),
          axios.get(
            `${import.meta.env.VITE_API_BASE_URL}/api/sales/today-earnings`
          ),
        ]);

        if (customersRes.data.success) {
          setCustomerCount(customersRes.data.data.length || 0);
        }

        if (deliveryRes.data.success) {
          setDeliveryBoyCount(deliveryRes.data.data.length || 0);
        }

        if (todaySummaryRes.data.success) {
          setTodaySummary(todaySummaryRes.data.data);
        }

        if (recentPaymentsRes.data.success) {
          setRecentPayments(recentPaymentsRes.data.data);
        }

        if (monthlyEarningsRes.data.success) {
          setMonthlyEarnings(monthlyEarningsRes.data.data);
        }

        if (dailyEarningsRes.data.success) {
          const cash = parseFloat(dailyEarningsRes.data.data.cash) || 0;
          const online = parseFloat(dailyEarningsRes.data.data.online) || 0;
          setDailyEarnings({
            cash,
            online,
            total: cash + online,
          });
        }
      } catch (err) {
        console.error("Dashboard data fetch error:", err);
      } finally {
        setLoading(false);
      }
    };

    fetchData();
  }, []);

  const formatCurrency = (amount) => {
    return new Intl.NumberFormat("en-IN", {
      style: "currency",
      currency: "INR",
      maximumFractionDigits: 0,
    }).format(amount);
  };

  const getMethodIcon = (methodName) => {
    switch (methodName.toLowerCase()) {
      case "cash":
        return <CashCoin className="me-2" />;
      case "upi":
      case "online":
        return <CreditCard className="me-2" />;
      case "bank transfer":
        return <Bank className="me-2" />;
      case "cheque":
        return <Wallet className="me-2" />;
      default:
        return <CreditCard className="me-2" />;
    }
  };

  const paymentMethodData = {
    labels: todaySummary?.methods.map((method) => method.method_name) || [],
    datasets: [
      {
        data: todaySummary?.methods.map((method) => method.total_amount) || [],
        backgroundColor: [
          "#4CAF50",
          "#2196F3",
          "#FFC107",
          "#9C27B0",
          "#F44336",
        ],
        borderWidth: 1,
      },
    ],
  };

  const cashPercentage =
    dailyEarnings.total > 0
      ? Math.round((dailyEarnings.cash / dailyEarnings.total) * 100)
      : 0;
  const onlinePercentage =
    dailyEarnings.total > 0
      ? Math.round((dailyEarnings.online / dailyEarnings.total) * 100)
      : 0;

  const GradientDefinition = () => (
    <svg style={{ height: 0, width: 0, position: "absolute" }}>
      <defs>
        <linearGradient id="progressGradient" x1="0%" y1="0%" x2="100%" y2="0%">
          <stop offset="0%" stopColor="#4CAF50" />
          <stop offset="100%" stopColor="#2E7E9E" />
        </linearGradient>
      </defs>
    </svg>
  );

  if (loading) {
    return (
      <Container fluid className={styles.dashboardContainer}>
        <div className="text-center py-5">Loading dashboard data...</div>
      </Container>
    );
  }

  return (
    <>
      <GradientDefinition />
      <Container fluid className={styles.dashboardContainer}>
        {/* Summary Cards Row */}
        <Row className={styles.statsContainer}>
          <Col md={3}>
            <Link to="/admin/customerdata" className="text-decoration-none">
              <Card className={`h-100 ${styles.statCard}`}>
                <Card.Body className="d-flex align-items-center">
                  <div
                    className={`${styles.statIconWrapper} ${styles.customersIcon}`}
                  >
                    <PeopleFill size={24} className="text-white" />
                  </div>
                  <div className="ms-3">
                    <Card.Title className={styles.statTitle}>
                      Customers
                    </Card.Title>
                    <h4 className={styles.statValue}>{customerCount}</h4>
                  </div>
                </Card.Body>
              </Card>
            </Link>
          </Col>

          <Col md={3}>
            <Link to="/admin/deliveryboydata" className="text-decoration-none">
              <Card className={`h-100 ${styles.statCard}`}>
                <Card.Body className="d-flex align-items-center">
                  <div
                    className={`${styles.statIconWrapper} ${styles.deliveryIcon}`}
                  >
                    <Truck size={24} className="text-white" />
                  </div>
                  <div className="ms-3">
                    <Card.Title className={styles.statTitle}>
                      Delivery Boys
                    </Card.Title>
                    <h4 className={styles.statValue}>{deliveryBoyCount}</h4>
                  </div>
                </Card.Body>
              </Card>
            </Link>
          </Col>

          <Col md={3}>
            <Link to="/admin/sellrecord" className="text-decoration-none">
              <Card className={`h-100 ${styles.statCard}`}>
                <Card.Body className="d-flex align-items-center">
                  <div
                    className={`${styles.statIconWrapper} ${styles.salesIcon}`}
                  >
                    <CurrencyRupee size={24} className="text-white" />
                  </div>
                  <div className="ms-3">
                    <Card.Title className={styles.statTitle}>
                      Monthly Earnings
                    </Card.Title>
                    <h4 className={styles.statValue}>
                      {formatCurrency(monthlyEarnings.combined)}
                    </h4>
                  </div>
                </Card.Body>
              </Card>
            </Link>
          </Col>

          <Col md={3}>
            <Link to="/admin/addcustomer" className="text-decoration-none">
              <Card className={`h-100 ${styles.statCard}`}>
                <Card.Body className="d-flex align-items-center">
                  <div
                    className={`${styles.statIconWrapper} ${styles.customersIcon}`}
                  >
                    <PlusCircle size={24} className="text-white" />
                  </div>
                  <div className="ms-3">
                    <Card.Title className={styles.statTitle}>
                      New Customer
                    </Card.Title>
                  </div>
                </Card.Body>
              </Card>
            </Link>
          </Col>
        </Row>

        {/* Daily Earnings Cards */}
        <Row className={styles.statsConta}>
          <Col md={3}>
            <Card className={styles.statCarda}>
              <Card.Body>
                <div className={styles.cardHeader}>
                  <span className={styles.statTitle}>
                    Today's Retail Earnings
                  </span>
                  <span className={styles.arrow}>→</span>
                </div>
                <div className="text-center">
                  <h3 className={styles.statValue}>
                    {formatCurrency(dailyEarnings.total)}
                  </h3>
                </div>
              </Card.Body>
            </Card>
          </Col>

          <Col md={4}>
            <Card className={styles.statCarda}>
              <Card.Body>
                <div className={styles.cardHeader}>
                  <span className={styles.statTitle}>
                    Today's Cash Payments
                  </span>
                  <span className={styles.arrow}>→</span>
                </div>
                <div className={styles.chartContainer}>
                  <CircularProgressbar
                    value={cashPercentage}
                    text={formatCurrency(dailyEarnings.cash)}
                    styles={buildStyles({
                      pathColor: "url(#progressGradient)",
                      textColor: "#333",
                      trailColor: "#e9ecef",
                      textSize: "16px",
                      strokeWidth: 8,
                    })}
                  />
                </div>
                <div className={styles.paymentType}>Cash</div>
              </Card.Body>
            </Card>
          </Col>

          <Col md={4}>
            <Card className={styles.statCarda}>
              <Card.Body>
                <div className={styles.cardHeader}>
                  <span className={styles.statTitle}>
                    Today's Online Payments
                  </span>
                  <span className={styles.arrow}>→</span>
                </div>
                <div className={styles.chartContainer}>
                  <CircularProgressbar
                    value={onlinePercentage}
                    text={formatCurrency(dailyEarnings.online)}
                    styles={buildStyles({
                      pathColor: "url(#progressGradient)",
                      textColor: "#333",
                      trailColor: "#e9ecef",
                      textSize: "16px",
                      strokeWidth: 8,
                    })}
                  />
                </div>
                <div className={styles.paymentType}>Online</div>
              </Card.Body>
            </Card>
          </Col>
        </Row>

        {/* Milk Inventory Chart */}
        <Row className="mb-4">
          <Col md={12}>
            <MilkInventoryChart date={new Date().toISOString().split("T")[0]} />
          </Col>
        </Row>

        {/* Today's Payments Summary */}
        <Row className="mb-4 d-flex justify-content-center">
          <Col md={12}>
            <Card className="shadow-sm">
              <Card.Header className="bg-white">
                <h5 className="mb-0">
                  Today's Payments Summary ({dayjs().format("DD MMM YYYY")})
                </h5>
              </Card.Header>
              <Card.Body>
                {todaySummary ? (
                  <>
                    <div className="d-flex justify-content-between align-items-center mb-4">
                      <h3 className="mb-0">
                        {formatCurrency(todaySummary.overall_total)}
                      </h3>
                      <Badge bg="light" text="dark">
                        Total Received
                      </Badge>
                    </div>

                    <div className="row">
                      <div className="col-md-8">
                        <Table striped bordered hover>
                          <thead>
                            <tr>
                              <th>Method</th>
                              <th className="text-end">Amount</th>
                              <th className="text-end">Count</th>
                            </tr>
                          </thead>
                          <tbody>
                            {todaySummary.methods.map((method, index) => (
                              <tr key={index}>
                                <td>
                                  {getMethodIcon(method.method_name)}
                                  {method.method_name}
                                </td>
                                <td className="text-end">
                                  {formatCurrency(method.total_amount)}
                                </td>
                                <td className="text-end">
                                  {method.transaction_count}
                                </td>
                              </tr>
                            ))}
                          </tbody>
                        </Table>
                      </div>
                      <div className="col-md-4 align-items-end">
                        <div
                          style={{
                            width: "100%",
                            maxWidth: "280px",
                            margin: "0 auto",
                          }}
                        >
                          <Doughnut data={paymentMethodData} />
                        </div>
                      </div>
                    </div>
                  </>
                ) : (
                  <p>No payment data available for today</p>
                )}
              </Card.Body>
            </Card>
          </Col>
        </Row>

        {/* Monthly Earnings Breakdown */}
        <Row>
          <Col md={12}>
            <Card className="shadow-sm">
              <Card.Header className="bg-white">
                <h5 className="mb-0">
                  Monthly Earnings Breakdown ({dayjs().format("MMMM YYYY")})
                </h5>
              </Card.Header>
              <Card.Body>
                <div className="row">
                  <div className="col-md-4">
                    <Card className="border-0 bg-light">
                      <Card.Body>
                        <h6 className="text-muted">Retail Sales</h6>
                        <h3>{formatCurrency(monthlyEarnings.sales)}</h3>
                        <ProgressBar
                          now={
                            (monthlyEarnings.sales / monthlyEarnings.combined) *
                            100
                          }
                          variant="primary"
                          className="mt-2"
                        />
                      </Card.Body>
                    </Card>
                  </div>
                  <div className="col-md-4">
                    <Card className="border-0 bg-light">
                      <Card.Body>
                        <h6 className="text-muted">Monthly Payments</h6>
                        <h3>{formatCurrency(monthlyEarnings.payments)}</h3>
                        <ProgressBar
                          now={
                            (monthlyEarnings.payments /
                              monthlyEarnings.combined) *
                            100
                          }
                          variant="success"
                          className="mt-2"
                        />
                      </Card.Body>
                    </Card>
                  </div>
                  <div className="col-md-4">
                    <Card className="border-0 bg-primary text-white">
                      <Card.Body>
                        <h6>Total Earnings</h6>
                        <h3>{formatCurrency(monthlyEarnings.combined)}</h3>
                      </Card.Body>
                    </Card>
                  </div>
                </div>
              </Card.Body>
            </Card>
          </Col>
        </Row>
      </Container>
    </>
  );
};

export default Dashboard;
