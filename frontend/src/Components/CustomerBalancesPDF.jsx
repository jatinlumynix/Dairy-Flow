import React from 'react';
import { Page, Text, View, Document, StyleSheet } from '@react-pdf/renderer';

// Create styles
const styles = StyleSheet.create({
  page: {
    padding: 30,
    fontSize: 10
  },
  header: {
    marginBottom: 20,
    textAlign: 'center'
  },
  title: {
    fontSize: 18,
    marginBottom: 5
  },
  date: {
    fontSize: 12,
    marginBottom: 10
  },
  table: {
    display: "table",
    width: "100%",
    borderStyle: "solid",
    borderWidth: 1,
    borderRightWidth: 0,
    borderBottomWidth: 0
  },
  tableRow: {
    margin: "auto",
    flexDirection: "row"
  },
  tableColHeader: {
    width: "100%",
    borderStyle: "solid",
    borderWidth: 1,
    borderLeftWidth: 0,
    borderTopWidth: 0,
    backgroundColor: '#f5f5f5'
  },
  tableCol: {
    width: "100%",
    borderStyle: "solid",
    borderWidth: 1,
    borderLeftWidth: 0,
    borderTopWidth: 0
  },
  tableCellHeader: {
    margin: 5,
    fontSize: 10,
    fontWeight: 'bold'
  },
  tableCell: {
    margin: 5,
    fontSize: 9
  },
  footer: {
    position: 'absolute',
    bottom: 30,
    left: 0,
    right: 0,
    textAlign: 'center',
    fontSize: 8,
    color: '#666'
  }
});

// Format currency
const formatCurrency = (value) => {
  const num = Number(value);
  if (isNaN(num)) return '₹0.00';
  return `₹${num.toFixed(2)}`;
};

// Create Document Component
const CustomerBalancesPDF = ({ customers }) => (
  <Document>
    <Page size="A4" style={styles.page} orientation="landscape">
      <View style={styles.header}>
        <Text style={styles.title}>Customer Balances Report</Text>
        <Text style={styles.date}>Generated on: {new Date().toLocaleDateString()}</Text>
      </View>

      <View style={styles.table}>
        {/* Table Header */}
        <View style={styles.tableRow}>
          <View style={[styles.tableColHeader, { width: '8%' }]}>
            <Text style={styles.tableCellHeader}>ID</Text>
          </View>
          <View style={[styles.tableColHeader, { width: '20%' }]}>
            <Text style={styles.tableCellHeader}>Name</Text>
          </View>
          <View style={[styles.tableColHeader, { width: '12%' }]}>
            <Text style={styles.tableCellHeader}>Phone</Text>
          </View>
          <View style={[styles.tableColHeader, { width: '12%' }]}>
            <Text style={styles.tableCellHeader}>Total Billed</Text>
          </View>
          <View style={[styles.tableColHeader, { width: '12%' }]}>
            <Text style={styles.tableCellHeader}>Total Paid</Text>
          </View>
          <View style={[styles.tableColHeader, { width: '12%' }]}>
            <Text style={styles.tableCellHeader}>Outstanding</Text>
          </View>
          <View style={[styles.tableColHeader, { width: '12%' }]}>
            <Text style={styles.tableCellHeader}>Last Invoice</Text>
          </View>
          <View style={[styles.tableColHeader, { width: '12%' }]}>
            <Text style={styles.tableCellHeader}>Last Payment</Text>
          </View>
        </View>

        {/* Table Rows */}
        {customers.map((customer, index) => {
          const balance = customer.current_balance;
          const isPositiveBalance = balance < 0;
          const displayBalance = Math.abs(balance);

          return (
            <View style={styles.tableRow} key={index}>
              <View style={[styles.tableCol, { width: '8%' }]}>
                <Text style={styles.tableCell}>{customer.customer_id}</Text>
              </View>
              <View style={[styles.tableCol, { width: '20%' }]}>
                <Text style={styles.tableCell}>{customer.name}</Text>
              </View>
              <View style={[styles.tableCol, { width: '12%' }]}>
                <Text style={styles.tableCell}>{customer.phone}</Text>
              </View>
              <View style={[styles.tableCol, { width: '12%' }]}>
                <Text style={styles.tableCell}>{formatCurrency(customer.total_billed)}</Text>
              </View>
              <View style={[styles.tableCol, { width: '12%' }]}>
                <Text style={styles.tableCell}>{formatCurrency(customer.total_paid)}</Text>
              </View>
              <View style={[styles.tableCol, { width: '12%' }]}>
                <Text style={styles.tableCell}>
                  {isPositiveBalance ? `+${formatCurrency(displayBalance)}` : formatCurrency(displayBalance)}
                </Text>
              </View>
              <View style={[styles.tableCol, { width: '12%' }]}>
                <Text style={styles.tableCell}>
                  {customer.last_invoice_amount ? formatCurrency(customer.last_invoice_amount) : 'N/A'}
                </Text>
              </View>
              <View style={[styles.tableCol, { width: '12%' }]}>
                <Text style={styles.tableCell}>
                  {customer.last_payment_date ? new Date(customer.last_payment_date).toLocaleDateString() : 'N/A'}
                </Text>
              </View>
            </View>
          );
        })}
      </View>

      <View style={styles.footer}>
        <Text>Generated by Milk Management System</Text>
      </View>
    </Page>
  </Document>
);

export default CustomerBalancesPDF;