// Home.jsx
import React from 'react';
import styles from './Home.module.css';

const Home = () => {
  // Sample data
  const appointments = [
    { id: 1, service: 'Bridal Makeup', vendor: 'Luxury Bridals', date: '15 Oct 2023', time: '10:00 AM', status: 'Confirmed' },
    { id: 2, service: 'Hair Styling', vendor: 'Glamour Studio', date: '20 Oct 2023', time: '2:30 PM', status: 'Pending' },
    { id: 3, service: 'Facial Treatment', vendor: 'Skin Care Center', date: '25 Oct 2023', time: '11:15 AM', status: 'Confirmed' },
    { id: 4, service: 'Mehndi Art', vendor: 'Henna Masters', date: '28 Oct 2023', time: '4:00 PM', status: 'Completed' }
  ];

  const products = [
    { id: 1, name: 'Bridal Jewelry Set', price: '$249', vendor: 'Royal Jewelers', image: '/placeholder-jewelry.jpg', rating: 4.8, category: 'Accessories' },
    { id: 2, name: 'Wedding Veil', price: '$89', vendor: 'Bridal Elegance', image: '/placeholder-veil.jpg', rating: 4.5, category: 'Accessories' },
    { id: 3, name: 'Bridal Bouquet', price: '$120', vendor: 'Floral Designs', image: '/placeholder-bouquet.jpg', rating: 4.9, category: 'Flowers' },
    { id: 4, name: 'Groom\'s Boutonniere', price: '$35', vendor: 'Floral Designs', image: '/placeholder-boutonniere.jpg', rating: 4.7, category: 'Flowers' },
    { id: 5, name: 'Wedding Invitations', price: '$150', vendor: 'Elegant Papers', image: '/placeholder-invitations.jpg', rating: 4.6, category: 'Stationery' },
    { id: 6, name: 'Bridal Shoes', price: '$180', vendor: 'Designer Footwear', image: '/placeholder-shoes.jpg', rating: 4.8, category: 'Accessories' }
  ];

  const vendors = [
    { id: 1, name: 'Luxury Bridals', rating: 4.9, services: ['Makeup', 'Hair', 'Nails'], image: '/placeholder-vendor1.jpg' },
    { id: 2, name: 'Glamour Studio', rating: 4.7, services: ['Hair', 'Makeup', 'Spa'], image: '/placeholder-vendor2.jpg' },
    { id: 3, name: 'Henna Masters', rating: 4.8, services: ['Mehndi', 'Bridal Art'], image: '/placeholder-vendor3.jpg' },
    { id: 4, name: 'Royal Jewelers', rating: 4.9, services: ['Jewelry', 'Accessories'], image: '/placeholder-vendor4.jpg' }
  ];

  return (
    <div className={styles.homeContainer}>
      {/* Navigation */}
      <nav className={styles.navBar}>
        <div className={styles.navContainer}>
          <div className={styles.logo}>BridalBliss</div>
          <div className={styles.navMenu}>
            <a href="#" className={styles.navLink}>Home</a>
            <a href="#" className={styles.navLink}>Services</a>
            <a href="#" className={styles.navLink}>Products</a>
            <a href="#" className={styles.navLink}>Vendors</a>
            <a href="#" className={styles.navLink}>About</a>
            <a href="#" className={styles.navLink}>Contact</a>
          </div>
          <div className={styles.navActions}>
            <button className={styles.iconBtn}>
              <span className={styles.iconSearch}></span>
            </button>
            <button className={styles.iconBtn}>
              <span className={styles.iconCart}></span>
              <span className={styles.cartBadge}>3</span>
            </button>
            <button className={styles.iconBtn}>
              <span className={styles.iconUser}></span>
            </button>
          </div>
        </div>
      </nav>

      {/* Hero Section */}
      <section className={styles.heroSection}>
        <div className={styles.heroContent}>
          <div className={styles.heroText}>
            <h1 className={styles.heroTitle}>Your Perfect Wedding Experience Starts Here</h1>
            <p className={styles.heroDesc}>Book appointments with top parlors and discover exquisite wedding products from trusted vendors</p>
            <div className={styles.heroCta}>
              <button className={styles.ctaPrimary}>Book Appointment</button>
              <button className={styles.ctaSecondary}>Shop Products</button>
            </div>
          </div>
          <div className={styles.heroImage}>
            <img src="/hero-wedding.jpg" alt="Happy couple" className={styles.heroImg} />
          </div>
        </div>
      </section>

      {/* Stats Section */}
      <section className={styles.statsSection}>
        <div className={styles.statsContainer}>
          <div className={styles.statItem}>
            <h3 className={styles.statNumber}>500+</h3>
            <p className={styles.statLabel}>Verified Vendors</p>
          </div>
          <div className={styles.statItem}>
            <h3 className={styles.statNumber}>10,000+</h3>
            <p className={styles.statLabel}>Happy Couples</p>
          </div>
          <div className={styles.statItem}>
            <h3 className={styles.statNumber}>2,500+</h3>
            <p className={styles.statLabel}>Wedding Products</p>
          </div>
          <div className={styles.statItem}>
            <h3 className={styles.statNumber}>100+</h3>
            <p className={styles.statLabel}>Cities</p>
          </div>
        </div>
      </section>

      {/* Appointments Section */}
      <section className={styles.section}>
        <div className={styles.sectionHeader}>
          <h2 className={styles.sectionTitle}>Your Appointments</h2>
          <a href="#" className={styles.viewAllLink}>View All</a>
        </div>
        <div className={styles.appointmentsGrid}>
          {appointments.map(appointment => (
            <div key={appointment.id} className={styles.appointmentCard}>
              <div className={styles.appointmentHeader}>
                <h3 className={styles.serviceName}>{appointment.service}</h3>
                <span className={`${styles.statusBadge} ${styles[appointment.status.toLowerCase()]}`}>
                  {appointment.status}
                </span>
              </div>
              <p className={styles.vendorName}>{appointment.vendor}</p>
              <div className={styles.appointmentDateTime}>
                <span className={styles.dateIcon}></span>
                <span>{appointment.date} at {appointment.time}</span>
              </div>
              <div className={styles.appointmentActions}>
                <button className={styles.actionBtn}>Details</button>
                <button className={styles.actionBtnOutline}>Reschedule</button>
              </div>
            </div>
          ))}
        </div>
      </section>

      {/* Products Section */}
      <section className={styles.section}>
        <div className={styles.sectionHeader}>
          <h2 className={styles.sectionTitle}>Featured Wedding Products</h2>
          <a href="#" className={styles.viewAllLink}>View All</a>
        </div>
        <div className={styles.categoryFilters}>
          <button className={`${styles.filterBtn} ${styles.filterActive}`}>All</button>
          <button className={styles.filterBtn}>Accessories</button>
          <button className={styles.filterBtn}>Flowers</button>
          <button className={styles.filterBtn}>Stationery</button>
          <button className={styles.filterBtn}>Decor</button>
        </div>
        <div className={styles.productsGrid}>
          {products.map(product => (
            <div key={product.id} className={styles.productCard}>
              <div className={styles.productImage}>
                <img src={product.image} alt={product.name} className={styles.productImg} />
                <div className={styles.productOverlay}>
                  <button className={styles.quickViewBtn}>Quick View</button>
                </div>
                <span className={styles.productCategory}>{product.category}</span>
              </div>
              <div className={styles.productInfo}>
                <h3 className={styles.productName}>{product.name}</h3>
                <p className={styles.productVendor}>by {product.vendor}</p>
                <div className={styles.productMeta}>
                  <span className={styles.productPrice}>{product.price}</span>
                  <span className={styles.productRating}>
                    <span className={styles.starIcon}></span> {product.rating}
                  </span>
                </div>
                <button className={styles.addToCartBtn}>Add to Cart</button>
              </div>
            </div>
          ))}
        </div>
      </section>

      {/* Vendors Section */}
      <section className={styles.section}>
        <div className={styles.sectionHeader}>
          <h2 className={styles.sectionTitle}>Featured Vendors</h2>
          <a href="#" className={styles.viewAllLink}>View All</a>
        </div>
        <div className={styles.vendorsGrid}>
          {vendors.map(vendor => (
            <div key={vendor.id} className={styles.vendorCard}>
              <div className={styles.vendorImage}>
                <img src={vendor.image} alt={vendor.name} className={styles.vendorImg} />
              </div>
              <div className={styles.vendorInfo}>
                <h3 className={styles.vendorName}>{vendor.name}</h3>
                <div className={styles.vendorRating}>
                  <span className={styles.starIcon}></span> {vendor.rating}
                </div>
                <div className={styles.vendorServices}>
                  {vendor.services.map((service, index) => (
                    <span key={index} className={styles.serviceTag}>{service}</span>
                  ))}
                </div>
                <button className={styles.vendorBtn}>View Profile</button>
              </div>
            </div>
          ))}
        </div>
      </section>

      {/* Testimonials Section */}
      <section className={styles.testimonialsSection}>
        <h2 className={styles.sectionTitle}>What Our Customers Say</h2>
        <div className={styles.testimonialsContainer}>
          <div className={styles.testimonialCard}>
            <div className={styles.testimonialContent}>
              <p className={styles.testimonialText}>"Found the perfect makeup artist and all my wedding accessories in one place. Made planning so much easier!"</p>
            </div>
            <div className={styles.testimonialAuthor}>
              <img src="/user1.jpg" alt="Ayesha" className={styles.authorImage} />
              <div className={styles.authorInfo}>
                <h4 className={styles.authorName}>Ayesha Khan</h4>
                <p className={styles.authorWedding}>Married in October 2023</p>
              </div>
            </div>
          </div>
          <div className={styles.testimonialCard}>
            <div className={styles.testimonialContent}>
              <p className={styles.testimonialText}>"The vendors on this platform are truly professional. My bridal makeup was exactly how I envisioned it."</p>
            </div>
            <div className={styles.testimonialAuthor}>
              <img src="/user2.jpg" alt="Sarah" className={styles.authorImage} />
              <div className={styles.authorInfo}>
                <h4 className={styles.authorName}>Sarah Ahmed</h4>
                <p className={styles.authorWedding}>Married in September 2023</p>
              </div>
            </div>
          </div>
          <div className={styles.testimonialCard}>
            <div className={styles.testimonialContent}>
              <p className={styles.testimonialText}>"The quality of products exceeded my expectations. Will recommend to all my friends getting married!"</p>
            </div>
            <div className={styles.testimonialAuthor}>
              <img src="/user3.jpg" alt="Fatima" className={styles.authorImage} />
              <div className={styles.authorInfo}>
                <h4 className={styles.authorName}>Fatima Ali</h4>
                <p className={styles.authorWedding}>Married in August 2023</p>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* CTA Section */}
      <section className={styles.ctaSection}>
        <div className={styles.ctaContainer}>
          <h2 className={styles.ctaTitle}>Ready for Your Special Day?</h2>
          <p className={styles.ctaText}>Join thousands of couples who have planned their perfect wedding with us</p>
          <div className={styles.ctaButtons}>
            <button className={styles.ctaPrimary}>Find Vendors</button>
            <button className={styles.ctaSecondary}>Explore Products</button>
          </div>
        </div>
      </section>

      {/* Footer */}
      <footer className={styles.footer}>
        <div className={styles.footerContainer}>
          <div className={styles.footerSection}>
            <h3 className={styles.footerLogo}>BridalBliss</h3>
            <p className={styles.footerDesc}>Your one-stop destination for all wedding planning needs.</p>
            <div className={styles.socialLinks}>
              <a href="#" className={styles.socialLink} aria-label="Facebook">
                <span className={styles.iconFacebook}></span>
              </a>
              <a href="#" className={styles.socialLink} aria-label="Instagram">
                <span className={styles.iconInstagram}></span>
              </a>
              <a href="#" className={styles.socialLink} aria-label="Pinterest">
                <span className={styles.iconPinterest}></span>
              </a>
              <a href="#" className={styles.socialLink} aria-label="Twitter">
                <span className={styles.iconTwitter}></span>
              </a>
            </div>
          </div>
          <div className={styles.footerSection}>
            <h4 className={styles.footerTitle}>Quick Links</h4>
            <ul className={styles.footerLinks}>
              <li><a href="#" className={styles.footerLink}>Home</a></li>
              <li><a href="#" className={styles.footerLink}>Services</a></li>
              <li><a href="#" className={styles.footerLink}>Products</a></li>
              <li><a href="#" className={styles.footerLink}>Vendors</a></li>
            </ul>
          </div>
          <div className={styles.footerSection}>
            <h4 className={styles.footerTitle}>Help</h4>
            <ul className={styles.footerLinks}>
              <li><a href="#" className={styles.footerLink}>FAQ</a></li>
              <li><a href="#" className={styles.footerLink}>Privacy Policy</a></li>
              <li><a href="#" className={styles.footerLink}>Terms & Conditions</a></li>
              <li><a href="#" className={styles.footerLink}>Contact Us</a></li>
            </ul>
          </div>
          <div className={styles.footerSection}>
            <h4 className={styles.footerTitle}>Newsletter</h4>
            <p className={styles.newsletterText}>Subscribe to get updates on new vendors and products</p>
            <div className={styles.newsletterForm}>
              <input type="email" placeholder="Your email address" className={styles.newsletterInput} />
              <button className={styles.newsletterBtn}>Subscribe</button>
            </div>
          </div>
        </div>
        <div className={styles.footerBottom}>
          <p className={styles.copyright}>&copy; 2023 BridalBliss. All rights reserved.</p>
        </div>
      </footer>
    </div>
  );
};

export default Home;