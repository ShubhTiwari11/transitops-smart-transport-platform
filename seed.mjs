import mysql from 'mysql2/promise';
import dotenv from 'dotenv';

dotenv.config();

const DATABASE_URL = process.env.DATABASE_URL;

if (!DATABASE_URL) {
  console.error('DATABASE_URL not set');
  process.exit(1);
}

const connection = await mysql.createConnection(DATABASE_URL);

try {
  console.log('Seeding database...');

  // Insert demo users
  const users = [
    {
      openId: 'fleet-manager-1',
      name: 'John Manager',
      email: 'manager@transitops.com',
      loginMethod: 'email',
      role: 'FleetManager',
      isActive: 1,
    },
    {
      openId: 'driver-1',
      name: 'Alex Driver',
      email: 'driver@transitops.com',
      loginMethod: 'email',
      role: 'Driver',
      isActive: 1,
    },
    {
      openId: 'safety-officer-1',
      name: 'Sarah Safety',
      email: 'safety@transitops.com',
      loginMethod: 'email',
      role: 'SafetyOfficer',
      isActive: 1,
    },
    {
      openId: 'analyst-1',
      name: 'Mike Analyst',
      email: 'analyst@transitops.com',
      loginMethod: 'email',
      role: 'FinancialAnalyst',
      isActive: 1,
    },
  ];

  for (const user of users) {
    const { openId, name, email, loginMethod, role, isActive } = user;
    await connection.execute(
      `INSERT IGNORE INTO users (openId, name, email, loginMethod, role, isActive, createdAt, updatedAt, lastSignedIn) 
       VALUES (?, ?, ?, ?, ?, ?, NOW(), NOW(), NOW())`,
      [openId, name, email, loginMethod, role, isActive]
    );
  }

  // Insert demo vehicles
  const vehicles = [
    {
      registrationNumber: 'VAN-001',
      name: 'Cargo Van A',
      type: 'Van',
      maxCapacity: 500,
      odometer: 45000,
      acquisitionCost: 25000,
      status: 'Available',
      region: 'North',
    },
    {
      registrationNumber: 'VAN-002',
      name: 'Cargo Van B',
      type: 'Van',
      maxCapacity: 500,
      odometer: 52000,
      acquisitionCost: 25000,
      status: 'Available',
      region: 'South',
    },
    {
      registrationNumber: 'TRUCK-001',
      name: 'Heavy Truck A',
      type: 'Truck',
      maxCapacity: 1000,
      odometer: 120000,
      acquisitionCost: 45000,
      status: 'Available',
      region: 'East',
    },
    {
      registrationNumber: 'TRUCK-002',
      name: 'Heavy Truck B',
      type: 'Truck',
      maxCapacity: 1000,
      odometer: 135000,
      acquisitionCost: 45000,
      status: 'InShop',
      region: 'West',
    },
    {
      registrationNumber: 'CAR-001',
      name: 'Delivery Car',
      type: 'Car',
      maxCapacity: 200,
      odometer: 78000,
      acquisitionCost: 15000,
      status: 'Available',
      region: 'Central',
    },
  ];

  for (const vehicle of vehicles) {
    await connection.execute(
      `INSERT IGNORE INTO vehicles (registrationNumber, name, type, maxCapacity, odometer, acquisitionCost, status, region, createdAt, updatedAt) 
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, NOW(), NOW())`,
      [
        vehicle.registrationNumber,
        vehicle.name,
        vehicle.type,
        vehicle.maxCapacity,
        vehicle.odometer,
        vehicle.acquisitionCost,
        vehicle.status,
        vehicle.region,
      ]
    );
  }

  // Insert demo drivers
  const drivers = [
    {
      name: 'Alex Driver',
      licenseNumber: 'DL123456',
      licenseCategory: 'C',
      licenseExpiryDate: '2026-12-31',
      contactNumber: '+1234567890',
      safetyScore: 4.8,
      status: 'Available',
      region: 'North',
    },
    {
      name: 'Bob Transport',
      licenseNumber: 'DL234567',
      licenseCategory: 'D',
      licenseExpiryDate: '2025-06-30',
      contactNumber: '+1234567891',
      safetyScore: 4.5,
      status: 'Available',
      region: 'South',
    },
    {
      name: 'Carol Delivery',
      licenseNumber: 'DL345678',
      licenseCategory: 'B',
      licenseExpiryDate: '2024-03-15',
      contactNumber: '+1234567892',
      safetyScore: 3.9,
      status: 'Suspended',
      region: 'East',
    },
    {
      name: 'David Logistics',
      licenseNumber: 'DL456789',
      licenseCategory: 'C',
      licenseExpiryDate: '2026-09-20',
      contactNumber: '+1234567893',
      safetyScore: 4.7,
      status: 'Available',
      region: 'West',
    },
  ];

  for (const driver of drivers) {
    await connection.execute(
      `INSERT IGNORE INTO drivers (name, licenseNumber, licenseCategory, licenseExpiryDate, contactNumber, safetyScore, status, region, createdAt, updatedAt) 
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, NOW(), NOW())`,
      [
        driver.name,
        driver.licenseNumber,
        driver.licenseCategory,
        driver.licenseExpiryDate,
        driver.contactNumber,
        driver.safetyScore,
        driver.status,
        driver.region,
      ]
    );
  }

  // Insert demo trips
  const trips = [
    {
      vehicleId: 1,
      driverId: 1,
      source: 'Warehouse A',
      destination: 'Customer B',
      cargoWeight: 450,
      distance: 50,
      status: 'Completed',
      startOdometer: 45000,
      endOdometer: 45050,
      fuelConsumed: 12.5,
      notes: 'Delivered on time',
    },
    {
      vehicleId: 2,
      driverId: 2,
      source: 'Warehouse C',
      destination: 'Customer D',
      cargoWeight: 480,
      distance: 75,
      status: 'Dispatched',
      startOdometer: 52000,
      endOdometer: null,
      fuelConsumed: null,
      notes: 'In transit',
    },
  ];

  for (const trip of trips) {
    await connection.execute(
      `INSERT IGNORE INTO trips (vehicleId, driverId, source, destination, cargoWeight, distance, status, startOdometer, endOdometer, fuelConsumed, notes, createdAt, updatedAt) 
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, NOW(), NOW())`,
      [
        trip.vehicleId,
        trip.driverId,
        trip.source,
        trip.destination,
        trip.cargoWeight,
        trip.distance,
        trip.status,
        trip.startOdometer,
        trip.endOdometer,
        trip.fuelConsumed,
        trip.notes,
      ]
    );
  }

  // Insert demo fuel logs
  const fuelLogs = [
    {
      vehicleId: 1,
      liters: 50,
      costPerLiter: 1.50,
      fuelDate: new Date('2026-07-10'),
      notes: 'Regular refuel',
    },
    {
      vehicleId: 2,
      liters: 60,
      costPerLiter: 1.50,
      fuelDate: new Date('2026-07-11'),
      notes: 'Premium fuel',
    },
  ];

  for (const log of fuelLogs) {
    await connection.execute(
      `INSERT IGNORE INTO fuelLogs (vehicleId, liters, costPerLiter, fuelDate, notes, createdAt, updatedAt) 
       VALUES (?, ?, ?, ?, ?, NOW(), NOW())`,
      [log.vehicleId, log.liters, log.costPerLiter, log.fuelDate, log.notes]
    );
  }

  // Insert demo maintenance records
  const maintenance = [
    {
      vehicleId: 4,
      description: 'Engine oil change and filter replacement',
      cost: 150,
      maintenanceDate: new Date('2026-07-10'),
      status: 'Active',
      notes: 'Regular maintenance',
    },
    {
      vehicleId: 1,
      description: 'Tire rotation and balance',
      cost: 200,
      maintenanceDate: new Date('2026-07-05'),
      status: 'Closed',
      notes: 'Preventive maintenance',
    },
  ];

  for (const record of maintenance) {
    await connection.execute(
      `INSERT IGNORE INTO maintenance (vehicleId, description, cost, maintenanceDate, status, notes, createdAt, updatedAt) 
       VALUES (?, ?, ?, ?, ?, ?, NOW(), NOW())`,
      [
        record.vehicleId,
        record.description,
        record.cost,
        record.maintenanceDate,
        record.status,
        record.notes,
      ]
    );
  }

  // Insert demo expenses
  const expenses = [
    {
      vehicleId: 1,
      type: 'Fuel',
      description: 'Diesel fuel',
      amount: 75.00,
      expenseDate: new Date('2026-07-10'),
      tripId: null,
    },
    {
      vehicleId: 2,
      type: 'Maintenance',
      description: 'Brake service',
      amount: 250.00,
      expenseDate: new Date('2026-07-09'),
      tripId: null,
    },
    {
      vehicleId: 3,
      type: 'Insurance',
      description: 'Monthly insurance premium',
      amount: 500.00,
      expenseDate: new Date('2026-07-01'),
      tripId: null,
    },
  ];

  for (const expense of expenses) {
    await connection.execute(
      `INSERT IGNORE INTO expenses (vehicleId, type, description, amount, expenseDate, tripId, createdAt, updatedAt) 
       VALUES (?, ?, ?, ?, ?, ?, NOW(), NOW())`,
      [
        expense.vehicleId,
        expense.type,
        expense.description,
        expense.amount,
        expense.expenseDate,
        expense.tripId,
      ]
    );
  }

  console.log('✅ Database seeded successfully!');
  console.log('\nDemo Credentials:');
  console.log('Fleet Manager: manager@transitops.com / password123');
  console.log('Driver: driver@transitops.com / password123');
  console.log('Safety Officer: safety@transitops.com / password123');
  console.log('Financial Analyst: analyst@transitops.com / password123');

  await connection.end();
} catch (error) {
  console.error('❌ Seeding failed:', error);
  process.exit(1);
}
