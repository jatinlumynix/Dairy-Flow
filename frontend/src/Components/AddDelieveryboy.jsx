import React, { useState } from "react";
import styles from "./AddDelieveryboy.module.css";
import { PlusCircle } from "lucide-react";
import { toast } from "react-toastify";
import "react-toastify/dist/ReactToastify.css";
import { ToastContainer } from "react-toastify";

const AddDelieveryboy = () => {
  const [formData, setFormData] = useState({
    name: "",
    address: "",
    phone: "",
    shift: "Morning",
    password: ""
  });

  const handleChange = (e) => {
    setFormData({ ...formData, [e.target.name]: e.target.value });
  };

  const handleSubmit = async (e) => {
    e.preventDefault();

    // Basic validation
    if (!formData.password) {
      toast.error("Password is required");
      return;
    }

    try {
      const response = await fetch(
       `${import.meta.env.VITE_API_BASE_URL}/api/deliveryboy/register`
,
        {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
          },
          body: JSON.stringify(formData),
        }
      );

      const data = await response.json();

      if (data.success) {
        toast.success(data.message);
        setFormData({ 
          name: "", 
          address: "", 
          phone: "", 
          shift: "Morning",
          password: "" 
        });
      } else {
        toast.error(data.message || "Something went wrong");
      }
    } catch (error) {
      toast.error("Failed to register. Please try again later.");
    }
  };

  return (
    <>
      <ToastContainer position="top-right" autoClose={3000} />
      <div className={styles.formContainer}>
        <h3 className="text-center my-4">ADD DELIVERY BOY</h3>
        <form onSubmit={handleSubmit} className={styles.form}>
          <div className="mb-3">
            <input
              type="text"
              name="name"
              placeholder="Delivery Man Name"
              value={formData.name}
              onChange={handleChange}
              className={`form-control ${styles.inputField}`}
              required
            />
          </div>
          <div className="mb-3">
            <input
              type="text"
              name="address"
              placeholder="Address"
              value={formData.address}
              onChange={handleChange}
              className={`form-control ${styles.inputField}`}
              required
            />
          </div>
          <div className="mb-3">
            <input
              type="tel"
              name="phone"
              placeholder="Phone"
              value={formData.phone}
              onChange={handleChange}
              className={`form-control ${styles.inputField}`}
              required
            />
          </div>
          <div className="mb-3">
            <select
              name="shift"
              value={formData.shift}
              onChange={handleChange}
              className={`form-select bg-white ${styles.inputField}`}
              required
            >
              <option value="Morning">Morning</option>
              <option value="Evening">Evening</option>
              <option value="Both">Both</option>
            </select>
          </div>
          <div className="mb-3">
            <input
              type="password"
              name="password"
              placeholder="Password"
              value={formData.password}
              onChange={handleChange}
              className={`form-control ${styles.inputField}`}
              required
            />
          </div>
          <button
            type="submit"
            className={`btn mt-5 btn-primary ${styles.addButton}`}
          >
            <PlusCircle size={18} className="me-2" /> ADD
          </button>
        </form>
      </div>
    </>
  );
};

export default AddDelieveryboy;