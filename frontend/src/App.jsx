import "bootstrap/dist/css/bootstrap.min.css";
import "./App.css";
import {
  BrowserRouter as Router,
  Routes,
  Route,
  Navigate,
} from "react-router-dom";
import AdminLogin from "./Components/AdminLogin";
import AdminDashboard from "./Components/AdminDashboard";
import Dashboard from "./Components/Dashboard";
import AddDelieveryboy from "./Components/AddDelieveryboy";
import RetailSell from "./Components/RetailSell";
import InventoryRecord from "./Components/InventoryRecord";
import AddPrice from "./Components/AddPrice";
import Customerdata from "./Components/Customersdata";
import AddCustomer from "./Components/Customers";

import Deliverydata from "./Components/Deliverydata";
import DailyReport from "./Components/DailyReport";
import SellsRecord from "./Components/SellsRecord";

import ProtectedRoute from "./Components/ProtectedRoute";
import Milkinventory from "./Components/Milkinventory";
import Productinventory from "./Components/Productinventory";
import PendingPayments from "./Components/PendingPayments";
import InvoiceListPage from "./Components/InvoiceListPage";

import CustomerInvoiceHistory from "./Components/CustomerInvoiceHistory";
import GenerateInvoicePage from "./Components/GenerateInvoicePage";
// import InvoiceDetailsPage from "./Components/CustomerInvoiceDetail";
import PaymentHistoryPage from "./Components/PaymentHistoryPage";
import DeliveryBoyDashboard from "./Components/DeliveryBoyDashboard";
import DeliveryBoyProtectedRoute from "./Components/DeliveryBoyProtectedRoute";
import DeliveryDashboard from "./Components/Deliveryboy Panel/DeliveryDashboard";
import AdminPayments from "./Components/AdminPayments";
import CustomerInvoiceDetail from "./Components/CustomerInvoiceDetail";
import InvoiceManagement from "./Components/InvoiceManagement";
import DeliveryBoySummary from "./Components/DeliveryBoySummary";

function App() {
  return (
    <Router>
      <Routes>
        {/* Redirect root to Admin Login */}
        <Route path="/" element={<Navigate to="/admin-login" />} />

        {/* Admin Login Page */}
        <Route path="/admin-login" element={<AdminLogin />} />

        {/* Protected Routes */}
        <Route element={<ProtectedRoute />}>
          <Route path="/admin" element={<AdminDashboard />}>
            <Route index element={<Navigate to="dashboard" />} />
            <Route path="dashboard" element={<Dashboard />} />
            <Route path="addcustomer" element={<AddCustomer />} />
            <Route path="customerdata" element={<Customerdata />} />
            <Route path="adddeliveryboy" element={<AddDelieveryboy />} />
            <Route path="deliveryboydata" element={<Deliverydata />} />
            <Route path="dailyreport" element={<DailyReport />} />
            <Route path="retailsell" element={<RetailSell />} />
            <Route path="pending-payments" element={<PendingPayments />} />{" "}
            {/* Updated path */}
            <Route path="productinventory" element={<Productinventory />} />
            <Route path="milkInventory" element={<Milkinventory />} />
            <Route path="Inventoryrecord" element={<InventoryRecord />} />
            <Route path="addprice" element={<AddPrice />} />
            <Route path="sellrecord" element={<SellsRecord />} />
            <Route path="invoice" element={<InvoiceListPage />} />
            <Route path="paymentp" element={<PaymentHistoryPage />} />
            <Route path="adminPayments" element={<AdminPayments/>} />
            <Route path="invoicemanagement" element={<InvoiceManagement/>} />
            <Route path="deliveryboysummary" element={<DeliveryBoySummary/>} />
            <Route
              path="/admin/generate-invoice/:customer_id"
              element={<GenerateInvoicePage />}
            />
            <Route
              path="customer-invoice-history/:customer_id"
              element={<CustomerInvoiceHistory />}
            />
            <Route
              path="invoicedetails/:customer_id"
              element={<CustomerInvoiceDetail />}
            />
          </Route>
        </Route>
        {/* Delivery Boy Routes */}
        <Route
          path="/deliveryboy"
          element={
            <DeliveryBoyProtectedRoute>
              <DeliveryBoyDashboard />
            </DeliveryBoyProtectedRoute>
          }
        >
          <Route index element={<Navigate to="dashboard" />} />
          <Route path="dashboard" element={<DeliveryDashboard />} />
        </Route>

        {/* Catch-All Route for 404 */}
        <Route path="*" element={<Navigate to="/admin-login" replace />} />
      </Routes>
    </Router>
  );
}

export default App;
