import React, { useState, useEffect } from "react";
import axios from "axios";
import { Table, Container, Form, Button, Card } from "react-bootstrap";
import { ToastContainer, toast } from "react-toastify";
import "react-toastify/dist/ReactToastify.css";
import styled from "styled-components";

const PriceContainer = styled(Container)`
  margin-top: 2.5rem;
  max-width: 1200px; /* Increased width */
  background: #fff;
  border-radius: 16px;
  box-shadow: 0 4px 24px rgba(0,0,0,0.08);
  padding: 2.5rem 2rem 2rem 2rem;
  @media (max-width: 1400px) {
    max-width: 98vw;
    padding: 2rem 0.5rem;
  }
`;

const Header = styled.h2`
  text-align: center;
  margin-bottom: 2rem;
  font-weight: 700;
  color: #2c3e50;
  letter-spacing: 0.5px;
`;

const StyledTable = styled(Table)`
  margin-top: 1.5rem;
  box-shadow: 0 2px 10px rgba(0, 0, 0, 0.05);
  font-size: 1.08rem;
  border-radius: 10px;
  overflow: hidden;

  thead {
    background-color: #f4f6fb;
    th {
      font-weight: 700;
      border-bottom: 2.5px solid #dee2e6;
      font-size: 1.1rem;
      padding: 1rem 0.75rem;
    }
  }

  tbody tr {
    height: 60px;
    td {
      vertical-align: middle;
      padding: 0.85rem 0.75rem;
    }
  }

  tbody tr:hover {
    background-color: #f0f4fa;
  }

  .milk-row {
    background-color: #f8f9fa;
  }
`;

const StyledInput = styled(Form.Control)`
  border-radius: 6px;
  border: 1.5px solid #ced4da;
  font-size: 1rem;
  padding: 0.5rem 0.75rem;
  transition: border-color 0.15s, box-shadow 0.15s;

  &:focus {
    border-color: #4a6baf;
    box-shadow: 0 0 0 0.18rem rgba(74, 107, 175, 0.18);
  }
`;

const SubmitButton = styled(Button)`
  display: block;
  width: 100%;
  margin-top: 2.5rem;
  background: linear-gradient(90deg, #4a6baf 60%, #6a8fd6 100%);
  color: white;
  border: none;
  padding: 16px;
  border-radius: 8px;
  font-weight: 600;
  font-size: 1.15rem;
  letter-spacing: 0.5px;
  box-shadow: 0 2px 8px rgba(74, 107, 175, 0.08);
  transition: all 0.2s;

  &:hover {
    background: linear-gradient(90deg, #3a5a9f 60%, #4a6baf 100%);
    transform: translateY(-1px) scale(1.01);
    box-shadow: 0 4px 16px rgba(74, 107, 175, 0.13);
  }

  &:active {
    transform: translateY(0) scale(1);
  }
`;

const ProductCard = styled(Card)`
  margin-bottom: 1.5rem;
  border-radius: 14px;
  box-shadow: 0 2px 12px rgba(0, 0, 0, 0.07);
  border: none;
  padding: 1.5rem 1rem 1rem 1rem;
`;

const AddPrice = () => {
  const [prices, setPrices] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const fetchData = async () => {
      try {
        setLoading(true);
        const pricesRes = await axios.get(
          `${import.meta.env.VITE_API_BASE_URL}/api/products/get-all-prices`
        );

        if (pricesRes.data.success) {
          // Remove default 0 values - use empty string for empty fields
          const pricesWithDefaults = pricesRes.data.data.map((item) => ({
            ...item,
            price: item.price !== null ? item.price : "",
            gst_percentage:
              item.gst_percentage !== null ? item.gst_percentage : "",
            sgst_percentage:
              item.sgst_percentage !== null ? item.sgst_percentage : "",
            cgst_percentage:
              item.cgst_percentage !== null ? item.cgst_percentage : "",
          }));
          setPrices(pricesWithDefaults);
        }
      } catch (error) {
        console.error("Error fetching data:", error);
        toast.error("Failed to fetch data", { position: "top-right" });
      } finally {
        setLoading(false);
      }
    };
    fetchData();
  }, []);

  const handlePriceChange = (product_name, newPrice) => {
    setPrices((prev) =>
      prev.map((item) =>
        item.product_name === product_name ? { ...item, price: newPrice } : item
      )
    );
  };

  const handleGSTChange = (product_name, newGst) => {
    setPrices((prev) =>
      prev.map((item) =>
        item.product_name === product_name
          ? {
              ...item,
              gst_percentage: newGst,
              sgst_percentage: newGst !== "" ? newGst / 2 : "",
              cgst_percentage: newGst !== "" ? newGst / 2 : "",
            }
          : item
      )
    );
  };

  const handleSGSTChange = (product_name, newSgst) => {
    setPrices((prev) =>
      prev.map((item) =>
        item.product_name === product_name
          ? {
              ...item,
              sgst_percentage: newSgst,
              gst_percentage:
                newSgst !== "" && item.cgst_percentage !== ""
                  ? parseFloat(newSgst) + parseFloat(item.cgst_percentage)
                  : "",
            }
          : item
      )
    );
  };

  const handleCGSTChange = (product_name, newCgst) => {
    setPrices((prev) =>
      prev.map((item) =>
        item.product_name === product_name
          ? {
              ...item,
              cgst_percentage: newCgst,
              gst_percentage:
                item.sgst_percentage !== "" && newCgst !== ""
                  ? parseFloat(item.sgst_percentage) + parseFloat(newCgst)
                  : "",
            }
          : item
      )
    );
  };

  const handleSubmit = async () => {
    try {
      const payload = prices.reduce((acc, item) => {
        const productKey = item.product_name
          .toLowerCase()
          .replace(/ - /g, "_")
          .replace(/ /g, "_");
        acc[`${productKey}_price`] =
          item.price !== "" ? parseFloat(item.price) : null;
        if (item.product_name === "Milk") {
          acc[`${productKey}_specific_price`] =
            item.specific_milk_price !== "" ? parseFloat(item.specific_milk_price) : null;
        }
        acc[`${productKey}_gst`] =
          item.gst_percentage !== "" ? parseFloat(item.gst_percentage) : null;
        acc[`${productKey}_sgst`] =
          item.sgst_percentage !== "" ? parseFloat(item.sgst_percentage) : null;
        acc[`${productKey}_cgst`] =
          item.cgst_percentage !== "" ? parseFloat(item.cgst_percentage) : null;
        return acc;
      }, {});

      const response = await axios.post(
        `${import.meta.env.VITE_API_BASE_URL}/api/products/update-prices`,
        payload
      );

      if (response.data.success) {
        toast.success("Prices & GST Updated Successfully!", {
          position: "top-right",
        });
      } else {
        toast.error("Failed to update. Try again.", { position: "top-right" });
      }
    } catch (error) {
      console.error("Error updating:", error);
      toast.error(" updating prices...", { position: "top-right" });
    }
  };

  if (loading)
    return (
      <div className="d-flex justify-content-center my-5">
        <div className="spinner-border text-primary" role="status"></div>
      </div>
    );

  return (
    <PriceContainer>
      <Header>Update Product Prices & GST</Header>

      <ProductCard>
        <Card.Body>
          <StyledTable responsive>
            <thead>
              <tr>
                <th>Product</th>
                <th>Unit</th>
                <th>Regular Price (₹)</th>
                <th>Specific Price (₹)</th>
                <th>GST %</th>
                <th>SGST %</th>
                <th>CGST %</th>
              </tr>
            </thead>
            <tbody>
              {prices.map((item) => (
                <tr key={item.product_name} className={item.product_name === "Milk" ? "milk-row" : ""}>
                  <td>{item.product_name}</td>
                  <td>{item.unit}</td>
                  <td>
                    <StyledInput
                      type="number"
                      step="0.01"
                      min="0"
                      value={item.price}
                      placeholder="Enter price"
                      onChange={(e) =>
                        handlePriceChange(item.product_name, e.target.value)
                      }
                    />
                  </td>
                  {item.product_name === "Milk" && (
                    <td>
                      <StyledInput
                        type="number"
                        step="0.01"
                        min="0"
                        value={item.specific_milk_price}
                        placeholder="Enter specific price"
                        onChange={(e) =>
                          setPrices((prev) =>
                            prev.map((p) =>
                              p.product_name === "Milk"
                                ? { ...p, specific_milk_price: e.target.value }
                                : p
                            )
                          )
                        }
                      />
                    </td>
                  )}
                  {item.product_name !== "Milk" && <td></td>}
                  <td>
                    <StyledInput
                      type="number"
                      step="0.01"
                      min="0"
                      max="100"
                      value={item.gst_percentage}
                      placeholder="GST %"
                      onChange={(e) =>
                        handleGSTChange(item.product_name, e.target.value)
                      }
                    />
                  </td>
                  <td>
                    <StyledInput
                      type="number"
                      step="0.01"
                      min="0"
                      max="50"
                      value={item.sgst_percentage}
                      placeholder="SGST %"
                      onChange={(e) =>
                        handleSGSTChange(item.product_name, e.target.value)
                      }
                    />
                  </td>
                  <td>
                    <StyledInput
                      type="number"
                      step="0.01"
                      min="0"
                      max="50"
                      value={item.cgst_percentage}
                      placeholder="CGST %"
                      onChange={(e) =>
                        handleCGSTChange(item.product_name, e.target.value)
                      }
                    />
                  </td>
                </tr>
              ))}
            </tbody>
          </StyledTable>

          <SubmitButton onClick={handleSubmit}>
            Update Prices & GST
          </SubmitButton>
        </Card.Body>
      </ProductCard>

      <ToastContainer autoClose={3000} />
    </PriceContainer>
  );
};

export default AddPrice;
