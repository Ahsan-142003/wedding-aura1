// Navbar.jsx
import React, { useState } from 'react';
import nav_style from './Navbar.module.css';

export const Navbar = () => {
  const [darkMode, setDarkMode] = useState(false);
  const [isMenuOpen, setIsMenuOpen] = useState(false);
  const [activeCategory, setActiveCategory] = useState(null);

  // Categories data
  const categories = [
    {
      id: 1,
      name: "Bridal",
      subcategories: ["Bridal Dresses", "Bridal Makeup", "Bridal Accessories", "Complete Bridal Packages"]
    },
    {
      id: 2,
      name: "Wedding",
      subcategories: ["Wedding Dresses", "Groom Services", "Wedding Decor", "Invitation Cards"]
    },
    {
      id: 3,
      name: "Clothing",
      subcategories: ["Women's Dresses", "Men's Clothing", "Kids Clothing", "Traditional Wear"]
    },
    {
      id: 4,
      name: "Shoes",
      subcategories: ["Women's Shoes", "Men's Shoes", "Kids Shoes", "Formal Shoes"]
    },
    {
      id: 5,
      name: "Beauty Services",
      subcategories: ["Parlor Services", "Hair Styling", "Makeup Services", "Skincare Treatments"]
    },
    {
      id: 6,
      name: "Rental",
      subcategories: ["Dress Rentals", "Accessory Rentals", "Groom Wear Rentals", "Party Wear Rentals"]
    },
    {
      id: 7,
      name: "Customized",
      subcategories: ["Custom Dresses", "Tailoring Services", "Design Consultation", "Alterations"]
    }
  ];

  const toggleDarkMode = () => {
    setDarkMode(!darkMode);
    document.body.classList.toggle('dark-mode');
  };

  const toggleMenu = () => {
    setIsMenuOpen(!isMenuOpen);
  };

  const handleCategoryHover = (categoryId) => {
    setActiveCategory(categoryId);
  };

  const handleCategoryLeave = () => {
    setActiveCategory(null);
  };

  return (
    <nav className={`${nav_style.navbar} ${darkMode ? nav_style.darkMode : ''}`}>
      <div className={nav_style.navContainer}>
        {/* Logo Section */}
        <div className={nav_style.logoSection}>
          <img src="/wa_without.png" alt="BeautyPlus Logo" className={nav_style.logo} />
          <span className={nav_style.brandName}>BeautyPlus</span>
        </div>

        {/* Categories Menu (Desktop) */}
        <div className={nav_style.categoriesMenu}>
          {categories.map(category => (
            <div 
              key={category.id} 
              className={nav_style.categoryItem}
              onMouseEnter={() => handleCategoryHover(category.id)}
              onMouseLeave={handleCategoryLeave}
            >
              <button className={nav_style.categoryBtn}>
                {category.name}
                <i className="fas fa-chevron-down"></i>
              </button>
              
              {/* Dropdown Menu */}
              {activeCategory === category.id && (
                <div className={nav_style.dropdownMenu}>
                  {category.subcategories.map((subcategory, index) => (
                    <a key={index} href="#" className={nav_style.dropdownItem}>
                      {subcategory}
                    </a>
                  ))}
                </div>
              )}
            </div>
          ))}
        </div>

        {/* Search Bar */}
        <div className={nav_style.searchSection}>
          <div className={nav_style.searchBar}>
            <input 
              type="text" 
              placeholder="Search products or services..." 
              className={nav_style.searchInput}
            />
            <button className={nav_style.searchBtn}>
              <i className="fas fa-search"></i>
            </button>
          </div>
        </div>

        {/* Auth Buttons & Dark Mode Toggle */}
        <div className={nav_style.authSection}>
          <button className={nav_style.loginBtn}>Login</button>
          <button className={nav_style.signupBtn}>Sign Up</button>
          <button 
            className={nav_style.themeToggle}
            onClick={toggleDarkMode}
            aria-label="Toggle dark mode"
          >
            {darkMode ? '☀️' : '🌙'}
          </button>
        </div>

        {/* Mobile Menu Button */}
        <button 
          className={nav_style.mobileMenuBtn}
          onClick={toggleMenu}
          aria-label="Toggle menu"
        >
          <span className={nav_style.menuIcon}></span>
          <span className={nav_style.menuIcon}></span>
          <span className={nav_style.menuIcon}></span>
        </button>
      </div>

      {/* Mobile Menu */}
      {isMenuOpen && (
        <div className={nav_style.mobileMenu}>
          {/* Mobile Search */}
          <div className={nav_style.mobileSearch}>
            <div className={nav_style.searchBar}>
              <input 
                type="text" 
                placeholder="Search..." 
                className={nav_style.searchInput}
              />
              <button className={nav_style.searchBtn}>
                <i className="fas fa-search"></i>
              </button>
            </div>
          </div>

          {/* Mobile Categories */}
          <div className={nav_style.mobileCategories}>
            {categories.map(category => (
              <div key={category.id} className={nav_style.mobileCategoryItem}>
                <button 
                  className={nav_style.mobileCategoryBtn}
                  onClick={() => setActiveCategory(activeCategory === category.id ? null : category.id)}
                >
                  {category.name}
                  <i className={`fas fa-chevron-${activeCategory === category.id ? 'up' : 'down'}`}></i>
                </button>
                
                {activeCategory === category.id && (
                  <div className={nav_style.mobileDropdown}>
                    {category.subcategories.map((subcategory, index) => (
                      <a key={index} href="#" className={nav_style.mobileDropdownItem}>
                        {subcategory}
                      </a>
                    ))}
                  </div>
                )}
              </div>
            ))}
          </div>

          {/* Mobile Auth Buttons */}
          <div className={nav_style.mobileAuthSection}>
            <button className={nav_style.mobileLoginBtn}>Login</button>
            <button className={nav_style.mobileSignupBtn}>Sign Up</button>
          </div>
        </div>
      )}
    </nav>
  );
};