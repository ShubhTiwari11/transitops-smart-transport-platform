# TransitOps - Smart Transport Operations Platform

A production-ready fleet management system built with React, Vite, Node.js, Express, and PostgreSQL. Provides comprehensive vehicle, driver, trip, and maintenance management with role-based access control and real-time analytics.

## 🚀 Features

### Core Functionality
- **Vehicle Management**: Register, track, and manage fleet vehicles with capacity and status monitoring
- **Driver Management**: Maintain driver profiles with license tracking and safety scores
- **Trip Management**: Create, dispatch, and complete trips with automatic status updates
- **Maintenance Tracking**: Record and manage vehicle maintenance with automatic status transitions
- **Fuel & Expense Tracking**: Monitor fuel consumption and operational expenses
- **Reports & Analytics**: KPI dashboards, charts, and exportable reports

### Role-Based Access Control
- **Fleet Manager**: Full access to all modules
- **Driver**: Limited access to personal trips and profile
- **Safety Officer**: Access to maintenance and safety reports
- **Financial Analyst**: Access to fuel logs and expense tracking

### Business Logic Validation
- Unique vehicle registration numbers
- License expiry validation
- Cargo weight capacity checks
- Double-booking prevention
- Automatic status transitions
- Fuel efficiency calculations

## 🛠️ Tech Stack

### Frontend
- **React 19** - UI framework
- **Vite** - Build tool and dev server
- **Tailwind CSS 4** - Styling
- **shadcn/ui** - Component library
- **Recharts** - Data visualization
- **tRPC** - Type-safe API client

### Backend
- **Node.js** - Runtime
- **Express.js** - Web framework
- **tRPC** - RPC framework
- **Drizzle ORM** - Database ORM
- **MySQL** - Database

### Development
- **TypeScript** - Type safety
- **Vitest** - Testing framework
- **Prettier** - Code formatting

## 📋 Project Structure

```
transitops-pro/
├── client/                 # Frontend React application
│   ├── src/
│   │   ├── pages/         # Page components
│   │   ├── components/    # Reusable UI components
│   │   ├── contexts/      # React contexts
│   │   ├── hooks/         # Custom hooks
│   │   ├── lib/           # Utilities and helpers
│   │   ├── App.tsx        # Main app component
│   │   └── main.tsx       # Entry point
│   └── index.html         # HTML template
├── server/                # Backend Node.js application
│   ├── routers.ts         # tRPC procedure definitions
│   ├── auth.ts            # Authentication logic
│   ├── analytics.ts       # Analytics procedures
│   ├── db.ts              # Database helpers
│   └── _core/             # Core framework files
├── drizzle/               # Database schema and migrations
│   └── schema.ts          # Drizzle schema definitions
├── shared/                # Shared types and constants
├── package.json           # Dependencies
├── tsconfig.json          # TypeScript configuration
└── README.md              # This file
```

## 🗄️ Database Schema

### Users Table
- `id` (PK)
- `openId` (unique)
- `name`
- `email` (unique)
- `password` (for email/password auth)
- `loginMethod` (email or oauth)
- `role` (FleetManager, Driver, SafetyOfficer, FinancialAnalyst)
- `isActive`
- `createdAt`, `updatedAt`, `lastSignedIn`

### Vehicles Table
- `id` (PK)
- `registrationNumber` (unique)
- `name`
- `type` (Van, Truck, Car, Bus)
- `maxCapacity` (kg)
- `odometer` (km)
- `acquisitionCost` (USD)
- `status` (Available, OnTrip, InShop, Retired)
- `region`
- `lastMaintenanceDate`, `nextMaintenanceDate`
- `createdAt`, `updatedAt`

### Drivers Table
- `id` (PK)
- `name`
- `licenseNumber` (unique)
- `licenseCategory` (A, B, C, D)
- `licenseExpiryDate`
- `contactNumber`
- `safetyScore`
- `status` (Available, OnTrip, OffDuty, Suspended)
- `region`
- `createdAt`, `updatedAt`

### Trips Table
- `id` (PK)
- `vehicleId` (FK)
- `driverId` (FK)
- `source`, `destination`
- `cargoWeight` (kg)
- `distance` (km)
- `status` (Draft, Dispatched, Completed, Cancelled)
- `startOdometer`, `endOdometer`
- `fuelConsumed`
- `notes`
- `createdAt`, `updatedAt`

### Maintenance Table
- `id` (PK)
- `vehicleId` (FK)
- `description`
- `cost` (USD)
- `maintenanceDate`
- `status` (Active, Closed)
- `notes`
- `createdAt`, `updatedAt`

### Fuel Logs Table
- `id` (PK)
- `vehicleId` (FK)
- `liters`
- `costPerLiter`
- `fuelDate`
- `notes`
- `createdAt`, `updatedAt`

### Expenses Table
- `id` (PK)
- `vehicleId` (FK)
- `type` (Fuel, Maintenance, Insurance, Registration, Toll, Other)
- `description`
- `amount` (USD)
- `expenseDate`
- `tripId` (FK, optional)
- `createdAt`, `updatedAt`

## 🚀 Getting Started

### Prerequisites
- Node.js 18+
- MySQL 8.0+
- pnpm (recommended) or npm

### Installation

1. **Clone the repository**
   ```bash
   git clone <repository-url>
   cd transitops-pro
   ```

2. **Install dependencies**
   ```bash
   pnpm install
   ```

3. **Set up environment variables**
   ```bash
   cp .env.example .env
   ```
   Configure your database connection in `.env`:
   ```
   DATABASE_URL="mysql://user:password@localhost:3306/transitops"
   JWT_SECRET="your-secret-key"
   ```

4. **Run database migrations**
   ```bash
   pnpm db:push
   ```

5. **Seed demo data** (optional)
   ```bash
   node seed.mjs
   ```

6. **Start development server**
   ```bash
   pnpm dev
   ```

   The application will be available at `http://localhost:3000`

## 📖 API Documentation

### Authentication Endpoints

#### Login with Email
```typescript
POST /api/trpc/auth.loginEmail
{
  "email": "manager@transitops.com",
  "password": "password123"
}
```

#### Get Current User
```typescript
GET /api/trpc/auth.me
```

#### Logout
```typescript
POST /api/trpc/auth.logout
```

### Vehicle Endpoints

#### List Vehicles
```typescript
GET /api/trpc/vehicles.list
Query: { status?, type?, region?, search? }
```

#### Create Vehicle
```typescript
POST /api/trpc/vehicles.create
{
  "registrationNumber": "VAN-05",
  "name": "Cargo Van",
  "type": "Van",
  "maxCapacity": 500,
  "acquisitionCost": 25000,
  "region": "North"
}
```

#### Update Vehicle
```typescript
POST /api/trpc/vehicles.update
{
  "id": 1,
  "status": "Available",
  "odometer": 45050
}
```

#### Delete Vehicle
```typescript
POST /api/trpc/vehicles.delete
{ "id": 1 }
```

### Driver Endpoints

#### List Drivers
```typescript
GET /api/trpc/drivers.list
Query: { status?, search? }
```

#### Create Driver
```typescript
POST /api/trpc/drivers.create
{
  "name": "Alex Driver",
  "licenseNumber": "DL123456",
  "licenseCategory": "C",
  "licenseExpiryDate": "2026-12-31",
  "contactNumber": "+1234567890"
}
```

### Trip Endpoints

#### Create Trip
```typescript
POST /api/trpc/trips.create
{
  "vehicleId": 1,
  "driverId": 1,
  "source": "Warehouse A",
  "destination": "Customer B",
  "cargoWeight": 450,
  "distance": 50
}
```

#### Dispatch Trip
```typescript
POST /api/trpc/trips.dispatch
{ "tripId": 1 }
```

#### Complete Trip
```typescript
POST /api/trpc/trips.complete
{
  "tripId": 1,
  "endOdometer": 45050,
  "fuelConsumed": 12.5
}
```

### Analytics Endpoints

#### Get KPIs
```typescript
GET /api/trpc/analytics.kpis
```

#### Get Monthly Expenses
```typescript
GET /api/trpc/analytics.monthlyExpenses
```

#### Get Fleet Status
```typescript
GET /api/trpc/analytics.fleetStatus
```

## 🧪 Testing

Run the test suite:
```bash
pnpm test
```

Run tests in watch mode:
```bash
pnpm test --watch
```

## 📦 Building for Production

Build the application:
```bash
pnpm build
```

Start the production server:
```bash
pnpm start
```

## 🔐 Security Considerations

- All passwords should be hashed using bcrypt in production
- Implement rate limiting on authentication endpoints
- Use HTTPS in production
- Implement CORS properly
- Validate all user inputs
- Use environment variables for sensitive data
- Implement audit logging for critical operations

## 📝 Example Workflow

### 1. Register a Vehicle
```bash
POST /api/trpc/vehicles.create
{
  "registrationNumber": "VAN-05",
  "name": "Cargo Van",
  "type": "Van",
  "maxCapacity": 500,
  "acquisitionCost": 25000,
  "region": "North"
}
```
**Result**: Vehicle status = Available

### 2. Register a Driver
```bash
POST /api/trpc/drivers.create
{
  "name": "Alex",
  "licenseNumber": "DL123456",
  "licenseCategory": "C",
  "licenseExpiryDate": "2026-12-31",
  "contactNumber": "+1234567890"
}
```
**Result**: Driver status = Available

### 3. Create a Trip
```bash
POST /api/trpc/trips.create
{
  "vehicleId": 1,
  "driverId": 1,
  "source": "Warehouse A",
  "destination": "Customer B",
  "cargoWeight": 450,
  "distance": 50
}
```
**Validation**: 450 kg ≤ 500 kg ✓
**Result**: Trip status = Draft

### 4. Dispatch the Trip
```bash
POST /api/trpc/trips.dispatch
{ "tripId": 1 }
```
**Result**: 
- Trip status = Dispatched
- Vehicle status = OnTrip
- Driver status = OnTrip

### 5. Complete the Trip
```bash
POST /api/trpc/trips.complete
{
  "tripId": 1,
  "endOdometer": 45050,
  "fuelConsumed": 12.5
}
```
**Result**:
- Trip status = Completed
- Vehicle status = Available
- Driver status = Available
- Fuel log created
- Expense recorded

### 6. Create Maintenance Record
```bash
POST /api/trpc/maintenance.create
{
  "vehicleId": 1,
  "description": "Oil change",
  "cost": 150,
  "maintenanceDate": "2026-07-10"
}
```
**Result**: Vehicle status = InShop

### 7. Close Maintenance
```bash
POST /api/trpc/maintenance.close
{ "maintenanceId": 1 }
```
**Result**: Vehicle status = Available

## 📊 Dashboard Features

- **KPI Cards**: Real-time metrics for fleet status
- **Monthly Expense Chart**: Bar chart of operational costs
- **Fleet Status Distribution**: Pie chart showing vehicle statuses
- **Fuel Efficiency Report**: Table with efficiency metrics
- **Export Functionality**: CSV export of reports

## 🐛 Troubleshooting

### Database Connection Error
- Verify DATABASE_URL is correct
- Ensure MySQL server is running
- Check database credentials

### Port Already in Use
- Change the port in `.env`
- Or kill the process using the port

### TypeScript Errors
- Run `pnpm check` to see all errors
- Ensure all types are properly imported

## 📄 License

MIT License - see LICENSE file for details

## 👥 Support

For issues or questions, please open an issue on the repository.

## 🔄 Future Enhancements

- Real-time GPS tracking
- Mobile app for drivers
- Advanced analytics and reporting
- Integration with payment gateways
- SMS/Email notifications
- Multi-language support
- Dark mode UI theme
- API rate limiting
- Advanced audit logging
