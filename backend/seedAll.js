const mongoose = require('mongoose');
const Category = require('./models/Category');
const Vendor = require('./models/Vendor');
const Product = require('./models/Product');
const Service = require('./models/Service');
const Rental = require('./models/Rental');
const Customize = require('./models/Customize');
const fs = require('fs');
const path = require('path');

const MONGO_URI = 'mongodb+srv://mehak27:%40Mongo27@weddingaura.ln0rvld.mongodb.net/weddingaura'; // Replace with your actual password if needed
const DATA_PATH = path.join(__dirname, 'utils', 'dummyVendors.json');

const productImages = [
  '/uploads/products/bridal-lehenga1.jpg',
  '/uploads/products/groom-sherwani1.jpg',
  '/uploads/products/wedding-jewelry1.jpg',
  '/uploads/products/bridal-shoes1.jpg',
  '/uploads/products/wedding-ring1.jpg'
];
const serviceImages = [
  '/uploads/services/bridal-makeup1.jpg',
  '/uploads/services/facial-treatment1.jpg',
  '/uploads/services/mehndi-design1.jpg',
  '/uploads/services/hair-styling1.jpg',
  '/uploads/services/party-makeup1.jpg'
];
const rentalImages = [
  '/uploads/rentals/lehenga-rental1.jpg',
  '/uploads/rentals/sherwani-rental1.jpg',
  '/uploads/rentals/jewelry-rental1.jpg',
  '/uploads/rentals/wedding-stage1.jpg',
  '/uploads/rentals/car-decoration1.jpg'
];
const customizeImages = [
  '/uploads/customize/custom-lehenga1.jpg',
  '/uploads/customize/custom-cards1.jpg',
  '/uploads/customize/custom-jewelry1.jpg',
  '/uploads/customize/custom-sherwani1.jpg',
  '/uploads/customize/custom-decoration1.jpg'
];

function getCategory(role) {
  return role === 'Parlor' ? 'Beauty' : 'Wedding';
}

function getCommonDays() {
  return { mon: true, tue: true, wed: true, thu: true, fri: true, sat: false, sun: false };
}
function getCommonSlots() {
  return [ { time: '10:00' }, { time: '12:00' }, { time: '14:00' } ];
}
function getCustomDaySlots() {
  return {
    mon: [{ time: '10:00' }],
    tue: [{ time: '12:00' }],
    wed: [{ time: '14:00' }],
    thu: [{ time: '16:00' }],
    fri: [{ time: '18:00' }],
    sat: [],
    sun: []
  };
}

async function seedAll() {
  try {
    await mongoose.connect(MONGO_URI, { useNewUrlParser: true, useUnifiedTopology: true });
    console.log('Connected to MongoDB');
    
    // Don't clear existing data - only add new data
    console.log('Adding new data without clearing existing records');
    
    const categories = await Category.find({});
    const vendors = await Vendor.find({});
    
    console.log(`Found ${vendors.length} vendors and ${categories.length} categories`);
    
    if (vendors.length === 0) {
      console.log('No vendors found. Please create vendors first.');
      return;
    }
    
    let products = [];
    let services = [];
    let rentals = [];
    let customizes = [];
    // Realistic Pakistani wedding products
    const weddingProductNames = [
      'Bridal Red Lehenga', 'Groom Golden Sherwani', 'Kundan Jewelry Set', 'Bridal Maang Tikka', 
      'Wedding Khussa Shoes', 'Bridal Dupatta', 'Groom Sehra', 'Wedding Ring Set',
      'Bridal Bangles Set', 'Mehndi Outfit', 'Baraat Horse Decoration', 'Wedding Garland',
      'Bridal Nose Ring', 'Groom Turban', 'Wedding Invitation Cards', 'Bridal Clutch Bag',
      'Traditional Kalira', 'Wedding Chair Covers', 'Bridal Anklets', 'Groom Watch'
    ];

    const weddingRentalNames = [
      'Bridal Lehenga Rental', 'Groom Sherwani Rental', 'Heavy Jewelry Rental', 'Wedding Stage Rental',
      'Bridal Car Decoration', 'Wedding Photography Setup', 'Sound System Rental', 'Lighting Equipment',
      'Wedding Tent Rental', 'Catering Equipment', 'Wedding Furniture', 'Decoration Items',
      'PA System', 'Wedding Backdrop', 'Flower Arrangements', 'Table Settings',
      'Wedding Arch', 'Red Carpet', 'Wedding Entrance Gate', 'Traditional Dholki'
    ];

    const weddingCustomizeNames = [
      'Custom Bridal Lehenga', 'Personalized Wedding Cards', 'Custom Jewelry Design', 'Tailored Sherwani',
      'Custom Wedding Cake', 'Personalized Mehndi Design', 'Custom Photo Album', 'Wedding Favor Boxes',
      'Custom Stage Decoration', 'Personalized Wedding Video', 'Custom Flower Arrangements', 'Tailored Suits',
      'Custom Wedding Banner', 'Personalized Invitations', 'Custom Bridal Makeup', 'Wedding Theme Decoration',
      'Custom Table Settings', 'Personalized Wedding Favors', 'Custom Lighting Design', 'Bespoke Wedding Planning'
    ];

    // Realistic Pakistani parlor services
    const parlorServiceNames = [
      'Bridal Makeup', 'Party Makeup', 'Facial Treatment', 'Mehndi Application', 'Hair Styling',
      'Manicure & Pedicure', 'Threading & Waxing', 'Skin Whitening Treatment', 'Hair Cut & Blow Dry', 'Eye Makeup',
      'Engagement Makeup', 'Nikah Makeup', 'Walima Makeup', 'Pre-Bridal Treatment', 'Groom Grooming',
      'Hair Coloring', 'Hair Spa Treatment', 'Nail Art', 'Eyebrow Shaping', 'Lip Treatment',
      'Anti-Aging Facial', 'Acne Treatment', 'Hair Straightening', 'Keratin Treatment', 'Bridal Package',
      'Party Package', 'Saree Draping', 'Dupatta Setting', 'Hair Extensions', 'Makeup Trial'
    ];
    // Define categories for products, rentals, and customizes
    const productCategories = categories.filter(c => c.type === 'product').map(c => c.name);
    const rentalCategories = categories.filter(c => c.type === 'rental').map(c => c.name);
    const customizeCategories = categories.filter(c => c.type === 'customize').map(c => c.name);
    const serviceCategories = categories.filter(c => c.type === 'service').map(c => c.name);

    for (const vendor of vendors) {
      console.log(`Processing vendor: ${vendor.firstName} ${vendor.lastName} - ${vendor.role}`);
      
      if (vendor.role === 'Wedding Shop') {
        // Add 10 wedding products
        for (let i = 0; i < 10; i++) {
          products.push({
            vendorId: vendor._id,
            name: weddingProductNames[i % weddingProductNames.length],
            category: productCategories[i % productCategories.length] || 'Wedding Accessories',
            basePrice: 5000 + i * 500,
            description: `Premium quality ${weddingProductNames[i % weddingProductNames.length]} for your special day`,
            careInstructions: 'Handle with care, dry clean only',
            image: productImages[i % productImages.length],
            gallery: [],
            stockType: 'simple',
            simpleColors: [
              { name: 'Red', code: '#dc2626', stock: 15, price: 5000 + i * 500 },
              { name: 'Gold', code: '#fbbf24', stock: 12, price: 5200 + i * 500 },
              { name: 'Maroon', code: '#7f1d1d', stock: 10, price: 5100 + i * 500 }
            ],
            materials: ['Silk', 'Cotton', 'Chiffon', 'Velvet'],
            productionType: 'Ready Made',
            brand: vendor.firstName + ' Collection',
            isAvailable: true,
            location: vendor.address || 'Wah Cantt',
            rating: 4.2 + (i % 8) * 0.1,
            ratedBy: 50 + i * 5,
            isOnSale: i % 4 === 0,
            salePercentage: i % 4 === 0 ? 10 + (i % 3) * 5 : 0
          });
        }

        // Add 10 rental items
        for (let i = 0; i < 10; i++) {
          rentals.push({
            vendorId: vendor._id,
            name: weddingRentalNames[i % weddingRentalNames.length],
            category: rentalCategories[i % rentalCategories.length] || 'Wedding Equipment',
            price: 3000 + i * 300,
            description: `High quality rental service for ${weddingRentalNames[i % weddingRentalNames.length]}`,
            measurements: 'Standard size available, custom fitting on request',
            targetGender: i % 3 === 0 ? 'Male' : i % 3 === 1 ? 'Female' : 'Both',
            location: vendor.address || 'Wah Cantt',
            image: rentalImages[i % rentalImages.length],
            gallery: [],
            stock: 3 + (i % 5),
            isOnSale: i % 5 === 0,
            salePercentage: i % 5 === 0 ? 15 + (i % 2) * 5 : 0
          });
        }

        // Add 10 customization items
        for (let i = 0; i < 10; i++) {
          customizes.push({
            vendorId: vendor._id,
            name: weddingCustomizeNames[i % weddingCustomizeNames.length],
            category: customizeCategories[i % customizeCategories.length] || 'Custom Wedding',
            price: 8000 + i * 800,
            description: `Bespoke ${weddingCustomizeNames[i % weddingCustomizeNames.length]} tailored to your preferences`,
            image: customizeImages[i % customizeImages.length],
            gallery: [],
            location: vendor.address || 'Wah Cantt',
            isOnSale: i % 6 === 0,
            salePercentage: i % 6 === 0 ? 12 + (i % 3) * 3 : 0
          });
        }

      } else if (vendor.role === 'Parlor') {
        // Add 10 parlor services
        for (let i = 0; i < 10; i++) {
          services.push({
            vendorId: vendor._id,
            name: parlorServiceNames[i % parlorServiceNames.length],
            category: serviceCategories[i % serviceCategories.length] || 'Beauty Services',
            price: 1000 + i * 100,
            duration: `${60 + i * 15} min`,
            description: `Professional ${parlorServiceNames[i % parlorServiceNames.length]} service by experienced beauticians`,
            location: vendor.address || 'Wah Cantt',
            image: serviceImages[i % serviceImages.length],
            gallery: [],
            isOnSale: i % 7 === 0,
            salePercentage: i % 7 === 0 ? 20 + (i % 2) * 5 : 0,
            startDate: '2025-12-01',
            endDate: '2026-12-31',
            commonDays: { 
              mon: true, tue: true, wed: true, thu: true, fri: true, 
              sat: i % 2 === 0, sun: false 
            },
            commonSlots: [ 
              { time: '09:00' }, { time: '11:00' }, { time: '13:00' }, 
              { time: '15:00' }, { time: '17:00' } 
            ],
            customDaySlots: {
              mon: [{ time: '09:00' }, { time: '11:00' }, { time: '15:00' }],
              tue: [{ time: '10:00' }, { time: '13:00' }, { time: '17:00' }],
              wed: [{ time: '09:00' }, { time: '14:00' }, { time: '16:00' }],
              thu: [{ time: '11:00' }, { time: '13:00' }, { time: '17:00' }],
              fri: [{ time: '09:00' }, { time: '15:00' }, { time: '17:00' }],
              sat: i % 2 === 0 ? [{ time: '10:00' }, { time: '14:00' }] : [],
              sun: []
            }
          });
        }
      }
    }
    // Insert all data into database
    if (products.length > 0) {
      await Product.insertMany(products);
      console.log(`Inserted ${products.length} products`);
    }
    
    if (services.length > 0) {
      await Service.insertMany(services);
      console.log(`Inserted ${services.length} services`);
    }
    
    if (rentals.length > 0) {
      await Rental.insertMany(rentals);
      console.log(`Inserted ${rentals.length} rentals`);
    }
    
    if (customizes.length > 0) {
      await Customize.insertMany(customizes);
      console.log(`Inserted ${customizes.length} customizations`);
    }
    
    console.log('\n✅ All data seeded successfully!');
    console.log(`📊 Summary:`);
    console.log(`   Products: ${products.length}`);
    console.log(`   Services: ${services.length}`);
    console.log(`   Rentals: ${rentals.length}`);
    console.log(`   Customizations: ${customizes.length}`);
    console.log(`   Total items: ${products.length + services.length + rentals.length + customizes.length}`);
    
    mongoose.disconnect();
  } catch (err) {
    console.error('Error seeding all:', err);
    mongoose.disconnect();
    process.exit(1);
  }
}

seedAll();
