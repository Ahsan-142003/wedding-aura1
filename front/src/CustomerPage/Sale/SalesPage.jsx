import React from 'react';
import SalesStyle from './SalesPage.module.css';
import { Navbar } from '../MainPage/Navbar';
import { Footer } from '../MainPage/Footer';

export default function SalesPage() {
  // Sample data based on your models
  const categoryData = {
    parlorAppointments: [
      {
        id: 1,
        name: "Bridal Makeup Package",
        price: 15000,
        duration: "3 hours",
        description: "Complete bridal makeup with trial session",
        image: "/images/bridal-makeup.jpg",
        isOnSale: true,
        salePercentage: 15
      },
      {
        id: 2,
        name: "Hair Styling & Coloring",
        price: 5000,
        duration: "2 hours",
        description: "Professional hair styling and coloring service",
        image: "/images/hair-styling.jpg",
        isOnSale: false,
        salePercentage: 0
      },
      {
        id: 3,
        name: "Facial Treatment",
        price: 3000,
        duration: "1.5 hours",
        description: "Luxury facial with skincare products",
        image: "/images/facial.jpg",
        isOnSale: true,
        salePercentage: 20
      }
    ],
    rentalProducts: [
      {
        id: 1,
        name: "Designer Lehenga",
        price: 8000,
        category: "Traditional",
        description: "Heavy embroidered lehenga for weddings",
        image: "/images/lehenga.jpg",
        stock: 5,
        isOnSale: true,
        salePercentage: 10
      },
      {
        id: 2,
        name: "Evening Gown",
        price: 6000,
        category: "Western",
        description: "Elegant evening gown for special events",
        image: "/images/gown.jpg",
        stock: 3,
        isOnSale: false,
        salePercentage: 0
      },
      {
        id: 3,
        name: "Bridal Jewelry Set",
        price: 12000,
        category: "Accessories",
        description: "Kundan jewelry set for bridal look",
        image: "/images/jewelry.jpg",
        stock: 2,
        isOnSale: true,
        salePercentage: 15
      }
    ],
    customizeProducts: [
      {
        id: 1,
        name: "Custom Makeup Palette",
        price: 4500,
        category: "Beauty",
        description: "Create your own custom color palette",
        image: "/images/palette.jpg",
        productionTime: 7,
        isOnSale: false,
        salePercentage: 0
      },
      {
        id: 2,
        name: "Personalized Perfume",
        price: 6800,
        category: "Fragrance",
        description: "Custom fragrance crafted for you",
        image: "/images/perfume.jpg",
        productionTime: 10,
        isOnSale: true,
        salePercentage: 12
      },
      {
        id: 3,
        name: "Bespoke Skincare",
        price: 7500,
        category: "Skincare",
        description: "Skincare products tailored to your skin type",
        image: "/images/skincare.jpg",
        productionTime: 5,
        isOnSale: true,
        salePercentage: 18
      }
    ],
    weddingProducts: [
      {
        id: 1,
        name: "Complete Wedding Package",
        price: 150000,
        category: "Package",
        description: "Full wedding services including makeup, hair, and styling",
        image: "/images/wedding-package.jpg",
        duration: "Full Day",
        isOnSale: true,
        salePercentage: 20
      },
      {
        id: 2,
        name: "Groom Styling",
        price: 25000,
        category: "Groom",
        description: "Complete grooming package for the groom",
        image: "/images/groom-styling.jpg",
        duration: "3 hours",
        isOnSale: false,
        salePercentage: 0
      },
      {
        id: 3,
        name: "Bridal Party Package",
        price: 45000,
        category: "Group",
        description: "Services for bridesmaids and family members",
        image: "/images/bridal-party.jpg",
        duration: "4 hours",
        isOnSale: true,
        salePercentage: 15
      }
    ]
  };

  const calculateDiscountedPrice = (price, salePercentage) => {
    return price - (price * salePercentage / 100);
  };

  return (
    <>
      <Navbar />
      <div className={SalesStyle.salesContainer}>
        <div className={SalesStyle.pageWrapper}>
        
        {/* Header */}
        <div className={SalesStyle.sectionHeader}>
          <h1 className={SalesStyle.mainHeading}>Premium Beauty & Wedding Services</h1>
          <p className={SalesStyle.subHeading}>Discover our exclusive range of services and products</p>
        </div>

        {/* Parlor Appointments Section */}
        <section className={SalesStyle.categorySection}>
          <div className={SalesStyle.categoryHeader}>
            <div className={SalesStyle.categoryTitleWrapper}>
              <span className={SalesStyle.categoryIcon}>💇‍♀️</span>
              <h2 className={SalesStyle.categoryTitle}>Parlor Appointments</h2>
            </div>
            <p className={SalesStyle.categoryDescription}>Book professional beauty services with our expert stylists</p>
          </div>
          
          <div className={SalesStyle.cardsGrid}>
            {categoryData.parlorAppointments.map(service => (
              <div key={service.id} className={SalesStyle.productCard}>
                <div className={SalesStyle.cardImage}>
                  <div className={SalesStyle.imagePlaceholder}>
                    {service.name.split(' ').map(word => word[0]).join('')}
                  </div>
                  {service.isOnSale && (
                    <div className={SalesStyle.saleBadge}>
                      {service.salePercentage}% OFF
                    </div>
                  )}
                </div>
                
                <div className={SalesStyle.cardContent}>
                  <h3 className={SalesStyle.productName}>{service.name}</h3>
                  <p className={SalesStyle.productDescription}>{service.description}</p>
                  
                  <div className={SalesStyle.productDetails}>
                    <div className={SalesStyle.detailItem}>
                      <span className={SalesStyle.detailLabel}>Duration:</span>
                      <span>{service.duration}</span>
                    </div>
                  </div>
                  
                  <div className={SalesStyle.priceSection}>
                    {service.isOnSale ? (
                      <>
                        <span className={SalesStyle.originalPrice}>₹{service.price}</span>
                        <span className={SalesStyle.discountedPrice}>
                          ₹{calculateDiscountedPrice(service.price, service.salePercentage)}
                        </span>
                      </>
                    ) : (
                      <span className={SalesStyle.normalPrice}>₹{service.price}</span>
                    )}
                  </div>
                  
                  <button className={SalesStyle.bookButton}>
                    Book Appointment
                  </button>
                </div>
              </div>
            ))}
          </div>
        </section>

        {/* Rental Products Section */}
        <section className={SalesStyle.categorySection}>
          <div className={SalesStyle.categoryHeader}>
            <div className={SalesStyle.categoryTitleWrapper}>
              <span className={SalesStyle.categoryIcon}>👗</span>
              <h2 className={SalesStyle.categoryTitle}>Rental Products</h2>
            </div>
            <p className={SalesStyle.categoryDescription}>Rent premium outfits and accessories for special occasions</p>
          </div>
          
          <div className={SalesStyle.cardsGrid}>
            {categoryData.rentalProducts.map(product => (
              <div key={product.id} className={SalesStyle.productCard}>
                <div className={SalesStyle.cardImage}>
                  <div className={SalesStyle.imagePlaceholder}>
                    {product.name.split(' ').map(word => word[0]).join('')}
                  </div>
                  {product.isOnSale && (
                    <div className={SalesStyle.saleBadge}>
                      {product.salePercentage}% OFF
                    </div>
                  )}
                  <div className={SalesStyle.stockBadge}>
                    {product.stock} in stock
                  </div>
                </div>
                
                <div className={SalesStyle.cardContent}>
                  <h3 className={SalesStyle.productName}>{product.name}</h3>
                  <p className={SalesStyle.productDescription}>{product.description}</p>
                  
                  <div className={SalesStyle.productDetails}>
                    <div className={SalesStyle.detailItem}>
                      <span className={SalesStyle.detailLabel}>Category:</span>
                      <span>{product.category}</span>
                    </div>
                  </div>
                  
                  <div className={SalesStyle.priceSection}>
                    {product.isOnSale ? (
                      <>
                        <span className={SalesStyle.originalPrice}>₹{product.price}</span>
                        <span className={SalesStyle.discountedPrice}>
                          ₹{calculateDiscountedPrice(product.price, product.salePercentage)}
                        </span>
                      </>
                    ) : (
                      <span className={SalesStyle.normalPrice}>₹{product.price}</span>
                    )}
                  </div>
                  
                  <button className={SalesStyle.rentButton}>
                    Rent Now
                  </button>
                </div>
              </div>
            ))}
          </div>
        </section>

        {/* Customize Products Section */}
        <section className={SalesStyle.categorySection}>
          <div className={SalesStyle.categoryHeader}>
            <div className={SalesStyle.categoryTitleWrapper}>
              <span className={SalesStyle.categoryIcon}>🎨</span>
              <h2 className={SalesStyle.categoryTitle}>Customize Products</h2>
            </div>
            <p className={SalesStyle.categoryDescription}>Personalized products crafted just for you</p>
          </div>
          
          <div className={SalesStyle.cardsGrid}>
            {categoryData.customizeProducts.map(product => (
              <div key={product.id} className={SalesStyle.productCard}>
                <div className={SalesStyle.cardImage}>
                  <div className={SalesStyle.imagePlaceholder}>
                    {product.name.split(' ').map(word => word[0]).join('')}
                  </div>
                  {product.isOnSale && (
                    <div className={SalesStyle.saleBadge}>
                      {product.salePercentage}% OFF
                    </div>
                  )}
                </div>
                
                <div className={SalesStyle.cardContent}>
                  <h3 className={SalesStyle.productName}>{product.name}</h3>
                  <p className={SalesStyle.productDescription}>{product.description}</p>
                  
                  <div className={SalesStyle.productDetails}>
                    <div className={SalesStyle.detailItem}>
                      <span className={SalesStyle.detailLabel}>Production Time:</span>
                      <span>{product.productionTime} days</span>
                    </div>
                    <div className={SalesStyle.detailItem}>
                      <span className={SalesStyle.detailLabel}>Category:</span>
                      <span>{product.category}</span>
                    </div>
                  </div>
                  
                  <div className={SalesStyle.priceSection}>
                    {product.isOnSale ? (
                      <>
                        <span className={SalesStyle.originalPrice}>₹{product.price}</span>
                        <span className={SalesStyle.discountedPrice}>
                          ₹{calculateDiscountedPrice(product.price, product.salePercentage)}
                        </span>
                      </>
                    ) : (
                      <span className={SalesStyle.normalPrice}>₹{product.price}</span>
                    )}
                  </div>
                  
                  <button className={SalesStyle.customizeButton}>
                    Customize Now
                  </button>
                </div>
              </div>
            ))}
          </div>
        </section>

        {/* Wedding Products Section */}
        <section className={SalesStyle.categorySection}>
          <div className={SalesStyle.categoryHeader}>
            <div className={SalesStyle.categoryTitleWrapper}>
              <span className={SalesStyle.categoryIcon}>💒</span>
              <h2 className={SalesStyle.categoryTitle}>Wedding Products</h2>
            </div>
            <p className={SalesStyle.categoryDescription}>Complete wedding solutions and packages</p>
          </div>
          
          <div className={SalesStyle.cardsGrid}>
            {categoryData.weddingProducts.map(product => (
              <div key={product.id} className={SalesStyle.productCard}>
                <div className={SalesStyle.cardImage}>
                  <div className={SalesStyle.imagePlaceholder}>
                    {product.name.split(' ').map(word => word[0]).join('')}
                  </div>
                  {product.isOnSale && (
                    <div className={SalesStyle.saleBadge}>
                      {product.salePercentage}% OFF
                    </div>
                  )}
                </div>
                
                <div className={SalesStyle.cardContent}>
                  <h3 className={SalesStyle.productName}>{product.name}</h3>
                  <p className={SalesStyle.productDescription}>{product.description}</p>
                  
                  <div className={SalesStyle.productDetails}>
                    <div className={SalesStyle.detailItem}>
                      <span className={SalesStyle.detailLabel}>Duration:</span>
                      <span>{product.duration}</span>
                    </div>
                    <div className={SalesStyle.detailItem}>
                      <span className={SalesStyle.detailLabel}>Category:</span>
                      <span>{product.category}</span>
                    </div>
                  </div>
                  
                  <div className={SalesStyle.priceSection}>
                    {product.isOnSale ? (
                      <>
                        <span className={SalesStyle.originalPrice}>₹{product.price}</span>
                        <span className={SalesStyle.discountedPrice}>
                          ₹{calculateDiscountedPrice(product.price, product.salePercentage)}
                        </span>
                      </>
                    ) : (
                      <span className={SalesStyle.normalPrice}>₹{product.price}</span>
                    )}
                  </div>
                  
                  <button className={SalesStyle.weddingButton}>
                    View Package
                  </button>
                </div>
              </div>
            ))}
          </div>
        </section>

        </div>
      </div>
      <Footer />
    </>
  );
}