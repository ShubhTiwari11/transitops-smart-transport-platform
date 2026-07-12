import { getDb } from "./db";
import { vehicles, drivers, trips, fuelLogs, expenses } from "../drizzle/schema";
import { eq, and, desc, sql } from "drizzle-orm";
import { TRPCError } from "@trpc/server";

export interface DashboardKPIs {
  activeVehicles: number;
  availableVehicles: number;
  vehiclesInMaintenance: number;
  activeTrips: number;
  pendingTrips: number;
  driversOnDuty: number;
  fleetUtilization: number;
}

export interface MonthlyExpense {
  month: string;
  amount: number;
}

export interface FleetStatus {
  status: string;
  count: number;
}

export async function getDashboardKPIs(): Promise<DashboardKPIs> {
  const db = await getDb();
  if (!db) {
    throw new TRPCError({
      code: "INTERNAL_SERVER_ERROR",
      message: "Database unavailable",
    });
  }

  // Get vehicle counts
  const vehicleStats = await db
    .select({
      status: vehicles.status,
      count: sql<number>`COUNT(*)`,
    })
    .from(vehicles)
    .groupBy(vehicles.status);

  const vehicleMap = new Map<string, number>();
  vehicleStats.forEach((stat: any) => {
    vehicleMap.set(stat.status, stat.count);
  });

  // Get trip counts
  const tripStats = await db
    .select({
      status: trips.status,
      count: sql<number>`COUNT(*)`,
    })
    .from(trips)
    .groupBy(trips.status);

  const tripMap = new Map<string, number>();
  tripStats.forEach((stat: any) => {
    tripMap.set(stat.status, stat.count);
  });

  // Get driver counts
  const driverStats = await db
    .select({
      status: drivers.status,
      count: sql<number>`COUNT(*)`,
    })
    .from(drivers)
    .groupBy(drivers.status);

  const driverMap = new Map<string, number>();
  driverStats.forEach((stat: any) => {
    driverMap.set(stat.status, stat.count);
  });

  // Calculate KPIs
  const totalVehicles = vehicleMap.get("Available") || 0 + (vehicleMap.get("OnTrip") || 0) + (vehicleMap.get("InShop") || 0);
  const activeVehicles = (vehicleMap.get("OnTrip") || 0) + (vehicleMap.get("InShop") || 0);
  const availableVehicles = vehicleMap.get("Available") || 0;
  const vehiclesInMaintenance = vehicleMap.get("InShop") || 0;

  const activeTrips = tripMap.get("Dispatched") || 0;
  const pendingTrips = tripMap.get("Draft") || 0;

  const driversOnDuty = (driverMap.get("OnTrip") || 0);
  const fleetUtilization = totalVehicles > 0 ? (activeVehicles / totalVehicles) * 100 : 0;

  return {
    activeVehicles,
    availableVehicles,
    vehiclesInMaintenance,
    activeTrips,
    pendingTrips,
    driversOnDuty,
    fleetUtilization: Math.round(fleetUtilization),
  };
}

export async function getMonthlyExpenses(): Promise<MonthlyExpense[]> {
  const db = await getDb();
  if (!db) {
    throw new TRPCError({
      code: "INTERNAL_SERVER_ERROR",
      message: "Database unavailable",
    });
  }

  const monthlyData = await db
    .select({
      month: sql<string>`DATE_FORMAT(${expenses.expenseDate}, '%Y-%m')`,
      amount: sql<number>`SUM(CAST(${expenses.amount} AS DECIMAL(12,2)))`,
    })
    .from(expenses)
    .groupBy(sql`DATE_FORMAT(${expenses.expenseDate}, '%Y-%m')`)
    .orderBy(sql`DATE_FORMAT(${expenses.expenseDate}, '%Y-%m')`);

  return monthlyData.map((item: any) => ({
    month: item.month,
    amount: parseFloat(item.amount) || 0,
  }));
}

export async function getFleetStatus(): Promise<FleetStatus[]> {
  const db = await getDb();
  if (!db) {
    throw new TRPCError({
      code: "INTERNAL_SERVER_ERROR",
      message: "Database unavailable",
    });
  }

  const statusData = await db
    .select({
      status: vehicles.status,
      count: sql<number>`COUNT(*)`,
    })
    .from(vehicles)
    .groupBy(vehicles.status);

  return statusData.map((item: any) => ({
    status: item.status,
    count: item.count,
  }));
}

export async function getFuelEfficiency(): Promise<{ vehicleId: number; registrationNumber: string; efficiency: number }[]> {
  const db = await getDb();
  if (!db) {
    throw new TRPCError({
      code: "INTERNAL_SERVER_ERROR",
      message: "Database unavailable",
    });
  }

  const efficiencyData = await db
    .select({
      vehicleId: vehicles.id,
      registrationNumber: vehicles.registrationNumber,
      distance: sql<number>`SUM(CAST(${trips.distance} AS DECIMAL(10,2)))`,
      fuelConsumed: sql<number>`SUM(CAST(${fuelLogs.liters} AS DECIMAL(10,2)))`,
    })
    .from(vehicles)
    .leftJoin(trips, eq(vehicles.id, trips.vehicleId))
    .leftJoin(fuelLogs, eq(vehicles.id, fuelLogs.vehicleId))
    .where(eq(trips.status, "Completed"))
    .groupBy(vehicles.id, vehicles.registrationNumber);

  return efficiencyData
    .map((item: any) => ({
      vehicleId: item.vehicleId,
      registrationNumber: item.registrationNumber,
      efficiency: item.fuelConsumed && item.distance ? parseFloat(item.distance) / parseFloat(item.fuelConsumed) : 0,
    }))
    .filter((item) => item.efficiency > 0);
}
