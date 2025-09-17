import React, { useState, useEffect } from "react";
import styles from "./Productinventory.module.css";
import { Form, Row, Col, Button } from "react-bootstrap";
import axios from "axios";

const Productinventory = () => {
  const [date, setDate] = useState("");
  const [stocks, setStocks] = useState({});
  const [quantities, setQuantities] = useState({});

  const products = [
    { name: "ghee", label: "Ghee", unit: "kg", step: "0.01", precision: 2 },
    {
      name: "buttermilk",
      label: "Buttermilk",
      unit: "liters",
      step: "0.01",
      precision: 2,
    },
    { name: "butter", label: "Butter", unit: "kg", step: "0.01", precision: 2 },
    { name: "cheese", label: "Cheese", unit: "kg", step: "0.01", precision: 2 },
    {
      name: "mattho_rajbhog",
      label: "Mattho - Rajbhog",
      unit: "kg",
      step: "0.01",
      precision: 2,
    },
    {
      name: "mattho_american_nut",
      label: "Mattho - American Nut",
      unit: "kg",
      step: "0.01",
      precision: 2,
    },
    {
      name: "mattho_kesar_elaichi",
      label: "Mattho - Kesar Elaichi",
      unit: "kg",
      step: "0.01",
      precision: 2,
    },
    {
      name: "ice_cream_butter_scotch",
      label: "Ice Cream - Butter Scotch",
      unit: "kg",
      step: "0.01",
      precision: 2,
    },
    {
      name: "ice_cream_american_nut",
      label: "Ice Cream - American Nut",
      unit: "kg",
      step: "0.01",
      precision: 2,
    },
    {
      name: "ice_cream_rajbhog",
      label: "Ice Cream - Rajbhog",
      unit: "kg",
      step: "0.01",
      precision: 2,
    },
    {
      name: "ice_cream_chocolate",
      label: "Ice Cream - Chocolate",
      unit: "kg",
      step: "0.01",
      precision: 2,
    },
    {
      name: "ice_cream_kesar_badam",
      label: "Ice Cream - Kesar Badam",
      unit: "kg",
      step: "0.01",
      precision: 2,
    },
    {
      name: "lassi",
      label: "Lassi",
      unit: "liters",
      step: "0.01",
      precision: 2,
    },
    { name: "paneer", label: "Paneer", unit: "kg", step: "0.01", precision: 2 },
    {
      name: "cow_dung_chhana",
      label: "Cow Dung Chhana",
      unit: "Nos",
      step: "0.01",
      precision: 2,
    },
    {
      name: "gomutra_ark",
      label: "Gomutra Ark",
      unit: "liters",
      step: "0.01",
      precision: 2,
    },
    {
      name: "nasya_ark",
      label: "Nasya Ark",
      unit: "10ml",
      step: "0.001",
      precision: 3,
    },
    { name: "khatar", label: "Khatar", unit: "kg", step: "0.01", precision: 2 },
  ];

  // Initialize quantities and stocks with default values
  useEffect(() => {
    const initialQuantities = {};
    const initialStocks = {};

    products.forEach((product) => {
      initialQuantities[product.name] = "";
      initialStocks[product.name] = 0;
    });

    setQuantities(initialQuantities);
    setStocks(initialStocks);
  }, []);

  // Set today's date on component mount
  useEffect(() => {
    const today = new Date().toISOString().split("T")[0];
    setDate(today);
  }, []);

  // Fetch existing inventory or last stock for the selected date
  useEffect(() => {
    if (!date) return;

    const fetchData = async () => {
      try {
        const response = await axios.get(
          `${import.meta.env.VITE_API_BASE_URL}/api/Productinventory/inventory/${date}`
        );
        
        const newQuantities = {};
        const newStocks = {};

        products.forEach((product) => {
          newQuantities[product.name] = "";
          const stockValue = parseFloat(response.data[`${product.name}_total_stock`]);
          newStocks[product.name] = isNaN(stockValue) ? 0 : stockValue;
        });

        setQuantities(newQuantities);
        setStocks(newStocks);
      } catch (err) {
        if (err.response?.status === 404) {
          try {
            const lastResponse = await axios.get(
              `${import.meta.env.VITE_API_BASE_URL}/api/Productinventory/inventory/last`
            );
            
            const newStocks = {};
            products.forEach((product) => {
              const stockValue = parseFloat(lastResponse.data[`${product.name}_total_stock`]);
              newStocks[product.name] = isNaN(stockValue) ? 0 : stockValue;
            });
            
            setStocks(newStocks);
          } catch (lastErr) {
            console.error("Error fetching last inventory:", lastErr);
            const newStocks = {};
            products.forEach((product) => {
              newStocks[product.name] = 0;
            });
            setStocks(newStocks);
          }
        } else {
          console.error("Error fetching inventory:", err);
        }
      }
    };

    fetchData();
  }, [date]);

  // Handle quantity change with proper decimal validation
  const handleQuantityChange = (productName, value) => {
    const product = products.find((p) => p.name === productName);
    if (!product) return;

    // Allow empty string or valid decimal number with proper precision
    if (
      value === "" ||
      new RegExp(`^\\d*\\.?\\d{0,${product.precision}}$`).test(value)
    ) {
      setQuantities((prev) => ({
        ...prev,
        [productName]: value,
      }));
    }
  };

  // Format value to fixed decimal places on blur
  const handleBlur = (productName) => {
    const product = products.find((p) => p.name === productName);
    if (!product || quantities[productName] === "") return;

    const value = parseFloat(quantities[productName]);
    if (!isNaN(value)) {
      setQuantities((prev) => ({
        ...prev,
        [productName]: value.toFixed(product.precision),
      }));
    } else {
      setQuantities((prev) => ({
        ...prev,
        [productName]: "",
      }));
    }
  };

  // Prevent wheel event on number inputs
  const handleWheel = (e) => {
    e.target.blur();
  };

  // Submit form handler
  const handleSubmit = async (e) => {
    e.preventDefault();
    try {
      const payload = { date };

      products.forEach((product) => {
        const quantity =
          quantities[product.name] === ""
            ? 0
            : parseFloat(quantities[product.name]);
        payload[`${product.name}_quantity`] = isNaN(quantity) ? 0 : quantity;
      });

      const response = await axios.post(
        `${import.meta.env.VITE_API_BASE_URL}/api/Productinventory/add-inventory`,
        payload
      );

      // Update stocks with response data
      const newStocks = {};
      const resetQuantities = {};

      products.forEach((product) => {
        const stockValue = parseFloat(
          response.data[`${product.name}_total_stock`]
        );
        newStocks[product.name] = isNaN(stockValue)
          ? stocks[product.name] || 0
          : stockValue;
        resetQuantities[product.name] = "";
      });

      setStocks(newStocks);
      setQuantities(resetQuantities);

      alert("Inventory updated successfully!");
    } catch (error) {
      console.error(error);
      alert("Something went wrong while submitting inventory.");
    }
  };

  // Helper function to safely format stock values
  const formatStockValue = (productName) => {
    const product = products.find((p) => p.name === productName);
    if (!product) return "0.00";

    const stockValue = stocks[productName];
    if (typeof stockValue !== "number" || isNaN(stockValue)) {
      return "0.00";
    }

    return stockValue.toFixed(product.precision);
  };

  return (
    <div className={`mx-sm-5 mx-0 ${styles.inventoryContainer}`}>
      {/* Header Section with Date Field */}
      <div className={`row py-4 ${styles.header}`}>
        <div className="col-sm-6 col-12">
          <h4 className={styles.title}>Product Inventory Management</h4>
        </div>
        <div className="col-sm-6 col-12 d-flex justify-content-sm-end">
          <input
            type="date"
            className={styles.dateInput}
            value={date}
            onChange={(e) => setDate(e.target.value)}
          />
        </div>
      </div>

      <Form onSubmit={handleSubmit}>
        {products.map((product) => (
          <div key={product.name} className={styles.section}>
            <h4>{product.label}</h4>
            <Row>
              <Col md={6} sm={12}>
                <Form.Group>
                  <Form.Label>Quantity ({product.unit})</Form.Label>
                  <Form.Control
                    className="py-3"
                    type="number"
                    placeholder={`Enter ${product.label} Quantity`}
                    value={quantities[product.name] || ""}
                    onChange={(e) =>
                      handleQuantityChange(product.name, e.target.value)
                    }
                    onBlur={() => handleBlur(product.name)}
                    onWheel={handleWheel}
                    min="0"
                    step={product.step}
                  />
                  {quantities[product.name] && (
                    <Form.Text className="text-muted">
                      Enter up to {product.precision} decimal places
                    </Form.Text>
                  )}
                </Form.Group>
              </Col>
              <Col md={6} sm={12}>
                <Form.Group>
                  <Form.Label>Stock ({product.unit})</Form.Label>
                  <Form.Control
                    className="py-3"
                    type="number"
                    value={formatStockValue(product.name)}
                    readOnly
                    step={product.step}
                  />
                </Form.Group>
              </Col>
            </Row>
          </div>
        ))}

        {/* Submit Button */}
        <Row className="justify-content-center justify-content-lg-end">
          <Col
            md={6}
            className="d-flex justify-content-center justify-content-lg-end"
          >
            <Button
              style={{ backgroundColor: "#d38146" }}
              type="submit"
              className="my-2 p-3 border border-0 fw-bold hovered shadow-lg"
            >
              Add Product Inventory
            </Button>
          </Col>
        </Row>
      </Form>
    </div>
  );
};

export default Productinventory;