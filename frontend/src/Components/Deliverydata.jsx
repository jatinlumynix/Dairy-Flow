import React, { useState, useEffect } from "react";
import styles from "./Deliverydata.module.css";
import { Table, Button, Form, InputGroup, Modal } from "react-bootstrap";
import { toast } from "react-toastify";
import { Eye, EyeOff } from "lucide-react";

const Deliverydata = () => {
  const API_BASE_URL = import.meta.env.VITE_API_BASE_URL;
  const [data, setData] = useState([]);
  const [editId, setEditId] = useState(null);
  const [editData, setEditData] = useState({
    name: "",
    address: "",
    phone: "",
    shift: "",
    password: "",
  });
  const [showPassword, setShowPassword] = useState({});
  const [showUpdateModal, setShowUpdateModal] = useState(false);
  const [updateInfo, setUpdateInfo] = useState({
    oldName: "",
    newName: "",
    shift: "",
    affectedCustomers: 0,
  });

  // Fetch all delivery boys
  useEffect(() => {
    fetchDeliveryBoys();
  }, []);

  const fetchDeliveryBoys = async () => {
    try {
      const response = await fetch(`${API_BASE_URL}/api/deliveryboy/all`);
      const result = await response.json();

      if (result.success) {
        setData(result.data);
        // Initialize showPassword state
        const passwordState = {};
        result.data.forEach((row) => {
          passwordState[row.id] = false;
        });
        setShowPassword(passwordState);
      } else {
        toast.error("Failed to fetch data");
      }
    } catch (error) {
      toast.error("Error fetching data");
      console.error("Fetch error:", error);
    }
  };

  // Handle Edit Click
  const handleEdit = (id) => {
    const rowData = data.find((row) => row.id === id);
    setEditId(id);
    setEditData({ ...rowData });
  };

  // Handle Save Click
  const handleSave = async (id) => {
    try {
      const originalData = data.find((row) => row.id === id);
      const isNameChanged = originalData.name !== editData.name;

      const response = await fetch(
        `${API_BASE_URL}/api/deliveryboy/update/${id}`,
        {
          method: "PUT",
          headers: {
            "Content-Type": "application/json",
          },
          body: JSON.stringify(editData),
        }
      );

      const result = await response.json();
      if (result.success) {
        if (isNameChanged) {
          setUpdateInfo({
            oldName: originalData.name,
            newName: editData.name,
            shift: editData.shift,
            affectedCustomers: 0,
          });
          setShowUpdateModal(true);
        } else {
          toast.success("Delivery boy updated successfully");
          setEditId(null);
          fetchDeliveryBoys();
        }
      } else {
        toast.error(result.message || "Update failed");
      }
    } catch (error) {
      toast.error("Failed to update");
      console.error("Update error:", error);
    }
  };

  // Confirm customer updates
  const confirmCustomerUpdates = async () => {
    try {
      const response = await fetch(
        `${API_BASE_URL}/api/customer/update-delivery-boy`,
        {
          method: "PUT",
          headers: {
            "Content-Type": "application/json",
          },
          body: JSON.stringify({
            oldName: updateInfo.oldName,
            newName: updateInfo.newName,
            shift: updateInfo.shift,
          }),
        }
      );

      const result = await response.json();
      if (result.success) {
        toast.success(
          `Delivery boy and ${result.affectedRows} customer(s) updated successfully`
        );
        setShowUpdateModal(false);
        setEditId(null);
        fetchDeliveryBoys();
      } else {
        toast.error(result.message || "Customer update failed");
      }
    } catch (error) {
      toast.error("Failed to update customers");
      console.error("Customer update error:", error);
    }
  };

  // Handle Input Change
  const handleChange = (e) => {
    setEditData({ ...editData, [e.target.name]: e.target.value });
  };

  // Toggle password visibility
  const togglePasswordVisibility = (id) => {
    setShowPassword((prev) => ({
      ...prev,
      [id]: !prev[id],
    }));
  };

  // Filter data based on shift
  const morningShift = data.filter(
    (row) => row.shift.toLowerCase() === "morning"
  );
  const eveningShift = data.filter(
    (row) => row.shift.toLowerCase() === "evening"
  );

  return (
    <div className={styles.container}>
      {/* Update Confirmation Modal */}
      <Modal show={showUpdateModal} onHide={() => setShowUpdateModal(false)}>
        <Modal.Header closeButton>
          <Modal.Title>Update Customers</Modal.Title>
        </Modal.Header>
        <Modal.Body>
          <p>
            You've changed the delivery boy's name from{" "}
            <strong>{updateInfo.oldName}</strong> to{" "}
            <strong>{updateInfo.newName}</strong>.
          </p>
          <p>
            Do you want to update all customers assigned to{" "}
            <strong>{updateInfo.oldName}</strong> in the{" "}
            <strong>{updateInfo.shift}</strong> shift?
          </p>
        </Modal.Body>
        <Modal.Footer>
          <Button
            variant="secondary"
            onClick={() => {
              setShowUpdateModal(false);
              toast.success("Delivery boy updated (customers not updated)");
              setEditId(null);
              fetchDeliveryBoys();
            }}
          >
            No, Keep Customers As Is
          </Button>
          <Button variant="primary" onClick={confirmCustomerUpdates}>
            Yes, Update All Customers
          </Button>
        </Modal.Footer>
      </Modal>

      {/* Morning Shift Table */}
      <h4 className="text-start">Morning Shift</h4>
      <div className={styles["table-container"]}>
        <Table striped bordered hover responsive>
          <thead className="table-warning">
            <tr>
              <th>Name</th>
              <th>Address</th>
              <th>Phone</th>
              <th>Password</th>
              <th>Edit</th>
            </tr>
          </thead>
          <tbody>
            {morningShift.map((row) => (
              <tr key={row.id}>
                <td>
                  {editId === row.id ? (
                    <Form.Control
                      type="text"
                      name="name"
                      value={editData.name}
                      onChange={handleChange}
                    />
                  ) : (
                    row.name
                  )}
                </td>
                <td>
                  {editId === row.id ? (
                    <Form.Control
                      type="text"
                      name="address"
                      value={editData.address}
                      onChange={handleChange}
                    />
                  ) : (
                    row.address
                  )}
                </td>
                <td>
                  {editId === row.id ? (
                    <Form.Control
                      type="text"
                      name="phone"
                      value={editData.phone}
                      onChange={handleChange}
                    />
                  ) : (
                    row.phone
                  )}
                </td>
                <td className="w-25">
                  {editId === row.id ? (
                    <Form.Control
                      type="password"
                      name="password"
                      value={editData.password}
                      onChange={handleChange}
                      placeholder="Leave blank to keep current"
                    />
                  ) : (
                    <InputGroup>
                      <Form.Control
                        type={showPassword[row.id] ? "text" : "password"}
                        value={row.password}
                        readOnly
                        className="bg-light"
                      />
                      <Button
                        variant="outline-secondary"
                        onClick={() => togglePasswordVisibility(row.id)}
                      >
                        {showPassword[row.id] ? (
                          <EyeOff size={16} />
                        ) : (
                          <Eye size={16} />
                        )}
                      </Button>
                    </InputGroup>
                  )}
                </td>
                <td>
                  {editId === row.id ? (
                    <Button
                      variant="success"
                      size="sm"
                      onClick={() => handleSave(row.id)}
                    >
                      Save
                    </Button>
                  ) : (
                    <Button
                      variant="primary"
                      size="sm"
                      onClick={() => handleEdit(row.id)}
                    >
                      Edit
                    </Button>
                  )}
                </td>
              </tr>
            ))}
          </tbody>
        </Table>
      </div>

      {/* Evening Shift Table */}
      <h4 className="mt-5 text-start">Evening Shift</h4>
      <div className={styles["table-container"]}>
        <Table striped bordered hover responsive>
          <thead className="table-warning">
            <tr>
              <th>Name</th>
              <th>Address</th>
              <th>Phone</th>
              <th>Password</th>
              <th>Edit</th>
            </tr>
          </thead>
          <tbody>
            {eveningShift.map((row) => (
              <tr key={row.id}>
                <td>
                  {editId === row.id ? (
                    <Form.Control
                      type="text"
                      name="name"
                      value={editData.name}
                      onChange={handleChange}
                    />
                  ) : (
                    row.name
                  )}
                </td>
                <td>
                  {editId === row.id ? (
                    <Form.Control
                      type="text"
                      name="address"
                      value={editData.address}
                      onChange={handleChange}
                    />
                  ) : (
                    row.address
                  )}
                </td>
                <td>
                  {editId === row.id ? (
                    <Form.Control
                      type="text"
                      name="phone"
                      value={editData.phone}
                      onChange={handleChange}
                    />
                  ) : (
                    row.phone
                  )}
                </td>
                <td className="w-25">
                  {editId === row.id ? (
                    <Form.Control
                      type="password"
                      name="password"
                      value={editData.password}
                      onChange={handleChange}
                      placeholder="Leave blank to keep current"
                    />
                  ) : (
                    <InputGroup>
                      <Form.Control
                        type={showPassword[row.id] ? "text" : "password"}
                        value={row.password}
                        readOnly
                        className="bg-light"
                      />
                      <Button
                        variant="outline-secondary"
                        onClick={() => togglePasswordVisibility(row.id)}
                      >
                        {showPassword[row.id] ? (
                          <EyeOff size={16} />
                        ) : (
                          <Eye size={16} />
                        )}
                      </Button>
                    </InputGroup>
                  )}
                </td>
                <td>
                  {editId === row.id ? (
                    <Button
                      variant="success"
                      size="sm"
                      onClick={() => handleSave(row.id)}
                    >
                      Save
                    </Button>
                  ) : (
                    <Button
                      variant="primary"
                      size="sm"
                      onClick={() => handleEdit(row.id)}
                    >
                      Edit
                    </Button>
                  )}
                </td>
              </tr>
            ))}
          </tbody>
        </Table>
      </div>
    </div>
  );
};

export default Deliverydata;
