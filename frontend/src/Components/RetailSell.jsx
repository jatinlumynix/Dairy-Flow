import { useState, useEffect } from "react";
import axios from "axios";
import { toast } from "react-toastify";
import styles from "./RetailSell.module.css";
import { Form, Button, Table, Row, Col, Spinner } from "react-bootstrap";
import jsPDF from "jspdf";
import autoTable from "jspdf-autotable";
import logog from "../assets/gaukunjlogo.png";

export default function RetailSell() {
  const today = new Date().toISOString().split("T")[0];
  const [date, setDate] = useState(today);
  const [name, setName] = useState("");
  const [selectedProducts, setSelectedProducts] = useState({});
  const [paymentMethod, setPaymentMethod] = useState("Cash");
  const [availableStock, setAvailableStock] = useState({
    Milk: 0,
    Ghee: 0,
    Buttermilk: 0,
    Butter: 0,
    Cheese: 0,
    Lassi: 0,
    Paneer: 0,
    "Cow Dung - Chhana": 0,
    "Gomutra Ark": 0,
    "Nasya Ark": 0,
    Khatar: 0,
    "Mattho - Rajbhog": 0,
    "Mattho - American Nut": 0,
    "Mattho - Kesar Elaichi": 0,
    "Ice Cream - Butter Scotch": 0,
    "Ice Cream - American Nut": 0,
    "Ice Cream - Rajbhog": 0,
    "Ice Cream - Chocolate": 0,
    "Ice Cream - Kesar Badam": 0,
  });
  const [prices, setPrices] = useState({
    Milk: { price: 0, gst: 0, sgst: 0, cgst: 0 },
    Ghee: { price: 0, gst: 0, sgst: 0, cgst: 0 },
    Buttermilk: { price: 0, gst: 0, sgst: 0, cgst: 0 },
    Butter: { price: 0, gst: 0, sgst: 0, cgst: 0 },
    Cheese: { price: 0, gst: 0, sgst: 0, cgst: 0 },
    Lassi: { price: 0, gst: 0, sgst: 0, cgst: 0 },
    Paneer: { price: 0, gst: 0, sgst: 0, cgst: 0 },
    "Cow Dung - Chhana": { price: 0, gst: 0, sgst: 0, cgst: 0 },
    "Gomutra Ark": { price: 0, gst: 0, sgst: 0, cgst: 0 },
    "Nasya Ark": { price: 0, gst: 0, sgst: 0, cgst: 0 },
    Khatar: { price: 0, gst: 0, sgst: 0, cgst: 0 },
    "Mattho - Rajbhog": { price: 0, gst: 0, sgst: 0, cgst: 0 },
    "Mattho - American Nut": { price: 0, gst: 0, sgst: 0, cgst: 0 },
    "Mattho - Kesar Elaichi": { price: 0, gst: 0, sgst: 0, cgst: 0 },
    "Ice Cream - Butter Scotch": { price: 0, gst: 0, sgst: 0, cgst: 0 },
    "Ice Cream - American Nut": { price: 0, gst: 0, sgst: 0, cgst: 0 },
    "Ice Cream - Rajbhog": { price: 0, gst: 0, sgst: 0, cgst: 0 },
    "Ice Cream - Chocolate": { price: 0, gst: 0, sgst: 0, cgst: 0 },
    "Ice Cream - Kesar Badam": { price: 0, gst: 0, sgst: 0, cgst: 0 },
  });
  const [loading, setLoading] = useState(false);
  const [stockLoading, setStockLoading] = useState(false);
  const [discount, setDiscount] = useState(0);

  useEffect(() => {
    const fetchPrices = async () => {
      try {
        const response = await axios.get(
          `${import.meta.env.VITE_API_BASE_URL}/api/products/get-all-prices`
        );
        if (response.data.success) {
          const data = response.data.data;
          setPrices({
            Milk: {
              price: Number(
                data.find((p) => p.product_name === "Milk")?.price || 0
              ),
              gst: Number(
                data.find((p) => p.product_name === "Milk")?.gst_percentage || 0
              ),
              sgst: Number(
                data.find((p) => p.product_name === "Milk")?.sgst_percentage ||
                  0
              ),
              cgst: Number(
                data.find((p) => p.product_name === "Milk")?.cgst_percentage ||
                  0
              ),
            },
            Ghee: {
              price: Number(
                data.find((p) => p.product_name === "Ghee")?.price || 0
              ),
              gst: Number(
                data.find((p) => p.product_name === "Ghee")?.gst_percentage || 0
              ),
              sgst: Number(
                data.find((p) => p.product_name === "Ghee")?.sgst_percentage ||
                  0
              ),
              cgst: Number(
                data.find((p) => p.product_name === "Ghee")?.cgst_percentage ||
                  0
              ),
            },
            Buttermilk: {
              price: Number(
                data.find((p) => p.product_name === "Buttermilk")?.price || 0
              ),
              gst: Number(
                data.find((p) => p.product_name === "Buttermilk")
                  ?.gst_percentage || 0
              ),
              sgst: Number(
                data.find((p) => p.product_name === "Buttermilk")
                  ?.sgst_percentage || 0
              ),
              cgst: Number(
                data.find((p) => p.product_name === "Buttermilk")
                  ?.cgst_percentage || 0
              ),
            },
            Butter: {
              price: Number(
                data.find((p) => p.product_name === "Butter")?.price || 0
              ),
              gst: Number(
                data.find((p) => p.product_name === "Butter")?.gst_percentage ||
                  0
              ),
              sgst: Number(
                data.find((p) => p.product_name === "Butter")
                  ?.sgst_percentage || 0
              ),
              cgst: Number(
                data.find((p) => p.product_name === "Butter")
                  ?.cgst_percentage || 0
              ),
            },
            Cheese: {
              price: Number(
                data.find((p) => p.product_name === "Cheese")?.price || 0
              ),
              gst: Number(
                data.find((p) => p.product_name === "Cheese")?.gst_percentage ||
                  0
              ),
              sgst: Number(
                data.find((p) => p.product_name === "Cheese")
                  ?.sgst_percentage || 0
              ),
              cgst: Number(
                data.find((p) => p.product_name === "Cheese")
                  ?.cgst_percentage || 0
              ),
            },
            Lassi: {
              price: Number(
                data.find((p) => p.product_name === "Lassi")?.price || 0
              ),
              gst: Number(
                data.find((p) => p.product_name === "Lassi")?.gst_percentage ||
                  0
              ),
              sgst: Number(
                data.find((p) => p.product_name === "Lassi")?.sgst_percentage ||
                  0
              ),
              cgst: Number(
                data.find((p) => p.product_name === "Lassi")?.cgst_percentage ||
                  0
              ),
            },
            Paneer: {
              price: Number(
                data.find((p) => p.product_name === "Paneer")?.price || 0
              ),
              gst: Number(
                data.find((p) => p.product_name === "Paneer")?.gst_percentage ||
                  0
              ),
              sgst: Number(
                data.find((p) => p.product_name === "Paneer")
                  ?.sgst_percentage || 0
              ),
              cgst: Number(
                data.find((p) => p.product_name === "Paneer")
                  ?.cgst_percentage || 0
              ),
            },
            "Cow Dung - Chhana": {
              price: Number(
                data.find((p) => p.product_name === "Cow Dung - Chhana")
                  ?.price || 0
              ),
              gst: Number(
                data.find((p) => p.product_name === "Cow Dung - Chhana")
                  ?.gst_percentage || 0
              ),
              sgst: Number(
                data.find((p) => p.product_name === "Cow Dung - Chhana")
                  ?.sgst_percentage || 0
              ),
              cgst: Number(
                data.find((p) => p.product_name === "Cow Dung - Chhana")
                  ?.cgst_percentage || 0
              ),
            },
            "Gomutra Ark": {
              price: Number(
                data.find((p) => p.product_name === "Gomutra Ark")?.price || 0
              ),
              gst: Number(
                data.find((p) => p.product_name === "Gomutra Ark")
                  ?.gst_percentage || 0
              ),
              sgst: Number(
                data.find((p) => p.product_name === "Gomutra Ark")
                  ?.sgst_percentage || 0
              ),
              cgst: Number(
                data.find((p) => p.product_name === "Gomutra Ark")
                  ?.cgst_percentage || 0
              ),
            },
            "Nasya Ark": {
              price: Number(
                data.find((p) => p.product_name === "Nasya Ark")?.price || 0
              ),
              gst: Number(
                data.find((p) => p.product_name === "Nasya Ark")
                  ?.gst_percentage || 0
              ),
              sgst: Number(
                data.find((p) => p.product_name === "Nasya Ark")
                  ?.sgst_percentage || 0
              ),
              cgst: Number(
                data.find((p) => p.product_name === "Nasya Ark")
                  ?.cgst_percentage || 0
              ),
            },
            Khatar: {
              price: Number(
                data.find((p) => p.product_name === "Khatar")?.price || 0
              ),
              gst: Number(
                data.find((p) => p.product_name === "Khatar")?.gst_percentage ||
                  0
              ),
              sgst: Number(
                data.find((p) => p.product_name === "Khatar")
                  ?.sgst_percentage || 0
              ),
              cgst: Number(
                data.find((p) => p.product_name === "Khatar")
                  ?.cgst_percentage || 0
              ),
            },
            "Mattho - Rajbhog": {
              price: Number(
                data.find((p) => p.product_name === "Mattho - Rajbhog")
                  ?.price || 0
              ),
              gst: Number(
                data.find((p) => p.product_name === "Mattho - Rajbhog")
                  ?.gst_percentage || 0
              ),
              sgst: Number(
                data.find((p) => p.product_name === "Mattho - Rajbhog")
                  ?.sgst_percentage || 0
              ),
              cgst: Number(
                data.find((p) => p.product_name === "Mattho - Rajbhog")
                  ?.cgst_percentage || 0
              ),
            },
            "Mattho - American Nut": {
              price: Number(
                data.find((p) => p.product_name === "Mattho - American Nut")
                  ?.price || 0
              ),
              gst: Number(
                data.find((p) => p.product_name === "Mattho - American Nut")
                  ?.gst_percentage || 0
              ),
              sgst: Number(
                data.find((p) => p.product_name === "Mattho - American Nut")
                  ?.sgst_percentage || 0
              ),
              cgst: Number(
                data.find((p) => p.product_name === "Mattho - American Nut")
                  ?.cgst_percentage || 0
              ),
            },
            "Mattho - Kesar Elaichi": {
              price: Number(
                data.find((p) => p.product_name === "Mattho - Kesar Elaichi")
                  ?.price || 0
              ),
              gst: Number(
                data.find((p) => p.product_name === "Mattho - Kesar Elaichi")
                  ?.gst_percentage || 0
              ),
              sgst: Number(
                data.find((p) => p.product_name === "Mattho - Kesar Elaichi")
                  ?.sgst_percentage || 0
              ),
              cgst: Number(
                data.find((p) => p.product_name === "Mattho - Kesar Elaichi")
                  ?.cgst_percentage || 0
              ),
            },
            "Ice Cream - Butter Scotch": {
              price: Number(
                data.find((p) => p.product_name === "Ice Cream - Butter Scotch")
                  ?.price || 0
              ),
              gst: Number(
                data.find((p) => p.product_name === "Ice Cream - Butter Scotch")
                  ?.gst_percentage || 0
              ),
              sgst: Number(
                data.find((p) => p.product_name === "Ice Cream - Butter Scotch")
                  ?.sgst_percentage || 0
              ),
              cgst: Number(
                data.find((p) => p.product_name === "Ice Cream - Butter Scotch")
                  ?.cgst_percentage || 0
              ),
            },
            "Ice Cream - American Nut": {
              price: Number(
                data.find((p) => p.product_name === "Ice Cream - American Nut")
                  ?.price || 0
              ),
              gst: Number(
                data.find((p) => p.product_name === "Ice Cream - American Nut")
                  ?.gst_percentage || 0
              ),
              sgst: Number(
                data.find((p) => p.product_name === "Ice Cream - American Nut")
                  ?.sgst_percentage || 0
              ),
              cgst: Number(
                data.find((p) => p.product_name === "Ice Cream - American Nut")
                  ?.cgst_percentage || 0
              ),
            },
            "Ice Cream - Rajbhog": {
              price: Number(
                data.find((p) => p.product_name === "Ice Cream - Rajbhog")
                  ?.price || 0
              ),
              gst: Number(
                data.find((p) => p.product_name === "Ice Cream - Rajbhog")
                  ?.gst_percentage || 0
              ),
              sgst: Number(
                data.find((p) => p.product_name === "Ice Cream - Rajbhog")
                  ?.sgst_percentage || 0
              ),
              cgst: Number(
                data.find((p) => p.product_name === "Ice Cream - Rajbhog")
                  ?.cgst_percentage || 0
              ),
            },
            "Ice Cream - Chocolate": {
              price: Number(
                data.find((p) => p.product_name === "Ice Cream - Chocolate")
                  ?.price || 0
              ),
              gst: Number(
                data.find((p) => p.product_name === "Ice Cream - Chocolate")
                  ?.gst_percentage || 0
              ),
              sgst: Number(
                data.find((p) => p.product_name === "Ice Cream - Chocolate")
                  ?.sgst_percentage || 0
              ),
              cgst: Number(
                data.find((p) => p.product_name === "Ice Cream - Chocolate")
                  ?.cgst_percentage || 0
              ),
            },
            "Ice Cream - Kesar Badam": {
              price: Number(
                data.find((p) => p.product_name === "Ice Cream - Kesar Badam")
                  ?.price || 0
              ),
              gst: Number(
                data.find((p) => p.product_name === "Ice Cream - Kesar Badam")
                  ?.gst_percentage || 0
              ),
              sgst: Number(
                data.find((p) => p.product_name === "Ice Cream - Kesar Badam")
                  ?.sgst_percentage || 0
              ),
              cgst: Number(
                data.find((p) => p.product_name === "Ice Cream - Kesar Badam")
                  ?.cgst_percentage || 0
              ),
            },
          });
        }
      } catch (error) {
        toast.error("Failed to fetch prices", { position: "top-right" });
      }
    };
    fetchPrices();
  }, []);

  useEffect(() => {
    if (!date) return;

    const fetchStock = async () => {
      setStockLoading(true);
      try {
        const response = await axios.get(
          `${import.meta.env.VITE_API_BASE_URL}/api/milkinventory/total/${date}`
        );
        if (response.data.success) {
          setAvailableStock({
            Milk: response.data.stock.total_milk || 0,
            Ghee: response.data.stock.ghee || 0,
            Buttermilk: response.data.stock.buttermilk || 0,
            Butter: response.data.stock.butter || 0,
            Cheese: response.data.stock.cheese || 0,
            Lassi: response.data.stock.lassi || 0,
            Paneer: response.data.stock.paneer || 0,
            "Cow Dung - Chhana": response.data.stock.cow_dung_chhana || 0,
            "Gomutra Ark": response.data.stock.gomutra_ark || 0,
            "Nasya Ark": response.data.stock.nasya_ark || 0,
            Khatar: response.data.stock.khatar || 0,
            "Mattho - Rajbhog": response.data.stock.mattho_rajbhog || 0,
            "Mattho - American Nut":
              response.data.stock.mattho_american_nut || 0,
            "Mattho - Kesar Elaichi":
              response.data.stock.mattho_kesar_elaichi || 0,
            "Ice Cream - Butter Scotch":
              response.data.stock.ice_cream_butter_scotch || 0,
            "Ice Cream - American Nut":
              response.data.stock.ice_cream_american_nut || 0,
            "Ice Cream - Rajbhog": response.data.stock.ice_cream_rajbhog || 0,
            "Ice Cream - Chocolate":
              response.data.stock.ice_cream_chocolate || 0,
            "Ice Cream - Kesar Badam":
              response.data.stock.ice_cream_kesar_badam || 0,
          });
        } else {
          setAvailableStock({
            Milk: 0,
            Ghee: 0,
            Buttermilk: 0,
            Butter: 0,
            Cheese: 0,
            Lassi: 0,
            Paneer: 0,
            "Cow Dung - Chhana": 0,
            "Gomutra Ark": 0,
            "Nasya Ark": 0,
            Khatar: 0,
            "Mattho - Rajbhog": 0,
            "Mattho - American Nut": 0,
            "Mattho - Kesar Elaichi": 0,
            "Ice Cream - Butter Scotch": 0,
            "Ice Cream - American Nut": 0,
            "Ice Cream - Rajbhog": 0,
            "Ice Cream - Chocolate": 0,
            "Ice Cream - Kesar Badam": 0,
          });
        }
      } catch (error) {
        toast.error("Failed to fetch stock data");
        setAvailableStock({
          Milk: 0,
          Ghee: 0,
          Buttermilk: 0,
          Butter: 0,
          Cheese: 0,
          Lassi: 0,
          Paneer: 0,
          "Cow Dung - Chhana": 0,
          "Gomutra Ark": 0,
          "Nasya Ark": 0,
          Khatar: 0,
          "Mattho - Rajbhog": 0,
          "Mattho - American Nut": 0,
          "Mattho - Kesar Elaichi": 0,
          "Ice Cream - Butter Scotch": 0,
          "Ice Cream - American Nut": 0,
          "Ice Cream - Rajbhog": 0,
          "Ice Cream - Chocolate": 0,
          "Ice Cream - Kesar Badam": 0,
        });
      } finally {
        setStockLoading(false);
      }
    };

    fetchStock();
  }, [date]);

  const formatStockValue = (value) => {
  const rounded = Math.round(value * 1000000) / 1000000; // Round to 6 decimal places
  return rounded <= 0 ? 0 : rounded;
};
  const products = [
    {
      id: 1,
      name: "Milk",
      unit: "liter",
      basePrice: prices.Milk.price,
      gst: prices.Milk.gst,
      sgst: prices.Milk.sgst,
      cgst: prices.Milk.cgst,
      disabled: availableStock.Milk <= 0,
    },
    {
      id: 2,
      name: "Ghee",
      unit: "kg",
      basePrice: prices.Ghee.price,
      gst: prices.Ghee.gst,
      sgst: prices.Ghee.sgst,
      cgst: prices.Ghee.cgst,
      disabled: availableStock.Ghee <= 0,
    },
    {
      id: 3,
      name: "Buttermilk",
      unit: "liter",
      basePrice: prices.Buttermilk.price,
      gst: prices.Buttermilk.gst,
      sgst: prices.Buttermilk.sgst,
      cgst: prices.Buttermilk.cgst,
      disabled: availableStock.Buttermilk <= 0,
    },
    {
      id: 4,
      name: "Butter",
      unit: "kg",
      basePrice: prices.Butter.price,
      gst: prices.Butter.gst,
      sgst: prices.Butter.sgst,
      cgst: prices.Butter.cgst,
      disabled: availableStock.Butter <= 0,
    },
    {
      id: 5,
      name: "Cheese",
      unit: "kg",
      basePrice: prices.Cheese.price,
      gst: prices.Cheese.gst,
      sgst: prices.Cheese.sgst,
      cgst: prices.Cheese.cgst,
      disabled: availableStock.Cheese <= 0,
    },
    {
      id: 6,
      name: "Lassi",
      unit: "liter",
      basePrice: prices.Lassi.price,
      gst: prices.Lassi.gst,
      sgst: prices.Lassi.sgst,
      cgst: prices.Lassi.cgst,
      disabled: availableStock.Lassi <= 0,
    },
    {
      id: 7,
      name: "Paneer",
      unit: "kg",
      basePrice: prices.Paneer.price,
      gst: prices.Paneer.gst,
      sgst: prices.Paneer.sgst,
      cgst: prices.Paneer.cgst,
      disabled: availableStock.Paneer <= 0,
    },
    {
      id: 8,
      name: "Cow Dung - Chhana",
      unit: "Nos",
      basePrice: prices["Cow Dung - Chhana"].price,
      gst: prices["Cow Dung - Chhana"].gst,
      sgst: prices["Cow Dung - Chhana"].sgst,
      cgst: prices["Cow Dung - Chhana"].cgst,
      disabled: availableStock["Cow Dung - Chhana"] <= 0,
    },
    {
      id: 9,
      name: "Gomutra Ark",
      unit: "liter",
      basePrice: prices["Gomutra Ark"].price,
      gst: prices["Gomutra Ark"].gst,
      sgst: prices["Gomutra Ark"].sgst,
      cgst: prices["Gomutra Ark"].cgst,
      disabled: availableStock["Gomutra Ark"] <= 0,
    },
    {
      id: 10,
      name: "Nasya Ark",
      unit: "10Ml",
      basePrice: prices["Nasya Ark"].price,
      gst: prices["Nasya Ark"].gst,
      sgst: prices["Nasya Ark"].sgst,
      cgst: prices["Nasya Ark"].cgst,
      disabled: availableStock["Nasya Ark"] <= 0,
    },
    {
      id: 11,
      name: "Khatar",
      unit: "kg",
      basePrice: prices.Khatar.price,
      gst: prices.Khatar.gst,
      sgst: prices.Khatar.sgst,
      cgst: prices.Khatar.cgst,
      disabled: availableStock.Khatar <= 0,
    },
    {
      id: 12,
      name: "Mattho - Rajbhog",
      unit: "liter",
      basePrice: prices["Mattho - Rajbhog"].price,
      gst: prices["Mattho - Rajbhog"].gst,
      sgst: prices["Mattho - Rajbhog"].sgst,
      cgst: prices["Mattho - Rajbhog"].cgst,
      disabled: availableStock["Mattho - Rajbhog"] <= 0,
    },
    {
      id: 13,
      name: "Mattho - American Nut",
      unit: "liter",
      basePrice: prices["Mattho - American Nut"].price,
      gst: prices["Mattho - American Nut"].gst,
      sgst: prices["Mattho - American Nut"].sgst,
      cgst: prices["Mattho - American Nut"].cgst,
      disabled: availableStock["Mattho - American Nut"] <= 0,
    },
    {
      id: 14,
      name: "Mattho - Kesar Elaichi",
      unit: "liter",
      basePrice: prices["Mattho - Kesar Elaichi"].price,
      gst: prices["Mattho - Kesar Elaichi"].gst,
      sgst: prices["Mattho - Kesar Elaichi"].sgst,
      cgst: prices["Mattho - Kesar Elaichi"].cgst,
      disabled: availableStock["Mattho - Kesar Elaichi"] <= 0,
    },
    {
      id: 15,
      name: "Ice Cream - Butter Scotch",
      unit: "kg",
      basePrice: prices["Ice Cream - Butter Scotch"].price,
      gst: prices["Ice Cream - Butter Scotch"].gst,
      sgst: prices["Ice Cream - Butter Scotch"].sgst,
      cgst: prices["Ice Cream - Butter Scotch"].cgst,
      disabled: availableStock["Ice Cream - Butter Scotch"] <= 0,
    },
    {
      id: 16,
      name: "Ice Cream - American Nut",
      unit: "kg",
      basePrice: prices["Ice Cream - American Nut"].price,
      gst: prices["Ice Cream - American Nut"].gst,
      sgst: prices["Ice Cream - American Nut"].sgst,
      cgst: prices["Ice Cream - American Nut"].cgst,
      disabled: availableStock["Ice Cream - American Nut"] <= 0,
    },
    {
      id: 17,
      name: "Ice Cream - Rajbhog",
      unit: "kg",
      basePrice: prices["Ice Cream - Rajbhog"].price,
      gst: prices["Ice Cream - Rajbhog"].gst,
      sgst: prices["Ice Cream - Rajbhog"].sgst,
      cgst: prices["Ice Cream - Rajbhog"].cgst,
      disabled: availableStock["Ice Cream - Rajbhog"] <= 0,
    },
    {
      id: 18,
      name: "Ice Cream - Chocolate",
      unit: "kg",
      basePrice: prices["Ice Cream - Chocolate"].price,
      gst: prices["Ice Cream - Chocolate"].gst,
      sgst: prices["Ice Cream - Chocolate"].sgst,
      cgst: prices["Ice Cream - Chocolate"].cgst,
      disabled: availableStock["Ice Cream - Chocolate"] <= 0,
    },
    {
      id: 19,
      name: "Ice Cream - Kesar Badam",
      unit: "kg",
      basePrice: prices["Ice Cream - Kesar Badam"].price,
      gst: prices["Ice Cream - Kesar Badam"].gst,
      sgst: prices["Ice Cream - Kesar Badam"].sgst,
      cgst: prices["Ice Cream - Kesar Badam"].cgst,
      disabled: availableStock["Ice Cream - Kesar Badam"] <= 0,
    },
  ];

  const handleProductChange = (id) => {
    setSelectedProducts((prev) => {
      if (prev[id]) {
        const updated = { ...prev };
        delete updated[id];
        return updated;
      } else {
        const product = products.find((p) => p.id === id);
        return {
          ...prev,
          [id]: {
            quantity: "",
            basePrice: product.basePrice,
            gst: product.gst,
            sgst: product.sgst,
            cgst: product.cgst,
            gstAmount: 0,
            sgstAmount: 0,
            cgstAmount: 0,
            total: 0,
            maxQuantity: availableStock[product.name],
          },
        };
      }
    });
  };
  const handleQuantityChange = (id, value) => {
    if (value === "") {
      setSelectedProducts((prev) => ({
        ...prev,
        [id]: {
          ...prev[id],
          quantity: "",
          gstAmount: 0,
          sgstAmount: 0,
          cgstAmount: 0,
          total: 0,
        },
      }));
      return;
    }

    const decimalRegex = /^\d*\.?\d{0,3}$/;
    if (!decimalRegex.test(value)) {
      return;
    }

    const quantity = parseFloat(value);
    if (isNaN(quantity) || quantity < 0) {
      return;
    }

    const product = products.find((p) => p.id === Number(id));
    const discountedPricePerUnit = product.basePrice * (1 - discount / 100);

    const gstAmount = ((discountedPricePerUnit * product.gst) / 100) * quantity;
    const sgstAmount =
      ((discountedPricePerUnit * product.sgst) / 100) * quantity;
    const cgstAmount =
      ((discountedPricePerUnit * product.cgst) / 100) * quantity;
    const total = discountedPricePerUnit * quantity + gstAmount;

    setSelectedProducts((prev) => ({
      ...prev,
      [id]: {
        ...prev[id],
        quantity: value,
        gstAmount,
        sgstAmount,
        cgstAmount,
        total,
      },
    }));
  };
  const handleWheel = (e) => {
    e.target.blur();
  };

  const calculateTotals = () => {
    let subtotal = 0;

    // Calculate raw subtotal first
    Object.values(selectedProducts).forEach((item) => {
      if (item.quantity !== "" && !isNaN(parseFloat(item.quantity))) {
        const quantity = parseFloat(item.quantity);
        subtotal += item.basePrice * quantity;
      }
    });

    // Apply discount to get discounted subtotal
    const discountAmount = subtotal * (discount / 100);
    const discountedSubtotal = subtotal - discountAmount;

    // Now calculate GST on the discounted amount
    let totalGst = 0;
    let totalSgst = 0;
    let totalCgst = 0;

    Object.entries(selectedProducts).forEach(([id, item]) => {
      if (item.quantity !== "" && !isNaN(parseFloat(item.quantity))) {
        const product = products.find((p) => p.id === Number(id));
        const quantity = parseFloat(item.quantity);
        const discountedPricePerUnit = product.basePrice * (1 - discount / 100);

        totalGst += ((discountedPricePerUnit * product.gst) / 100) * quantity;
        totalSgst += ((discountedPricePerUnit * product.sgst) / 100) * quantity;
        totalCgst += ((discountedPricePerUnit * product.cgst) / 100) * quantity;
      }
    });

    const grandTotal = discountedSubtotal + totalGst;

    const roundedGrandTotal = Math.round(grandTotal);
    const roundOffAmount = Number((roundedGrandTotal - grandTotal).toFixed(2));

    return {
      subtotal: Number(subtotal.toFixed(2)) || 0,
      discountedSubtotal: Number(discountedSubtotal.toFixed(2)) || 0,
      discountAmount: Number(discountAmount.toFixed(2)) || 0,
      totalGst: Number(totalGst.toFixed(2)) || 0,
      totalSgst: Number(totalSgst.toFixed(2)) || 0,
      totalCgst: Number(totalCgst.toFixed(2)) || 0,
      grandTotal: Number(grandTotal.toFixed(2)) || 0,
      roundedGrandTotal: roundedGrandTotal || 0,
      roundOffAmount: roundOffAmount || 0,
    };
  };
  const {
    subtotal,
    discountedSubtotal,
    discountAmount,
    totalGst,
    totalSgst,
    totalCgst,
    grandTotal,
    roundedGrandTotal,
    roundOffAmount,
  } = calculateTotals();

  const handleSubmit = async (e) => {
    e.preventDefault();
    setLoading(true);

    if (!name.trim()) {
      toast.warning("Please enter a customer name");
      setLoading(false);
      return;
    }

    const validProducts = Object.entries(selectedProducts).filter(
      ([id, item]) => item.quantity !== "" && parseFloat(item.quantity) > 0
    );

    if (validProducts.length === 0) {
      toast.warning("Please enter quantity for at least one product");
      setLoading(false);
      return;
    }

    for (const [id, item] of validProducts) {
      const product = products.find((p) => p.id === Number(id));
      if (parseFloat(item.quantity) > availableStock[product.name]) {
        toast.error(
          `Not enough stock for ${product.name}. Available: ${
            availableStock[product.name]
          }`
        );
        setLoading(false);
        return;
      }
    }

    const orderData = {
      date,
      name,
      products: validProducts.map(([id, item]) => {
        const product = products.find((p) => p.id === Number(id));
        const discountedPricePerUnit = product.basePrice * (1 - discount / 100);
        const quantity = parseFloat(item.quantity);

        return {
          name: product.name,
          quantity: quantity,
          unit_price: product.basePrice,
          gst_percentage: product.gst,
          sgst_percentage: product.sgst,
          cgst_percentage: product.cgst,
          gst_amount: ((discountedPricePerUnit * product.gst) / 100) * quantity,
          total: discountedPricePerUnit * quantity * (1 + product.gst / 100),
        };
      }),
      paymentMethod,
      subtotal,
      discounted_subtotal: discountedSubtotal,
      total_gst: totalGst,
      sgst: totalSgst,
      cgst: totalCgst,
      discount,
      grand_total: roundedGrandTotal,
      round_off: roundOffAmount,
      payment_status: paymentMethod === "Pending" ? "pending" : "paid",
    };

    try {
      const res = await axios.post(
        `${import.meta.env.VITE_API_BASE_URL}/api/sales/add`,
        orderData
      );
      if (res.data.success) {
        toast.success("Sale recorded successfully");
        const updatedStock = { ...availableStock };
        orderData.products.forEach((product) => {
          updatedStock[product.name] -= product.quantity;
        });
        setAvailableStock(updatedStock);
        setName("");
        setSelectedProducts({});
        setPaymentMethod("Cash");
        setDiscount(0);

        printInvoice(res.data.invoice_number);
      } else {
        toast.error(res.data.message || "Failed to record sale");
      }
    } catch (error) {
      toast.error(error.response?.data?.error || "Error while submitting sale");
    } finally {
      setLoading(false);
    }
  };

  const printInvoice = async (invoiceNumber = null) => {
    const invoiceElement = document.createElement("div");
    invoiceElement.style.fontFamily = "Arial, sans-serif";
    invoiceElement.style.maxWidth = "700px";
    invoiceElement.style.margin = "0 auto";
    invoiceElement.style.padding = "10px";
    invoiceElement.style.border = "1px solid #000";

    const header = document.createElement("div");
    header.style.textAlign = "center";
    header.style.marginBottom = "10px";

    const logoTitleContainer = document.createElement("div");
    logoTitleContainer.style.display = "flex";
    logoTitleContainer.style.justifyContent = "space-between";
    logoTitleContainer.style.alignItems = "center";
    logoTitleContainer.style.marginBottom = "10px";

    const logoContainer = document.createElement("div");
    logoContainer.style.textAlign = "left";

    const logo = document.createElement("img");
    logo.src = logog;
    logo.alt = "Dairy Flow Logo";
    logo.style.height = "10vh";
    logo.style.width = "auto";

    logoContainer.appendChild(logo);

    const titleContainer = document.createElement("div");
    titleContainer.style.textAlign = "right";

    const title = document.createElement("h1");
    title.textContent = "Dairy Flow Dairy Farm";
    title.style.margin = "0";
    title.style.fontSize = "24px";
    title.style.fontWeight = "bold";
    title.style.color = "#8B4513";

    const subtitle = document.createElement("p");
    subtitle.textContent = "(Motera)";
    subtitle.style.margin = "0";
    subtitle.style.fontSize = "16px";

    titleContainer.appendChild(title);
    titleContainer.appendChild(subtitle);

    logoTitleContainer.appendChild(logoContainer);
    logoTitleContainer.appendChild(titleContainer);

    const gst = document.createElement("p");
    gst.textContent = "GST.No:24AAWF62819B1ZH";
    gst.style.margin = "5px 0";
    gst.style.fontSize = "14px";
    gst.style.textAlign = "right";

    const invoiceTitle = document.createElement("h2");
    invoiceTitle.textContent = "TAX INVOICE";
    invoiceTitle.style.margin = "10px 0";
    invoiceTitle.style.fontSize = "20px";
    invoiceTitle.style.textAlign = "center";

    header.appendChild(logoTitleContainer);
    header.appendChild(gst);
    header.appendChild(invoiceTitle);

    const invoiceTo = document.createElement("div");
    invoiceTo.style.marginBottom = "10px";

    const partyName = document.createElement("h4");
    partyName.textContent = `Customer Name : ${name || ""}`;
    partyName.style.margin = "5px 0";
    partyName.style.fontSize = "14px";
    partyName.style.fontWeight = "bold";

    const address = document.createElement("p");
    address.textContent = "Address: ";
    address.style.margin = "2px 0";
    address.style.fontSize = "12px";

    invoiceTo.appendChild(partyName);
    invoiceTo.appendChild(address);

    const detailsRow = document.createElement("div");
    detailsRow.style.display = "flex";
    detailsRow.style.justifyContent = "space-between";
    detailsRow.style.marginBottom = "10px";

    const leftDetails = document.createElement("div");

    const invoiceNo = document.createElement("p");
    invoiceNo.textContent = invoiceNumber
      ? `Bill No: ${invoiceNumber}`
      : "Bill No: -";
    invoiceNo.style.margin = "2px 0";
    invoiceNo.style.fontSize = "12px";

    const invoiceDate = document.createElement("p");
    invoiceDate.textContent = `Date: ${date || ""}`;
    invoiceDate.style.margin = "2px 0";
    invoiceDate.style.fontSize = "12px";

    leftDetails.appendChild(invoiceNo);
    leftDetails.appendChild(invoiceDate);

    const rightDetails = document.createElement("div");
    rightDetails.style.textAlign = "right";

    const gstNo = document.createElement("p");
    gstNo.textContent = "GSTNo: ";
    gstNo.style.marginRight = "10vh";
    gstNo.style.fontSize = "12px";

    const state = document.createElement("p");
    state.textContent = "State: ";
    state.style.marginRight = "10vh";
    state.style.fontSize = "12px";

    const mobile = document.createElement("p");
    mobile.textContent = "M.No.";
    mobile.style.marginRight = "10vh";
    mobile.style.fontSize = "12px";

    rightDetails.appendChild(gstNo);
    rightDetails.appendChild(state);
    rightDetails.appendChild(mobile);

    detailsRow.appendChild(leftDetails);
    detailsRow.appendChild(rightDetails);

    const table = document.createElement("table");
    table.style.width = "100%";
    table.style.borderCollapse = "collapse";
    table.style.marginBottom = "10px";

    const thead = document.createElement("thead");

    const headerRow = document.createElement("tr");
    headerRow.style.borderBottom = "1px solid #000";

    const headers = ["St.No.", "Item Description", "Qty.", "Price", "Total"];
    headers.forEach((headerText) => {
      const th = document.createElement("th");
      th.textContent = headerText;
      th.style.padding = "8px";
      th.style.textAlign = "left";
      th.style.fontWeight = "bold";
      headerRow.appendChild(th);
    });

    thead.appendChild(headerRow);
    table.appendChild(thead);

    const tbody = document.createElement("tbody");

    const productsToShow = Object.entries(selectedProducts).filter(
      ([id, item]) => item.quantity !== "" && item.quantity > 0
    );

    productsToShow.forEach(([id, item], index) => {
      const product = products.find((p) => p.id === Number(id));
      const row = document.createElement("tr");
      row.style.borderBottom = "1px solid #ddd";

      const cells = [
        (index + 1).toString(),
        `${product.name.toUpperCase()}`,
        item.quantity,
        `${item.basePrice.toFixed(2)}`,
        `${(item.basePrice * item.quantity).toFixed(2)}`,
      ];

      cells.forEach((cellText) => {
        const td = document.createElement("td");
        td.textContent = cellText;
        td.style.padding = "8px";
        row.appendChild(td);
      });

      tbody.appendChild(row);
    });

    for (let i = productsToShow.length; i < 3; i++) {
      const emptyRow = document.createElement("tr");
      emptyRow.style.borderBottom = "1px solid #ddd";

      for (let j = 0; j < headers.length; j++) {
        const td = document.createElement("td");
        td.style.padding = "8px";
        td.style.height = "25px";
        emptyRow.appendChild(td);
      }

      tbody.appendChild(emptyRow);
    }

    table.appendChild(tbody);

    const totalsTable = document.createElement("table");
    totalsTable.style.width = "100%";
    totalsTable.style.marginBottom = "20px";

    const subtotalRow = document.createElement("tr");

    const subtotalLabel = document.createElement("td");
    subtotalLabel.textContent = "Sub Total";
    subtotalLabel.style.padding = "5px";
    subtotalLabel.style.textAlign = "right";

    const subtotalValue = document.createElement("td");
    subtotalValue.textContent = `${subtotal.toFixed(2)}`;
    subtotalValue.style.padding = "5px";
    subtotalValue.style.textAlign = "right";

    subtotalRow.appendChild(subtotalLabel);
    subtotalRow.appendChild(subtotalValue);
    totalsTable.appendChild(subtotalRow);

    const discountRow = document.createElement("tr");

    const discountLabel = document.createElement("td");
    discountLabel.textContent = "Discount";
    discountLabel.style.padding = "5px";
    discountLabel.style.textAlign = "right";

    const discountValue = document.createElement("td");
    discountValue.textContent = `${discountAmount.toFixed(2)}`;
    discountValue.style.padding = "5px";
    discountValue.style.textAlign = "right";

    discountRow.appendChild(discountLabel);
    discountRow.appendChild(discountValue);
    totalsTable.appendChild(discountRow);

    const netTotalRow = document.createElement("tr");

    const netTotalLabel = document.createElement("td");
    netTotalLabel.textContent = "Net Total";
    netTotalLabel.style.padding = "5px";
    netTotalLabel.style.textAlign = "right";
    netTotalLabel.style.fontWeight = "bold";

    const netTotalValue = document.createElement("td");
    netTotalValue.textContent = `${(subtotal - discountAmount).toFixed(2)}`;
    netTotalValue.style.padding = "5px";
    netTotalValue.style.textAlign = "right";
    netTotalValue.style.fontWeight = "bold";

    netTotalRow.appendChild(netTotalLabel);
    netTotalRow.appendChild(netTotalValue);
    totalsTable.appendChild(netTotalRow);

    const gstRow = document.createElement("tr");

    const gstLabel = document.createElement("td");
    gstLabel.textContent = "SGST";
    gstLabel.style.padding = "5px";
    gstLabel.style.textAlign = "right";

    const gstValue = document.createElement("td");
    gstValue.textContent = `${totalSgst.toFixed(2)}`;
    gstValue.style.padding = "5px";
    gstValue.style.textAlign = "right";

    gstRow.appendChild(gstLabel);
    gstRow.appendChild(gstValue);
    totalsTable.appendChild(gstRow);

    const cgstRow = document.createElement("tr");

    const cgstLabel = document.createElement("td");
    cgstLabel.textContent = "CGST";
    cgstLabel.style.padding = "5px";
    cgstLabel.style.textAlign = "right";

    const cgstValue = document.createElement("td");
    cgstValue.textContent = `${totalCgst.toFixed(2)}`;
    cgstValue.style.padding = "5px";
    cgstValue.style.textAlign = "right";

    cgstRow.appendChild(cgstLabel);
    cgstRow.appendChild(cgstValue);
    totalsTable.appendChild(cgstRow);

    const roundOffRow = document.createElement("tr");

    const roundOffLabel = document.createElement("td");
    roundOffLabel.textContent = "Round Off";
    roundOffLabel.style.padding = "5px";
    roundOffLabel.style.textAlign = "right";

    const roundOffValue = document.createElement("td");
    roundOffValue.textContent = `${roundOffAmount.toFixed(2)}`;
    roundOffValue.style.padding = "5px";
    roundOffValue.style.textAlign = "right";

    roundOffRow.appendChild(roundOffLabel);
    roundOffRow.appendChild(roundOffValue);
    totalsTable.appendChild(roundOffRow);

    const totalRow = document.createElement("tr");

    const totalLabel = document.createElement("td");
    totalLabel.textContent = "TOTAL";
    totalLabel.style.padding = "5px";
    totalLabel.style.textAlign = "right";
    totalLabel.style.fontWeight = "bold";

    const totalValue = document.createElement("td");
    totalValue.textContent = `${roundedGrandTotal.toFixed(2)}`;
    totalValue.style.padding = "5px";
    totalValue.style.textAlign = "right";
    totalValue.style.fontWeight = "bold";

    totalRow.appendChild(totalLabel);
    totalRow.appendChild(totalValue);
    totalsTable.appendChild(totalRow);

    const bankDetails = document.createElement("div");
    bankDetails.style.marginTop = "20px";

    const bankTitle = document.createElement("h4");
    bankTitle.textContent = "PAYMENT METHOD";
    bankTitle.style.margin = "0 0 10px 0";
    bankTitle.style.fontSize = "14px";

    const bankName = document.createElement("p");
    bankName.textContent = "Bank Name: Baroda Gujarat Gramin Bank ";
    bankName.style.margin = "2px 0 5px 0";
    bankName.style.fontSize = "12px";

    const acNo = document.createElement("p");
    acNo.textContent = "A/C No: 747811050133";
    acNo.style.margin = "2px 0 5px 0";
    acNo.style.fontSize = "12px";

    const branch = document.createElement("p");
    branch.textContent = "Branch: Chandkeda";
    branch.style.margin = "2px 0 5px 0";
    branch.style.fontSize = "12px";

    const ifsc = document.createElement("p");
    ifsc.textContent = "IFS CODE: BARBOBGGBXX";
    ifsc.style.margin = "2px 0 5px 0";
    ifsc.style.fontSize = "12px";
    ifsc.style.fontWeight = "bold";

    bankDetails.appendChild(bankTitle);
    bankDetails.appendChild(bankName);
    bankDetails.appendChild(acNo);
    bankDetails.appendChild(branch);
    bankDetails.appendChild(ifsc);

    const footer = document.createElement("div");
    footer.style.marginTop = "20px";
    footer.style.padding = "10px";
    footer.style.backgroundColor = "#f5f5f5";
    footer.style.borderRadius = "5px";

    const addressFooter = document.createElement("p");
    addressFooter.textContent =
      "Dairy Flow Dairy Farm, B/h Motera gam, Motera, Sabarmati, Ahmedabad, 380005 Gujarat.";
    addressFooter.style.margin = "2px 0";
    addressFooter.style.fontSize = "12px";

    const contact = document.createElement("p");
    contact.textContent = "+919081411182 | dairyflow@gmail.com | www.dairyflow.in";
    contact.style.margin = "2px 0";
    contact.style.fontSize = "12px";

    footer.appendChild(addressFooter);
    footer.appendChild(contact);

    const signature = document.createElement("div");
    signature.style.textAlign = "right";
    signature.style.marginTop = "30px";

    const signText = document.createElement("p");
    signText.textContent = "For, Dairy Flow Dairy Farm";
    signText.style.margin = "0";
    signText.style.fontWeight = "bold";

    const signLine = document.createElement("div");
    signLine.style.borderTop = "1px solid #000";
    signLine.style.width = "200px";
    signLine.style.marginLeft = "auto";
    signLine.style.marginTop = "20px";

    const signLabel = document.createElement("p");
    signLabel.textContent = "Authorised Signatory";
    signLabel.style.margin = "5px 0 0 0";

    signature.appendChild(signText);
    signature.appendChild(signLine);
    signature.appendChild(signLabel);

    invoiceElement.appendChild(header);
    invoiceElement.appendChild(invoiceTo);
    invoiceElement.appendChild(detailsRow);
    invoiceElement.appendChild(table);
    invoiceElement.appendChild(totalsTable);
    invoiceElement.appendChild(bankDetails);
    invoiceElement.appendChild(footer);
    invoiceElement.appendChild(signature);

    const printWindow = window.open("", "_blank");
    printWindow.document.write(`
      <html>
        <head>
          <title>Invoice ${invoiceNumber || ""}</title>
          <style>
            @media print {
              body { 
                margin: 0; 
                padding: 0; 
                font-family: Arial, sans-serif;
              }
              @page {                 
                size: auto;
                margin: 5mm;
              }
            }
            body {          
              color: #000;
            }
          </style>
        </head>
        <body>
          ${invoiceElement.outerHTML}
          <script>
            window.onload = function() {
              setTimeout(function() {
                window.print();
                window.close();
              }, 200);
            };
          </script>
        </body>
      </html>
    `);
    printWindow.document.close();
  };

  return (
    <div className={styles.container}>
      <h3 className={styles.title}>RETAIL SELL</h3>

      {/* Stock Display */}
      <div className="mb-3 p-3 bg-light rounded shadow-sm">
        <h6 className="text-center fw-bold text-black mb-3">Available Stock</h6>
        {stockLoading ? (
          <div className="text-center">
            <Spinner animation="border" size="sm" />
          </div>
        ) : (
      <Table striped bordered hover responsive className="mb-0">
  <thead>
    <tr>
      <th>Product</th>
      <th className="text-end">Available</th>
      <th>Product</th>
      <th className="text-end">Available</th>
      <th>Product</th>
      <th className="text-end">Available</th>
      <th>Product</th>
      <th className="text-end">Available</th>
    </tr>
  </thead>
  <tbody>
    <tr>
      <td>🥛 Milk</td>
      <td className="text-end text-success fw-bold">
        {formatStockValue(availableStock.Milk)} Liters
      </td>
      <td>🧀 Paneer</td>
      <td className="text-end text-success fw-bold">
        {formatStockValue(availableStock.Paneer)} Kg
      </td>
      <td>🧈 Ghee</td>
      <td className="text-end text-success fw-bold">
        {formatStockValue(availableStock.Ghee)} Kg
      </td>
      <td>🐄 Cow Dung - Chhana</td>
      <td className="text-end text-success fw-bold">
        {formatStockValue(availableStock["Cow Dung - Chhana"])} Nos
      </td>
    </tr>
    <tr>
      <td>🥤 Buttermilk</td>
      <td className="text-end text-success fw-bold">
        {formatStockValue(availableStock.Buttermilk)} Liters
      </td>
      <td>💧 Gomutra Ark</td>
      <td className="text-end text-success fw-bold">
        {formatStockValue(availableStock["Gomutra Ark"])} Liters
      </td>
      <td>🧈 Butter</td>
      <td className="text-end text-success fw-bold">
        {formatStockValue(availableStock.Butter)} Kg
      </td>
      <td>💧 Nasya Ark</td>
      <td className="text-end text-success fw-bold">
        {formatStockValue(availableStock["Nasya Ark"])} (10ml)
      </td>
    </tr>
    <tr>
      <td>🧀 Cheese</td>
      <td className="text-end text-success fw-bold">
        {formatStockValue(availableStock.Cheese)} Kg
      </td>
      <td>🍚 Khatar</td>
      <td className="text-end text-success fw-bold">
        {formatStockValue(availableStock.Khatar)} Kg
      </td>
      <td>🥛 Lassi</td>
      <td className="text-end text-success fw-bold">
        {formatStockValue(availableStock.Lassi)} Liters
      </td>
      <td>🍶 Mattho - Rajbhog</td>
      <td className="text-end text-success fw-bold">
        {formatStockValue(availableStock["Mattho - Rajbhog"])} Kg
      </td>
    </tr>
    <tr>
      <td>🍶 Mattho - American Nut</td>
      <td className="text-end text-success fw-bold">
        {formatStockValue(availableStock["Mattho - American Nut"])} Kg
      </td>
      <td>🍶 Mattho - Kesar Elaichi</td>
      <td className="text-end text-success fw-bold">
        {formatStockValue(availableStock["Mattho - Kesar Elaichi"])} Kg
      </td>
      <td>🍦 Ice Cream - Butter Scotch</td>
      <td className="text-end text-success fw-bold">
        {formatStockValue(availableStock["Ice Cream - Butter Scotch"])} Kg
      </td>
      <td>🍦 Ice Cream - American Nut</td>
      <td className="text-end text-success fw-bold">
        {formatStockValue(availableStock["Ice Cream - American Nut"])} Kg
      </td>
    </tr>
    <tr>
      <td>🍦 Ice Cream - Rajbhog</td>
      <td className="text-end text-success fw-bold">
        {formatStockValue(availableStock["Ice Cream - Rajbhog"])} Kg
      </td>
      <td>🍦 Ice Cream - Chocolate</td>
      <td className="text-end text-success fw-bold">
        {formatStockValue(availableStock["Ice Cream - Chocolate"])} Kg
      </td>
      <td>🍦 Ice Cream - Kesar Badam</td>
      <td className="text-end text-success fw-bold">
        {formatStockValue(availableStock["Ice Cream - Kesar Badam"])} Kg
      </td>
      <td colSpan="2"></td>
    </tr>
  </tbody>
</Table>
        )}
      </div>

      <Form onSubmit={handleSubmit}>
        <Row className="mb-3">
          <Col md={4}>
            <Form.Group controlId="formDate">
              <Form.Label>Date:</Form.Label>
              <Form.Control
                type="date"
                value={date}
                onChange={(e) => setDate(e.target.value)}
                required
              />
            </Form.Group>
          </Col>
          <Col md={4}>
            <Form.Group controlId="formName">
              <Form.Label>Customer Name:</Form.Label>
              <Form.Control
                type="text"
                value={name}
                onChange={(e) => setName(e.target.value)}
                placeholder="Enter customer name"
                required
              />
            </Form.Group>
          </Col>
          <Col md={4}>
            <Form.Group controlId="formDiscount">
              <Form.Label>Discount (%):</Form.Label>
              <Form.Control
                type="number"
                min="0"
                max="100"
                step="0.01"
                value={discount}
                onChange={(e) => setDiscount(e.target.value === '' ? '' : Number(e.target.value))}
                placeholder="Enter discount percentage"
                onWheel={false}
              />
            </Form.Group>
          </Col>
        </Row>

        {/* Products Table */}
        <div className="table-responsive mb-3">
          <Table striped bordered hover>
            <thead>
              <tr>
                <th>Select</th>
                <th>Product</th>
                <th>Quantity</th>
                <th>Unit Price</th>
                <th>GST %</th>
                <th>GST Amount</th>
                <th>Total</th>
              </tr>
            </thead>
            <tbody>
              {products.map((product) => (
                <tr
                  key={product.id}
                  className={product.disabled ? styles.disabledRow : ""}
                >
                  <td>
                    <Form.Check
                      type="checkbox"
                      onChange={() => handleProductChange(product.id)}
                      checked={!!selectedProducts[product.id]}
                      disabled={product.disabled}
                    />
                  </td>
                  <td>
                    {product.name}
                    {product.disabled && (
                      <span className="text-danger ms-2">(Out of Stock)</span>
                    )}
                  </td>
                  <td>
                    <Form.Control
                      type="number"
                      min="0"
                      step="0.001"
                      max={availableStock[product.name]}
                      value={selectedProducts[product.id]?.quantity ?? ""}
                      onChange={(e) =>
                        handleQuantityChange(product.id, e.target.value)
                      }
                      onWheel={handleWheel}
                      disabled={product.disabled}
                      placeholder="0.000"
                    />
                  </td>
                  <td>₹{product.basePrice.toFixed(2)}</td>
                  <td>
                    {product.gst}% (SGST {product.sgst}% + CGST {product.cgst}%)
                  </td>
                  <td>
                    {selectedProducts[product.id] &&
                    selectedProducts[product.id].quantity !== ""
                      ? `₹${selectedProducts[product.id].gstAmount.toFixed(2)}`
                      : "₹0.00"}
                  </td>
                  <td>
                    {selectedProducts[product.id] &&
                    selectedProducts[product.id].quantity !== ""
                      ? `₹${selectedProducts[product.id].total.toFixed(2)}`
                      : "₹0.00"}
                  </td>
                </tr>
              ))}
            </tbody>
            <tfoot className="table-success">
              <tr>
                <td colSpan="3" className="text-end fw-bold">
                  Subtotal:
                </td>
                <td colSpan="3"></td>
                <td className="fw-bold">₹{subtotal.toFixed(2)}</td>
              </tr>
              <tr>
                <td colSpan="3" className="text-end fw-bold">
                  Discount ({discount}%):
                </td>
                <td colSpan="3"></td>
                <td className="fw-bold">-₹{discountAmount.toFixed(2)}</td>
              </tr>
              <tr>
                <td colSpan="3" className="text-end fw-bold">
                  Net Subtotal:
                </td>
                <td colSpan="3"></td>
                <td className="fw-bold">₹{discountedSubtotal.toFixed(2)}</td>
              </tr>
              <tr>
                <td colSpan="3" className="text-end fw-bold">
                  SGST:
                </td>
                <td colSpan="3"></td>
                <td className="fw-bold">₹{totalSgst.toFixed(2)}</td>
              </tr>
              <tr>
                <td colSpan="3" className="text-end fw-bold">
                  CGST:
                </td>
                <td colSpan="3"></td>
                <td className="fw-bold">₹{totalCgst.toFixed(2)}</td>
              </tr>
              <tr>
                <td colSpan="3" className="text-end fw-bold">
                  Total GST:
                </td>
                <td colSpan="3"></td>
                <td className="fw-bold">₹{totalGst.toFixed(2)}</td>
              </tr>
              <tr>
                <td colSpan="3" className="text-end fw-bold">
                  Round Off:
                </td>
                <td colSpan="3"></td>
                <td className="fw-bold">
                  {roundOffAmount >= 0 ? "+" : ""}₹
                  {Math.abs(roundOffAmount).toFixed(2)}
                </td>
              </tr>
              <tr>
                <td colSpan="3" className="text-end fw-bold">
                  Grand Total:
                </td>
                <td colSpan="3"></td>
                <td className="fw-bold">₹{roundedGrandTotal.toFixed(2)}</td>
              </tr>
            </tfoot>
          </Table>
        </div>

        {/* Payment and Submit */}
        <Row className="align-items-center">
          <Col md={4}>
            <Form.Group controlId="formPayment">
              <Form.Label>Payment Method:</Form.Label>
              <Form.Select
                value={paymentMethod}
                onChange={(e) => setPaymentMethod(e.target.value)}
              >
                <option value="Cash">Cash</option>
                <option value="Online">Online</option>
                <option value="Pending">Pending</option>
              </Form.Select>
            </Form.Group>
          </Col>
          <Col md={8} className="text-end">
            <Button
              variant="primary"
              type="submit"
              disabled={
                loading ||
                Object.values(selectedProducts).filter(
                  (item) =>
                    item.quantity !== "" && parseFloat(item.quantity) > 0
                ).length === 0
              }
            >
              {loading ? (
                <>
                  <Spinner
                    as="span"
                    animation="border"
                    size="sm"
                    role="status"
                    aria-hidden="true"
                    className="me-2"
                  />
                  Processing...
                </>
              ) : (
                "Complete Sale"
              )}
            </Button>
            <Button
              variant="success"
              className="ms-3"
              disabled={Object.keys(selectedProducts).length === 0}
              onClick={() => printInvoice()}
            >
              Print Invoice
            </Button>
          </Col>
        </Row>
      </Form>
    </div>
  );
}
