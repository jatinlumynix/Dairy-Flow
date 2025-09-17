import React, { useState, useEffect } from "react";
import { FaEdit, FaTrash } from "react-icons/fa";
import axios from "axios";
import { toast, ToastContainer } from "react-toastify";
import "react-toastify/dist/ReactToastify.css";
import styles from "./Customersdata.module.css";

const Customerdata = () => {
  const [customers, setCustomers] = useState([]);
  const [filteredCustomers, setFilteredCustomers] = useState([]);
  const [shifts, setShifts] = useState(["Morning", "Evening"]);
  const [deliveryTypes] = useState(["daily", "alternative"]);
  const [deliveryBoys, setDeliveryBoys] = useState([]);
  const [allDeliveryBoys, setAllDeliveryBoys] = useState([]);
  const [selectedShift, setSelectedShift] = useState("All Shifts");
  const [selectedDeliveryBoy, setSelectedDeliveryBoy] = useState("All Delivery Boys");
  const [editingId, setEditingId] = useState(null);
  const [editData, setEditData] = useState({});
  const [statusOptions] = useState(["Active", "Inactive"]);
  const [searchTermId, setSearchTermId] = useState("");
  const [searchTermPhone, setSearchTermPhone] = useState("");

  useEffect(() => {
    fetchCustomers();
    fetchAllDeliveryBoys();
  }, []);

  useEffect(() => {
    applyFilters();
  }, [searchTermId, searchTermPhone, selectedShift, selectedDeliveryBoy, customers]);

  const fetchCustomers = async () => {
    try {
      const response = await axios.get(`${import.meta.env.VITE_API_BASE_URL}/api/customer/all`);
      console.log(response.data.data)
      if (response.data.success) {
        setCustomers(response.data.data);
      }
    } catch (error) {
      console.error("Error fetching customers:", error);
      toast.error("Failed to fetch customers");
    }
  };

  const fetchAllDeliveryBoys = async () => {
    try {
      const response = await axios.get(`${import.meta.env.VITE_API_BASE_URL}/api/deliveryboy/all`);
      console.log(response.data.data)
      if (response.data.success) {
        setAllDeliveryBoys(response.data.data);
      }
    } catch (error) {
      console.error("Error fetching all delivery boys:", error);
      toast.error("Failed to fetch delivery boys");
    }
  };

  const fetchDeliveryBoys = async (shift) => {
    try {
      const response = await axios.get(`${import.meta.env.VITE_API_BASE_URL}/api/deliveryboy/shift/${shift}`);

      if (response.data.success) {
        setDeliveryBoys(response.data.data);
      }
    } catch (error) {
      console.error("Error fetching delivery boys:", error);
      toast.error(`Failed to fetch delivery boys for ${shift} shift`);
    }
  };

  const handleShiftChange = (e) => {
    const shift = e.target.value;
    setSelectedShift(shift);
    setSelectedDeliveryBoy("All Delivery Boys");
    setDeliveryBoys([]);

    if (shift !== "All Shifts") {
      fetchDeliveryBoys(shift);
    }
  };

  const handleDeliveryBoyChange = (e) => {
    const deliveryBoy = e.target.value;
    setSelectedDeliveryBoy(deliveryBoy);
  };

  const applyFilters = () => {
    let result = [...customers];

    if (selectedShift !== "All Shifts") {
      result = result.filter((cust) => cust.shift === selectedShift);
    }

    if (selectedDeliveryBoy !== "All Delivery Boys" && selectedShift !== "All Shifts") {
      result = result.filter((cust) => cust.delivery_boy === selectedDeliveryBoy);
    }

    if (searchTermId) {
      result = result.filter((cust) => {
        const customerId = cust.customer_id ? cust.customer_id.toString() : "";
        return customerId === searchTermId;
      });
    }

    if (searchTermPhone) {
      result = result.filter((cust) => cust.phone && cust.phone.toString().includes(searchTermPhone));
    }

    // Sort by customer_id in ascending order
    result.sort((a, b) => {
      const idA = parseInt(a.customer_id) || 0;
      const idB = parseInt(b.customer_id) || 0;
      return idA - idB;
    });

    setFilteredCustomers(result);
  };

  const handleEdit = (id) => {
    setEditingId(id);
    const customerToEdit = customers.find((cust) => cust.id === id);
    setEditData({
      ...customerToEdit,
      status: customerToEdit.status || "Active",
      milkvalue: customerToEdit.milkvalue || 1 // Default to 1 if not set
    });
    
    if (customerToEdit.shift) {
      fetchDeliveryBoys(customerToEdit.shift);
    }
  };

  const handleChange = (e) => {
    const { name, value } = e.target;
    let updatedData = { ...editData, [name]: value };

    // Auto-calculate milk_requirement if bottle_500ml or bottle_1l changes
    if (name === "bottle_500ml" || name === "bottle_1l") {
      const bottle_500ml = name === "bottle_500ml" ? Number(value) : Number(updatedData.bottle_500ml) || 0;
      const bottle_1l = name === "bottle_1l" ? Number(value) : Number(updatedData.bottle_1l) || 0;
      updatedData.milk_requirement = (bottle_500ml * 0.5) + (bottle_1l * 1);
    }

    if (name === "shift" && value !== editData.shift) {
      fetchDeliveryBoys(value);
    }

    setEditData(updatedData);
  };

  const handleSave = async () => {
    try {
      const response = await axios.put(
        `${import.meta.env.VITE_API_BASE_URL}/api/customer/update/${editingId}`,
        editData
      );
      
      if (response.data.success) {
        toast.success("Customer updated successfully");
        fetchCustomers();
        setEditingId(null);
      } else {
        toast.error(response.data.message || "Failed to update customer");
      }
    } catch (error) {
      console.error("Error updating customer:", error);
      toast.error(error.response?.data?.message || "Failed to update customer");
    }
  };

  const handleCancelEdit = () => {
    setEditingId(null);
  };

  // Function to get display text for milk value
  const getMilkValueText = (value) => {
    return value === 2 ? "Milk 2" : "Milk 1";
  };

  return (
    <>
      <ToastContainer
        position="top-right"
        autoClose={5000}
        hideProgressBar={false}
        newestOnTop={false}
        closeOnClick
        rtl={false}
        pauseOnFocusLoss
        draggable
        pauseOnHover
        theme="light"
      />
      <div className={styles.tableContainer}>
        <div className={styles.headerRow}>
          <h2 className={styles.title}>Customer Data</h2>
          <div className={styles.filterContainer}>
            <select
              className={styles.btnd}
              value={selectedShift}
              onChange={handleShiftChange}
            >
              <option>All Shifts</option>
              {shifts.map((shift) => (
                <option key={shift}>{shift}</option>
              ))}
            </select>
            <select
              value={selectedDeliveryBoy}
              onChange={handleDeliveryBoyChange}
              disabled={selectedShift === "All Shifts"}
              className={styles.btnd}
            >
              <option>All Delivery Boys</option>
              {deliveryBoys.map((boy) => (
                <option key={boy.id} value={boy.name}>
                  {boy.name}
                </option>
              ))}
            </select>
            <input
              type="text"
              placeholder="Search by Customer ID"
              value={searchTermId}
              onChange={(e) => setSearchTermId(e.target.value)}
              className={styles.searchInput}
            />
            <input
              type="text"
              placeholder="Search by Phone"
              value={searchTermPhone}
              onChange={(e) => setSearchTermPhone(e.target.value)}
              className={styles.searchInput}
            />
          </div>
        </div>
        <div className={styles.tableWrapper}>
          <table className="table table-hover">
            <thead className="table">
              <tr>
                <th>Customer ID</th>
                <th>Name</th>
                <th>Address</th>
                <th>Phone</th>
                <th>Milk (Liters)</th>
                <th>500ml Bottles</th>
                <th>1L Bottles</th>
                <th>Delivery Type</th>
                {selectedShift === "All Shifts" && <th>Shift</th>}
                {selectedShift === "All Shifts" && <th>Delivery Boy</th>}
                <th>Milk Price Type</th>
                <th>Status</th>
                <th>Actions</th>
              </tr>
            </thead>
            <tbody>
              {filteredCustomers.map((customer) => (
                <tr key={customer.id}>
                  <td>{customer.customer_id}</td>
                  <td>
                    {editingId === customer.id ? (
                      <input
                        type="text"
                        name="name"
                        value={editData.name || ""}
                        onChange={handleChange}
                        className={styles.editInput}
                      />
                    ) : (
                      customer.name
                    )}
                  </td>
                  <td>
                    {editingId === customer.id ? (
                      <input
                        type="text"
                        name="address"
                        value={editData.address || ""}
                        onChange={handleChange}
                        className={styles.editInput}
                      />
                    ) : (
                      customer.address
                    )}
                  </td>
                  <td>
                    {editingId === customer.id ? (
                      <input
                        type="text"
                        name="phone"
                        value={editData.phone || ""}
                        onChange={handleChange}
                        className={styles.editInput}
                      />
                    ) : (
                      customer.phone
                    )}
                  </td>
                  <td>
                    {editingId === customer.id ? (
                      <input
                        type="number"
                        name="milk_requirement"
                        value={
                          (Number(editData.bottle_500ml) || 0) * 0.5 + (Number(editData.bottle_1l) || 0) * 1
                        }
                        readOnly
                        className={styles.editInput}
                      />
                    ) : (
                      customer.milk_requirement
                    )}
                  </td>
                  <td>
                    {editingId === customer.id ? (
                      <input
                        type="number"
                        name="bottle_500ml"
                        value={editData.bottle_500ml || ""}
                        onChange={handleChange}
                        className={styles.editInput}
                      />
                    ) : (
                      customer.bottle_500ml
                    )}
                  </td>
                  <td>
                    {editingId === customer.id ? (
                      <input
                        type="number"
                        name="bottle_1l"
                        value={editData.bottle_1l || ""}
                        onChange={handleChange}
                        className={styles.editInput}
                      />
                    ) : (
                      customer.bottle_1l
                    )}
                  </td>
                  <td>
                    {editingId === customer.id ? (
                      <select
                        name="delivery_type"
                        value={editData.delivery_type || "daily"}
                        onChange={handleChange}
                        className={styles.editSelect}
                      >
                        {deliveryTypes.map((type) => (
                          <option key={type} value={type}>
                            {type.charAt(0).toUpperCase() + type.slice(1)}
                          </option>
                        ))}
                      </select>
                    ) : (
                      customer.delivery_type
                    )}
                  </td>
                  {selectedShift === "All Shifts" && (
                    <td>
                      {editingId === customer.id ? (
                        <select
                          name="shift"
                          value={editData.shift || "Morning"}
                          onChange={handleChange}
                          className={styles.editSelect}
                        >
                          {shifts.map((shift) => (
                            <option key={shift} value={shift}>
                              {shift}
                            </option>
                          ))}
                        </select>
                      ) : (
                        customer.shift
                      )}
                    </td>
                  )}
                  {selectedShift === "All Shifts" && (
                    <td>
                      {editingId === customer.id ? (
                        <select
                          name="delivery_boy"
                          value={editData.delivery_boy || ""}
                          onChange={handleChange}
                          className={styles.editSelect}
                        >
                          <option value="">Select Delivery Boy</option>
                          {allDeliveryBoys
                            .filter((boy) => boy.shift === editData.shift)
                            .map((boy) => (
                              <option key={boy.id} value={boy.name}>
                                {boy.name}
                              </option>
                            ))}
                        </select>
                      ) : (
                        customer.delivery_boy
                      )}
                    </td>
                  )}
                  <td>
                    {editingId === customer.id ? (
                      <select
                        name="milkvalue"
                        value={editData.milkvalue ? String(editData.milkvalue) : "1"}
                        onChange={handleChange}
                        className={styles.editSelect}
                      >
                        <option value="1">Milk 1</option>
                        <option value="2">Milk 2</option>
                      </select>
                    ) : (
                      getMilkValueText(customer.milkvalue)
                    )}
                  </td>
                  <td>
                    {editingId === customer.id ? (
                      <select
                        name="status"
                        value={editData.status || "Active"}
                        onChange={handleChange}
                        className={styles.editSelect}
                      >
                        {statusOptions.map((status) => (
                          <option key={status} value={status}>
                            {status}
                          </option>
                        ))}
                      </select>
                    ) : (
                      customer.status || "Active"
                    )}
                  </td>
                  <td>
                    {editingId === customer.id ? (
                      <div className={styles.editActions}>
                        <button className="btn btn-success btn-sm" onClick={handleSave}>
                          Save
                        </button>
                        <button className="btn btn-secondary btn-sm ms-1" onClick={handleCancelEdit}>
                          Cancel
                        </button>
                      </div>
                    ) : (
                      <FaEdit
                        className="mx-2 text-warning fw-bold fs-6"
                        onClick={() => handleEdit(customer.id)}
                        style={{ cursor: "pointer" }}
                      />
                    )}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </>
  );
};

export default Customerdata;