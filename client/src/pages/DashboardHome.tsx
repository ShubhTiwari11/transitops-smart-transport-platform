import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { BarChart, Bar, PieChart, Pie, Cell, XAxis, YAxis, CartesianGrid, Tooltip, Legend, ResponsiveContainer } from "recharts";
import { Loader2, Truck, Users, Navigation, Wrench, Fuel, TrendingUp } from "lucide-react";
import { trpc } from "@/lib/trpc";

const COLORS = ["#10b981", "#3b82f6", "#f59e0b", "#ef4444"];

export default function DashboardHome() {
  const { data: kpis, isLoading: kpisLoading } = trpc.analytics.kpis.useQuery();
  const { data: monthlyExpenses, isLoading: expensesLoading } = trpc.analytics.monthlyExpenses.useQuery();
  const { data: fleetStatus, isLoading: statusLoading } = trpc.analytics.fleetStatus.useQuery();
  const { data: fuelEfficiency, isLoading: efficiencyLoading } = trpc.analytics.fuelEfficiency.useQuery();

  const KPICard = ({ icon: Icon, label, value, unit = "" }: any) => (
    <Card>
      <CardContent className="p-6">
        <div className="flex items-center justify-between">
          <div>
            <p className="text-sm text-muted-foreground">{label}</p>
            <p className="text-3xl font-bold mt-2">
              {value}
              {unit && <span className="text-lg text-muted-foreground ml-1">{unit}</span>}
            </p>
          </div>
          <Icon className="h-12 w-12 text-blue-600 opacity-20" />
        </div>
      </CardContent>
    </Card>
  );

  if (kpisLoading || expensesLoading || statusLoading) {
    return (
      <div className="flex items-center justify-center min-h-screen">
        <Loader2 className="h-8 w-8 animate-spin text-muted-foreground" />
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-3xl font-bold">Dashboard</h1>
        <p className="text-muted-foreground">Fleet Operations Overview</p>
      </div>

      {/* KPI Cards */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
        <KPICard
          icon={Truck}
          label="Active Vehicles"
          value={kpis?.activeVehicles || 0}
        />
        <KPICard
          icon={Truck}
          label="Available Vehicles"
          value={kpis?.availableVehicles || 0}
        />
        <KPICard
          icon={Wrench}
          label="In Maintenance"
          value={kpis?.vehiclesInMaintenance || 0}
        />
        <KPICard
          icon={TrendingUp}
          label="Fleet Utilization"
          value={kpis?.fleetUtilization || 0}
          unit="%"
        />
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
        <KPICard
          icon={Navigation}
          label="Active Trips"
          value={kpis?.activeTrips || 0}
        />
        <KPICard
          icon={Navigation}
          label="Pending Trips"
          value={kpis?.pendingTrips || 0}
        />
        <KPICard
          icon={Users}
          label="Drivers On Duty"
          value={kpis?.driversOnDuty || 0}
        />
        <KPICard
          icon={Fuel}
          label="Top Efficiency"
          value={fuelEfficiency && fuelEfficiency.length > 0 ? fuelEfficiency[0].efficiency.toFixed(2) : "N/A"}
          unit="km/L"
        />
      </div>

      {/* Charts */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Monthly Expenses Chart */}
        <Card>
          <CardHeader>
            <CardTitle>Monthly Operating Expenses</CardTitle>
          </CardHeader>
          <CardContent>
            {monthlyExpenses && monthlyExpenses.length > 0 ? (
              <ResponsiveContainer width="100%" height={300}>
                <BarChart data={monthlyExpenses}>
                  <CartesianGrid strokeDasharray="3 3" />
                  <XAxis dataKey="month" />
                  <YAxis />
                  <Tooltip formatter={(value: any) => `$${typeof value === 'number' ? value.toFixed(2) : value}`} />
                  <Bar dataKey="amount" fill="#3b82f6" />
                </BarChart>
              </ResponsiveContainer>
            ) : (
              <div className="h-80 flex items-center justify-center text-muted-foreground">
                No expense data available
              </div>
            )}
          </CardContent>
        </Card>

        {/* Fleet Status Chart */}
        <Card>
          <CardHeader>
            <CardTitle>Fleet Status Distribution</CardTitle>
          </CardHeader>
          <CardContent>
            {fleetStatus && fleetStatus.length > 0 ? (
              <ResponsiveContainer width="100%" height={300}>
                <PieChart>
                  <Pie
                    data={fleetStatus}
                    cx="50%"
                    cy="50%"
                    labelLine={false}
                    label={({ status, count }: any) => `${status}: ${count}`}
                    outerRadius={80}
                    fill="#8884d8"
                    dataKey="count"
                  >
                    {fleetStatus.map((entry: any, index: number) => (
                      <Cell key={`cell-${index}`} fill={COLORS[index % COLORS.length]} />
                    ))}
                  </Pie>
                  <Tooltip />
                </PieChart>
              </ResponsiveContainer>
            ) : (
              <div className="h-80 flex items-center justify-center text-muted-foreground">
                No fleet data available
              </div>
            )}
          </CardContent>
        </Card>
      </div>

      {/* Fuel Efficiency Table */}
      <Card>
        <CardHeader>
          <CardTitle>Fuel Efficiency by Vehicle</CardTitle>
        </CardHeader>
        <CardContent>
          {fuelEfficiency && fuelEfficiency.length > 0 ? (
            <div className="overflow-x-auto">
              <table className="w-full text-sm">
                <thead>
                  <tr className="border-b">
                    <th className="text-left py-2 px-4">Registration</th>
                    <th className="text-right py-2 px-4">Efficiency (km/L)</th>
                  </tr>
                </thead>
                <tbody>
                  {fuelEfficiency.map((vehicle: any) => (
                    <tr key={vehicle.vehicleId} className="border-b hover:bg-muted/50">
                      <td className="py-2 px-4">{vehicle.registrationNumber}</td>
                      <td className="text-right py-2 px-4 font-medium">
                        {vehicle.efficiency.toFixed(2)}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          ) : (
            <div className="text-center py-8 text-muted-foreground">
              No fuel efficiency data available
            </div>
          )}
        </CardContent>
      </Card>
    </div>
  );
}
