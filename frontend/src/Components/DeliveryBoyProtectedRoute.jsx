// DeliveryBoyProtectedRoute.js
import React from "react";
import { Navigate, Outlet } from "react-router-dom";

const DeliveryBoyProtectedRoute = ({ children }) => {
  const token = localStorage.getItem("deliveryBoyToken");

  if (!token) {
    return <Navigate to="/admin-login" replace />;
  }

  return children ? children : <Outlet />;
};

export default DeliveryBoyProtectedRoute;