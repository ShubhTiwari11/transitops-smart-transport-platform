import {
  int,
  mysqlEnum,
  mysqlTable,
  text,
  timestamp,
  varchar,
  decimal,
  boolean,
  datetime,
} from "drizzle-orm/mysql-core";
import { relations } from "drizzle-orm";

/**
 * USERS TABLE - Authentication & Role-Based Access Control
 */
export const users = mysqlTable("users", {
  id: int("id").autoincrement().primaryKey(),
  openId: varchar("openId", { length: 64 }).notNull().unique(),
  name: text("name"),
  email: varchar("email", { length: 320 }).unique(),
  password: varchar("password", { length: 255 }), // For email/password auth
  loginMethod: varchar("loginMethod", { length: 64 }), // 'email' or 'oauth'
  role: mysqlEnum("role", [
    "FleetManager",
    "Driver",
    "SafetyOfficer",
    "FinancialAnalyst",
  ])
    .default("Driver")
    .notNull(),
  isActive: boolean("isActive").default(true).notNull(),
  createdAt: timestamp("createdAt").defaultNow().notNull(),
  updatedAt: timestamp("updatedAt").defaultNow().onUpdateNow().notNull(),
  lastSignedIn: timestamp("lastSignedIn").defaultNow().notNull(),
});

export type User = typeof users.$inferSelect;
export type InsertUser = typeof users.$inferInsert;

/**
 * VEHICLES TABLE - Fleet inventory and status tracking
 */
export const vehicles = mysqlTable("vehicles", {
  id: int("id").autoincrement().primaryKey(),
  registrationNumber: varchar("registrationNumber", { length: 50 })
    .notNull()
    .unique(), // e.g., "VAN-05", "TRK-99"
  name: varchar("name", { length: 255 }).notNull(), // e.g., "Cargo Van A"
  type: mysqlEnum("type", ["Van", "Truck", "Car", "Bus"]).notNull(),
  maxCapacity: decimal("maxCapacity", { precision: 10, scale: 2 }).notNull(), // kg
  odometer: decimal("odometer", { precision: 12, scale: 2 }).default("0"), // km
  acquisitionCost: decimal("acquisitionCost", { precision: 12, scale: 2 }).notNull(), // USD
  status: mysqlEnum("status", ["Available", "OnTrip", "InShop", "Retired"])
    .default("Available")
    .notNull(),
  region: varchar("region", { length: 100 }), // Optional: for filtering
  lastMaintenanceDate: datetime("lastMaintenanceDate"),
  nextMaintenanceDate: datetime("nextMaintenanceDate"),
  createdAt: timestamp("createdAt").defaultNow().notNull(),
  updatedAt: timestamp("updatedAt").defaultNow().onUpdateNow().notNull(),
});

export type Vehicle = typeof vehicles.$inferSelect;
export type InsertVehicle = typeof vehicles.$inferInsert;

/**
 * DRIVERS TABLE - Driver information and licensing
 */
export const drivers = mysqlTable("drivers", {
  id: int("id").autoincrement().primaryKey(),
  name: varchar("name", { length: 255 }).notNull(),
  licenseNumber: varchar("licenseNumber", { length: 50 })
    .notNull()
    .unique(),
  licenseCategory: mysqlEnum("licenseCategory", ["A", "B", "C", "D"]).notNull(), // A=Motorcycle, B=Car/Van, C=Truck, D=Bus
  licenseExpiryDate: datetime("licenseExpiryDate").notNull(),
  contactNumber: varchar("contactNumber", { length: 20 }).notNull(),
  safetyScore: decimal("safetyScore", { precision: 5, scale: 2 })
    .default("100")
    .notNull(), // 0-100
  status: mysqlEnum("status", ["Available", "OnTrip", "OffDuty", "Suspended"])
    .default("Available")
    .notNull(),
  region: varchar("region", { length: 100 }), // Optional: for filtering
  createdAt: timestamp("createdAt").defaultNow().notNull(),
  updatedAt: timestamp("updatedAt").defaultNow().onUpdateNow().notNull(),
});

export type Driver = typeof drivers.$inferSelect;
export type InsertDriver = typeof drivers.$inferInsert;

/**
 * TRIPS TABLE - Trip dispatch and tracking
 */
export const trips = mysqlTable("trips", {
  id: int("id").autoincrement().primaryKey(),
  source: varchar("source", { length: 255 }).notNull(),
  destination: varchar("destination", { length: 255 }).notNull(),
  cargoWeight: decimal("cargoWeight", { precision: 10, scale: 2 }).notNull(), // kg
  distance: decimal("distance", { precision: 10, scale: 2 }), // km
  status: mysqlEnum("status", [
    "Draft",
    "Dispatched",
    "Completed",
    "Cancelled",
  ])
    .default("Draft")
    .notNull(),
  vehicleId: int("vehicleId").notNull(),
  driverId: int("driverId").notNull(),
  startOdometer: decimal("startOdometer", { precision: 12, scale: 2 }), // km
  endOdometer: decimal("endOdometer", { precision: 12, scale: 2 }), // km
  fuelConsumed: decimal("fuelConsumed", { precision: 10, scale: 2 }), // liters
  dispatchedAt: datetime("dispatchedAt"),
  completedAt: datetime("completedAt"),
  cancelledAt: datetime("cancelledAt"),
  notes: text("notes"),
  createdAt: timestamp("createdAt").defaultNow().notNull(),
  updatedAt: timestamp("updatedAt").defaultNow().onUpdateNow().notNull(),
});

export type Trip = typeof trips.$inferSelect;
export type InsertTrip = typeof trips.$inferInsert;

/**
 * MAINTENANCE RECORDS TABLE - Vehicle maintenance tracking
 */
export const maintenance = mysqlTable("maintenance", {
  id: int("id").autoincrement().primaryKey(),
  vehicleId: int("vehicleId").notNull(),
  description: text("description").notNull(), // e.g., "Oil change and tire rotation"
  cost: decimal("cost", { precision: 12, scale: 2 }).notNull(), // USD
  status: mysqlEnum("status", ["Open", "Closed"]).default("Open").notNull(),
  maintenanceDate: datetime("maintenanceDate").notNull(),
  completedDate: datetime("completedDate"),
  notes: text("notes"),
  createdAt: timestamp("createdAt").defaultNow().notNull(),
  updatedAt: timestamp("updatedAt").defaultNow().onUpdateNow().notNull(),
});

export type Maintenance = typeof maintenance.$inferSelect;
export type InsertMaintenance = typeof maintenance.$inferInsert;

/**
 * FUEL LOGS TABLE - Fuel consumption and cost tracking
 */
export const fuelLogs = mysqlTable("fuelLogs", {
  id: int("id").autoincrement().primaryKey(),
  vehicleId: int("vehicleId").notNull(),
  tripId: int("tripId"),
  liters: decimal("liters", { precision: 10, scale: 2 }).notNull(),
  costPerLiter: decimal("costPerLiter", { precision: 8, scale: 2 }).notNull(),
  totalCost: decimal("totalCost", { precision: 12, scale: 2 }).notNull(),
  fuelDate: datetime("fuelDate").notNull(),
  location: varchar("location", { length: 255 }),
  notes: text("notes"),
  createdAt: timestamp("createdAt").defaultNow().notNull(),
  updatedAt: timestamp("updatedAt").defaultNow().onUpdateNow().notNull(),
});

export type FuelLog = typeof fuelLogs.$inferSelect;
export type InsertFuelLog = typeof fuelLogs.$inferInsert;

/**
 * EXPENSES TABLE - General operational expenses
 */
export const expenses = mysqlTable("expenses", {
  id: int("id").autoincrement().primaryKey(),
  vehicleId: int("vehicleId").notNull(),
  tripId: int("tripId"),
  type: mysqlEnum("type", [
    "Fuel",
    "Maintenance",
    "Toll",
    "Insurance",
    "Registration",
    "Other",
  ]).notNull(),
  amount: decimal("amount", { precision: 12, scale: 2 }).notNull(), // USD
  description: text("description"),
  expenseDate: datetime("expenseDate").notNull(),
  createdAt: timestamp("createdAt").defaultNow().notNull(),
  updatedAt: timestamp("updatedAt").defaultNow().onUpdateNow().notNull(),
});

export type Expense = typeof expenses.$inferSelect;
export type InsertExpense = typeof expenses.$inferInsert;

/**
 * RELATIONS - Define relationships between tables
 */
export const vehiclesRelations = relations(vehicles, ({ many }) => ({
  trips: many(trips),
  maintenance: many(maintenance),
  fuelLogs: many(fuelLogs),
  expenses: many(expenses),
}));

export const driversRelations = relations(drivers, ({ many }) => ({
  trips: many(trips),
}));

export const tripsRelations = relations(trips, ({ one, many }) => ({
  vehicle: one(vehicles, {
    fields: [trips.vehicleId],
    references: [vehicles.id],
  }),
  driver: one(drivers, {
    fields: [trips.driverId],
    references: [drivers.id],
  }),
  fuelLogs: many(fuelLogs),
  expenses: many(expenses),
}));

export const maintenanceRelations = relations(maintenance, ({ one }) => ({
  vehicle: one(vehicles, {
    fields: [maintenance.vehicleId],
    references: [vehicles.id],
  }),
}));

export const fuelLogsRelations = relations(fuelLogs, ({ one }) => ({
  vehicle: one(vehicles, {
    fields: [fuelLogs.vehicleId],
    references: [vehicles.id],
  }),
  trip: one(trips, {
    fields: [fuelLogs.tripId],
    references: [trips.id],
  }),
}));

export const expensesRelations = relations(expenses, ({ one }) => ({
  vehicle: one(vehicles, {
    fields: [expenses.vehicleId],
    references: [vehicles.id],
  }),
  trip: one(trips, {
    fields: [expenses.tripId],
    references: [trips.id],
  }),
}));
