// Navbar.jsx
import React, { useState, useEffect, useRef } from "react";
import { useNavigate, useLocation } from "react-router-dom";
import navStyles from './Navbar.module.css';
import Container from "react-bootstrap/Container";
import Nav from "react-bootstrap/Nav";
import Navbar from "react-bootstrap/Navbar";
import Form from "react-bootstrap/Form";
import Button from "react-bootstrap/Button";
import Dropdown from "react-bootstrap/Dropdown";
import Image from "react-bootstrap/Image";
// Replaced react-bootstrap-icons (not installed) with react-icons equivalents
import { FaMoon as Moon, FaSun as Sun, FaSearch as Search, FaUser as Person, FaSignOutAlt as BoxArrowRight, FaHeart, FaClock, FaFire, FaTh, FaTimes, FaTag, FaMapMarkerAlt } from 'react-icons/fa';

export const AppNavbar = () => {
  const navigate = useNavigate();
  const location = useLocation();
  const [isLoggedIn, setIsLoggedIn] = useState(false);
  const [darkMode, setDarkMode] = useState(false);
  const mainBarRef = useRef(null);
  const categoriesBarRef = useRef(null);
  const wrapperRef = useRef(null);
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false); // for small screen categories bar toggle icon swap
  const [isMobile, setIsMobile] = useState(false);
  const [wishlistCount, setWishlistCount] = useState(0);
  const [profileImg, setProfileImg] = useState('/profile.png');
  // Search state
  const [query, setQuery] = useState('');
  const [results, setResults] = useState([]);
  const [showSuggest, setShowSuggest] = useState(false);
  const [searching, setSearching] = useState(false);
  const [activeIndex, setActiveIndex] = useState(-1);
  const [searchHistory, setSearchHistory] = useState([]);
  const [trendingSearches] = useState(['Bridal Makeup', 'Wedding Dress', 'Mehndi Design', 'Photography']);

  // Load search history from localStorage
  useEffect(() => {
    try {
      const history = localStorage.getItem('searchHistory');
      if (history) {
        setSearchHistory(JSON.parse(history));
      }
    } catch (e) {
      console.warn('Failed to load search history', e);
    }
  }, []);

  // Save search to history
  const saveSearchHistory = (searchTerm) => {
    try {
      let history = searchHistory.filter(item => item.toLowerCase() !== searchTerm.toLowerCase());
      history = [searchTerm, ...history].slice(0, 5); // Keep last 5
      setSearchHistory(history);
      localStorage.setItem('searchHistory', JSON.stringify(history));
    } catch (e) {
      console.warn('Failed to save search history', e);
    }
  };

  // Remove from history
  const removeFromHistory = (searchTerm) => {
    try {
      const history = searchHistory.filter(item => item !== searchTerm);
      setSearchHistory(history);
      localStorage.setItem('searchHistory', JSON.stringify(history));
    } catch (e) {
      console.warn('Failed to remove from history', e);
    }
  };

  useEffect(() => {
    const handleResize = () => {
      const mobile = window.innerWidth < 992; // match lg breakpoint
      setIsMobile(mobile);
      if (!mobile) setMobileMenuOpen(false); // reset when leaving mobile
    };
    handleResize();
    window.addEventListener('resize', handleResize);
    return () => window.removeEventListener('resize', handleResize);
  }, []);

  // Load wishlist count (assumes localStorage 'wishlist' is JSON array of ids)
  useEffect(() => {
    const loadWishlist = () => {
      try {
        const raw = localStorage.getItem('wishlist');
        if (!raw) { setWishlistCount(0); return; }
        const arr = JSON.parse(raw);
        setWishlistCount(Array.isArray(arr) ? arr.length : 0);
      } catch { setWishlistCount(0); }
    };
    loadWishlist();
    window.addEventListener('wishlistUpdated', loadWishlist);
    return () => window.removeEventListener('wishlistUpdated', loadWishlist);
  }, []);

  useEffect(() => {
    const user = localStorage.getItem("user");
    const token = localStorage.getItem('token');
    setIsLoggedIn(!!user || !!token);
    // Set profile image if user exists
    if (user) {
      try {
        const userObj = JSON.parse(user);
        if (userObj && userObj.UserImage) {
          setProfileImg(userObj.UserImage.startsWith('/') ? `http://localhost:5000${userObj.UserImage}` : userObj.UserImage);
        } else {
          setProfileImg('/profile.png');
        }
      } catch {
        setProfileImg('/profile.png');
      }
    } else {
      setProfileImg('/profile.png');
    }

    // Check for saved theme preference
    const savedTheme = localStorage.getItem("theme");
    if (savedTheme === "dark") {
      setDarkMode(true);
      document.body.classList.add(navStyles.darkTheme);
      document.body.classList.add('darkMode');
    }

    // Listen for cross-tab auth changes
    const onStorage = (e) => {
      if (e.key === 'token' || e.key === 'user') {
        const hasAuth = Boolean(localStorage.getItem('token') || localStorage.getItem('user'));
        setIsLoggedIn(hasAuth);
        // Update profile image on user change
        const user = localStorage.getItem('user');
        if (user) {
          try {
            const userObj = JSON.parse(user);
            if (userObj && userObj.UserImage) {
              setProfileImg(userObj.UserImage.startsWith('/') ? `http://localhost:5000${userObj.UserImage}` : userObj.UserImage);
            } else {
              setProfileImg('/profile.png');
            }
          } catch {
            setProfileImg('/profile.png');
          }
        } else {
          setProfileImg('/profile.png');
        }
        // If logged out (no auth), reset all counts
        if (!hasAuth) {
          setWishlistCount(0);
        } else {
          // If logged in, reload wishlist count
          try {
            const raw = localStorage.getItem('wishlist');
            if (!raw) { setWishlistCount(0); }
            else {
              const arr = JSON.parse(raw);
              setWishlistCount(Array.isArray(arr) ? arr.length : 0);
            }
          } catch { setWishlistCount(0); }
        }
      }
      // Also listen for wishlist changes directly
      if (e.key === 'wishlist') {
        try {
          const raw = localStorage.getItem('wishlist');
          if (!raw) { setWishlistCount(0); }
          else {
            const arr = JSON.parse(raw);
            setWishlistCount(Array.isArray(arr) ? arr.length : 0);
          }
        } catch { setWishlistCount(0); }
      }
    };
    // Listen for same-tab logout event
    const onLogout = () => {
      setIsLoggedIn(false);
      setWishlistCount(0);
      setProfileImg('/profile.png');
    };
    // Polling as backup - check auth every second
    const pollInterval = setInterval(() => {
      const hasAuth = Boolean(localStorage.getItem('token') || localStorage.getItem('user'));
      setIsLoggedIn(hasAuth);
      // Update profile image on user change
      const user = localStorage.getItem('user');
      if (user) {
        try {
          const userObj = JSON.parse(user);
          if (userObj && userObj.UserImage) {
            setProfileImg(userObj.UserImage.startsWith('/') ? `http://localhost:5000${userObj.UserImage}` : userObj.UserImage);
          } else {
            setProfileImg('/profile.png');
          }
        } catch {
          setProfileImg('/profile.png');
        }
      } else {
        setProfileImg('/profile.png');
      }
      if (!hasAuth) {
        setWishlistCount(0);
      }
    }, 1000);
    window.addEventListener('storage', onStorage);
    window.addEventListener('auth:logout', onLogout);
    return () => {
      clearInterval(pollInterval);
      window.removeEventListener('storage', onStorage);
      window.removeEventListener('auth:logout', onLogout);
    };
  }, [location]);

  // Measure heights for fixed wrapper & spacer
  useEffect(() => {
    const setHeights = () => {
      const mainH = mainBarRef.current ? mainBarRef.current.offsetHeight : 0;
      const catH = categoriesBarRef.current ? categoriesBarRef.current.offsetHeight : 0;
      document.documentElement.style.setProperty('--nav-main-height', mainH + 'px');
      document.documentElement.style.setProperty('--nav-categories-height', catH + 'px');
      document.documentElement.style.setProperty('--combined-nav-height', (mainH + catH) + 'px');
    };
    setHeights();
    window.addEventListener('resize', setHeights);
    return () => window.removeEventListener('resize', setHeights);
  }, []);

  // Recalculate when mobile menu toggles (height change)
  useEffect(() => {
    const adjust = () => {
      const mainH = mainBarRef.current?.offsetHeight || 0;
      // If mobile + menu closed, categories collapse height should be 0 (avoid white gap)
      let catH = 0;
      if (!isMobile || mobileMenuOpen) {
        catH = categoriesBarRef.current?.offsetHeight || 0;
      }
      document.documentElement.style.setProperty('--combined-nav-height', (mainH + catH) + 'px');
    };
    adjust();
    const id = setTimeout(adjust, 120); // second pass after animation
    return () => clearTimeout(id);
  }, [mobileMenuOpen, isMobile]);

  const toggleDarkMode = () => {
    if (darkMode) {
      setDarkMode(false);
      document.body.classList.remove(navStyles.darkTheme);
      document.body.classList.remove('darkMode');
      localStorage.setItem("theme", "light");
      window.dispatchEvent(new CustomEvent('themeChange', { detail: { dark: false } }));
    } else {
      setDarkMode(true);
      document.body.classList.add(navStyles.darkTheme);
      document.body.classList.add('darkMode');
      localStorage.setItem("theme", "dark");
      window.dispatchEvent(new CustomEvent('themeChange', { detail: { dark: true } }));
    }
  };

  const isWedding = location.pathname.startsWith('/wedding');
  const homePath = isWedding ? '/wedding/home' : '/parlor/home';
  const currentPath = location.pathname;

  const isActive = (pathStarts) => {
    if (Array.isArray(pathStarts)) return pathStarts.some(p => currentPath.startsWith(p));
    return currentPath.startsWith(pathStarts);
  };
  const handleLogout = () => {
    localStorage.removeItem("user");
    localStorage.removeItem("token");
    localStorage.removeItem('tokenExpiry');
    setIsLoggedIn(false);
    window.location.href = homePath;
  };

  // Debounced suggestions
  useEffect(() => {
    const controller = new AbortController();
    const run = async () => {
      const q = query.trim();
      // If empty query, just clear results but keep panel open for Recent/Trending
      if (q.length < 1) { 
        setResults([]); 
        setSearching(false);
        // Don't close panel here - let it show Recent/Trending
        return; 
      }
      setSearching(true);
      try {
        const base = 'http://localhost:5000';
        const res = await fetch(`${base}/api/search?q=${encodeURIComponent(q)}&limit=6&mode=suggest`, { signal: controller.signal });
        const data = await res.json();
        setResults(Array.isArray(data?.results) ? data.results : []);
        setShowSuggest(true);
      } catch (e) {
        if (e?.name !== 'AbortError') {
          setResults([]);
          setShowSuggest(false);
        }
      } finally { setSearching(false); }
    };
    const id = setTimeout(run, 250); // debounce
    return () => { clearTimeout(id); controller.abort(); };
  }, [query]);

  // Close suggestions when clicking outside
  useEffect(() => {
    const onDoc = (e) => {
      if (!wrapperRef.current) return;
      if (!wrapperRef.current.contains(e.target)) {
        setShowSuggest(false);
        setActiveIndex(-1);
      }
    };
    document.addEventListener('click', onDoc);
    return () => document.removeEventListener('click', onDoc);
  }, []);

  const goToSearchPage = () => {
    const q = query.trim();
    if (!q) return;
    saveSearchHistory(q); // Save to history
    setShowSuggest(false);
    navigate(`/search?q=${encodeURIComponent(q)}`);
  };

  const onKeyDown = (e) => {
    // Always perform a full search on Enter (don't open a single item)
    if (e.key === 'Enter') {
      e.preventDefault();
      setActiveIndex(-1);
      setShowSuggest(false);
      goToSearchPage();
      return;
    }
    if (!showSuggest || results.length === 0) {
      return;
    }
    if (e.key === 'ArrowDown') {
      e.preventDefault(); setActiveIndex(i => (i + 1) % results.length);
    } else if (e.key === 'ArrowUp') {
      e.preventDefault(); setActiveIndex(i => (i - 1 + results.length) % results.length);
    } else if (e.key === 'Escape') {
      setShowSuggest(false); setActiveIndex(-1);
    }
  };

  const handleResultClick = (item) => {
    setShowSuggest(false);
    // Navigate to an appropriate page based on type
    if (item.type === 'product') {
      navigate(`/wedding/view-product/${item.id}`);
    } else if (item.type === 'service') {
      navigate(`/appointment/${item.id}`);
    } else if (item.type === 'rental') {
      navigate(`/rental/view-product/${item.id}`);
    } else if (item.type === 'customize') {
      navigate(`/customize-details/${item.id}`);
    } else if (item.type === 'category') {
      if (item.categoryType === 'service') {
        navigate(`/services/${encodeURIComponent(item.name)}`);
      } else if (item.categoryType === 'product') {
        navigate(`/products/${encodeURIComponent(item.name)}`);
      } else {
        navigate(`/products/${encodeURIComponent(item.name)}`);
      }
    } else {
      goToSearchPage();
    }
  };

  return (
    <>
    <div ref={wrapperRef} className={navStyles.navFixedWrapper}>
      {/* Main Navbar */}
      <div ref={mainBarRef} className={navStyles.navMainWrapper}>
        <Navbar expand="lg" className={`${navStyles.navMain} ${darkMode ? navStyles.navDark : ''}`}>
        <Container fluid className={navStyles.navContainer}>
          {/* Left side - Logo */}
          <div className={navStyles.navLogoSection}>
            <Navbar.Brand 
              onClick={() => navigate('/')} 
              className={navStyles.navBrand}
            >
              <img 
                src="/wa_without.png" 
                alt="Wedding Aura" 
                className={navStyles.navLogo} 
              />
            </Navbar.Brand>
          </div>

          {/* Center - Search Bar */}
          <div className={navStyles.navCenterSection}>
            <Form className={navStyles.navSearchForm} onSubmit={(e) => { e.preventDefault(); goToSearchPage(); }}>
              <div style={{ position: 'relative', width: '100%' }}>
                <div className={navStyles.navSearchContainer}>
                  <Form.Control
                    type="search"
                    value={query}
                    onChange={(e) => setQuery(e.target.value)}
                    onFocus={() => setShowSuggest(true)}
                    onKeyDown={onKeyDown}
                    placeholder="Search for products or services..."
                    className={navStyles.navSearchInput}
                    aria-label="Search"
                  />
                  <Button className={navStyles.navSearchBtn} type="submit" aria-label="Submit search">
                    <Search size={18} />
                  </Button>
                </div>
                {showSuggest && (
                  <div className={navStyles.navSuggestPanel} role="listbox">
                    {/* Recent Searches - Show when no query or no results */}
                    {!searching && query.trim().length === 0 && searchHistory.length > 0 && (
                      <div className={navStyles.navSuggestGroup}>
                        <div className={navStyles.navSuggestGroupTitle}>
                          <FaClock className={navStyles.navSuggestIcon} style={{ background: 'linear-gradient(135deg, #667eea 0%, #764ba2 100%)' }} />
                          Recent Searches
                        </div>
                        {searchHistory.map((term, idx) => (
                          <div
                            key={`history-${idx}`}
                            className={`${navStyles.navSuggestItem} ${idx === activeIndex ? navStyles.navSuggestActive : ''}`}
                            role="option"
                            aria-selected={idx === activeIndex}
                            onMouseEnter={() => setActiveIndex(idx)}
                            onClick={() => {
                              setQuery(term);
                              setShowSuggest(false);
                              navigate(`/search?q=${encodeURIComponent(term)}`);
                            }}
                          >
                            <FaClock style={{ color: '#667eea', fontSize: '16px', marginRight: '10px' }} />
                            <div className={navStyles.navSuggestText}>
                              <div className={navStyles.navSuggestTitle}>{term}</div>
                            </div>
                            <button
                              type="button"
                              className={navStyles.navSuggestRemove}
                              onClick={(e) => {
                                e.stopPropagation();
                                removeFromHistory(term);
                              }}
                              aria-label="Remove from history"
                            >
                              <FaTimes />
                            </button>
                          </div>
                        ))}
                      </div>
                    )}

                    {/* Trending Searches - Show when no query */}
                    {!searching && query.trim().length === 0 && (
                      <div className={navStyles.navSuggestGroup}>
                        <div className={navStyles.navSuggestGroupTitle}>
                          <FaFire className={navStyles.navSuggestIcon} style={{ background: 'linear-gradient(135deg, #f093fb 0%, #f5576c 100%)' }} />
                          Trending Searches
                        </div>
                        {trendingSearches.map((term, idx) => (
                          <div
                            key={`trending-${idx}`}
                            className={`${navStyles.navSuggestItem} ${(idx + searchHistory.length) === activeIndex ? navStyles.navSuggestActive : ''}`}
                            role="option"
                            aria-selected={(idx + searchHistory.length) === activeIndex}
                            onMouseEnter={() => setActiveIndex(idx + searchHistory.length)}
                            onClick={() => {
                              setQuery(term);
                              setShowSuggest(false);
                              navigate(`/search?q=${encodeURIComponent(term)}`);
                            }}
                          >
                            <FaFire style={{ color: '#f5576c', fontSize: '16px', marginRight: '10px' }} />
                            <div className={navStyles.navSuggestText}>
                              <div className={navStyles.navSuggestTitle}>{term}</div>
                            </div>
                          </div>
                        ))}
                      </div>
                    )}

                    {/* Search Results - Grouped by Type */}
                    {!searching && results.length > 0 && (() => {
                      const grouped = {
                        products: results.filter(r => r.type === 'product'),
                        services: results.filter(r => r.type === 'service'),
                        rentals: results.filter(r => r.type === 'rental'),
                        customize: results.filter(r => r.type === 'customize'),
                        categories: results.filter(r => r.type === 'category')
                      };
                      let currentIndex = 0;

                      return (
                        <>
                          {/* Products Group */}
                          {grouped.products.length > 0 && (
                            <div className={navStyles.navSuggestGroup}>
                              <div className={navStyles.navSuggestGroupTitle}>
                                <FaTag className={navStyles.navSuggestIcon} style={{ background: 'linear-gradient(135deg, #fa709a 0%, #fee140 100%)' }} />
                                Products
                              </div>
                              {grouped.products.map((item) => {
                                const idx = currentIndex++;
                                return (
                                  <div
                                    key={`${item.type}-${item.id}`}
                                    className={`${navStyles.navSuggestItem} ${idx === activeIndex ? navStyles.navSuggestActive : ''}`}
                                    role="option"
                                    aria-selected={idx === activeIndex}
                                    onMouseEnter={() => setActiveIndex(idx)}
                                    onMouseDown={(e) => e.preventDefault()}
                                    onClick={() => handleResultClick(item)}
                                  >
                                    {item.image ? (
                                      <img src={item.image.startsWith('/') ? `http://localhost:5000${item.image}` : item.image} alt="" />
                                    ) : (
                                      <div className={navStyles.navSuggestThumbFallback}>{item.name?.[0] || '?'}</div>
                                    )}
                                    <div className={navStyles.navSuggestText}>
                                      <div className={navStyles.navSuggestTitle}>
                                        {item.name.split(new RegExp(`(${query.trim()})`, 'gi')).map((part, i) =>
                                          part.toLowerCase() === query.trim().toLowerCase() ? (
                                            <span key={i} className={navStyles.navSuggestHighlight}>{part}</span>
                                          ) : part
                                        )}
                                      </div>
                                      <div className={navStyles.navSuggestMeta}>
                                        {item.category && <span>{item.category}</span>}
                                        {item.location && item.category && <span> • </span>}
                                        {item.location && <span><FaMapMarkerAlt style={{ fontSize: '11px', marginRight: '2px' }} />{item.location}</span>}
                                      </div>
                                    </div>
                                    {typeof item.price === 'number' && (
                                      <div className={navStyles.navSuggestPrice}>Rs.{item.price}</div>
                                    )}
                                    <span className={`${navStyles.navSuggestBadge} ${navStyles.navSuggestBadgeProduct}`}>Product</span>
                                  </div>
                                );
                              })}
                            </div>
                          )}

                          {/* Services Group */}
                          {grouped.services.length > 0 && (
                            <div className={navStyles.navSuggestGroup}>
                              <div className={navStyles.navSuggestGroupTitle}>
                                <FaTag className={navStyles.navSuggestIcon} style={{ background: 'linear-gradient(135deg, #4facfe 0%, #00f2fe 100%)' }} />
                                Services
                              </div>
                              {grouped.services.map((item) => {
                                const idx = currentIndex++;
                                return (
                                  <div
                                    key={`${item.type}-${item.id}`}
                                    className={`${navStyles.navSuggestItem} ${idx === activeIndex ? navStyles.navSuggestActive : ''}`}
                                    role="option"
                                    aria-selected={idx === activeIndex}
                                    onMouseEnter={() => setActiveIndex(idx)}
                                    onMouseDown={(e) => e.preventDefault()}
                                    onClick={() => handleResultClick(item)}
                                  >
                                    {item.image ? (
                                      <img src={item.image.startsWith('/') ? `http://localhost:5000${item.image}` : item.image} alt="" />
                                    ) : (
                                      <div className={navStyles.navSuggestThumbFallback}>{item.name?.[0] || '?'}</div>
                                    )}
                                    <div className={navStyles.navSuggestText}>
                                      <div className={navStyles.navSuggestTitle}>
                                        {item.name.split(new RegExp(`(${query.trim()})`, 'gi')).map((part, i) =>
                                          part.toLowerCase() === query.trim().toLowerCase() ? (
                                            <span key={i} className={navStyles.navSuggestHighlight}>{part}</span>
                                          ) : part
                                        )}
                                      </div>
                                      <div className={navStyles.navSuggestMeta}>
                                        {item.category && <span>{item.category}</span>}
                                        {item.location && item.category && <span> • </span>}
                                        {item.location && <span><FaMapMarkerAlt style={{ fontSize: '11px', marginRight: '2px' }} />{item.location}</span>}
                                      </div>
                                    </div>
                                    {typeof item.price === 'number' && (
                                      <div className={navStyles.navSuggestPrice}>Rs.{item.price}</div>
                                    )}
                                    <span className={`${navStyles.navSuggestBadge} ${navStyles.navSuggestBadgeService}`}>Service</span>
                                  </div>
                                );
                              })}
                            </div>
                          )}

                          {/* Rentals Group */}
                          {grouped.rentals.length > 0 && (
                            <div className={navStyles.navSuggestGroup}>
                              <div className={navStyles.navSuggestGroupTitle}>
                                <FaTag className={navStyles.navSuggestIcon} style={{ background: 'linear-gradient(135deg, #a8edea 0%, #fed6e3 100%)' }} />
                                Rentals
                              </div>
                              {grouped.rentals.map((item) => {
                                const idx = currentIndex++;
                                return (
                                  <div
                                    key={`${item.type}-${item.id}`}
                                    className={`${navStyles.navSuggestItem} ${idx === activeIndex ? navStyles.navSuggestActive : ''}`}
                                    role="option"
                                    aria-selected={idx === activeIndex}
                                    onMouseEnter={() => setActiveIndex(idx)}
                                    onMouseDown={(e) => e.preventDefault()}
                                    onClick={() => handleResultClick(item)}
                                  >
                                    {item.image ? (
                                      <img src={item.image.startsWith('/') ? `http://localhost:5000${item.image}` : item.image} alt="" />
                                    ) : (
                                      <div className={navStyles.navSuggestThumbFallback}>{item.name?.[0] || '?'}</div>
                                    )}
                                    <div className={navStyles.navSuggestText}>
                                      <div className={navStyles.navSuggestTitle}>
                                        {item.name.split(new RegExp(`(${query.trim()})`, 'gi')).map((part, i) =>
                                          part.toLowerCase() === query.trim().toLowerCase() ? (
                                            <span key={i} className={navStyles.navSuggestHighlight}>{part}</span>
                                          ) : part
                                        )}
                                      </div>
                                      <div className={navStyles.navSuggestMeta}>
                                        {item.category && <span>{item.category}</span>}
                                        {item.location && item.category && <span> • </span>}
                                        {item.location && <span><FaMapMarkerAlt style={{ fontSize: '11px', marginRight: '2px' }} />{item.location}</span>}
                                      </div>
                                    </div>
                                    {typeof item.price === 'number' && (
                                      <div className={navStyles.navSuggestPrice}>Rs.{item.price}</div>
                                    )}
                                    <span className={`${navStyles.navSuggestBadge} ${navStyles.navSuggestBadgeRental}`}>Rental</span>
                                  </div>
                                );
                              })}
                            </div>
                          )}

                          {/* Customize Group */}
                          {grouped.customize.length > 0 && (
                            <div className={navStyles.navSuggestGroup}>
                              <div className={navStyles.navSuggestGroupTitle}>
                                <FaTag className={navStyles.navSuggestIcon} style={{ background: 'linear-gradient(135deg, #ffecd2 0%, #fcb69f 100%)' }} />
                                Customization
                              </div>
                              {grouped.customize.map((item) => {
                                const idx = currentIndex++;
                                return (
                                  <div
                                    key={`${item.type}-${item.id}`}
                                    className={`${navStyles.navSuggestItem} ${idx === activeIndex ? navStyles.navSuggestActive : ''}`}
                                    role="option"
                                    aria-selected={idx === activeIndex}
                                    onMouseEnter={() => setActiveIndex(idx)}
                                    onMouseDown={(e) => e.preventDefault()}
                                    onClick={() => handleResultClick(item)}
                                  >
                                    {item.image ? (
                                      <img src={item.image.startsWith('/') ? `http://localhost:5000${item.image}` : item.image} alt="" />
                                    ) : (
                                      <div className={navStyles.navSuggestThumbFallback}>{item.name?.[0] || '?'}</div>
                                    )}
                                    <div className={navStyles.navSuggestText}>
                                      <div className={navStyles.navSuggestTitle}>
                                        {item.name.split(new RegExp(`(${query.trim()})`, 'gi')).map((part, i) =>
                                          part.toLowerCase() === query.trim().toLowerCase() ? (
                                            <span key={i} className={navStyles.navSuggestHighlight}>{part}</span>
                                          ) : part
                                        )}
                                      </div>
                                      <div className={navStyles.navSuggestMeta}>
                                        {item.category && <span>{item.category}</span>}
                                        {item.location && item.category && <span> • </span>}
                                        {item.location && <span><FaMapMarkerAlt style={{ fontSize: '11px', marginRight: '2px' }} />{item.location}</span>}
                                      </div>
                                    </div>
                                    {typeof item.price === 'number' && (
                                      <div className={navStyles.navSuggestPrice}>Rs.{item.price}</div>
                                    )}
                                    <span className={`${navStyles.navSuggestBadge} ${navStyles.navSuggestBadgeRental}`}>Custom</span>
                                  </div>
                                );
                              })}
                            </div>
                          )}

                          {/* Categories Group */}
                          {grouped.categories.length > 0 && (
                            <div className={navStyles.navSuggestGroup}>
                              <div className={navStyles.navSuggestGroupTitle}>
                                <FaTh className={navStyles.navSuggestIcon} style={{ background: 'linear-gradient(135deg, #30cfd0 0%, #330867 100%)' }} />
                                Categories
                              </div>
                              {grouped.categories.map((item) => {
                                const idx = currentIndex++;
                                return (
                                  <div
                                    key={`${item.type}-${item.id}`}
                                    className={`${navStyles.navSuggestItem} ${idx === activeIndex ? navStyles.navSuggestActive : ''}`}
                                    role="option"
                                    aria-selected={idx === activeIndex}
                                    onMouseEnter={() => setActiveIndex(idx)}
                                    onMouseDown={(e) => e.preventDefault()}
                                    onClick={() => handleResultClick(item)}
                                  >
                                    {item.image ? (
                                      <img src={item.image.startsWith('/') ? `http://localhost:5000${item.image}` : item.image} alt="" />
                                    ) : (
                                      <div className={navStyles.navSuggestThumbFallback}>{item.name?.[0] || '?'}</div>
                                    )}
                                    <div className={navStyles.navSuggestText}>
                                      <div className={navStyles.navSuggestTitle}>
                                        {item.name.split(new RegExp(`(${query.trim()})`, 'gi')).map((part, i) =>
                                          part.toLowerCase() === query.trim().toLowerCase() ? (
                                            <span key={i} className={navStyles.navSuggestHighlight}>{part}</span>
                                          ) : part
                                        )}
                                      </div>
                                    </div>
                                    <span className={`${navStyles.navSuggestBadge} ${navStyles.navSuggestBadgeCategory}`}>Category</span>
                                  </div>
                                );
                              })}
                            </div>
                          )}

                          {/* View All Results Button */}
                          <button type="button" className={navStyles.navSuggestAllBtn} onClick={goToSearchPage}>
                            View all results for "{query.trim()}"
                          </button>
                        </>
                      );
                    })()}

                    {/* No Results */}
                    {!searching && results.length === 0 && query.trim().length > 0 && (
                      <div className={navStyles.navSuggestItem}>
                        No matches. Press Enter to search all results.
                      </div>
                    )}
                  </div>
                )}
              </div>
            </Form>
          </div>

          {/* Right side - Theme toggle and Auth */}
          <div className={navStyles.navRightSection}>
            <div className={navStyles.navUtils}>
              <Button 
                variant="link" 
                className={navStyles.navThemeToggle}
                onClick={toggleDarkMode}
                aria-label="Toggle dark mode"
              >
                {darkMode ? <Sun size={20} /> : <Moon size={20} />}
              </Button>

              {/* Wishlist Heart */}
              <button
                type="button"
                className={`${navStyles.navWishlistBtn} ${wishlistCount > 0 ? navStyles.navWishlistActive : ''}`}
                aria-label={wishlistCount > 0 ? `View wishlist (${wishlistCount})` : 'View wishlist'}
                onClick={() => navigate('/wishlist')}
              >
                <FaHeart size={19} />
                {wishlistCount > 0 && (
                  <span style={{
                    position:'absolute',
                    top:'-6px',
                    right:'-6px',
                    background:'#ff2d68',
                    color:'#fff',
                    borderRadius:'14px',
                    padding:'2px 6px',
                    fontSize:'0.65rem',
                    fontWeight:600,
                    letterSpacing:'0.5px',
                    boxShadow:'0 2px 6px rgba(0,0,0,0.4)'
                  }}>{wishlistCount}</span>
                )}
              </button>

              {/* Orders Button */}
              {isLoggedIn && (
                <button
                  type="button"
                  className={navStyles.navOrdersBtn}
                  aria-label="View order history"
                  onClick={() => navigate('/orders')}
                >
                  <FaClock size={19} />
                </button>
              )}

              {/* Auth section */}
              <div className={navStyles.navAuthButtons}>
                {!isLoggedIn ? (
                  <>
                    <Button 
                      variant="outline" 
                      onClick={() => navigate("/login")} 
                      className={navStyles.navAuthBtn}
                    >
                      Login
                    </Button>
                    <Button 
                      variant="primary" 
                      onClick={() => navigate("/signup")} 
                      className={navStyles.navAuthBtn}
                    >
                      Signup
                    </Button>
                  </>
                ) : (
                  <Dropdown align="end">
                    <Dropdown.Toggle variant="link" className={navStyles.navProfileDropdown}>
                      <Image 
                        src={profileImg} 
                        roundedCircle 
                        className={navStyles.navProfileImg} 
                        alt="Profile" 
                      />
                    </Dropdown.Toggle>

                    <Dropdown.Menu className={navStyles.navDropdownMenu}>
                      <Dropdown.Item
                        onClick={() => navigate('/following-shops')}
                        className={navStyles.navDropdownItem}
                      >
                        <FaHeart className={navStyles.navDropdownIcon} />
                        Following Shops
                      </Dropdown.Item>
                      <Dropdown.Item 
                        onClick={() => navigate("/profile")}
                        className={navStyles.navDropdownItem}
                      >
                        <Person className={navStyles.navDropdownIcon} />
                        My Profile
                      </Dropdown.Item>
                      <Dropdown.Divider />
                      <Dropdown.Item 
                        onClick={handleLogout}
                        className={navStyles.navDropdownItem}
                      >
                        <BoxArrowRight className={navStyles.navDropdownIcon} />
                        Logout
                      </Dropdown.Item>
                    </Dropdown.Menu>
                  </Dropdown>
                )}
              </div>
            </div>
          </div>
        </Container>
        </Navbar>
      </div>
      {/* Categories Navbar */}
      <div ref={categoriesBarRef} className={navStyles.navCategoriesWrapper}>
        <Navbar expand="lg" className={`${navStyles.navCategoriesBar} ${darkMode ? navStyles.navDark : ''}`}>
        <Container fluid>
          {isMobile ? (
            <button
              className={`${navStyles.navCategoriesToggle} ${mobileMenuOpen ? navStyles.navCategoriesToggleActive : ''}`}
              aria-controls="categories-navbar"
              aria-expanded={mobileMenuOpen}
              onClick={() => setMobileMenuOpen(v => !v)}
            >
              <span style={{fontSize:'13px', fontWeight:600}}>
                {mobileMenuOpen ? 'Hide Categories' : 'Show Categories'}
              </span>
            </button>
          ) : (
            <Navbar.Toggle 
              aria-controls="categories-navbar" 
              className={navStyles.navCategoriesToggle}
            />
          )}
          <Navbar.Collapse id="categories-navbar" className={navStyles.navCategoriesCollapse} in={mobileMenuOpen || undefined}>
            <Nav className={navStyles.navCategories}>
              <Nav.Link onClick={() => navigate('/')} className={`${navStyles.navCategoryLink} ${isActive('/home') || currentPath==='/' ? navStyles.navActiveLink : ''}`}>
                Home
              </Nav.Link>
              <Nav.Link onClick={() => navigate('/parlor/home')} className={`${navStyles.navCategoryLink} ${isActive('/parlor') ? navStyles.navActiveLink : ''}`}>
                Parlor Services
              </Nav.Link>
              <Nav.Link onClick={() => navigate('/wedding/home')} className={`${navStyles.navCategoryLink} ${isActive('/wedding') ? navStyles.navActiveLink : ''}`}>
                Wedding Products
              </Nav.Link>
              <Nav.Link onClick={() => navigate('/rental/home')} className={`${navStyles.navCategoryLink} ${isActive('/rental') ? navStyles.navActiveLink : ''}`}>
                Rental Products
              </Nav.Link>
              <Nav.Link onClick={() => navigate('/customization/home')} className={`${navStyles.navCategoryLink} ${isActive('/customization') ? navStyles.navActiveLink : ''}`}>
                Customization
              </Nav.Link>
              
              <Nav.Link onClick={() => navigate('/parlor/home')} className={`${navStyles.navCategoryLink} ${isActive('/sale') ? navStyles.navActiveLink : ''}`}>
                SALE
              </Nav.Link>
            </Nav>
          </Navbar.Collapse>
        </Container>
        </Navbar>
      </div>
    </div>
    <div className={navStyles.navSpacer} aria-hidden="true" />
    </>
  );
};

export { AppNavbar as Navbar };