import React from 'react';
import style from './Footer.module.css';

export const Footer = () => {
  return (
     <footer className={style.footer}>
          <div className={style.footerContainer}>
            <div className={style.footerAbout}>
              {/* Image served from public/ directory */}
              <img src="/wa_without.png" alt="Wedding Aura Logo" className={style.footerLogo} />
              <p>Your one-stop destination for wedding shopping and beauty services. Celebrate your big day with ease and elegance.</p>
            </div>
    
            <div className={style.footerLinks}>
              <h4>Quick Links</h4>
              <ul>
                <li><a href="/">Home</a></li>
                <li><a href="/parlor/home">Beauty Services</a></li>
                <li><a href="/wedding/home">Wedding Products</a></li>
                <li><a href="/rental-dresses">Rental Dresses</a></li>
                <li><a href="/register-shop">Register Your Shop</a></li>
              </ul>
            </div>
    
            <div className={style.footerContact}>
              <h4>Contact Us</h4>
              <p>Email: <a href="mailto:support@weddingaura.com">support@weddingaura.com</a></p>
              <p>Phone: <a href="tel:+1234567890">+1 234 567 890</a></p>
              <p>Location: Wedding Aura HQ, City Center</p>
            </div>
    
            <div className={style.footerSocial}>
              <h4>Follow Us</h4>
              <div className={style.socialIcons}>
                <a href="#"><i className="fab fa-facebook-f"></i></a>
                <a href="#"><i className="fab fa-instagram"></i></a>
                <a href="#"><i className="fab fa-pinterest-p"></i></a>
              </div>
            </div>
          </div>
    
          <div className={style.footerBottom}>
            <p>&copy; 2025 <strong>Wedding Aura</strong>. All rights reserved.</p>
          </div>
        </footer>
  )
}

