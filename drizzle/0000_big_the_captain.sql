CREATE TABLE `users` (
	`id` int AUTO_INCREMENT NOT NULL,
	`openId` varchar(64) NOT NULL,
	`name` text,
	`email` varchar(320),
	`loginMethod` varchar(64),
	`role` enum('FleetManager','Driver','SafetyOfficer','FinancialAnalyst') NOT NULL DEFAULT 'Driver',
	`createdAt` timestamp NOT NULL DEFAULT (now()),
	`updatedAt` timestamp NOT NULL DEFAULT (now()) ON UPDATE CURRENT_TIMESTAMP,
	`lastSignedIn` timestamp NOT NULL DEFAULT (now()),
	CONSTRAINT `users_id` PRIMARY KEY(`id`),
	CONSTRAINT `users_openId_unique` UNIQUE(`openId`)
);
--> statement-breakpoint
CREATE TABLE `drivers` (
	`id` int AUTO_INCREMENT NOT NULL,
	`name` varchar(255) NOT NULL,
	`licenseNumber` varchar(50) NOT NULL,
	`licenseCategory` enum('A','B','C','D') NOT NULL,
	`licenseExpiryDate` datetime NOT NULL,
	`contactNumber` varchar(20) NOT NULL,
	`safetyScore` decimal(5,2) NOT NULL DEFAULT '100',
	`status` enum('Available','OnTrip','OffDuty','Suspended') NOT NULL DEFAULT 'Available',
	`region` varchar(100),
	`createdAt` timestamp NOT NULL DEFAULT (now()),
	`updatedAt` timestamp NOT NULL DEFAULT (now()) ON UPDATE CURRENT_TIMESTAMP,
	CONSTRAINT `drivers_id` PRIMARY KEY(`id`),
	CONSTRAINT `drivers_licenseNumber_unique` UNIQUE(`licenseNumber`)
);
--> statement-breakpoint
CREATE TABLE `vehicles` (
	`id` int AUTO_INCREMENT NOT NULL,
	`registrationNumber` varchar(50) NOT NULL,
	`name` varchar(255) NOT NULL,
	`type` enum('Van','Truck','Car','Bus') NOT NULL,
	`maxCapacity` decimal(10,2) NOT NULL,
	`odometer` decimal(12,2) DEFAULT '0',
	`acquisitionCost` decimal(12,2) NOT NULL,
	`status` enum('Available','OnTrip','InShop','Retired') NOT NULL DEFAULT 'Available',
	`region` varchar(100),
	`lastMaintenanceDate` datetime,
	`nextMaintenanceDate` datetime,
	`createdAt` timestamp NOT NULL DEFAULT (now()),
	`updatedAt` timestamp NOT NULL DEFAULT (now()) ON UPDATE CURRENT_TIMESTAMP,
	CONSTRAINT `vehicles_id` PRIMARY KEY(`id`),
	CONSTRAINT `vehicles_registrationNumber_unique` UNIQUE(`registrationNumber`)
);
--> statement-breakpoint
CREATE TABLE `trips` (
	`id` int AUTO_INCREMENT NOT NULL,
	`source` varchar(255) NOT NULL,
	`destination` varchar(255) NOT NULL,
	`cargoWeight` decimal(10,2) NOT NULL,
	`distance` decimal(10,2),
	`status` enum('Draft','Dispatched','Completed','Cancelled') NOT NULL DEFAULT 'Draft',
	`vehicleId` int NOT NULL,
	`driverId` int NOT NULL,
	`startOdometer` decimal(12,2),
	`endOdometer` decimal(12,2),
	`fuelConsumed` decimal(10,2),
	`dispatchedAt` datetime,
	`completedAt` datetime,
	`cancelledAt` datetime,
	`notes` text,
	`createdAt` timestamp NOT NULL DEFAULT (now()),
	`updatedAt` timestamp NOT NULL DEFAULT (now()) ON UPDATE CURRENT_TIMESTAMP,
	CONSTRAINT `trips_id` PRIMARY KEY(`id`)
);
--> statement-breakpoint
CREATE TABLE `maintenance` (
	`id` int AUTO_INCREMENT NOT NULL,
	`vehicleId` int NOT NULL,
	`description` text NOT NULL,
	`cost` decimal(12,2) NOT NULL,
	`status` enum('Open','Closed') NOT NULL DEFAULT 'Open',
	`maintenanceDate` datetime NOT NULL,
	`completedDate` datetime,
	`notes` text,
	`createdAt` timestamp NOT NULL DEFAULT (now()),
	`updatedAt` timestamp NOT NULL DEFAULT (now()) ON UPDATE CURRENT_TIMESTAMP,
	CONSTRAINT `maintenance_id` PRIMARY KEY(`id`)
);
--> statement-breakpoint
CREATE TABLE `fuelLogs` (
	`id` int AUTO_INCREMENT NOT NULL,
	`vehicleId` int NOT NULL,
	`tripId` int,
	`liters` decimal(10,2) NOT NULL,
	`costPerLiter` decimal(8,2) NOT NULL,
	`totalCost` decimal(12,2) NOT NULL,
	`fuelDate` datetime NOT NULL,
	`location` varchar(255),
	`notes` text,
	`createdAt` timestamp NOT NULL DEFAULT (now()),
	`updatedAt` timestamp NOT NULL DEFAULT (now()) ON UPDATE CURRENT_TIMESTAMP,
	CONSTRAINT `fuelLogs_id` PRIMARY KEY(`id`)
);
--> statement-breakpoint
CREATE TABLE `expenses` (
	`id` int AUTO_INCREMENT NOT NULL,
	`vehicleId` int NOT NULL,
	`tripId` int,
	`type` enum('Fuel','Maintenance','Toll','Insurance','Registration','Other') NOT NULL,
	`amount` decimal(12,2) NOT NULL,
	`description` text,
	`expenseDate` datetime NOT NULL,
	`createdAt` timestamp NOT NULL DEFAULT (now()),
	`updatedAt` timestamp NOT NULL DEFAULT (now()) ON UPDATE CURRENT_TIMESTAMP,
	CONSTRAINT `expenses_id` PRIMARY KEY(`id`)
);
