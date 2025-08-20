import React, { useState, useEffect } from "react";
import { useNavigate, useLocation } from "react-router-dom";
import styles from "./WeddingNavbar.module.css"; // Import styles as a module
import Container from "react-bootstrap/Container";
import Nav from "react-bootstrap/Nav";
import Navbar from "react-bootstrap/Navbar";
import Form from "react-bootstrap/Form";
import Button from "react-bootstrap/Button";
import Dropdown from "react-bootstrap/Dropdown";
import Image from "react-bootstrap/Image";
import logo from '../assets/images/wa_without.png';
import defaultProfile from '../assets/images/profile.png';

export const WeddingNavbar = () => {
  const navigate = useNavigate();
  const location = useLocation();
  const [isLoggedIn, setIsLoggedIn] = useState(false);

  useEffect(() => {
    const user = localStorage.getItem("user");
    setIsLoggedIn(!!user);
  }, [location]);

  const handleLogout = () => {
  // Clear both user profile and auth token
  localStorage.removeItem("user");
  localStorage.removeItem("token");
  setIsLoggedIn(false);
  // Hard redirect to ensure all state resets
  window.location.href = "/wedding/home";
  };

  return (
    <Navbar expand="lg" className={`${styles.WeddingNavbar} bg-body-tertiary`} sticky="top">
      <Container fluid>
        <Navbar.Brand onClick={() => navigate("/wedding/home")} className={`d-flex align-items-center ${styles.logoArea}`}>
              <img src={logo} alt="Wedding Aura" className={styles.navbarLogo} style={{ cursor: "pointer" }} />
        </Navbar.Brand>

        <Navbar.Toggle aria-controls="navbarScroll" className={`ms-auto ${styles.customToggler}`} />
        <Navbar.Collapse id="navbarScroll">
          <Nav className={`me-auto my-2 my-lg-0 ${styles.navLinksContainer}`} navbarScroll>
            <Nav.Link onClick={() => navigate("/wedding/home")} className={styles.navLinkItem}>Wedding Dresses</Nav.Link>
            <Nav.Link onClick={() => navigate("/parlor/home")} className={styles.navLinkItem}>Parlor Services</Nav.Link>
            <Nav.Link disabled className={styles.navLinkItem}>Rental Dresses</Nav.Link>
            <Nav.Link disabled className={styles.navLinkItem}>Shoes</Nav.Link>
            <Nav.Link disabled className={styles.navLinkItem}>Accessories</Nav.Link>
            <Nav.Link disabled className={styles.navLinkItem}>Customization</Nav.Link>
          </Nav>

          <Form className={`d-flex ${styles.searchForm}`}>
            <div className={styles.searchContainer}>
              <Form.Control
                type="search"
                placeholder="Search for products or services..."
                className={styles.searchInput}
                aria-label="Search"
              />
              <Button variant="outline-dark" className={styles.searchButton}>Search</Button>
            </div>
          </Form>

          {/* Auth section */}
          <div className={styles.authButtons}>
            {!isLoggedIn ? (
              <>
                <Button variant="outline-dark" onClick={() => navigate("/login")} className={styles.authButton}>
                  Login
                </Button>
                <Button variant="outline-dark" onClick={() => navigate("/signup")} className={styles.authButton}>
                  Signup
                </Button>
              </>
            ) : (
              <Dropdown align="end">
                <Dropdown.Toggle variant="light" className={styles.profileDropdown}>
                      <Image src={defaultProfile} roundedCircle className={styles.profileImage} />
                </Dropdown.Toggle>

                <Dropdown.Menu>
                  
                  <Dropdown.Item onClick={() => navigate("/profile")}>My Profile</Dropdown.Item>
                  <Dropdown.Divider />
                  <Dropdown.Item onClick={handleLogout}>Logout</Dropdown.Item>
                </Dropdown.Menu>
              </Dropdown>
            )}
          </div>
        </Navbar.Collapse>
      </Container>
    </Navbar>
  );
};