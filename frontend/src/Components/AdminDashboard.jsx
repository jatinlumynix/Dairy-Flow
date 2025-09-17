import { useEffect, useState } from "react";
import { Link, Outlet, useNavigate } from "react-router-dom";
import logo from "../assets/gaukunjlogo.png";
import smallLogo from "../assets/smalllogos.png";
import Switch from "react-switch";
import profile from "../assets/profile.jpeg";
import {
  Menu,
  Package,
  Truck,
  CreditCard,
  FileText,
  Bell,
  User,
  ChevronDown,
  Plus,
  List,
  ShoppingCart,
  ClipboardList,
  Tag,
  Boxes,
  CalendarCheck,
  Users,
  AlertCircle,
  DollarSign,
  Milk,
  PackagePlus,
  Wallet,
  ClipboardCheck
} from "lucide-react";
import "bootstrap/dist/css/bootstrap.min.css";
import styles from "./AdminDashboard.module.css";
import axios from "axios";

export default function AdminDashboard() {
  const [isExpanded, setIsExpanded] = useState(false);
  const [hovered, setHovered] = useState(false);
  const [activeDropdown, setActiveDropdown] = useState(null);
  const [admin, setAdmin] = useState(null);
  const [error, setError] = useState(null);
  const [isLoading, setIsLoading] = useState(true);
  const navigate = useNavigate();

  const Logout = () => {
    localStorage.removeItem("adminToken");
    window.location.href = "/";
  };

  useEffect(() => {
    const fetchProfile = async () => {
      try {
        const token = localStorage.getItem("adminToken");

        if (!token) {
          navigate("/admin-login");
          return;
        }

        const response = await axios.get(
          `${import.meta.env.VITE_API_BASE_URL}/api/admin/profile`,
          {
            headers: {
              Authorization: `Bearer ${token}`,
            },
          }
        );

        if (response.data.success) {
          setAdmin(response.data.data);
        } else {
          throw new Error(response.data.message || "Failed to fetch profile");
        }
      } catch (err) {
        setError(err.message);
        localStorage.removeItem("adminToken");
        window.location.href = "/";
      } finally {
        setIsLoading(false);
      }
    };

    fetchProfile();
  }, [navigate]);

  const handleToggleChange = (checked) => {
    setIsExpanded(checked);
  };

  const toggleDropdown = (dropdown) => {
    setActiveDropdown(activeDropdown === dropdown ? null : dropdown);
  };

  return (
    <div className={styles.dashboard}>
      <aside
        className={`${styles.sidebar} ${!isExpanded ? styles.collapsed : ""} ${
          hovered && !isExpanded ? styles.hovered : ""
        }`}
        onMouseEnter={() => setHovered(true)}
        onMouseLeave={() => setHovered(false)}
      >
        <div className={styles.sidebarHeader}>
          <div className="me-auto ms-1">
            <img
              src={isExpanded || hovered ? logo : smallLogo}
              alt="Logo"
              style={{
                width: isExpanded || hovered ? "200px" : "55px",
                margin: isExpanded || hovered ? "0px" : "25px auto",
              }}
            />
          </div>
          {(isExpanded || hovered) && (
            <Switch
              onChange={handleToggleChange}
              checked={isExpanded}
              offColor="#3a4d6b"
              onColor="#3a4d6b"
              uncheckedIcon={false}
              checkedIcon={false}
              height={20}
              width={40}
              handleDiameter={15}
            />
          )}
        </div>

        <nav className={styles.sidebarNav}>
          <Link to="dashboard" className={styles.navLink}>
            <Menu size={20} />{" "}
            {(isExpanded || hovered) && <span>Dashboard</span>}
          </Link>

          <div className={styles.dropdown}>
            <div
              className={styles.navLink}
              onClick={() => toggleDropdown("customers")}
            >
              <Package size={20} />
              {(isExpanded || hovered) && (
                <>
                  <span>Customers</span>
                  <ChevronDown
                    size={16}
                    className={`${styles.dropdownIcon} ${
                      activeDropdown === "customers" ? styles.open : ""
                    }`}
                  />
                </>
              )}
            </div>
            {activeDropdown === "customers" && (
              <div className={styles.dropdownMenu}>
                <Link to="addcustomer" className={styles.navLink}>
                  <User size={20} />{" "}
                  {(isExpanded || hovered) && <span>Add Customers</span>}
                </Link>
                <Link to="customerdata" className={styles.navLink}>
                  <List size={20} />{" "}
                  {(isExpanded || hovered) && <span>Customer List</span>}
                </Link>
              </div>
            )}
          </div>

          <div className={styles.dropdown}>
            <div
              className={styles.navLink}
              onClick={() => toggleDropdown("delivery")}
            >
              <Truck size={20} />
              {(isExpanded || hovered) && (
                <>
                  <span>Delivery Boy</span>
                  <ChevronDown
                    size={16}
                    className={`${styles.dropdownIcon} ${
                      activeDropdown === "delivery" ? styles.open : ""
                    }`}
                  />
                </>
              )}
            </div>
            {activeDropdown === "delivery" && (
              <div className={styles.dropdownMenu}>
                <Link to="adddeliveryboy" className={styles.navLink}>
                  <Users size={20} />{" "}
                  {(isExpanded || hovered) && <span>Add Delivery Boy</span>}
                </Link>
                <Link to="deliveryboydata" className={styles.navLink}>
                  <ClipboardList size={20} />{" "}
                  {(isExpanded || hovered) && <span>Delivery Boy Data</span>}
                </Link>
                <Link to="adminPayments" className={styles.navLink}>
                  <DollarSign size={20} />{" "}
                  {(isExpanded || hovered) && <span>Delivery Payments</span>}
                </Link>
              </div>
            )}
          </div>

          <Link to="dailyreport" className={styles.navLink}>
            <CalendarCheck size={20} />{" "}
            {(isExpanded || hovered) && <span>Daily Report</span>}
          </Link>

          <div className={styles.dropdown}>
            <div
              className={styles.navLink}
              onClick={() => toggleDropdown("retail")}
            >
              <ShoppingCart size={20} />
              {(isExpanded || hovered) && (
                <>
                  <span>Retail Store</span>
                  <ChevronDown
                    size={16}
                    className={`${styles.dropdownIcon} ${
                      activeDropdown === "retail" ? styles.open : ""
                    }`}
                  />
                </>
              )}
            </div>
            {activeDropdown === "retail" && (
              <div className={styles.dropdownMenu}>
                <Link to="retailsell" className={styles.navLink}>
                  <CreditCard size={20} />{" "}
                  {(isExpanded || hovered) && <span>Sells</span>}
                </Link>
                <Link to="sellrecord" className={styles.navLink}>
                  <ClipboardCheck size={20} />{" "}
                  {(isExpanded || hovered) && <span>Sells Records</span>}
                </Link>
                <Link to="pending-payments" className={styles.navLink}>
                  <AlertCircle size={20} />{" "}
                  {(isExpanded || hovered) && <span>Pending Payments</span>}
                </Link>
              </div>
            )}
          </div>

          <div className={styles.dropdown}>
            <div
              className={styles.navLink}
              onClick={() => toggleDropdown("inventory")}
            >
              <Boxes size={20} />
              {(isExpanded || hovered) && (
                <>
                  <span>Inventory</span>
                  <ChevronDown
                    size={16}
                    className={`${styles.dropdownIcon} ${
                      activeDropdown === "inventory" ? styles.open : ""
                    }`}
                  />
                </>
              )}
            </div>
            {activeDropdown === "inventory" && (
              <div className={styles.dropdownMenu}>
                <Link to="milkInventory" className={styles.navLink}>
                  <Milk size={20} />{" "}
                  {(isExpanded || hovered) && <span>Milk Inventory</span>}
                </Link>
                <Link to="productinventory" className={styles.navLink}>
                  <PackagePlus size={20} />{" "}
                  {(isExpanded || hovered) && <span>Product Inventory</span>}
                </Link>
                <Link to="Inventoryrecord" className={styles.navLink}>
                  <FileText size={20} />{" "}
                  {(isExpanded || hovered) && <span>Inventory Records</span>}
                </Link>
                <Link to="addprice" className={styles.navLink}>
                  <Tag size={20} />{" "}
                  {(isExpanded || hovered) && <span>Prices</span>}
                </Link>
              </div>
            )}
          </div>

          <Link to="invoice" className={styles.navLink}>
            <FileText size={20} />{" "}
            {(isExpanded || hovered) && <span>Invoices</span>}
          </Link>
          <Link to="paymentp" className={styles.navLink}>
            <Wallet size={20} />{" "}
            {(isExpanded || hovered) && <span>Payment</span>}
          </Link>
          <Link to="invoicemanagement" className={styles.navLink}>
            <FileText size={20} />{" "}
            {(isExpanded || hovered) && <span>Retail Invoices</span>}
          </Link>
          <Link to="deliveryboysummary" className={styles.navLink}>
            <ClipboardCheck size={20} />{" "}
            {(isExpanded || hovered) && <span>Deliveryboy summary</span>}
          </Link>
        </nav>
      </aside>
      <div className={styles.mainContent}>
        <nav className={styles.navbar}>
          <div className="me-auto ms-2">
            <img src={logo} alt="logo" style={{ width: "130px" }} />
          </div>

          <div className={styles.navbarIcons}>
            {!admin ? (
              <>
                <Bell size={24} className={styles.icon} />
                <User size={24} className={styles.icon} />
              </>
            ) : (
              <>
                <div className={styles.adminInfo}>
                  <img
                    src={profile}
                    alt="Admin"
                    className={styles.adminAvatar}
                  />
                  <span className={styles.adminName}>{admin.name}</span>
                </div>
                <p onClick={Logout} className="ms-2 text-white my-auto">
                  Logout &#8594;
                </p>
              </>
            )}
          </div>
        </nav>

        <Outlet />
      </div>
    </div>
  );
}