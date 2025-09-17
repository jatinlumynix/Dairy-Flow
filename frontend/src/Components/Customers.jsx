import React, { useState, useEffect } from "react";
import styles from "./Customers.module.css";
import axios from "axios";
import { toast, ToastContainer } from "react-toastify";
import "react-toastify/dist/ReactToastify.css";

const AddCustomer = () => {
  const [formData, setFormData] = useState({
    shift: "",
    delivery_type: "",
    delivery_boy: "",
    delivery_boy_morning: "",
    delivery_boy_evening: "",
    name: "",
    address: "",
    phone: "",
    customer_id: "",
    milk_requirement: "",
    milk_requirement_morning: "",
    milk_requirement_evening: "",
    bottle_500ml: "0",
    bottle_1l: "0",
    bottle_500ml_morning: "0",
    bottle_1l_morning: "0",
    bottle_500ml_evening: "0",
    bottle_1l_evening: "0",
    milkvalue: "1" // Default to 1 (regular price)
  });

  const [errors, setErrors] = useState({});
  const [deliveryBoysMorning, setDeliveryBoysMorning] = useState([]);
  const [deliveryBoysEvening, setDeliveryBoysEvening] = useState([]);
  const [deliveryBoys, setDeliveryBoys] = useState([]);

  useEffect(() => {
    const baseUrl = import.meta.env.VITE_API_BASE_URL;

    if (formData.shift === "All Shift") {
      axios.get(`${baseUrl}/api/deliveryboy/shift/Morning`).then((res) => {
        setDeliveryBoysMorning(res.data.success ? res.data.data : []);
      });
      axios.get(`${baseUrl}/api/deliveryboy/shift/Evening`).then((res) => {
        setDeliveryBoysEvening(res.data.success ? res.data.data : []);
      });
    } else if (formData.shift) {
      axios
        .get(`${baseUrl}/api/deliveryboy/shift/${formData.shift}`)
        .then((res) => {
          setDeliveryBoys(res.data.success ? res.data.data : []);
        });
    }
  }, [formData.shift]);

  const validatePhoneNumber = (phone) => {
    // Check if phone is exactly 10 digits and only contains numbers
    const phoneRegex = /^\d{10}$/;
    return phoneRegex.test(phone);
  };

  const handleChange = (e) => {
    const { name, value } = e.target;
    
    // Special handling for phone number field
    if (name === "phone") {
      // Only allow numbers and limit to 10 digits
      const numericValue = value.replace(/\D/g, '').slice(0, 10);
      setFormData((prev) => ({ ...prev, [name]: numericValue }));
      
      // Clear any previous phone error if the field is being edited
      if (errors.phone) {
        setErrors(prev => {
          const newErrors = {...prev};
          delete newErrors.phone;
          return newErrors;
        });
      }
    } else {
      setFormData((prev) => ({ ...prev, [name]: value }));
    }
  };

  const validateBottles = (shiftType = "") => {
    const milkReqField = `milk_requirement${shiftType ? `_${shiftType}` : ""}`;
    const bottle500mlField = `bottle_500ml${shiftType ? `_${shiftType}` : ""}`;
    const bottle1lField = `bottle_1l${shiftType ? `_${shiftType}` : ""}`;

    const milkReq = parseFloat(formData[milkReqField]) || 0;
    const bottle500ml = parseInt(formData[bottle500mlField]) || 0;
    const bottle1l = parseInt(formData[bottle1lField]) || 0;

    const totalFromBottles = bottle500ml * 0.5 + bottle1l;

    if (Math.abs(totalFromBottles - milkReq) > 0.01) {
      return `Bottle total (${totalFromBottles.toFixed(
        2
      )}L) doesn't match milk requirement (${milkReq.toFixed(2)}L)`;
    }
    return null;
  };

  const resetForm = () => {
    setFormData({
      shift: "",
      delivery_type: "",
      delivery_boy: "",
      delivery_boy_morning: "",
      delivery_boy_evening: "",
      name: "",
      address: "",
      phone: "",
      customer_id: "",
      milk_requirement: "",
      milk_requirement_morning: "",
      milk_requirement_evening: "",
      bottle_500ml: "0",
      bottle_1l: "0",
      bottle_500ml_morning: "0",
      bottle_1l_morning: "0",
      bottle_500ml_evening: "0",
      bottle_1l_evening: "0",
      milkvalue: "1" // Default to 1 (regular price)
    });
    setErrors({});
  };

  const handleSubmit = async (e) => {
    e.preventDefault();

    const newErrors = {};

    // Validate phone number
    if (!validatePhoneNumber(formData.phone)) {
      newErrors.phone = "Phone number must be exactly 10 digits";
    }

    if (formData.shift === "All Shift") {
      const morningError = validateBottles("morning");
      const eveningError = validateBottles("evening");

      if (morningError) newErrors.bottles_morning = morningError;
      if (eveningError) newErrors.bottles_evening = eveningError;
    } else {
      const error = validateBottles();
      if (error) newErrors.bottles = error;
    }

    if (Object.keys(newErrors).length > 0) {
      setErrors(newErrors);
      toast.error("❌ Please fix the errors before submitting!");
      setTimeout(() => {
        window.location.reload();
      }, 2000);
      return;
    }

    const payload = {
      name: formData.name,
      address: formData.address,
      phone: formData.phone,
      customer_id: formData.customer_id,
      shift: formData.shift,
      delivery_type: formData.delivery_type,
      milkvalue: parseInt(formData.milkvalue, 10),
      ...(formData.shift === "All Shift"
        ? {
            delivery_boy_morning: formData.delivery_boy_morning,
            delivery_boy_evening: formData.delivery_boy_evening,
            milk_requirement_morning: formData.milk_requirement_morning,
            milk_requirement_evening: formData.milk_requirement_evening,
            bottle_500ml_morning: formData.bottle_500ml_morning,
            bottle_1l_morning: formData.bottle_1l_morning,
            bottle_500ml_evening: formData.bottle_500ml_evening,
            bottle_1l_evening: formData.bottle_1l_evening,
          }
        : {
            delivery_boy: formData.delivery_boy,
            milk_requirement: formData.milk_requirement,
            bottle_500ml: formData.bottle_500ml,
            bottle_1l: formData.bottle_1l,
          }),
    };

    try {
      const res = await axios.post(
        `${import.meta.env.VITE_API_BASE_URL}/api/customer/register`,
        payload
      );
      if (res.data.success) {
        toast.success("✅ Customer registered successfully!");
        setTimeout(() => resetForm(), 500);
      } else {
        toast.error(`⚠️ ${res.data.message}`);
      }
    } catch (err) {
      console.error("Registration error:", err.response?.data || err.message);
      toast.error("❌ Error occurred while registering!");
    }
  };

  return (
    <>
      <ToastContainer position="top-right" autoClose={3000} />
      <div className={styles.container}>
        <form onSubmit={handleSubmit} className={styles.form}>
          <h3 className="text-center mt-4 mb-5">ADD CUSTOMER</h3>

          <div className="row d-flex justify-content-evenly mb-4">
            <div className="col-md-2 col-12 mb-2">
              <select
                className={`form-select py-3 ${styles.select}`}
                name="shift"
                value={formData.shift}
                onChange={handleChange}
                required
              >
                <option value="">Shift</option>
                <option value="All Shift">All Shift</option>
                <option value="Morning">Morning</option>
                <option value="Evening">Evening</option>
              </select>
            </div>

            <div className="col-md-2 col-12 mb-2">
              <select
                className={`form-select py-3 ${styles.select}`}
                name="delivery_type"
                value={formData.delivery_type}
                onChange={handleChange}
                required
              >
                <option value="">Select Delivery Type</option>
                <option value="daily">Daily</option>
                <option value="alternative">Alternative</option>
              </select>
            </div>

            {formData.shift === "All Shift" ? (
              <>
                <div className="col-md-3 col-12 mb-2">
                  <select
                    className={`form-select py-3 ${styles.select}`}
                    name="delivery_boy_morning"
                    value={formData.delivery_boy_morning}
                    onChange={handleChange}
                    required
                  >
                    <option value="">Morning Delivery Boy</option>
                    {deliveryBoysMorning.map((boy) => (
                      <option key={boy.id} value={boy.name}>
                        {boy.name}
                      </option>
                    ))}
                  </select>
                </div>
                <div className="col-md-3 col-12 mb-2">
                  <select
                    className={`form-select py-3 ${styles.select}`}
                    name="delivery_boy_evening"
                    value={formData.delivery_boy_evening}
                    onChange={handleChange}
                    required
                  >
                    <option value="">Evening Delivery Boy</option>
                    {deliveryBoysEvening.map((boy) => (
                      <option key={boy.id} value={boy.name}>
                        {boy.name}
                      </option>
                    ))}
                  </select>
                </div>
              </>
            ) : (
              <div className="col-md-3 col-12 mb-2">
                <select
                  className={`form-select py-3 ${styles.select}`}
                  name="delivery_boy"
                  value={formData.delivery_boy}
                  onChange={handleChange}
                  required
                  disabled={!deliveryBoys.length}
                >
                  <option value="">Delivery Boy</option>
                  {deliveryBoys.map((boy) => (
                    <option key={boy.id} value={boy.name}>
                      {boy.name}
                    </option>
                  ))}
                </select>
              </div>
            )}
          </div>
          
          {["name", "address", "customer_id"].map((field, idx) => (
            <div key={idx} className="row d-flex justify-content-center">
              <div className="col-md-6 col-12">
                <input
                  type="text"
                  name={field}
                  placeholder={field.replace("_", " ").toUpperCase()}
                  value={formData[field]}
                  onChange={handleChange}
                  className={`py-3 mb-4 ${styles.input}`}
                  required
                />
              </div>
            </div>
          ))}
          
          {/* Phone number field with validation */}
          <div className="row d-flex justify-content-center">
            <div className="col-md-6 col-12">
              <input
                type="tel" // Changed to tel for better mobile keyboard
                name="phone"
                placeholder="PHONE NUMBER"
                value={formData.phone}
                onChange={handleChange}
                className={`py-3 mb-4 ${styles.input} ${errors.phone ? styles.error : ''}`}
                required
                maxLength="10" // Ensures maximum 10 digits
              />
              {errors.phone && (
                <div className={styles.errorMessage}>{errors.phone}</div>
              )}
            </div>
          </div>

          {/* Milk Price Type field - updated to match other fields */}
          <div className="row d-flex justify-content-center">
            <div className="col-md-6 col-12">
              <select
                name="milkvalue"
                value={formData.milkvalue}
                onChange={handleChange}
                className={`py-3 mb-4 ${styles.select}`}
                required
              >
                <option value="">MILK PRICE TYPE</option>
                <option value="1">Regular Price</option>
                <option value="2">Specific Price</option>
              </select>
            </div>
          </div>

          {formData.shift === "All Shift" ? (
            <>
              <div className="row d-flex justify-content-center">
                <div className="col-md-6 col-12">
                  <input
                    type="number"
                    step="0.1"
                    min="0"
                    onWheel={(e) => e.target.blur()}
                    name="milk_requirement_morning"
                    placeholder="MORNING MILK REQUIREMENT (IN LITERS)"
                    value={formData.milk_requirement_morning}
                    onChange={handleChange}
                    className={`py-3 mb-4 ${styles.input}`}
                    required
                  />
                </div>
              </div>
              <div className="row d-flex justify-content-evenly mb-4">
                <div className="col-md-3 col-12 mb-2">
                  <label htmlFor="">500ml bottle</label>
                  <input
                    type="number"
                    name="bottle_500ml_morning"
                    onWheel={(e) => e.target.blur()}
                    placeholder="500ML BOTTLES (MORNING)"
                    value={formData.bottle_500ml_morning}
                    onChange={handleChange}
                    className={`py-3 mb-4 ${styles.input}`}
                    min="0"
                  />
                </div>
                <div className="col-md-3 col-12 mb-2">
                  <label htmlFor="">1 L bottle</label>
                  <input
                    type="number"
                    name="bottle_1l_morning"
                    placeholder="1L BOTTLES (MORNING)"
                    onWheel={(e) => e.target.blur()}
                    value={formData.bottle_1l_morning}
                    onChange={handleChange}
                    className={`py-3 mb-4 ${styles.input}`}
                    min="0"
                  />
                </div>
              </div>

              <div className="row d-flex justify-content-center">
                <div className="col-md-6 col-12">
                  <input
                    type="number"
                    step="0.1"
                    min="0"
                    name="milk_requirement_evening"
                    onWheel={(e) => e.target.blur()}
                    placeholder="EVENING MILK REQUIREMENT (IN LITERS)"
                    value={formData.milk_requirement_evening}
                    onChange={handleChange}
                    className={`py-3 mb-4 ${styles.input}`}
                    required
                  />
                </div>
              </div>
              <div className="row d-flex justify-content-evenly mb-4">
                <div className="col-md-3 col-12 mb-2">
                  <label htmlFor="">500ml bottle</label>
                  <input
                    type="number"
                    name="bottle_500ml_evening"
                    placeholder="500ML BOTTLES (EVENING)"
                    onWheel={(e) => e.target.blur()}
                    value={formData.bottle_500ml_evening}
                    onChange={handleChange}
                    className={`py-3 mb-4 ${styles.input}`}
                    min="0"
                  />
                </div>
                <div className="col-md-3 col-12 mb-2">
                  <label htmlFor="">1 L bottle</label>
                  <input
                    type="number"
                    name="bottle_1l_evening"
                    onWheel={(e) => e.target.blur()}
                    placeholder="1L BOTTLES (EVENING)"
                    value={formData.bottle_1l_evening}
                    onChange={handleChange}
                    className={`py-3 mb-4 ${styles.input}`}
                    min="0"
                  />
                </div>
              </div>
            </>
          ) : (
            <>
              <div className="row d-flex justify-content-center">
                <div className="col-md-6 col-12">
                  <input
                    type="number"
                    step="0.1"
                    min="0"
                    name="milk_requirement"
                    placeholder="MILK REQUIREMENT (IN LITERS)"
                    value={formData.milk_requirement}
                    onChange={handleChange}
                    onWheel={(e) => e.target.blur()}
                    className={`py-3 mb-4 ${styles.input}`}
                    required
                  />
                </div>
              </div>
              <div className="row d-flex justify-content-evenly mb-4">
                <div className="col-md-3 col-12 mb-2">
                  <label htmlFor="">500ml bottle</label>
                  <input
                    type="number"
                    name="bottle_500ml"
                    onWheel={(e) => e.target.blur()}
                    placeholder="500ML BOTTLES"
                    value={formData.bottle_500ml}
                    onChange={handleChange}
                    className={`py-3 mb-4 ${styles.input}`}
                    min="0"
                  />
                </div>
                <div className="col-md-3 col-12 mb-2">
                  <label htmlFor="">1 L bottle</label>
                  <input
                    type="number"
                    name="bottle_1l"
                    placeholder="1L BOTTLES"
                    onWheel={(e) => e.target.blur()}
                    value={formData.bottle_1l}
                    onChange={handleChange}
                    className={`py-3 mb-4 ${styles.input}`}
                    min="0"
                  />
                </div>
              </div>
            </>
          )}

          <div className="d-flex justify-content-center mt-3">
            <button
              type="submit"
              className={`w-50 ${styles.button}`}
              disabled={Object.keys(errors).length > 0}
            >
              ➕ ADD
            </button>
          </div>
        </form>
      </div>
    </>
  );
};

export default AddCustomer;