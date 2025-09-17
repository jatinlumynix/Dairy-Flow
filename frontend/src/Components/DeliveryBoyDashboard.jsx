import React from "react";
import { Outlet } from "react-router-dom";

const DeliveryBoyDashboard = () => {
  return (
    <div className="delivery-boy-dashboard">
      <div className="dashboard-content">
        <Outlet /> {/* This renders the nested routes */}
      </div>
    </div>
  );
};

export default DeliveryBoyDashboard;