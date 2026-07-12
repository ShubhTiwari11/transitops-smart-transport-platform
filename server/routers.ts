
import { getSessionCookieOptions } from "./_core/cookies";
import { systemRouter } from "./_core/systemRouter";
import { publicProcedure, router, protectedProcedure, fleetManagerProcedure, safetyOfficerProcedure, financialAnalystProcedure } from "./_core/trpc";
import { z } from "zod";
import { TRPCError } from "@trpc/server";
import { getDb } from "./db";
import { vehicles, drivers, trips, maintenance, fuelLogs, expenses, InsertVehicle, InsertDriver, InsertTrip, InsertMaintenance, InsertFuelLog, InsertExpense } from "../drizzle/schema";
import { eq, and, desc, sql } from "drizzle-orm";
import { loginWithEmailPassword, registerWithEmailPassword, changePassword, loginSchema, registerSchema, changePasswordSchema } from "./auth";
import { getDashboardKPIs, getMonthlyExpenses, getFleetStatus, getFuelEfficiency } from "./analytics";
import { sdk } from "./_core/sdk";
import {ONE_YEAR_MS, COOKIE_NAME } from "@shared/const";
// ============================================================================
// VALIDATION SCHEMAS
// ============================================================================

const vehicleSchema = z.object({
  registrationNumber: z.string().min(1, "Registration number is required").toUpperCase(),
  name: z.string().min(1, "Vehicle name is required"),
  type: z.enum(["Van", "Truck", "Car", "Bus"]),
  maxCapacity: z.coerce.number().positive("Max capacity must be positive"),
  odometer: z.coerce.number().nonnegative("Odometer cannot be negative").default(0),
  acquisitionCost: z.coerce.number().positive("Acquisition cost must be positive"),
  region: z.string().optional(),
});

const driverSchema = z.object({
  name: z.string().min(1, "Driver name is required"),
  licenseNumber: z.string().min(1, "License number is required").toUpperCase(),
  licenseCategory: z.enum(["A", "B", "C", "D"]),
  licenseExpiryDate: z.coerce.date(),
  contactNumber: z.string().min(1, "Contact number is required"),
  region: z.string().optional(),
});

const tripSchema = z.object({
  source: z.string().min(1, "Source is required"),
  destination: z.string().min(1, "Destination is required"),
  cargoWeight: z.coerce.number().positive("Cargo weight must be positive"),
  distance: z.coerce.number().positive("Distance must be positive").optional(),
  vehicleId: z.coerce.number().int().positive(),
  driverId: z.coerce.number().int().positive(),
  notes: z.string().optional(),
});

const tripCompletionSchema = z.object({
  tripId: z.coerce.number().int().positive(),
  endOdometer: z.coerce.number().positive("End odometer must be positive"),
  fuelConsumed: z.coerce.number().positive("Fuel consumed must be positive"),
  notes: z.string().optional(),
});

const maintenanceSchema = z.object({
  vehicleId: z.coerce.number().int().positive(),
  description: z.string().min(1, "Description is required"),
  cost: z.coerce.number().positive("Cost must be positive"),
  maintenanceDate: z.coerce.date(),
  notes: z.string().optional(),
});

const fuelLogSchema = z.object({
  vehicleId: z.coerce.number().int().positive(),
  tripId: z.coerce.number().int().positive().optional(),
  liters: z.coerce.number().positive("Liters must be positive"),
  costPerLiter: z.coerce.number().positive("Cost per liter must be positive"),
  fuelDate: z.coerce.date(),
  location: z.string().optional(),
  notes: z.string().optional(),
});

const expenseSchema = z.object({
  vehicleId: z.coerce.number().int().positive(),
  tripId: z.coerce.number().int().positive().optional(),
  type: z.enum(["Fuel", "Maintenance", "Toll", "Insurance", "Registration", "Other"]),
  amount: z.coerce.number().positive("Amount must be positive"),
  description: z.string().optional(),
  expenseDate: z.coerce.date(),
});

// ============================================================================
// DATABASE HELPERS
// ============================================================================

async function getVehicleById(db: any, vehicleId: number) {
  const result = await db.select().from(vehicles).where(eq(vehicles.id, vehicleId)).limit(1);
  return result.length > 0 ? result[0] : null;
}

async function getDriverById(db: any, driverId: number) {
  const result = await db.select().from(drivers).where(eq(drivers.id, driverId)).limit(1);
  return result.length > 0 ? result[0] : null;
}

async function getTripById(db: any, tripId: number) {
  const result = await db.select().from(trips).where(eq(trips.id, tripId)).limit(1);
  return result.length > 0 ? result[0] : null;
}

function isLicenseExpired(expiryDate: Date): boolean {
  return new Date() > expiryDate;
}

// ============================================================================
// ROUTERS
// ============================================================================

export const appRouter = router({
  system: systemRouter,
  
  auth: router({
    me: publicProcedure.query(opts => opts.ctx.user),
    logout: publicProcedure.mutation(({ ctx }) => {
      const cookieOptions = getSessionCookieOptions(ctx.req);
      ctx.res.clearCookie(COOKIE_NAME, { ...cookieOptions, maxAge: -1 });
      return { success: true } as const;
    }),
    loginEmail: publicProcedure
  .input(loginSchema)
  .mutation(async ({ input, ctx }) => {
    const user = await loginWithEmailPassword(input.email, input.password);

    const sessionToken = await sdk.createSessionToken(user.openId, {
      name: user.name ?? "",
      expiresInMs: ONE_YEAR_MS,
    });

    const cookieOptions = getSessionCookieOptions(ctx.req);

    ctx.res.cookie(COOKIE_NAME, sessionToken, {
      ...cookieOptions,
      maxAge: ONE_YEAR_MS,
    });

    return {
      success: true,
      user: {
        id: user.id,
        email: user.email,
        name: user.name,
        role: user.role,
      },
    };
  }),
    
    register: publicProcedure
      .input(registerSchema)
      .mutation(async ({ input }) => {
        const user = await registerWithEmailPassword(
          input.email,
          input.password,
          input.name,
          input.role
        );
        return {
          id: user.id,
          email: user.email,
          name: user.name,
          role: user.role,
        };
      }),

    changePassword: protectedProcedure
      .input(changePasswordSchema)
      .mutation(async ({ input, ctx }) => {
        if (!ctx.user) throw new TRPCError({ code: "UNAUTHORIZED" });
        await changePassword(ctx.user.id, input.oldPassword, input.newPassword);
        return { success: true };
      }),
  }),

  // ============================================================================
  // VEHICLE MANAGEMENT
  // ============================================================================
  vehicles: router({
    list: protectedProcedure
      .input(z.object({
        status: z.enum(["Available", "OnTrip", "InShop", "Retired"]).optional(),
        type: z.enum(["Van", "Truck", "Car", "Bus"]).optional(),
        region: z.string().optional(),
        search: z.string().optional(),
      }))
      .query(async ({ input }) => {
        const db = await getDb();
        if (!db) throw new TRPCError({ code: "INTERNAL_SERVER_ERROR", message: "Database unavailable" });

        let query: any = db.select().from(vehicles);
        const conditions = [];

        if (input.status) conditions.push(eq(vehicles.status, input.status));
        if (input.type) conditions.push(eq(vehicles.type, input.type));
        if (input.region) conditions.push(eq(vehicles.region, input.region));
        if (input.search) {
          conditions.push(
            sql`(${vehicles.registrationNumber} LIKE ${`%${input.search}%`} OR ${vehicles.name} LIKE ${`%${input.search}%`})`
          );
        }

        if (conditions.length > 0) {
          query = query.where(and(...conditions));
        }

        return query.orderBy(desc(vehicles.createdAt));
      }),

    get: protectedProcedure
      .input(z.object({ id: z.coerce.number().int().positive() }))
      .query(async ({ input }) => {
        const db = await getDb();
        if (!db) throw new TRPCError({ code: "INTERNAL_SERVER_ERROR", message: "Database unavailable" });

        const vehicle = await getVehicleById(db, input.id);
        if (!vehicle) throw new TRPCError({ code: "NOT_FOUND", message: "Vehicle not found" });

        return vehicle;
      }),

    create: fleetManagerProcedure
      .input(vehicleSchema)
      .mutation(async ({ input }) => {
        const db = await getDb();
        if (!db) throw new TRPCError({ code: "INTERNAL_SERVER_ERROR", message: "Database unavailable" });

        // Check for duplicate registration number
        const existing = await db.select().from(vehicles).where(eq(vehicles.registrationNumber, input.registrationNumber)).limit(1);
        if (existing.length > 0) {
          throw new TRPCError({ code: "CONFLICT", message: "Registration number already exists" });
        }

        const result = await db.insert(vehicles).values({
          ...input,
          status: "Available",
        } as any as InsertVehicle);

        return { id: (result as any).insertId || 1, ...input, status: "Available" };
      }),

    update: fleetManagerProcedure
      .input(z.object({ id: z.coerce.number().int().positive(), ...vehicleSchema.shape }))
      .mutation(async ({ input }) => {
        const db = await getDb();
        if (!db) throw new TRPCError({ code: "INTERNAL_SERVER_ERROR", message: "Database unavailable" });

        const vehicle = await getVehicleById(db, input.id);
        if (!vehicle) throw new TRPCError({ code: "NOT_FOUND", message: "Vehicle not found" });

        // Check for duplicate registration number (if changed)
        if (input.registrationNumber !== vehicle.registrationNumber) {
          const existing = await db.select().from(vehicles).where(eq(vehicles.registrationNumber, input.registrationNumber)).limit(1);
          if (existing.length > 0) {
            throw new TRPCError({ code: "CONFLICT", message: "Registration number already exists" });
          }
        }

        await db.update(vehicles).set(input as any).where(eq(vehicles.id, input.id));
        return { ...vehicle, ...input };
      }),

    delete: fleetManagerProcedure
      .input(z.object({ id: z.coerce.number().int().positive() }))
      .mutation(async ({ input }) => {
        const db = await getDb();
        if (!db) throw new TRPCError({ code: "INTERNAL_SERVER_ERROR", message: "Database unavailable" });

        const vehicle = await getVehicleById(db, input.id);
        if (!vehicle) throw new TRPCError({ code: "NOT_FOUND", message: "Vehicle not found" });

        await db.delete(vehicles).where(eq(vehicles.id, input.id));
        return { success: true };
      }),
  }),

  // ============================================================================
  // DRIVER MANAGEMENT
  // ============================================================================
  drivers: router({
    list: protectedProcedure
      .input(z.object({
        status: z.enum(["Available", "OnTrip", "OffDuty", "Suspended"]).optional(),
        search: z.string().optional(),
      }))
      .query(async ({ input }) => {
        const db = await getDb();
        if (!db) throw new TRPCError({ code: "INTERNAL_SERVER_ERROR", message: "Database unavailable" });

        let query: any = db.select().from(drivers);
        const conditions = [];

        if (input.status) conditions.push(eq(drivers.status, input.status));
        if (input.search) {
          conditions.push(
            sql`(${drivers.name} LIKE ${`%${input.search}%`} OR ${drivers.licenseNumber} LIKE ${`%${input.search}%`})`
          );
        }

        if (conditions.length > 0) {
          query = query.where(and(...conditions));
        }

        return query.orderBy(desc(drivers.createdAt));
      }),

    get: protectedProcedure
      .input(z.object({ id: z.coerce.number().int().positive() }))
      .query(async ({ input }) => {
        const db = await getDb();
        if (!db) throw new TRPCError({ code: "INTERNAL_SERVER_ERROR", message: "Database unavailable" });

        const driver = await getDriverById(db, input.id);
        if (!driver) throw new TRPCError({ code: "NOT_FOUND", message: "Driver not found" });

        return driver;
      }),

    create: fleetManagerProcedure
      .input(driverSchema)
      .mutation(async ({ input }) => {
        const db = await getDb();
        if (!db) throw new TRPCError({ code: "INTERNAL_SERVER_ERROR", message: "Database unavailable" });

        // Check for duplicate license number
        const existing = await db.select().from(drivers).where(eq(drivers.licenseNumber, input.licenseNumber)).limit(1);
        if (existing.length > 0) {
          throw new TRPCError({ code: "CONFLICT", message: "License number already exists" });
        }

        // Check license expiry
        if (isLicenseExpired(input.licenseExpiryDate)) {
          throw new TRPCError({ code: "BAD_REQUEST", message: "License is already expired" });
        }

        const result = await db.insert(drivers).values({
          ...input,
          status: "Available",
          safetyScore: 100,
        } as any as InsertDriver);

        return { id: (result as any).insertId || 1, ...input, status: "Available", safetyScore: 100 };
      }),

    update: fleetManagerProcedure
      .input(z.object({ id: z.coerce.number().int().positive(), ...driverSchema.shape }))
      .mutation(async ({ input }) => {
        const db = await getDb();
        if (!db) throw new TRPCError({ code: "INTERNAL_SERVER_ERROR", message: "Database unavailable" });

        const driver = await getDriverById(db, input.id);
        if (!driver) throw new TRPCError({ code: "NOT_FOUND", message: "Driver not found" });

        // Check for duplicate license number (if changed)
        if (input.licenseNumber !== driver.licenseNumber) {
          const existing = await db.select().from(drivers).where(eq(drivers.licenseNumber, input.licenseNumber)).limit(1);
          if (existing.length > 0) {
            throw new TRPCError({ code: "CONFLICT", message: "License number already exists" });
          }
        }

        await db.update(drivers).set(input as any).where(eq(drivers.id, input.id));
        return { ...driver, ...input };
      }),

    delete: fleetManagerProcedure
      .input(z.object({ id: z.coerce.number().int().positive() }))
      .mutation(async ({ input }) => {
        const db = await getDb();
        if (!db) throw new TRPCError({ code: "INTERNAL_SERVER_ERROR", message: "Database unavailable" });

        const driver = await getDriverById(db, input.id);
        if (!driver) throw new TRPCError({ code: "NOT_FOUND", message: "Driver not found" });

        await db.delete(drivers).where(eq(drivers.id, input.id));
        return { success: true };
      }),
  }),

  // ============================================================================
  // TRIP MANAGEMENT
  // ============================================================================
  trips: router({
    list: protectedProcedure
      .input(z.object({
        status: z.enum(["Draft", "Dispatched", "Completed", "Cancelled"]).optional(),
      }))
      .query(async ({ input }) => {
        const db = await getDb();
        if (!db) throw new TRPCError({ code: "INTERNAL_SERVER_ERROR", message: "Database unavailable" });

        let query: any = db.select().from(trips);
        if (input.status) {
          query = query.where(eq(trips.status, input.status));
        }

        return query.orderBy(desc(trips.createdAt));
      }),

    get: protectedProcedure
      .input(z.object({ id: z.coerce.number().int().positive() }))
      .query(async ({ input }) => {
        const db = await getDb();
        if (!db) throw new TRPCError({ code: "INTERNAL_SERVER_ERROR", message: "Database unavailable" });

        const trip = await getTripById(db, input.id);
        if (!trip) throw new TRPCError({ code: "NOT_FOUND", message: "Trip not found" });

        return trip;
      }),

    create: fleetManagerProcedure
      .input(tripSchema)
      .mutation(async ({ input }) => {
        const db = await getDb();
        if (!db) throw new TRPCError({ code: "INTERNAL_SERVER_ERROR", message: "Database unavailable" });

        // Get vehicle and driver
        const vehicle = await getVehicleById(db, input.vehicleId);
        if (!vehicle) throw new TRPCError({ code: "NOT_FOUND", message: "Vehicle not found" });

        const driver = await getDriverById(db, input.driverId);
        if (!driver) throw new TRPCError({ code: "NOT_FOUND", message: "Driver not found" });

        // Business logic validations
        if (vehicle.status !== "Available") {
          throw new TRPCError({ code: "BAD_REQUEST", message: `Vehicle is not available (status: ${vehicle.status})` });
        }

        if (driver.status !== "Available") {
          throw new TRPCError({ code: "BAD_REQUEST", message: `Driver is not available (status: ${driver.status})` });
        }

        if (driver.status === "Suspended") {
          throw new TRPCError({ code: "BAD_REQUEST", message: "Driver is suspended and cannot be assigned to trips" });
        }

        if (isLicenseExpired(driver.licenseExpiryDate)) {
          throw new TRPCError({ code: "BAD_REQUEST", message: "Driver's license is expired" });
        }

        if (input.cargoWeight > Number(vehicle.maxCapacity)) {
          throw new TRPCError({ code: "BAD_REQUEST", message: `Cargo weight (${input.cargoWeight} kg) exceeds vehicle capacity (${vehicle.maxCapacity} kg)` });
        }

        const result = await db.insert(trips).values({
          ...input,
          status: "Draft",
        } as any as InsertTrip);

        return { id: (result as any).insertId || 1, ...input, status: "Draft" };
      }),

    dispatch: fleetManagerProcedure
      .input(z.object({ tripId: z.coerce.number().int().positive() }))
      .mutation(async ({ input }) => {
        const db = await getDb();
        if (!db) throw new TRPCError({ code: "INTERNAL_SERVER_ERROR", message: "Database unavailable" });

        const trip = await getTripById(db, input.tripId);
        if (!trip) throw new TRPCError({ code: "NOT_FOUND", message: "Trip not found" });

        if (trip.status !== "Draft") {
          throw new TRPCError({ code: "BAD_REQUEST", message: `Trip cannot be dispatched from ${trip.status} status` });
        }

        // Update trip status
        await db.update(trips).set({
          status: "Dispatched",
          dispatchedAt: new Date(),
        }).where(eq(trips.id, input.tripId));

        // Update vehicle and driver status to OnTrip
        await db.update(vehicles).set({ status: "OnTrip" }).where(eq(vehicles.id, trip.vehicleId));
        await db.update(drivers).set({ status: "OnTrip" }).where(eq(drivers.id, trip.driverId));

        return { success: true };
      }),

    complete: fleetManagerProcedure
      .input(tripCompletionSchema)
      .mutation(async ({ input }) => {
        const db = await getDb();
        if (!db) throw new TRPCError({ code: "INTERNAL_SERVER_ERROR", message: "Database unavailable" });

        const trip = await getTripById(db, input.tripId);
        if (!trip) throw new TRPCError({ code: "NOT_FOUND", message: "Trip not found" });

        if (trip.status !== "Dispatched") {
          throw new TRPCError({ code: "BAD_REQUEST", message: `Trip cannot be completed from ${trip.status} status` });
        }

        // Update trip status
        await db.update(trips).set({
          status: "Completed",
          completedAt: new Date(),
          endOdometer: input.endOdometer,
          fuelConsumed: input.fuelConsumed,
          notes: input.notes,
        } as any).where(eq(trips.id, input.tripId));

        // Update vehicle and driver status back to Available
        await db.update(vehicles).set({ status: "Available" }).where(eq(vehicles.id, trip.vehicleId));
        await db.update(drivers).set({ status: "Available" }).where(eq(drivers.id, trip.driverId));

        return { success: true };
      }),

    cancel: fleetManagerProcedure
      .input(z.object({ tripId: z.coerce.number().int().positive() }))
      .mutation(async ({ input }) => {
        const db = await getDb();
        if (!db) throw new TRPCError({ code: "INTERNAL_SERVER_ERROR", message: "Database unavailable" });

        const trip = await getTripById(db, input.tripId);
        if (!trip) throw new TRPCError({ code: "NOT_FOUND", message: "Trip not found" });

        if (!["Draft", "Dispatched"].includes(trip.status)) {
          throw new TRPCError({ code: "BAD_REQUEST", message: `Trip cannot be cancelled from ${trip.status} status` });
        }

        // Update trip status
        await db.update(trips).set({
          status: "Cancelled",
          cancelledAt: new Date(),
        }).where(eq(trips.id, input.tripId));

        // If trip was dispatched, restore vehicle and driver status
        if (trip.status === "Dispatched") {
          await db.update(vehicles).set({ status: "Available" }).where(eq(vehicles.id, trip.vehicleId));
          await db.update(drivers).set({ status: "Available" }).where(eq(drivers.id, trip.driverId));
        }

        return { success: true };
      }),
  }),

  // ============================================================================
  // MAINTENANCE MANAGEMENT
  // ============================================================================
  maintenance: router({
    list: protectedProcedure
      .input(z.object({
        vehicleId: z.coerce.number().int().positive().optional(),
        status: z.enum(["Open", "Closed"]).optional(),
      }))
      .query(async ({ input }) => {
        const db = await getDb();
        if (!db) throw new TRPCError({ code: "INTERNAL_SERVER_ERROR", message: "Database unavailable" });

        let query: any = db.select().from(maintenance);
        const conditions = [];

        if (input.vehicleId) conditions.push(eq(maintenance.vehicleId, input.vehicleId));
        if (input.status) conditions.push(eq(maintenance.status, input.status));

        if (conditions.length > 0) {
          query = query.where(and(...conditions));
        }

        return query.orderBy(desc(maintenance.createdAt));
      }),

    create: fleetManagerProcedure
      .input(maintenanceSchema)
      .mutation(async ({ input }) => {
        const db = await getDb();
        if (!db) throw new TRPCError({ code: "INTERNAL_SERVER_ERROR", message: "Database unavailable" });

        const vehicle = await getVehicleById(db, input.vehicleId);
        if (!vehicle) throw new TRPCError({ code: "NOT_FOUND", message: "Vehicle not found" });

        const result = await db.insert(maintenance).values({
          ...input,
          status: "Open",
        } as any as InsertMaintenance);

        // Update vehicle status to InShop
        await db.update(vehicles).set({ status: "InShop" }).where(eq(vehicles.id, input.vehicleId));

        return { id: (result as any).insertId || 1, ...input, status: "Open" };
      }),

    close: fleetManagerProcedure
      .input(z.object({ maintenanceId: z.coerce.number().int().positive() }))
      .mutation(async ({ input }) => {
        const db = await getDb();
        if (!db) throw new TRPCError({ code: "INTERNAL_SERVER_ERROR", message: "Database unavailable" });

        const record = await db.select().from(maintenance).where(eq(maintenance.id, input.maintenanceId)).limit(1);
        if (record.length === 0) throw new TRPCError({ code: "NOT_FOUND", message: "Maintenance record not found" });

        const maintenanceRecord = record[0];

        // Update maintenance status
        await db.update(maintenance).set({
          status: "Closed",
          completedDate: new Date(),
        }).where(eq(maintenance.id, input.maintenanceId));

        // Update vehicle status back to Available (unless Retired)
        const vehicle = await getVehicleById(db, maintenanceRecord.vehicleId);
        if (vehicle && vehicle.status !== "Retired") {
          await db.update(vehicles).set({ status: "Available" }).where(eq(vehicles.id, maintenanceRecord.vehicleId));
        }

        return { success: true };
      }),
  }),

  // ============================================================================
  // FUEL LOGS
  // ============================================================================
  fuelLogs: router({
    list: protectedProcedure
      .input(z.object({
        vehicleId: z.coerce.number().int().positive().optional(),
      }))
      .query(async ({ input }) => {
        const db = await getDb();
        if (!db) throw new TRPCError({ code: "INTERNAL_SERVER_ERROR", message: "Database unavailable" });

        let query: any = db.select().from(fuelLogs);
        if (input.vehicleId) {
          query = query.where(eq(fuelLogs.vehicleId, input.vehicleId));
        }

        return query.orderBy(desc(fuelLogs.createdAt));
      }),

    create: financialAnalystProcedure
      .input(fuelLogSchema)
      .mutation(async ({ input }) => {
        const db = await getDb();
        if (!db) throw new TRPCError({ code: "INTERNAL_SERVER_ERROR", message: "Database unavailable" });

        const vehicle = await getVehicleById(db, input.vehicleId);
        if (!vehicle) throw new TRPCError({ code: "NOT_FOUND", message: "Vehicle not found" });

        const totalCost = input.liters * input.costPerLiter;

        const result = await db.insert(fuelLogs).values({
          ...input,
          totalCost,
        } as any as InsertFuelLog);

        return { id: (result as any).insertId || 1, ...input, totalCost };
      }),
  }),

  // ============================================================================
  // EXPENSES
  // ============================================================================
  expenses: router({
    list: protectedProcedure
      .input(z.object({
        vehicleId: z.coerce.number().int().positive().optional(),
        type: z.enum(["Fuel", "Maintenance", "Toll", "Insurance", "Registration", "Other"]).optional(),
      }))
      .query(async ({ input }) => {
        const db = await getDb();
        if (!db) throw new TRPCError({ code: "INTERNAL_SERVER_ERROR", message: "Database unavailable" });

        let query: any = db.select().from(expenses);
        const conditions = [];

        if (input.vehicleId) conditions.push(eq(expenses.vehicleId, input.vehicleId));
        if (input.type) conditions.push(eq(expenses.type, input.type));

        if (conditions.length > 0) {
          query = query.where(and(...conditions));
        }

        return query.orderBy(desc(expenses.createdAt));
      }),

    create: financialAnalystProcedure
      .input(expenseSchema)
      .mutation(async ({ input }) => {
        const db = await getDb();
        if (!db) throw new TRPCError({ code: "INTERNAL_SERVER_ERROR", message: "Database unavailable" });

        const vehicle = await getVehicleById(db, input.vehicleId);
        if (!vehicle) throw new TRPCError({ code: "NOT_FOUND", message: "Vehicle not found" });

        const result = await db.insert(expenses).values(input as any as InsertExpense);

        return { id: (result as any).insertId || 1, ...input };
      }),
  }),

  // ============================================================================
  // ANALYTICS & DASHBOARD
  // ============================================================================
  analytics: router({
    kpis: protectedProcedure.query(async () => {
      return getDashboardKPIs();
    }),

    monthlyExpenses: protectedProcedure.query(async () => {
      return getMonthlyExpenses();
    }),

    fleetStatus: protectedProcedure.query(async () => {
      return getFleetStatus();
    }),

    fuelEfficiency: protectedProcedure.query(async () => {
      return getFuelEfficiency();
    }),
  }),
});

export type AppRouter = typeof appRouter;
