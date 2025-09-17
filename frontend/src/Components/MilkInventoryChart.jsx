import React, { useState, useEffect } from "react";
import { Card, Row, Col } from "react-bootstrap";
import { Pie } from "react-chartjs-2";
import axios from "axios";
import styles from "./MilkInventoryChart.module.css";
import "chart.js/auto";

const MilkInventoryChart = ({ date }) => {
  const [morningData, setMorningData] = useState(null);
  const [eveningData, setEveningData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

  useEffect(() => {
    const fetchData = async () => {
      try {
        const response = await axios.get(
          `${import.meta.env.VITE_API_BASE_URL}/api/milkinventory/${date}`
        );

        if (response.data.success) {
          const data = response.data.data;

          // Find morning shift data or create default
          const morning = data.find((item) => item.shift === "morning") || {
            shift: "morning",
            quantity: 0,
            delivered_by_boy: 0,
            stock: 0,
          };

          // Find evening shift data or create default
          const evening = data.find((item) => item.shift === "evening") || {
            shift: "evening",
            quantity: 0,
            delivered_by_boy: 0,
            stock: 0,
          };

          setMorningData(morning);
          setEveningData(evening);
        }
      } catch (err) {
        setError(err.message);
      } finally {
        setLoading(false);
      }
    };

    fetchData();
  }, [date]);

  const createChartData = (shiftData) => {
    if (!shiftData) {
      return {
        labels: ["Total Quantity", "Delivered by Boy", "Stock"],
        datasets: [
          {
            data: [0, 0, 0],
            backgroundColor: ["#36A2EB", "#FFCE56", "#4BC0C0"],
            hoverBackgroundColor: ["#36A2EB", "#FFCE56", "#4BC0C0"],
          },
        ],
      };
    }

    return {
      labels: ["Total Quantity", "Delivered by Boy", "Stock"],
      datasets: [
        {
          data: [
            shiftData.quantity,
            shiftData.delivered_by_boy,
            shiftData.stock,
          ],
          backgroundColor: ["#36A2EB", "#FFCE56", "#4BC0C0"],
          hoverBackgroundColor: ["#36A2EB", "#FFCE56", "#4BC0C0"],
        },
      ],
    };
  };

  const options = {
    responsive: true,
    maintainAspectRatio: false,
    plugins: {
      legend: {
        position: "bottom",
      },
      tooltip: {
        callbacks: {
          label: function (context) {
            const label = context.label || "";
            const value = context.raw || 0;
            const total = context.dataset.data.reduce((a, b) => a + b, 0);
            const percentage =
              total > 0 ? Math.round((value / total) * 100) : 0;
            return `${label}: ${value} Liters (${percentage}%)`;
          },
        },
      },
    },
  };

  if (loading) return <div className={styles.loading}>Loading data...</div>;
  if (error) return <div className={styles.error}>Error: {error}</div>;

  return (
    <div className={styles.container}>
      <Row className="g-5 d-flex justify-content-around">
        <Col md={6}>
          <Card className={styles.card}>
            <Card.Header className={styles.cardHeader}>
              Morning Shift
            </Card.Header>
            <Card.Body className={styles.cardBody}>
              <div className={styles.chartContainer}>
                <Pie data={createChartData(morningData)} options={options} />
              </div>
              <div className={styles.stats}>
                <p>
                  <strong>Total Quantity:</strong> {morningData?.quantity || 0}{" "}
                  Liters
                </p>
                <p>
                  <strong>Delivered by Boy:</strong>{" "}
                  {morningData?.delivered_by_boy || 0} Liters
                </p>
                <p>
                  <strong>Stock:</strong> {morningData?.stock || 0} Liters
                </p>
              </div>
            </Card.Body>
          </Card>
        </Col>

        <Col md={6}>
          <Card className={styles.card}>
            <Card.Header className={styles.cardHeader}>
              Evening Shift
            </Card.Header>
            <Card.Body className={styles.cardBody}>
              <div className={styles.chartContainer}>
                <Pie data={createChartData(eveningData)} options={options} />
              </div>
              <div className={styles.stats}>
                <p>
                  <strong>Total Quantity:</strong> {eveningData?.quantity || 0}{" "}
                  Liters
                </p>
                <p>
                  <strong>Delivered by Boy:</strong>{" "}
                  {eveningData?.delivered_by_boy || 0} Liters
                </p>
                <p>
                  <strong>Stock:</strong> {eveningData?.stock || 0} Liters
                </p>
              </div>
            </Card.Body>
          </Card>
        </Col>
      </Row>
    </div>
  );
};

export default MilkInventoryChart;
