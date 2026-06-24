// Seeds exactly 3 demo shipments — depends on config/db.js and models/Shipment.js

require('dotenv').config();

const connectDB = require('../config/db');
const Shipment = require('../models/Shipment');

const seedData = async () => {
  try {
    await connectDB();

    await Shipment.deleteMany({});

    await Shipment.insertMany([
      {
        shipmentId: 'SHP-1001',
        productName: 'MMR Vaccine',
        origin: 'Mumbai',
        destination: 'Delhi',
        status: 'In Transit',
        tempRange: { min: 2, max: 8 },
        safeZone: { minLat: 18.8, maxLat: 28.9, minLng: 72.6, maxLng: 77.4 },
      },
      {
        shipmentId: 'SHP-1002',
        productName: 'Insulin Biosimilar',
        origin: 'Bengaluru',
        destination: 'Chennai',
        status: 'In Transit',
        tempRange: { min: 2, max: 8 },
        safeZone: { minLat: 12.5, maxLat: 13.2, minLng: 77.4, maxLng: 80.4 },
      },
      {
        shipmentId: 'SHP-1003',
        productName: 'mRNA Cancer Therapy',
        origin: 'Hyderabad',
        destination: 'Pune',
        status: 'In Transit',
        tempRange: { min: -20, max: -15 },
        safeZone: { minLat: 17.2, maxLat: 18.8, minLng: 73.7, maxLng: 78.6 },
      },
    ]);

    console.log('3 Shipments Seeded Successfully');
    process.exit();
  } catch (error) {
    console.error(error);
    process.exit(1);
  }
};

seedData();