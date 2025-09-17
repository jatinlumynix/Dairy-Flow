import React, { useState, useEffect } from "react";
import DatePicker from "react-datepicker";
import "react-datepicker/dist/react-datepicker.css";
import styles from "./InventoryRecord.module.css";
import { Table, Container, Form, Button } from "react-bootstrap";
import axios from "axios";
import jsPDF from "jspdf";
import autoTable from "jspdf-autotable";
import * as XLSX from "xlsx";

const InventoryRecord = () => {
  const [selectedDate, setSelectedDate] = useState(new Date());
  const [startDate, setStartDate] = useState(null);
  const [endDate, setEndDate] = useState(null);
  const [records, setRecords] = useState([]);
  const [stock, setStock] = useState({
    morning_milk: 0,
    evening_milk: 0,
    total_milk: 0,
    ghee: 0,
    buttermilk: 0,
    butter: 0,
    cheese: 0,
    lassi: 0,
    paneer: 0,
    cow_dung_chhana: 0,
    gomutra_ark: 0,
    nasya_ark: 0,
    khatar: 0,
    mattho_rajbhog: 0,
    mattho_american_nut: 0,
    mattho_kesar_elaichi: 0,
    ice_cream_butter_scotch: 0,
    ice_cream_american_nut: 0,
    ice_cream_rajbhog: 0,
    ice_cream_chocolate: 0,
    ice_cream_kesar_badam: 0
  });
  const [soldQuantities, setSoldQuantities] = useState({});
  const [dailySoldQuantities, setDailySoldQuantities] = useState({});
  const [rangeStock, setRangeStock] = useState({
    morning_total: 0,
    evening_total: 0,
    all_shift_total: 0,
    milk_left: 0,
    ghee_total: 0,
    buttermilk_total: 0,
    butter_total: 0,
    cheese_total: 0,
    lassi_total: 0,
    paneer_total: 0,
    cow_dung_chhana_total: 0,
    gomutra_ark_total: 0,
    nasya_ark_total: 0,
    khatar_total: 0,
    mattho_rajbhog_total: 0,
    mattho_american_nut_total: 0,
    mattho_kesar_elaichi_total: 0,
    ice_cream_butter_scotch_total: 0,
    ice_cream_american_nut_total: 0,
    ice_cream_rajbhog_total: 0,
    ice_cream_chocolate_total: 0,
    ice_cream_kesar_badam_total: 0,
    delivered_total: 0,
  });
  const [rangeSoldQuantities, setRangeSoldQuantities] = useState({});
  const [rangeDailySoldQuantities, setRangeDailySoldQuantities] = useState({});

  useEffect(() => {
    fetchInventoryData();
    if (startDate && endDate) {
      fetchRangeStockData();
    } else {
      fetchStockData();
    }
  }, [selectedDate, startDate, endDate]);

  const formatNumber = (num) => {
    if (isNaN(num)) return "0";
    const rounded = Math.round(num * 100) / 100; // Round to 2 decimal places
    return rounded.toString();
  };

  const formatDate = (date) => {
    if (!date) return "";
    const day = date.getDate().toString().padStart(2, "0");
    const month = (date.getMonth() + 1).toString().padStart(2, "0");
    const year = date.getFullYear();
    return `${year}-${month}-${day}`;
  };

  const formatDisplayDate = (dateString) => {
    if (!dateString) return "";
    const [year, month, day] = dateString.split("-");
    return `${day}/${month}/${year}`;
  };

  const fetchStockData = async () => {
    try {
      const date = formatDate(selectedDate);
      const [inventoryRes, salesRes] = await Promise.all([
        axios.get(
          `${import.meta.env.VITE_API_BASE_URL}/api/milkinventory/total/${date}`
        ),
        axios.get(
          `${
            import.meta.env.VITE_API_BASE_URL
          }/api/sales/filter?selectedDate=${date}`
        ),
      ]);

      if (inventoryRes.data.success) {
        setStock(inventoryRes.data.stock);
      }

      if (salesRes.data.success) {
        const sold = {
          ghee: 0,
          buttermilk: 0,
          butter: 0,
          cheese: 0,
          lassi: 0,
          paneer: 0,
          cow_dung_chhana: 0,
          gomutra_ark: 0,
          nasya_ark: 0,
          khatar: 0,
          // Mattho variants
          "mattho_rajbhog": 0,
          "mattho_american_nut": 0,
          "mattho_kesar_elaichi": 0,
          // Ice Cream variants
          "ice_cream_butter_scotch": 0,
          "ice_cream_american_nut": 0,
          "ice_cream_rajbhog": 0,
          "ice_cream_chocolate": 0,
          "ice_cream_kesar_badam": 0
        };

        const dailySold = {};

        salesRes.data.data.forEach((sale) => {
          // Convert product name to match our inventory keys
          let productName = sale.product.toLowerCase().replace(/ /g, "_");
          // Normalize buttermilk key
          if (productName === "buttermilk" || productName === "butter_milk") {
            productName = "buttermilk";
          }
          // Handle special cases for Mattho and Ice Cream
          if (sale.product.includes("Mattho - ")) {
            productName = sale.product.replace("Mattho - ", "").toLowerCase().replace(/ /g, "_");
            productName = `mattho_${productName}`;
          } else if (sale.product.includes("Ice Cream - ")) {
            productName = sale.product.replace("Ice Cream - ", "").toLowerCase().replace(/ /g, "_");
            productName = `ice_cream_${productName}`;
          }

          if (sold.hasOwnProperty(productName)) {
            sold[productName] += parseFloat(sale.quantity) || 0;

            if (!dailySold[productName]) {
              dailySold[productName] = parseFloat(sale.quantity) || 0;
            } else {
              dailySold[productName] += parseFloat(sale.quantity) || 0;
            }
          }
        });

        setSoldQuantities(sold);
        setDailySoldQuantities(dailySold);
      }
    } catch (error) {
      console.error("Error fetching stock:", error);
    }
  };

  const fetchRangeStockData = async () => {
    try {
      const start = formatDate(startDate);
      const end = formatDate(endDate);
      const [milkRes, productRes, salesRes] = await Promise.all([
        axios.get(
          `${
            import.meta.env.VITE_API_BASE_URL
          }/api/milkinventory/range-stock?start=${start}&end=${end}`
        ),
        axios.get(
          `${
            import.meta.env.VITE_API_BASE_URL
          }/api/Productinventory/range-stock?start=${start}&end=${end}`
        ),
        axios.get(
          `${
            import.meta.env.VITE_API_BASE_URL
          }/api/sales/filter?startDate=${start}&endDate=${end}`
        ),
      ]);

      setRangeStock({
        morning_total: milkRes.data.morning_total || 0,
        evening_total: milkRes.data.evening_total || 0,
        all_shift_total: milkRes.data.all_shift_total || 0,
        milk_left: milkRes.data.milk_left || 0,
        delivered_total: milkRes.data.delivered_total || 0,
        ghee_total: productRes.data.ghee_total || 0,
        buttermilk_total: productRes.data.buttermilk_total || 0,
        butter_total: productRes.data.butter_total || 0,
        cheese_total: productRes.data.cheese_total || 0,
        lassi_total: productRes.data.lassi_total || 0,
        paneer_total: productRes.data.paneer_total || 0,
        cow_dung_chhana_total: productRes.data.cow_dung_chhana_total || 0,
        gomutra_ark_total: productRes.data.gomutra_ark_total || 0,
        nasya_ark_total: productRes.data.nasya_ark_total || 0,
        khatar_total: productRes.data.khatar_total || 0,
        mattho_rajbhog_total: productRes.data.mattho_rajbhog_total || 0,
        mattho_american_nut_total: productRes.data.mattho_american_nut_total || 0,
        mattho_kesar_elaichi_total: productRes.data.mattho_kesar_elaichi_total || 0,
        ice_cream_butter_scotch_total: productRes.data.ice_cream_butter_scotch_total || 0,
        ice_cream_american_nut_total: productRes.data.ice_cream_american_nut_total || 0,
        ice_cream_rajbhog_total: productRes.data.ice_cream_rajbhog_total || 0,
        ice_cream_chocolate_total: productRes.data.ice_cream_chocolate_total || 0,
        ice_cream_kesar_badam_total: productRes.data.ice_cream_kesar_badam_total || 0
      });

       if (salesRes.data.success) {
        const sold = {
          ghee: 0,
          buttermilk: 0,
          butter: 0,
          cheese: 0,
          lassi: 0,
          paneer: 0,
          cow_dung_chhana: 0,
          gomutra_ark: 0,
          nasya_ark: 0,
          khatar: 0,
          // Mattho variants
          "mattho_rajbhog": 0,
          "mattho_american_nut": 0,
          "mattho_kesar_elaichi": 0,
          // Ice Cream variants
          "ice_cream_butter_scotch": 0,
          "ice_cream_american_nut": 0,
          "ice_cream_rajbhog": 0,
          "ice_cream_chocolate": 0,
          "ice_cream_kesar_badam": 0
        };

        const dailySold = {};

        salesRes.data.data.forEach((sale) => {
          let productName = sale.product.toLowerCase().replace(/ /g, "_");
          // Normalize buttermilk key
          if (productName === "buttermilk" || productName === "butter_milk") {
            productName = "buttermilk";
          }
          // Handle special cases for Mattho and Ice Cream
          if (sale.product.includes("Mattho - ")) {
            productName = sale.product.replace("Mattho - ", "").toLowerCase().replace(/ /g, "_");
            productName = `mattho_${productName}`;
          } else if (sale.product.includes("Ice Cream - ")) {
            productName = sale.product.replace("Ice Cream - ", "").toLowerCase().replace(/ /g, "_");
            productName = `ice_cream_${productName}`;
          }

          if (sold.hasOwnProperty(productName)) {
            sold[productName] += parseFloat(sale.quantity) || 0;

            const dateKey = `${sale.date}_${productName}`;
            if (!dailySold[dateKey]) {
              dailySold[dateKey] = parseFloat(sale.quantity) || 0;
            } else {
              dailySold[dateKey] += parseFloat(sale.quantity) || 0;
            }
          }
        });

        setRangeSoldQuantities(sold);
        setRangeDailySoldQuantities(dailySold);
      }
    } catch (error) {
      console.error("Error fetching range stock:", error);
    }
  };

  const fetchInventoryData = async () => {
    try {
      if (startDate && endDate) {
        const start = formatDate(startDate);
        const end = formatDate(endDate);

        const [milkRes, productRes] = await Promise.all([
          axios.get(
            `${
              import.meta.env.VITE_API_BASE_URL
            }/api/milkinventory/range?start=${start}&end=${end}`
          ),
          axios.get(
            `${
              import.meta.env.VITE_API_BASE_URL
            }/api/Productinventory/inventory-range?start=${start}&end=${end}`
          ),
        ]);

        const milkData = milkRes.data.data.map((item) => ({
          ...item,
          type: "Milk",
          quantity: item.quantity,
          deliveredByboy: item.delivered_by_boy,
          stock: item.stock,
        }));

        const productData = productRes.data.data.flatMap((item) => {
          const entries = [];
          const products = [
            {
              name: "Ghee",
              quantity: item.ghee_quantity,
              stock: item.ghee_total_stock,
            },
            {
              name: "Butter Milk",
              quantity: item.buttermilk_quantity,
              stock: item.buttermilk_total_stock,
            },
            {
              name: "Butter",
              quantity: item.butter_quantity,
              stock: item.butter_total_stock,
            },
            {
              name: "Cheese",
              quantity: item.cheese_quantity,
              stock: item.cheese_total_stock,
            },
            {
              name: "Lassi",
              quantity: item.lassi_quantity,
              stock: item.lassi_total_stock,
            },
            {
              name: "Paneer",
              quantity: item.paneer_quantity,
              stock: item.paneer_total_stock,
            },
            {
              name: "Cow Dung Chhana",
              quantity: item.cow_dung_chhana_quantity,
              stock: item.cow_dung_chhana_total_stock,
            },
            {
              name: "Gomutra Ark",
              quantity: item.gomutra_ark_quantity,
              stock: item.gomutra_ark_total_stock,
            },
            {
              name: "Nasya Ark",
              quantity: item.nasya_ark_quantity,
              stock: item.nasya_ark_total_stock,
            },
            {
              name: "Khatar",
              quantity: item.khatar_quantity,
              stock: item.khatar_total_stock,
            },
            {
              name: "Mattho Rajbhog",
              quantity: item.mattho_rajbhog_quantity,
              stock: item.mattho_rajbhog_total_stock,
            },
            {
              name: "Mattho American Nut",
              quantity: item.mattho_american_nut_quantity,
              stock: item.mattho_american_nut_total_stock,
            },
            {
              name: "Mattho Kesar Elaichi",
              quantity: item.mattho_kesar_elaichi_quantity,
              stock: item.mattho_kesar_elaichi_total_stock,
            },
            {
              name: "Ice Cream Butter Scotch",
              quantity: item.ice_cream_butter_scotch_quantity,
              stock: item.ice_cream_butter_scotch_total_stock,
            },
            {
              name: "Ice Cream American Nut",
              quantity: item.ice_cream_american_nut_quantity,
              stock: item.ice_cream_american_nut_total_stock,
            },
            {
              name: "Ice Cream Rajbhog",
              quantity: item.ice_cream_rajbhog_quantity,
              stock: item.ice_cream_rajbhog_total_stock,
            },
            {
              name: "Ice Cream Chocolate",
              quantity: item.ice_cream_chocolate_quantity,
              stock: item.ice_cream_chocolate_total_stock,
            },
            {
              name: "Ice Cream Kesar Badam",
              quantity: item.ice_cream_kesar_badam_quantity,
              stock: item.ice_cream_kesar_badam_total_stock,
            }
          ];

          products.forEach((product) => {
            if (product.quantity || product.stock) {
              entries.push({
                date: item.date,
                type: product.name,
                quantity: product.quantity,
                stock: product.stock,
              });
            }
          });

          return entries;
        });

        setRecords([...milkData, ...productData]);
      } else {
        const date = formatDate(selectedDate);
        const [milkRes, productRes] = await Promise.all([
          axios.get(
            `${import.meta.env.VITE_API_BASE_URL}/api/milkinventory/${date}`
          ),
          axios.get(
            `${
              import.meta.env.VITE_API_BASE_URL
            }/api/Productinventory/inventory/${date}`
          ),
        ]);

        const milkData = milkRes.data.data.map((item) => ({
          ...item,
          type: "Milk",
          quantity: item.quantity,
          deliveredByboy: item.delivered_by_boy,
          stock: item.stock,
        }));

        const formattedDate = formatDate(selectedDate);
        const productData = [
          {
            date: formattedDate,
            type: "Ghee",
            quantity: productRes.data?.ghee_quantity || 0,
            stock: productRes.data?.ghee_total_stock || 0,
          },
          {
            date: formattedDate,
            type: "Butter Milk",
            quantity: productRes.data?.buttermilk_quantity || 0,
            stock: productRes.data?.buttermilk_total_stock || 0,
          },
          {
            date: formattedDate,
            type: "Butter",
            quantity: productRes.data?.butter_quantity || 0,
            stock: productRes.data?.butter_total_stock || 0,
          },
          {
            date: formattedDate,
            type: "Cheese",
            quantity: productRes.data?.cheese_quantity || 0,
            stock: productRes.data?.cheese_total_stock || 0,
          },
          {
            date: formattedDate,
            type: "Lassi",
            quantity: productRes.data?.lassi_quantity || 0,
            stock: productRes.data?.lassi_total_stock || 0,
          },
          {
            date: formattedDate,
            type: "Paneer",
            quantity: productRes.data?.paneer_quantity || 0,
            stock: productRes.data?.paneer_total_stock || 0,
          },
          {
            date: formattedDate,
            type: "Cow Dung Chhana",
            quantity: productRes.data?.cow_dung_chhana_quantity || 0,
            stock: productRes.data?.cow_dung_chhana_total_stock || 0,
          },
          {
            date: formattedDate,
            type: "Gomutra Ark",
            quantity: productRes.data?.gomutra_ark_quantity || 0,
            stock: productRes.data?.gomutra_ark_total_stock || 0,
          },
          {
            date: formattedDate,
            type: "Nasya Ark",
            quantity: productRes.data?.nasya_ark_quantity || 0,
            stock: productRes.data?.nasya_ark_total_stock || 0,
          },
          {
            date: formattedDate,
            type: "Khatar",
            quantity: productRes.data?.khatar_quantity || 0,
            stock: productRes.data?.khatar_total_stock || 0,
          },
          {
            date: formattedDate,
            type: "Mattho Rajbhog",
            quantity: productRes.data?.mattho_rajbhog_quantity || 0,
            stock: productRes.data?.mattho_rajbhog_total_stock || 0,
          },
          {
            date: formattedDate,
            type: "Mattho American Nut",
            quantity: productRes.data?.mattho_american_nut_quantity || 0,
            stock: productRes.data?.mattho_american_nut_total_stock || 0,
          },
          {
            date: formattedDate,
            type: "Mattho Kesar Elaichi",
            quantity: productRes.data?.mattho_kesar_elaichi_quantity || 0,
            stock: productRes.data?.mattho_kesar_elaichi_total_stock || 0,
          },
          {
            date: formattedDate,
            type: "Ice Cream Butter Scotch",
            quantity: productRes.data?.ice_cream_butter_scotch_quantity || 0,
            stock: productRes.data?.ice_cream_butter_scotch_total_stock || 0,
          },
          {
            date: formattedDate,
            type: "Ice Cream American Nut",
            quantity: productRes.data?.ice_cream_american_nut_quantity || 0,
            stock: productRes.data?.ice_cream_american_nut_total_stock || 0,
          },
          {
            date: formattedDate,
            type: "Ice Cream Rajbhog",
            quantity: productRes.data?.ice_cream_rajbhog_quantity || 0,
            stock: productRes.data?.ice_cream_rajbhog_total_stock || 0,
          },
          {
            date: formattedDate,
            type: "Ice Cream Chocolate",
            quantity: productRes.data?.ice_cream_chocolate_quantity || 0,
            stock: productRes.data?.ice_cream_chocolate_total_stock || 0,
          },
          {
            date: formattedDate,
            type: "Ice Cream Kesar Badam",
            quantity: productRes.data?.ice_cream_kesar_badam_quantity || 0,
            stock: productRes.data?.ice_cream_kesar_badam_total_stock || 0,
          }
        ].filter((item) => item.quantity || item.stock);

        setRecords([...milkData, ...productData]);
      }
    } catch (error) {
      console.error("Error fetching inventory:", error);
    }
  };

  const generatePDF = () => {
    const doc = new jsPDF();
    doc.setFontSize(18);
    doc.text("Inventory Record", 14, 15);
    doc.setFontSize(11);
    doc.setTextColor(100);

    const milkMorning = records.filter(
      (r) => r.type === "Milk" && r.shift === "morning"
    );
    const milkEvening = records.filter(
      (r) => r.type === "Milk" && r.shift === "evening"
    );
    const productTypes = [
      "Ghee",
      "Butter Milk",
      "Butter",
      "Cheese",
      "Lassi",
      "Paneer",
      "Cow Dung Chhana",
      "Gomutra Ark",
      "Nasya Ark",
      "Khatar",
      "Mattho Rajbhog",
      "Mattho American Nut",
      "Mattho Kesar Elaichi",
      "Ice Cream Butter Scotch",
      "Ice Cream American Nut",
      "Ice Cream Rajbhog",
      "Ice Cream Chocolate",
      "Ice Cream Kesar Badam"
    ];

    autoTable(doc, {
      startY: 25,
      theme: "grid",
      head: [["Milk Inventory - Morning"]],
      body: [],
      styles: { halign: "center", fontStyle: "bold" },
    });

    autoTable(doc, {
      head: [["Date", "Quantity", "Delivered", "Stock"]],
      body: milkMorning.map((r) => [
        formatDisplayDate(r.date),
        `${formatNumber(r.quantity)} L`,
        `${formatNumber(r.deliveredByboy) || "-"} L`,
        `${formatNumber(r.stock)} L`,
      ]),
    });

    autoTable(doc, {
      theme: "grid",
      head: [["Milk Inventory - Evening"]],
      body: [],
      styles: { halign: "center", fontStyle: "bold" },
    });

    autoTable(doc, {
      head: [["Date", "Quantity", "Delivered", "Stock"]],
      body: milkEvening.map((r) => [
        formatDisplayDate(r.date),
        `${formatNumber(r.quantity)} L`,
        `${formatNumber(r.deliveredByboy) || "-"} L`,
        `${formatNumber(r.stock)} L`,
      ]),
    });
    
    productTypes.forEach((product) => {
      const productData = records.filter((r) => r.type === product);
      if (productData.length > 0) {
        autoTable(doc, {
          theme: "grid",
          head: [[`${product} Inventory`]],
          body: [],
          styles: { halign: "center", fontStyle: "bold" },
        });

        let unit = "L"; // default
        if (
          product === "Ghee" ||
          product === "Butter" ||
          product === "Paneer" ||
          product === "Cheese" ||
          product === "Khatar" ||
          product.includes("Mattho") ||
          product.includes("Ice Cream")
        ) {
          unit = "Kg";
        } else if (product === "Cow Dung Chhana") {
          unit = "Nos";
        } else if (product === "Nasya Ark") {
          unit = "(10ml)";
        }

        // Prepare rows as in renderProductTable
        let propertyName = product.toLowerCase().replace(/ /g, "_");
        if (product.includes("Mattho ")) {
          propertyName = product.replace("Mattho ", "").toLowerCase().replace(/ /g, "_");
          propertyName = `mattho_${propertyName}`;
        } else if (product.includes("Ice Cream ")) {
          propertyName = product.replace("Ice Cream ", "").toLowerCase().replace(/ /g, "_");
          propertyName = `ice_cream_${propertyName}`;
        }
        let rows = [];
        let prevRemainingStock = null;
        productData.forEach((r, idx) => {
          let soldQty = 0;
          if (startDate && endDate) {
            const dateKey = `${r.date}_${propertyName === "butter_milk" ? "buttermilk" : propertyName}`;
            soldQty = rangeDailySoldQuantities[dateKey] || 0;
          } else {
            soldQty = dailySoldQuantities[propertyName === "butter_milk" ? "buttermilk" : propertyName] || 0;
          }
          let openingStock;
          if (idx === 0) {
            openingStock = (parseFloat(r.stock) || 0) + (parseFloat(soldQty) || 0);
          } else {
            openingStock = prevRemainingStock;
          }
          let addQty = parseFloat(r.quantity) || 0;
          let remainingStock = (parseFloat(openingStock) || 0) + addQty - (parseFloat(soldQty) || 0);
          prevRemainingStock = remainingStock;
          rows.push({
            date: formatDisplayDate(r.date),
            openingStock,
            addQty,
            sell: soldQty,
            remainingStock
          });
        });
        const totalAdd = rows.reduce((acc, row) => acc + row.addQty, 0);
        const totalSell = rows.reduce((acc, row) => acc + row.sell, 0);
        const totalRemaining = rows.length > 0 ? rows[rows.length - 1].remainingStock : 0;

        autoTable(doc, {
          head: [
            ["Date", "Opening Stock/Previous Stock", "Add", "Sell", "Remaining Stock"],
          ],
          body: rows.map((row) => [
            row.date,
            `${formatNumber(row.openingStock)} ${unit}`,
            `${formatNumber(row.addQty)} ${unit}`,
            `${formatNumber(row.sell)} ${unit}`,
            `${formatNumber(row.remainingStock)} ${unit}`,
          ]),
          foot: [
            [
              "Total",
              "",
              `${formatNumber(totalAdd)} ${unit}`,
              `${formatNumber(totalSell)} ${unit}`,
              `${formatNumber(totalRemaining)} ${unit}`,
            ],
          ],
        });
      }
    });

    autoTable(doc, {
      theme: "grid",
      head: [["Summary"]],
      body:
        startDate && endDate
          ? [
              [`Morning Total: ${formatNumber(rangeStock.morning_total)} L`],
              [`Evening Total: ${formatNumber(rangeStock.evening_total)} L`],
              [`Overall Total: ${formatNumber(rangeStock.all_shift_total)} L`],
              [`Milk Left: ${formatNumber(rangeStock.milk_left)} L`],
              [
                `Delivered Total: ${formatNumber(
                  rangeStock.delivered_total
                )} L`,
              ],
              [
                `Ghee - Added: ${formatNumber(
                  rangeStock.ghee_total
                )} Kg, Sold: ${formatNumber(rangeSoldQuantities.ghee)} Kg`,
              ],
              [
                `Butter Milk - Added: ${formatNumber(
                  rangeStock.buttermilk_total
                )} L, Sold: ${formatNumber(rangeSoldQuantities.buttermilk)} L`,
              ],
              [
                `Butter - Added: ${formatNumber(
                  rangeStock.butter_total
                )} Kg, Sold: ${formatNumber(rangeSoldQuantities.butter)} Kg`,
              ],
              [
                `Cheese - Added: ${formatNumber(
                  rangeStock.cheese_total
                )} Kg, Sold: ${formatNumber(rangeSoldQuantities.cheese)} Kg`,
              ],
              [
                `Lassi - Added: ${formatNumber(
                  rangeStock.lassi_total
                )} L, Sold: ${formatNumber(rangeSoldQuantities.lassi)} L`,
              ],
              [
                `Paneer - Added: ${formatNumber(
                  rangeStock.paneer_total
                )} Kg, Sold: ${formatNumber(rangeSoldQuantities.paneer)} Kg`,
              ],
              [
                `Cow Dung Chhana - Added: ${formatNumber(
                  rangeStock.cow_dung_chhana_total
                )} Nos, Sold: ${formatNumber(
                  rangeSoldQuantities.cow_dung_chhana
                )} Nos`,
              ],
              [
                `Gomutra Ark - Added: ${formatNumber(
                  rangeStock.gomutra_ark_total
                )} L, Sold: ${formatNumber(rangeSoldQuantities.gomutra_ark)} L`,
              ],
              [
                `Nasya Ark - Added: ${formatNumber(
                  rangeStock.nasya_ark_total
                )} (10ml), Sold: ${formatNumber(
                  rangeSoldQuantities.nasya_ark
                )} (10ml)`,
              ],
              [
                `Khatar - Added: ${formatNumber(
                  rangeStock.khatar_total
                )} L, Sold: ${formatNumber(rangeSoldQuantities.khatar)} L`,
              ],
              [
                `Mattho Rajbhog - Added: ${formatNumber(
                  rangeStock.mattho_rajbhog_total
                )} L, Sold: ${formatNumber(rangeSoldQuantities.mattho_rajbhog)} L`,
              ],
              [
                `Mattho American Nut - Added: ${formatNumber(
                  rangeStock.mattho_american_nut_total
                )} L, Sold: ${formatNumber(rangeSoldQuantities.mattho_american_nut)} L`,
              ],
              [
                `Mattho Kesar Elaichi - Added: ${formatNumber(
                  rangeStock.mattho_kesar_elaichi_total
                )} L, Sold: ${formatNumber(rangeSoldQuantities.mattho_kesar_elaichi)} L`,
              ],
              [
                `Ice Cream Butter Scotch - Added: ${formatNumber(
                  rangeStock.ice_cream_butter_scotch_total
                )} L, Sold: ${formatNumber(rangeSoldQuantities.ice_cream_butter_scotch)} L`,
              ],
              [
                `Ice Cream American Nut - Added: ${formatNumber(
                  rangeStock.ice_cream_american_nut_total
                )} L, Sold: ${formatNumber(rangeSoldQuantities.ice_cream_american_nut)} L`,
              ],
              [
                `Ice Cream Rajbhog - Added: ${formatNumber(
                  rangeStock.ice_cream_rajbhog_total
                )} L, Sold: ${formatNumber(rangeSoldQuantities.ice_cream_rajbhog)} L`,
              ],
              [
                `Ice Cream Chocolate - Added: ${formatNumber(
                  rangeStock.ice_cream_chocolate_total
                )} L, Sold: ${formatNumber(rangeSoldQuantities.ice_cream_chocolate)} L`,
              ],
              [
                `Ice Cream Kesar Badam - Added: ${formatNumber(
                  rangeStock.ice_cream_kesar_badam_total
                )} L, Sold: ${formatNumber(rangeSoldQuantities.ice_cream_kesar_badam)} L`,
              ]
            ]
          : [
              [`Morning: ${formatNumber(stock.morning_milk)} L`],
              [`Evening: ${formatNumber(stock.evening_milk)} L`],
              [
                `Delivered: ${formatNumber(
                  stock.morning_milk + stock.evening_milk - stock.total_milk
                )} L`,
              ],
              [`Milk Left: ${formatNumber(stock.total_milk)} L`],
              [
                `Ghee - Added: ${formatNumber(
                  stock.ghee
                )} Kg, Sold: ${formatNumber(soldQuantities.ghee)} Kg`,
              ],
              [
                `Butter Milk - Added: ${formatNumber(
                  stock.buttermilk
                )} L, Sold: ${formatNumber(soldQuantities.buttermilk)} L`,
              ],
              [
                `Butter - Added: ${formatNumber(
                  stock.butter
                )} Kg, Sold: ${formatNumber(soldQuantities.butter)} Kg`,
              ],
              [
                `Cheese - Added: ${formatNumber(
                  stock.cheese
                )} Kg, Sold: ${formatNumber(soldQuantities.cheese)} Kg`,
              ],
              [
                `Lassi - Added: ${formatNumber(
                  stock.lassi
                )} L, Sold: ${formatNumber(soldQuantities.lassi)} L`,
              ],
              [
                `Paneer - Added: ${formatNumber(
                  stock.paneer
                )} Kg, Sold: ${formatNumber(soldQuantities.paneer)} Kg`,
              ],
              [
                `Cow Dung Chhana - Added: ${formatNumber(
                  stock.cow_dung_chhana
                )} Nos, Sold: ${formatNumber(
                  soldQuantities.cow_dung_chhana
                )} Nos`,
              ],
              [
                `Gomutra Ark - Added: ${formatNumber(
                  stock.gomutra_ark
                )} L, Sold: ${formatNumber(soldQuantities.gomutra_ark)} L`,
              ],
              [
                `Nasya Ark - Added: ${formatNumber(
                  stock.nasya_ark
                )} (10ml), Sold: ${formatNumber(soldQuantities.nasya_ark)}  (10ml)`,
              ],
              [
                `Khatar - Added: ${formatNumber(
                  stock.khatar
                )} L, Sold: ${formatNumber(soldQuantities.khatar)} L`,
              ],
              [
                `Mattho Rajbhog - Added: ${formatNumber(
                  stock.mattho_rajbhog
                )} L, Sold: ${formatNumber(soldQuantities.mattho_rajbhog)} L`,
              ],
              [
                `Mattho American Nut - Added: ${formatNumber(
                  stock.mattho_american_nut
                )} L, Sold: ${formatNumber(soldQuantities.mattho_american_nut)} L`,
              ],
              [
                `Mattho Kesar Elaichi - Added: ${formatNumber(
                  stock.mattho_kesar_elaichi
                )} L, Sold: ${formatNumber(soldQuantities.mattho_kesar_elaichi)} L`,
              ],
              [
                `Ice Cream Butter Scotch - Added: ${formatNumber(
                  stock.ice_cream_butter_scotch
                )} L, Sold: ${formatNumber(soldQuantities.ice_cream_butter_scotch)} L`,
              ],
              [
                `Ice Cream American Nut - Added: ${formatNumber(
                  stock.ice_cream_american_nut
                )} L, Sold: ${formatNumber(soldQuantities.ice_cream_american_nut)} L`,
              ],
              [
                `Ice Cream Rajbhog - Added: ${formatNumber(
                  stock.ice_cream_rajbhog
                )} L, Sold: ${formatNumber(soldQuantities.ice_cream_rajbhog)} L`,
              ],
              [
                `Ice Cream Chocolate - Added: ${formatNumber(
                  stock.ice_cream_chocolate
                )} L, Sold: ${formatNumber(soldQuantities.ice_cream_chocolate)} L`,
              ],
              [
                `Ice Cream Kesar Badam - Added: ${formatNumber(
                  stock.ice_cream_kesar_badam
                )} L, Sold: ${formatNumber(soldQuantities.ice_cream_kesar_badam)} L`,
              ]
            ],
    });

    doc.save("InventoryRecord.pdf");
  };

  const generateExcel = () => {
    const workbook = XLSX.utils.book_new();

    const milkMorning = records.filter(
      (r) => r.type === "Milk" && r.shift === "morning"
    );
    const milkEvening = records.filter(
      (r) => r.type === "Milk" && r.shift === "evening"
    );
    const productTypes = [
      "Ghee",
      "Butter Milk",
      "Butter",
      "Cheese",
      "Lassi",
      "Paneer",
      "Cow Dung Chhana",
      "Gomutra Ark",
      "Nasya Ark",
      "Khatar",
      "Mattho Rajbhog",
      "Mattho American Nut",
      "Mattho Kesar Elaichi",
      "Ice Cream Butter Scotch",
      "Ice Cream American Nut",
      "Ice Cream Rajbhog",
      "Ice Cream Chocolate",
      "Ice Cream Kesar Badam"
    ];

    const milkMorningWS = XLSX.utils.json_to_sheet(
      milkMorning.map((r) => ({
        Date: formatDisplayDate(r.date),
        "Quantity (L)": formatNumber(r.quantity),
        "Delivered (L)": formatNumber(r.deliveredByboy) || "-",
        "Stock (L)": formatNumber(r.stock),
      }))
    );
    XLSX.utils.book_append_sheet(workbook, milkMorningWS, "Milk Morning");

    const milkEveningWS = XLSX.utils.json_to_sheet(
      milkEvening.map((r) => ({
        Date: formatDisplayDate(r.date),
        "Quantity (L)": formatNumber(r.quantity),
        "Delivered (L)": formatNumber(r.deliveredByboy) || "-",
        "Stock (L)": formatNumber(r.stock),
      }))
    );
    XLSX.utils.book_append_sheet(workbook, milkEveningWS, "Milk Evening");

    productTypes.forEach((product) => {
      const productData = records.filter((r) => r.type === product);
      if (productData.length > 0) {
        let unit = "L"; // default
        if (
          product === "Ghee" ||
          product === "Butter" ||
          product === "Paneer" ||
          product === "Cheese" ||
          product === "Khatar" ||
          product.includes("Mattho") ||
          product.includes("Ice Cream")
        ) {
          unit = "Kg";
        } else if (product === "Cow Dung Chhana") {
          unit = "Nos";
        } else if (product === "Nasya Ark") {
          unit = "(10ml)";
        }
        let propertyName = product.toLowerCase().replace(/ /g, "_");
        if (product.includes("Mattho ")) {
          propertyName = product.replace("Mattho ", "").toLowerCase().replace(/ /g, "_");
          propertyName = `mattho_${propertyName}`;
        } else if (product.includes("Ice Cream ")) {
          propertyName = product.replace("Ice Cream ", "").toLowerCase().replace(/ /g, "_");
          propertyName = `ice_cream_${propertyName}`;
        }
        let rows = [];
        let prevRemainingStock = null;
        productData.forEach((r, idx) => {
          let soldQty = 0;
          if (startDate && endDate) {
            const dateKey = `${r.date}_${propertyName === "butter_milk" ? "buttermilk" : propertyName}`;
            soldQty = rangeDailySoldQuantities[dateKey] || 0;
          } else {
            soldQty = dailySoldQuantities[propertyName === "butter_milk" ? "buttermilk" : propertyName] || 0;
          }
          let openingStock;
          if (idx === 0) {
            openingStock = (parseFloat(r.stock) || 0) + (parseFloat(soldQty) || 0);
          } else {
            openingStock = prevRemainingStock;
          }
          let addQty = parseFloat(r.quantity) || 0;
          let remainingStock = (parseFloat(openingStock) || 0) + addQty - (parseFloat(soldQty) || 0);
          prevRemainingStock = remainingStock;
          rows.push({
            date: formatDisplayDate(r.date),
            openingStock,
            addQty,
            sell: soldQty,
            remainingStock
          });
        });
        const totalAdd = rows.reduce((acc, row) => acc + row.addQty, 0);
        const totalSell = rows.reduce((acc, row) => acc + row.sell, 0);
        const totalRemaining = rows.length > 0 ? rows[rows.length - 1].remainingStock : 0;
        const productWS = XLSX.utils.json_to_sheet(
          rows.map((row) => ({
            Date: row.date,
            [`Opening Stock/Previous Stock (${unit})`]: isNaN(row.openingStock) ? "0.00" : formatNumber(row.openingStock),
            [`Add (${unit})`]: formatNumber(row.addQty),
            [`Sell (${unit})`]: formatNumber(row.sell),
            [`Remaining Stock (${unit})`]: formatNumber(row.remainingStock),
          }))
        );
        // Add totals row
        XLSX.utils.sheet_add_aoa(
          productWS,
          [[
            "Total",
            "",
            formatNumber(totalAdd),
            formatNumber(totalSell),
            formatNumber(totalRemaining),
          ]],
          { origin: -1 }
        );
        XLSX.utils.book_append_sheet(workbook, productWS, product);
      }
    });

    const summaryData =
      startDate && endDate
        ? [
            {
              Summary: `Morning Total: ${formatNumber(
                rangeStock.morning_total
              )} L`,
            },
            {
              Summary: `Evening Total: ${formatNumber(
                rangeStock.evening_total
              )} L`,
            },
            {
              Summary: `Overall Total: ${formatNumber(
                rangeStock.all_shift_total
              )} L`,
            },
            { Summary: `Milk Left: ${formatNumber(rangeStock.milk_left)} L` },
            {
              Summary: `Delivered Total: ${formatNumber(
                rangeStock.delivered_total
              )} L`,
            },
            {
              Summary: `Ghee - Added: ${formatNumber(
                rangeStock.ghee_total
              )} Kg, Sold: ${formatNumber(rangeSoldQuantities.ghee)} Kg`,
            },
            {
              Summary: `Butter Milk - Added: ${formatNumber(
                rangeStock.buttermilk_total
              )} L, Sold: ${formatNumber(rangeSoldQuantities.buttermilk)} L`,
            },
            {
              Summary: `Butter - Added: ${formatNumber(
                rangeStock.butter_total
              )} Kg, Sold: ${formatNumber(rangeSoldQuantities.butter)} Kg`,
            },
            {
              Summary: `Cheese - Added: ${formatNumber(
                rangeStock.cheese_total
              )} Kg, Sold: ${formatNumber(rangeSoldQuantities.cheese)} Kg`,
            },
            {
              Summary: `Lassi - Added: ${formatNumber(
                rangeStock.lassi_total
              )} L, Sold: ${formatNumber(rangeSoldQuantities.lassi)} L`,
            },
            {
              Summary: `Paneer - Added: ${formatNumber(
                rangeStock.paneer_total
              )} Kg, Sold: ${formatNumber(rangeSoldQuantities.paneer)} Kg`,
            },
            {
              Summary: `Cow Dung Chhana - Added: ${formatNumber(
                rangeStock.cow_dung_chhana_total
              )} Nos, Sold: ${formatNumber(
                rangeSoldQuantities.cow_dung_chhana
              )} Nos`,
            },
            {
              Summary: `Gomutra Ark - Added: ${formatNumber(
                rangeStock.gomutra_ark_total
              )} L, Sold: ${formatNumber(rangeSoldQuantities.gomutra_ark)} L`,
            },
            {
              Summary: `Nasya Ark - Added: ${formatNumber(
                rangeStock.nasya_ark_total
              )} (10ml), Sold: ${formatNumber(
                rangeSoldQuantities.nasya_ark
              )} (10ml)`,
            },
            {
              Summary: `Khatar - Added: ${formatNumber(
                rangeStock.khatar_total
              )}kg, Sold: ${formatNumber(rangeSoldQuantities.khatar)} L`,
            },
            {
              Summary: `Mattho Rajbhog - Added: ${formatNumber(
                rangeStock.mattho_rajbhog_total
              )} kg, Sold: ${formatNumber(rangeSoldQuantities.mattho_rajbhog)} L`,
            },
            {
              Summary: `Mattho American Nut - Added: ${formatNumber(
                rangeStock.mattho_american_nut_total
              )} kg, Sold: ${formatNumber(rangeSoldQuantities.mattho_american_nut)} L`,
            },
            {
              Summary: `Mattho Kesar Elaichi - Added: ${formatNumber(
                rangeStock.mattho_kesar_elaichi_total
              )} kg, Sold: ${formatNumber(rangeSoldQuantities.mattho_kesar_elaichi)} L`,
            },
            {
              Summary: `Ice Cream Butter Scotch - Added: ${formatNumber(
                rangeStock.ice_cream_butter_scotch_total
              )} kg, Sold: ${formatNumber(rangeSoldQuantities.ice_cream_butter_scotch)} L`,
            },
            {
              Summary: `Ice Cream American Nut - Added: ${formatNumber(
                rangeStock.ice_cream_american_nut_total
              )} kg, Sold: ${formatNumber(rangeSoldQuantities.ice_cream_american_nut)} L`,
            },
            {
              Summary: `Ice Cream Rajbhog - Added: ${formatNumber(
                rangeStock.ice_cream_rajbhog_total
              )} kg, Sold: ${formatNumber(rangeSoldQuantities.ice_cream_rajbhog)} L`,
            },
            {
              Summary: `Ice Cream Chocolate - Added: ${formatNumber(
                rangeStock.ice_cream_chocolate_total
              )} kg, Sold: ${formatNumber(rangeSoldQuantities.ice_cream_chocolate)} L`,
            },
            {
              Summary: `Ice Cream Kesar Badam - Added: ${formatNumber(
                rangeStock.ice_cream_kesar_badam_total
              )} kg, Sold: ${formatNumber(rangeSoldQuantities.ice_cream_kesar_badam)} L`,
            }
          ]
        : [
            { Summary: `Morning: ${formatNumber(stock.morning_milk)} L` },
            { Summary: `Evening: ${formatNumber(stock.evening_milk)} L` },
            {
              Summary: `Delivered: ${formatNumber(
                stock.morning_milk + stock.evening_milk - stock.total_milk
              )} L`,
            },
            { Summary: `Milk Left: ${formatNumber(stock.total_milk)} L` },
            {
              Summary: `Ghee - Added: ${formatNumber(
                stock.ghee
              )} Kg, Sold: ${formatNumber(soldQuantities.ghee)} Kg`,
            },
            {
              Summary: `Butter Milk - Added: ${formatNumber(
                stock.buttermilk
              )} L, Sold: ${formatNumber(soldQuantities.buttermilk)} L`,
            },
            {
              Summary: `Butter - Added: ${formatNumber(
                stock.butter
              )} Kg, Sold: ${formatNumber(soldQuantities.butter)} Kg`,
            },
            {
              Summary: `Cheese - Added: ${formatNumber(
                stock.cheese
              )} Kg, Sold: ${formatNumber(soldQuantities.cheese)} Kg`,
            },
            {
              Summary: `Lassi - Added: ${formatNumber(
                stock.lassi
              )} L, Sold: ${formatNumber(soldQuantities.lassi)} L`,
            },
            {
              Summary: `Paneer - Added: ${formatNumber(
                stock.paneer
              )} Kg, Sold: ${formatNumber(soldQuantities.paneer)} Kg`,
            },
            {
              Summary: `Cow Dung Chhana - Added: ${formatNumber(
                stock.cow_dung_chhana
              )} Nos, Sold: ${formatNumber(
                soldQuantities.cow_dung_chhana
              )} Nos`,
            },
            {
              Summary: `Gomutra Ark - Added: ${formatNumber(
                stock.gomutra_ark
              )} L, Sold: ${formatNumber(soldQuantities.gomutra_ark)} L`,
            },
            {
              Summary: `Nasya Ark - Added: ${formatNumber(
                stock.nasya_ark
              )} (10ml), Sold: ${formatNumber(soldQuantities.nasya_ark)} (10ml)`,
            },
            {
              Summary: `Khatar - Added: ${formatNumber(
                stock.khatar
              )} kg, Sold: ${formatNumber(soldQuantities.khatar)} L`,
            },
            {
              Summary: `Mattho Rajbhog - Added: ${formatNumber(
                stock.mattho_rajbhog
              )} kg, Sold: ${formatNumber(soldQuantities.mattho_rajbhog)} L`,
            },
            {
              Summary: `Mattho American Nut - Added: ${formatNumber(
                stock.mattho_american_nut
              )} kg, Sold: ${formatNumber(soldQuantities.mattho_american_nut)} L`,
            },
            {
              Summary: `Mattho Kesar Elaichi - Added: ${formatNumber(
                stock.mattho_kesar_elaichi
              )} kg, Sold: ${formatNumber(soldQuantities.mattho_kesar_elaichi)} L`,
            },
            {
              Summary: `Ice Cream Butter Scotch - Added: ${formatNumber(
                stock.ice_cream_butter_scotch
              )} kg, Sold: ${formatNumber(soldQuantities.ice_cream_butter_scotch)} L`,
            },
            {
              Summary: `Ice Cream American Nut - Added: ${formatNumber(
                stock.ice_cream_american_nut
              )} kg, Sold: ${formatNumber(soldQuantities.ice_cream_american_nut)} L`,
            },
            {
              Summary: `Ice Cream Rajbhog - Added: ${formatNumber(
                stock.ice_cream_rajbhog
              )} kg, Sold: ${formatNumber(soldQuantities.ice_cream_rajbhog)} L`,
            },
            {
              Summary: `Ice Cream Chocolate - Added: ${formatNumber(
                stock.ice_cream_chocolate
              )} kg, Sold: ${formatNumber(soldQuantities.ice_cream_chocolate)} L`,
            },
            {
              Summary: `Ice Cream Kesar Badam - Added: ${formatNumber(
                stock.ice_cream_kesar_badam
              )} kg, Sold: ${formatNumber(soldQuantities.ice_cream_kesar_badam)} L`,
            }
          ];

    const summaryWS = XLSX.utils.json_to_sheet(summaryData);
    XLSX.utils.book_append_sheet(workbook, summaryWS, "Summary");

    XLSX.writeFile(workbook, "InventoryRecord.xlsx");
  };

  const renderMilkTable = (shiftType) => {
    const filteredRecords = records.filter(
      (item) => item.type === "Milk" && item.shift === shiftType
    );
    const totalQuantity = filteredRecords.reduce(
      (acc, record) => acc + Number(record.quantity),
      0
    );
    const totalDelivered = filteredRecords.reduce(
      (acc, record) => acc + Number(record.deliveredByboy || 0),
      0
    );
    const totalStock = filteredRecords.reduce(
      (acc, record) => acc + Number(record.stock || 0),
      0
    );

    return (
      <Table striped bordered hover responsive className={styles.table}>
        <thead className="table-light">
          <tr>
            <th>Date</th>
            <th>Quantity</th>
            <th>Delivered by Boy</th>
            <th>Stock</th>
          </tr>
        </thead>
        <tbody className="table-light">
          {filteredRecords.map((record, index) => (
            <tr key={index}>
              <td>{formatDisplayDate(record.date)}</td>
              <td>{formatNumber(record.quantity)} Liters</td>
              <td>{formatNumber(record.deliveredByboy) || "N/A"} Liters</td>
              <td>{formatNumber(record.stock) || "-"} Liters</td>
            </tr>
          ))}
        </tbody>
        <tfoot className="table-success">
          <tr>
            <td>
              <strong>Total</strong>
            </td>
            <td>
              <strong>{formatNumber(totalQuantity)} Liters</strong>
            </td>
            <td>
              <strong>{formatNumber(totalDelivered)} Liters</strong>
            </td>
            <td>
              <strong>{formatNumber(totalStock)} Liters</strong>
            </td>
          </tr>
        </tfoot>
      </Table>
    );
  };

  const renderProductSummary = () => {
    const products = [
      {
        name: "Ghee",
        added: startDate && endDate ? rangeStock.ghee_total : stock.ghee,
        sold:
          startDate && endDate ? rangeSoldQuantities.ghee : soldQuantities.ghee,
        unit: "Kg",
      },
      {
        name: "Butter Milk",
        added:
          startDate && endDate ? rangeStock.buttermilk_total : stock.buttermilk,
        sold:
          startDate && endDate
            ? rangeSoldQuantities.buttermilk
            : soldQuantities.buttermilk,
        unit: "L",
      },
      {
        name: "Butter",
        added: startDate && endDate ? rangeStock.butter_total : stock.butter,
        sold:
          startDate && endDate
            ? rangeSoldQuantities.butter
            : soldQuantities.butter,
        unit: "Kg",
      },
      {
        name: "Cheese",
        added: startDate && endDate ? rangeStock.cheese_total : stock.cheese,
        sold:
          startDate && endDate
            ? rangeSoldQuantities.cheese
            : soldQuantities.cheese,
        unit: "Kg",
      },
      {
        name: "Lassi",
        added: startDate && endDate ? rangeStock.lassi_total : stock.lassi,
        sold:
          startDate && endDate
            ? rangeSoldQuantities.lassi
            : soldQuantities.lassi,
        unit: "L",
      },
      {
        name: "Paneer",
        added: startDate && endDate ? rangeStock.paneer_total : stock.paneer,
        sold:
          startDate && endDate
            ? rangeSoldQuantities.paneer
            : soldQuantities.paneer,
        unit: "Kg",
      },
      {
        name: "Cow Dung Chhana",
        added:
          startDate && endDate
            ? rangeStock.cow_dung_chhana_total
            : stock.cow_dung_chhana,
        sold:
          startDate && endDate
            ? rangeSoldQuantities.cow_dung_chhana
            : soldQuantities.cow_dung_chhana,
        unit: "Nos",
      },
      {
        name: "Gomutra Ark",
        added:
          startDate && endDate
            ? rangeStock.gomutra_ark_total
            : stock.gomutra_ark,
        sold:
          startDate && endDate
            ? rangeSoldQuantities.gomutra_ark
            : soldQuantities.gomutra_ark,
        unit: "L",
      },
      {
        name: "Nasya Ark",
        added:
          startDate && endDate ? rangeStock.nasya_ark_total : stock.nasya_ark,
        sold:
          startDate && endDate
            ? rangeSoldQuantities.nasya_ark
            : soldQuantities.nasya_ark,
        unit: "(10ml)",
      },
      {
        name: "Khatar",
        added: startDate && endDate ? rangeStock.khatar_total : stock.khatar,
        sold:
          startDate && endDate
            ? rangeSoldQuantities.khatar
            : soldQuantities.khatar,
        unit: "kg",
      },
      {
        name: "Mattho Rajbhog",
        added: startDate && endDate ? rangeStock.mattho_rajbhog_total : stock.mattho_rajbhog,
        sold: startDate && endDate ? rangeSoldQuantities.mattho_rajbhog : soldQuantities.mattho_rajbhog,
        unit: "kg"
      },
      {
        name: "Mattho American Nut",
        added: startDate && endDate ? rangeStock.mattho_american_nut_total : stock.mattho_american_nut,
        sold: startDate && endDate ? rangeSoldQuantities.mattho_american_nut : soldQuantities.mattho_american_nut,
        unit: "kg"
      },
      {
        name: "Mattho Kesar Elaichi",
        added: startDate && endDate ? rangeStock.mattho_kesar_elaichi_total : stock.mattho_kesar_elaichi,
        sold: startDate && endDate ? rangeSoldQuantities.mattho_kesar_elaichi : soldQuantities.mattho_kesar_elaichi,
        unit: "kg"
      },
      {
        name: "Ice Cream Butter Scotch",
        added: startDate && endDate ? rangeStock.ice_cream_butter_scotch_total : stock.ice_cream_butter_scotch,
        sold: startDate && endDate ? rangeSoldQuantities.ice_cream_butter_scotch : soldQuantities.ice_cream_butter_scotch,
        unit: "kg"
      },
      {
        name: "Ice Cream American Nut",
        added: startDate && endDate ? rangeStock.ice_cream_american_nut_total : stock.ice_cream_american_nut,
        sold: startDate && endDate ? rangeSoldQuantities.ice_cream_american_nut : soldQuantities.ice_cream_american_nut,
        unit: "kg"
      },
      {
        name: "Ice Cream Rajbhog",
        added: startDate && endDate ? rangeStock.ice_cream_rajbhog_total : stock.ice_cream_rajbhog,
        sold: startDate && endDate ? rangeSoldQuantities.ice_cream_rajbhog : soldQuantities.ice_cream_rajbhog,
        unit: "kg"
      },
      {
        name: "Ice Cream Chocolate",
        added: startDate && endDate ? rangeStock.ice_cream_chocolate_total : stock.ice_cream_chocolate,
        sold: startDate && endDate ? rangeSoldQuantities.ice_cream_chocolate : soldQuantities.ice_cream_chocolate,
        unit: "kg"
      },
      {
        name: "Ice Cream Kesar Badam",
        added: startDate && endDate ? rangeStock.ice_cream_kesar_badam_total : stock.ice_cream_kesar_badam,
        sold: startDate && endDate ? rangeSoldQuantities.ice_cream_kesar_badam : soldQuantities.ice_cream_kesar_badam,
        unit: "kg"
      }
    ];

    return (
      <Table striped bordered hover responsive>
        <thead>
          <tr>
            <th>Product</th>
            <th>Available stock</th>
            <th>Quantity Sold</th>
            <th>Today Stock</th>
          </tr>
        </thead>
        <tbody className="table-success">
          {products.map((product, index) => {
            const currentStock = product.added + product.sold;

            return (
              <tr key={index}>
                <td>{product.name}</td>
                <td>
                  {parseFloat(product.added).toFixed(2)} {product.unit}
                </td>
                <td>
                  {parseFloat(product.sold).toFixed(2)} {product.unit}
                </td>
                <td>
                  {parseFloat(currentStock >= 0 ? currentStock : 0).toFixed(2)}{" "}
                  {product.unit}
                </td>
              </tr>
            );
          })}
        </tbody>
      </Table>
    );
  };

  const renderProductTable = (type) => {
    // Convert product type to match our inventory keys
    let propertyName = type.toLowerCase().replace(/ /g, "_");
    
    // Handle special cases for Mattho and Ice Cream
    if (type.includes("Mattho ")) {
      propertyName = type.replace("Mattho ", "").toLowerCase().replace(/ /g, "_");
      propertyName = `mattho_${propertyName}`;
    } else if (type.includes("Ice Cream ")) {
      propertyName = type.replace("Ice Cream ", "").toLowerCase().replace(/ /g, "_");
      propertyName = `ice_cream_${propertyName}`;
    }

    const filteredRecords = records.filter((item) => item.type === type);
    // Set the unit based on product type
    let unit = "L"; // default
    if (
      type === "Ghee" ||
      type === "Butter" ||
      type === "Paneer" ||
      type === "Cheese" ||
      type === "Khatar" ||
      type.includes("Mattho") ||
      type.includes("Ice Cream")
    ) {
      unit = "Kg";
    } else if (type === "Cow Dung Chhana") {
      unit = "Nos";
    } else if (type === "Nasya Ark") {
      unit = "(10ml)";
    }

    // Prepare rows with correct calculations
    let rows = [];
    let prevRemainingStock = null;
    filteredRecords.forEach((record, index) => {
      // Get sold quantity for this specific date and product
      let soldQty = 0;
      if (startDate && endDate) {
        const dateKey = `${record.date}_${propertyName === "butter_milk" ? "buttermilk" : propertyName}`;
        soldQty = rangeDailySoldQuantities[dateKey] || 0;
      } else {
        soldQty = dailySoldQuantities[propertyName === "butter_milk" ? "buttermilk" : propertyName] || 0;
      }
      // Opening stock: for first row, use total stock + sold; for others, use previous row's remaining stock
      let openingStock;
      if (index === 0) {
        openingStock = (parseFloat(record.stock) || 0) + (parseFloat(soldQty) || 0);
      } else {
        openingStock = prevRemainingStock;
      }
      // Add: quantity added
      let addQty = parseFloat(record.quantity) || 0;
      // Sell: soldQty
      // Remaining stock: opening + add - sell
      let remainingStock = (parseFloat(openingStock) || 0) + addQty - (parseFloat(soldQty) || 0);
      prevRemainingStock = remainingStock;
      rows.push({
        date: formatDisplayDate(record.date),
        openingStock,
        addQty,
        sell: soldQty,
        remainingStock
      });
    });

    // Calculate totals
    const totalAdd = rows.reduce((acc, row) => acc + row.addQty, 0);
    const totalSell = rows.reduce((acc, row) => acc + row.sell, 0);
    const totalRemaining = rows.length > 0 ? rows[rows.length - 1].remainingStock : 0;

    return (
      <>
        <h6 className="text-success mb-2">
          Available Stock: {parseFloat(totalRemaining).toFixed(2)} {unit}
        </h6>
        <Table striped bordered hover responsive className={styles.table}>
          <thead className="table-light">
            <tr>
              <th>Date</th>
              <th>Opening Stock/Previous Stock</th>
              <th>Add</th>
              <th>Sell</th>
              <th>Remaining Stock</th>
            </tr>
          </thead>
          <tbody className="table-light">
            {rows.map((row, index) => (
              <tr key={index}>
                <td>{row.date}</td>
                <td>{isNaN(row.openingStock) ? "0.00" : parseFloat(row.openingStock).toFixed(2)} {unit}</td>
                <td>{parseFloat(row.addQty).toFixed(2)} {unit}</td>
                <td>{parseFloat(row.sell).toFixed(2)} {unit}</td>
                <td>{parseFloat(row.remainingStock).toFixed(2)} {unit}</td>
              </tr>
            ))}
          </tbody>
          <tfoot className="table-success">
            <tr>
              <td><strong>Total</strong></td>
              <td></td>
              <td><strong>{parseFloat(totalAdd).toFixed(2)} {unit}</strong></td>
              <td><strong>{parseFloat(totalSell).toFixed(2)} {unit}</strong></td>
              <td><strong>{parseFloat(totalRemaining).toFixed(2)} {unit}</strong></td>
            </tr>
          </tfoot>
        </Table>
      </>
    );
  };

  const renderSummaryTable = () => {
    if (startDate && endDate) {
      return (
        <Table striped bordered hover responsive>
          <thead>
            <tr>
              <th>Morning Shift</th>
              <th>Evening Shift</th>
              <th>All Shift Total</th>
              <th>Milk Left</th>
              <th>Delivered To Retail</th>
            </tr>
          </thead>
          <tbody className="table-success">
            <tr>
              <td>{parseFloat(rangeStock.morning_total).toFixed(2)} Liters</td>
              <td>{parseFloat(rangeStock.evening_total).toFixed(2)} Liters</td>
              <td>
                {parseFloat(rangeStock.all_shift_total).toFixed(2)} Liters
              </td>
              <td>{parseFloat(rangeStock.milk_left).toFixed(2)} Liters</td>
              <td>
                {parseFloat(rangeStock.delivered_total).toFixed(2)} Liters
              </td>
            </tr>
          </tbody>
        </Table>
      );
    } else {
      const allShiftTotal = stock.morning_milk + stock.evening_milk;
      const deliveredTotal = allShiftTotal - stock.total_milk;

      return (
        <Table striped bordered hover responsive>
          <thead>
            <tr>
              <th>Morning Shift</th>
              <th>Evening Shift</th>
              <th>All Shift Total</th>
              <th>Delivered To Retail</th>
              <th>Milk Left After Sell</th>
            </tr>
          </thead>
          <tbody className="table-success">
            <tr>
              <td>{parseFloat(stock.morning_milk).toFixed(2)} Liters</td>
              <td>{parseFloat(stock.evening_milk).toFixed(2)} Liters</td>
              <td>{parseFloat(allShiftTotal).toFixed(2)} Liters</td>
              <td>{parseFloat(deliveredTotal).toFixed(2)} Liters</td>
              <td>{parseFloat(stock.total_milk).toFixed(2)} Liters</td>
            </tr>
          </tbody>
        </Table>
      );
    }
  };

  return (
    <Container className={styles.container}>
      <h3 className={styles.heading}>INVENTORY RECORD</h3>
      <div className={styles.datePickers}>
        <Form.Label>Select Date:</Form.Label>
        <DatePicker
          selected={selectedDate}
          onChange={setSelectedDate}
          className={styles.datePicker}
          dateFormat="dd/MM/yyyy"
        />
        <Form.Label>From:</Form.Label>
        <DatePicker
          selected={startDate}
          onChange={setStartDate}
          className={styles.datePicker}
          dateFormat="dd/MM/yyyy"
          placeholderText="Start Date"
        />
        <Form.Label>To:</Form.Label>
        <DatePicker
          selected={endDate}
          onChange={setEndDate}
          className={styles.datePicker}
          dateFormat="dd/MM/yyyy"
          placeholderText="End Date"
        />
        <Button onClick={fetchInventoryData} className={styles.filterButton}>
          Filter
        </Button>
        <Button onClick={generatePDF} variant="danger" className="ms-2">
          Download PDF
        </Button>
        <Button onClick={generateExcel} variant="success" className="ms-2">
          Download Excel
        </Button>
      </div>

      <h4>Milk Inventory</h4>
      <h5>Morning Shift</h5>
      {renderMilkTable("morning")}
      <h5>Evening Shift</h5>
      {renderMilkTable("evening")}

      <h4 className="py-2">Total Milk Summary</h4>
      {renderSummaryTable()}

      <h4 className="py-2">Product Summary</h4>
      {renderProductSummary()}

      <div className="container-fluid">
        {/* First Row - Ghee and Butter Milk (full width) */}
        <div className="row mt-4">
          <div className="col-12 mb-4">
            <div className="card">
              <div className="card-header bg-light">
                <h4 className="mb-0">Ghee Inventory</h4>
              </div>
              <div className="card-body p-0">
                <div className="table-responsive">
                  {renderProductTable("Ghee")}
                </div>
              </div>
            </div>
          </div>

          <div className="col-12 mb-4">
            <div className="card">
              <div className="card-header bg-light">
                <h4 className="mb-0">Butter Milk Inventory</h4>
              </div>
              <div className="card-body p-0">
                <div className="table-responsive">
                  {renderProductTable("Butter Milk")}
                </div>
              </div>
            </div>
          </div>
        </div>

        {/* Second Row - Mattho variants */}
        <div className="row">
          <div className="col-12 mb-4">
            <div className="card h-100">
              <div className="card-header bg-light">
                <h4 className="mb-0">Mattho Rajbhog Inventory</h4>
              </div>
              <div className="card-body p-0">
                <div className="table-responsive">
                  {renderProductTable("Mattho Rajbhog")}
                </div>
              </div>
            </div>
          </div>

          <div className="col-12 mb-4">
            <div className="card h-100">
              <div className="card-header bg-light">
                <h4 className="mb-0">Mattho American Nut Inventory</h4>
              </div>
              <div className="card-body p-0">
                <div className="table-responsive">
                  {renderProductTable("Mattho American Nut")}
                </div>
              </div>
            </div>
          </div>

          <div className="col-12 mb-4">
            <div className="card h-100">
              <div className="card-header bg-light">
                <h4 className="mb-0">Mattho Kesar Elaichi Inventory</h4>
              </div>
              <div className="card-body p-0">
                <div className="table-responsive">
                  {renderProductTable("Mattho Kesar Elaichi")}
                </div>
              </div>
            </div>
          </div>
        </div>

        {/* Third Row - Ice Cream variants */}
        <div className="row">
          <div className="col-12 mb-4">
            <div className="card h-100">
              <div className="card-header bg-light">
                <h4 className="mb-0">Ice Cream Butter Scotch Inventory</h4>
              </div>
              <div className="card-body p-0">
                <div className="table-responsive">
                  {renderProductTable("Ice Cream Butter Scotch")}
                </div>
              </div>
            </div>
          </div>

          <div className="col-12 mb-4">
            <div className="card h-100">
              <div className="card-header bg-light">
                <h4 className="mb-0">Ice Cream American Nut Inventory</h4>
              </div>
              <div className="card-body p-0">
                <div className="table-responsive">
                  {renderProductTable("Ice Cream American Nut")}
                </div>
              </div>
            </div>
          </div>

          <div className="col-12 mb-4">
            <div className="card h-100">
              <div className="card-header bg-light">
                <h4 className="mb-0">Ice Cream Rajbhog Inventory</h4>
              </div>
              <div className="card-body p-0">
                <div className="table-responsive">
                  {renderProductTable("Ice Cream Rajbhog")}
                </div>
              </div>
            </div>
          </div>

          <div className="col-12 mb-4">
            <div className="card h-100">
              <div className="card-header bg-light">
                <h4 className="mb-0">Ice Cream Chocolate Inventory</h4>
              </div>
              <div className="card-body p-0">
                <div className="table-responsive">
                  {renderProductTable("Ice Cream Chocolate")}
                </div>
              </div>
            </div>
          </div>

          <div className="col-12 mb-4">
            <div className="card h-100">
              <div className="card-header bg-light">
                <h4 className="mb-0">Ice Cream Kesar Badam Inventory</h4>
              </div>
              <div className="card-body p-0">
                <div className="table-responsive">
                  {renderProductTable("Ice Cream Kesar Badam")}
                </div>
              </div>
            </div>
          </div>
        </div>

        {/* Fourth Row - Lassi and Paneer */}
        <div className="row">
          <div className="col-12 mb-4">
            <div className="card h-100">
              <div className="card-header bg-light">
                <h4 className="mb-0">Lassi Inventory</h4>
              </div>
              <div className="card-body p-0">
                <div className="table-responsive">
                  {renderProductTable("Lassi")}
                </div>
              </div>
            </div>
          </div>

          <div className="col-12 mb-4">
            <div className="card h-100">
              <div className="card-header bg-light">
                <h4 className="mb-0">Paneer Inventory</h4>
              </div>
              <div className="card-body p-0">
                <div className="table-responsive">
                  {renderProductTable("Paneer")}
                </div>
              </div>
            </div>
          </div>
        </div>

        {/* Fifth Row - Cow Dung Chhana and Gomutra Ark */}
        <div className="row">
          <div className="col-12 mb-4">
            <div className="card h-100">
              <div className="card-header bg-light">
                <h4 className="mb-0">Cow Dung Chhana Inventory</h4>
              </div>
              <div className="card-body p-0">
                <div className="table-responsive">
                  {renderProductTable("Cow Dung Chhana")}
                </div>
              </div>
            </div>
          </div>

          <div className="col-12 mb-4">
            <div className="card h-100">
              <div className="card-header bg-light">
                <h4 className="mb-0">Gomutra Ark Inventory</h4>
              </div>
              <div className="card-body p-0">
                <div className="table-responsive">
                  {renderProductTable("Gomutra Ark")}
                </div>
              </div>
            </div>
          </div>
        </div>

        {/* Sixth Row - Nasya Ark and Khatar */}
        <div className="row">
          <div className="col-12 mb-4">
            <div className="card h-100">
              <div className="card-header bg-light">
                <h4 className="mb-0">Nasya Ark Inventory</h4>
              </div>
              <div className="card-body p-0">
                <div className="table-responsive">
                  {renderProductTable("Nasya Ark")}
                </div>
              </div>
            </div>
          </div>

          <div className="col-12 mb-4">
            <div className="card h-100">
              <div className="card-header bg-light">
                <h4 className="mb-0">Khatar Inventory</h4>
              </div>
              <div className="card-body p-0">
                <div className="table-responsive">
                  {renderProductTable("Khatar")}
                </div>
              </div>
            </div>
          </div>
        </div>

        {/* Seventh Row - Butter and Cheese */}
        <div className="row justify-content-center">
          <div className="col-12 mb-4">
            <div className="card">
              <div className="card-header bg-light">
                <h4 className="mb-0">Butter Inventory</h4>
              </div>
              <div className="card-body p-0">
                <div className="table-responsive">
                  {renderProductTable("Butter")}
                </div>
              </div>
            </div>
          </div>

                    <div className="col-12 mb-4">
            <div className="card">
              <div className="card-header bg-light">
                <h4 className="mb-0">Cheese Inventory</h4>
              </div>
              <div className="card-body p-0">
                <div className="table-responsive">
                  {renderProductTable("Cheese")}
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>
    </Container>
  );
};

export default InventoryRecord;