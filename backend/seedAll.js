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
  'https://dummyimage.com/300x300/cccccc/000000&text=Product1',
  'https://dummyimage.com/300x300/cccccc/000000&text=Product2',
  'https://dummyimage.com/300x300/cccccc/000000&text=Product3',
  'https://dummyimage.com/300x300/cccccc/000000&text=Product4',
  'https://dummyimage.com/300x300/cccccc/000000&text=Product5'
];
const serviceImages = [
  'https://dummyimage.com/300x300/cccccc/000000&text=Service1',
  'https://dummyimage.com/300x300/cccccc/000000&text=Service2',
  'https://dummyimage.com/300x300/cccccc/000000&text=Service3',
  'https://dummyimage.com/300x300/cccccc/000000&text=Service4',
  'https://dummyimage.com/300x300/cccccc/000000&text=Service5'
];
const rentalImages = [
  'https://dummyimage.com/300x300/cccccc/000000&text=Rental1',
  'https://dummyimage.com/300x300/cccccc/000000&text=Rental2',
  'https://dummyimage.com/300x300/cccccc/000000&text=Rental3',
  'https://dummyimage.com/300x300/cccccc/000000&text=Rental4',
  'https://dummyimage.com/300x300/cccccc/000000&text=Rental5'
];
const customizeImages = [
  'https://dummyimage.com/300x300/cccccc/000000&text=Customize1',
  'https://dummyimage.com/300x300/cccccc/000000&text=Customize2',
  'https://dummyimage.com/300x300/cccccc/000000&text=Customize3',
  'https://dummyimage.com/300x300/cccccc/000000&text=Customize4',
  'https://dummyimage.com/300x300/cccccc/000000&text=Customize5'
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
    const vendors = JSON.parse(fs.readFileSync(DATA_PATH, 'utf-8'));
    await Vendor.deleteMany({});
    await Product.deleteMany({});
    await Service.deleteMany({});
    await Rental.deleteMany({});
    await Customize.deleteMany({});
    const categories = await Category.find({});
    const insertedVendors = await Vendor.insertMany(vendors);
    let products = [];
    let services = [];
    let rentals = [];
    let customizes = [];
    // Realistic names and actual categories
    const productNames = [
      'Bridal Lehenga', 'Groom Sherwani', 'Wedding Jewelry', 'Bridal Handbag', 'Wedding Shoes',
      'Wedding Gifts', 'Wedding Decoration', 'Wedding Invitation Card', 'Bridal Bangles', 'Bridal Footwear',
      'Kids Wedding Outfits', 'Men Formal Suits', 'Men Fancy Dresses', 'Men Formal Shoes', 'Women Long Frocks',
      'Bridal Makeup Kit', 'Bridal Dupatta', 'Bridal Mehndi', 'Bridal Facial Kit', 'Bridal Hair Accessories'
    ];
    // Define categories for products, rentals, and customizes
    const productCategories = categories.filter(c => c.type === 'product').map(c => c.name);
    const rentalCategories = categories.filter(c => c.type === 'rental').map(c => c.name);
    const customizeCategories = categories.filter(c => c.type === 'customize').map(c => c.name);
    const rentalNames = [
      'Lehenga Rental', 'Sherwani Rental', 'Jewelry Rental', 'Handbag Rental', 'Shoes Rental',
      'Gift Rental', 'Decoration Rental', 'Invitation Card Rental', 'Bangles Rental', 'Footwear Rental',
      'Kids Outfit Rental', 'Men Suit Rental', 'Fancy Dress Rental', 'Formal Shoes Rental', 'Long Frock Rental',
      'Makeup Kit Rental', 'Dupatta Rental', 'Mehndi Rental', 'Facial Kit Rental', 'Hair Accessories Rental'
    ];
    const customizeNames = [
      'Custom Lehenga', 'Custom Sherwani', 'Custom Jewelry', 'Custom Handbag', 'Custom Shoes',
      'Custom Gift', 'Custom Decoration', 'Custom Invitation Card', 'Custom Bangles', 'Custom Footwear',
      'Custom Kids Outfit', 'Custom Men Suit', 'Custom Fancy Dress', 'Custom Formal Shoes', 'Custom Long Frock',
      'Custom Makeup Kit', 'Custom Dupatta', 'Custom Mehndi', 'Custom Facial Kit', 'Custom Hair Accessories'
    ];
    const serviceNames = [
      'Bridal Makeup', 'Facial', 'Mehndi', 'Hairstyling', 'Manicure', 'Pedicure', 'Waxing', 'Threading', 'Massage', 'Bleach',
      'Party Makeup', 'Engagement Makeup', 'Reception Makeup', 'Saree Draping', 'Nail Art', 'Hair Coloring', 'Hair Cut', 'Hair Spa', 'Body Polishing', 'Skin Treatment',
      'Bridal Package', 'Pre-Bridal Package', 'Post-Bridal Package', 'Groom Makeup', 'Kids Makeup', 'Eye Makeup', 'Lip Makeup', 'Contouring', 'Makeup Consultation', 'Makeup Classes',
      'Hair Extensions', 'Hair Smoothening', 'Hair Rebonding', 'Hair Keratin', 'Hair Botox', 'Hair Highlights', 'Hair Perming', 'Hair Straightening', 'Hair Volumizing', 'Hair Care',
      'Skin Care', 'Acne Treatment', 'Anti-Aging Treatment', 'Tan Removal', 'Pigmentation Treatment', 'Hydra Facial', 'Gold Facial', 'Diamond Facial', 'Fruit Facial', 'Glow Facial'
    ];
      const serviceCategories = categories.filter(c => c.type === 'service').map(c => c.name);
    for (const vendor of insertedVendors) {
      if (vendor.role === 'Wedding Shop') {
        for (let i = 0; i < 20; i++) {
          products.push({
            vendorId: vendor._id,
            name: productNames[i % productNames.length],
            category: productCategories[i % productCategories.length] || 'General',
            basePrice: 1000 + i * 100,
            description: `High quality ${productNames[i % productNames.length]}`,
            careInstructions: 'Standard care instructions',
            image: productImages[i % productImages.length],
            gallery: [],
            stockType: 'simple',
            simpleColors: [{ name: 'Red', code: '#ff0000', stock: 10, price: 1000 + i * 100 }],
            materials: ['Cotton', 'Silk'],
            productionType: 'Not Applicable',
            brand: vendor.firstName + ' Brand',
            isAvailable: true,
            location: 'Wah Cantt',
            rating: 4.5,
            ratedBy: 120,
            isOnSale: false,
            salePercentage: 0
          });
          rentals.push({
            vendorId: vendor._id,
            name: rentalNames[i % rentalNames.length],
            category: rentalCategories[i % rentalCategories.length] || 'General',
            price: 2000 + i * 200,
            description: `Rental for ${rentalNames[i % rentalNames.length]}`,
            measurements: 'Standard measurements',
            targetGender: 'Both',
            location: 'Wah Cantt',
            image: rentalImages[i % rentalImages.length],
            gallery: [],
            stock: 5,
            isOnSale: false,
            salePercentage: 0
          });
          customizes.push({
            vendorId: vendor._id,
            name: customizeNames[i % customizeNames.length],
            category: customizeCategories[i % customizeCategories.length] || 'General',
            price: 1500 + i * 150,
            description: `Customization for ${customizeNames[i % customizeNames.length]}`,
            image: '',
            gallery: [],
            location: 'Wah Cantt',
            isOnSale: false,
            salePercentage: 0
          });
        }
      } else if (vendor.role === 'Parlor') {
        for (let i = 0; i < 50; i++) {
          services.push({
            vendorId: vendor._id,
            name: serviceNames[i % serviceNames.length],
            category: serviceCategories[i % serviceCategories.length] || 'General',
            price: 500 + i * 50,
            duration: `${30 + i * 10} min`,
            description: `Service: ${serviceNames[i % serviceNames.length]}`,
            location: 'Wah Cantt',
            image: serviceImages[i % serviceImages.length],
            gallery: [],
            isOnSale: false,
            salePercentage: 0,
            startDate: '2025-11-01',
            endDate: '2025-12-31',
            commonDays: { mon: true, tue: true, wed: true, thu: true, fri: true, sat: false, sun: false },
            commonSlots: [ { time: '10:00' }, { time: '12:00' }, { time: '14:00' } ],
            customDaySlots: {
              mon: [{ time: '10:00' }],
              tue: [{ time: '12:00' }],
              wed: [{ time: '14:00' }],
              thu: [{ time: '16:00' }],
              fri: [{ time: '18:00' }],
              sat: [],
              sun: []
            }
          });
        }
      }
    }
    await Product.insertMany(products);
    await Service.insertMany(services);
    await Rental.insertMany(rentals);
    await Customize.insertMany(customizes);
    console.log('Vendors, products, services, rentals, and customizes seeded successfully!');
    mongoose.disconnect();
  } catch (err) {
    console.error('Error seeding all:', err);
    mongoose.disconnect();
    process.exit(1);
  }
}

seedAll();
