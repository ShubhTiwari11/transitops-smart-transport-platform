import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { BarChart, Bar, LineChart, Line, XAxis, YAxis, CartesianGrid, Tooltip, Legend, ResponsiveContainer, PieChart, Pie, Cell } from "recharts";
import { Download, FileText } from "lucide-react";
import { trpc } from "@/lib/trpc";
import { toast } from "sonner";

const COLORS = ["#10b981", "#3b82f6", "#f59e0b", "#ef4444"];

export default function Reports() {
  const { data: kpis } = trpc.analytics.kpis.useQuery();
  const { data: monthlyExpenses } = trpc.analytics.monthlyExpenses.useQuery();
  const { data: fleetStatus } = trpc.analytics.fleetStatus.useQuery();
  const { data: fuelEfficiency } = trpc.analytics.fuelEfficiency.useQuery();
  const { data: vehicles = [] } = trpc.vehicles.list.useQuery({});
  const { data: drivers = [] } = trpc.drivers.list.useQuery({});
  const { data: trips = [] } = trpc.trips.list.useQuery({});

  const handleExportPDF = () => {
    toast.info("PDF export feature coming soon");
  };

  const handleExportCSV = () => {
    // Create CSV data
    const headers = ["Metric", "Value"];
    const data = [
      ["Active Vehicles", kpis?.activeVehicles || 0],
      ["Available Vehicles", kpis?.availableVehicles || 0],
      ["Vehicles in Maintenance", kpis?.vehiclesInMaintenance || 0],
      ["Active Trips", kpis?.activeTrips || 0],
      ["Pending Trips", kpis?.pendingTrips || 0],
      ["Drivers On Duty", kpis?.driversOnDuty || 0],
      ["Fleet Utilization %", kpis?.fleetUtilization || 0],
    ];

    const csv = [headers, ...data].map((row) => row.join(",")).join("\n");
    const blob = new Blob([csv], { type: "text/csv" });
    const url = window.URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `fleet-report-${new Date().toISOString().split("T")[0]}.csv`;
    a.click();
    window.URL.revokeObjectURL(url);
    toast.success("Report exported successfully");
  };

  const StatCard = ({ label, value, unit = "" }: any) => (
    <Card>
      <CardContent className="p-6">
        <p className="text-sm text-muted-foreground">{label}</p>
        <p className="text-3xl font-bold mt-2">
          {value}
          {unit && <span className="text-lg text-muted-foreground ml-1">{unit}</span>}
        </p>
      </CardContent>
    </Card>
  );

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <h1 className="text-3xl font-bold">Reports & Analytics</h1>
        <div className="flex gap-2">
          <Button onClick={handleExportCSV} variant="outline">
            <Download className="h-4 w-4 mr-2" />
            Export CSV
          </Button>
          <Button onClick={handleExportPDF} variant="outline">
            <FileText className="h-4 w-4 mr-2" />
            Export PDF
          </Button>
        </div>
      </div>

      {/* Key Metrics */}
      <div>
        <h2 className="text-xl font-bold mb-4">Key Performance Indicators</h2>
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
          <StatCard label="Active Vehicles" value={kpis?.activeVehicles || 0} />
          <StatCard label="Available Vehicles" value={kpis?.availableVehicles || 0} />
          <StatCard label="In Maintenance" value={kpis?.vehiclesInMaintenance || 0} />
          <StatCard label="Fleet Utilization" value={kpis?.fleetUtilization || 0} unit="%" />
        </div>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
        <StatCard label="Active Trips" value={kpis?.activeTrips || 0} />
        <StatCard label="Pending Trips" value={kpis?.pendingTrips || 0} />
        <StatCard label="Drivers On Duty" value={kpis?.driversOnDuty || 0} />
        <StatCard label="Total Vehicles" value={vehicles.length} />
      </div>

      {/* Charts */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Monthly Expenses */}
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
                  <Tooltip formatter={(value: any) => `$${value.toFixed(2)}`} />
                  <Bar dataKey="amount" fill="#3b82f6" />
                </BarChart>
              </ResponsiveContainer>
            ) : (
              <div className="h-80 flex items-center justify-center text-muted-foreground">
                No data available
              </div>
            )}
          </CardContent>
        </Card>

        {/* Fleet Status Distribution */}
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
                No data available
              </div>
            )}
          </CardContent>
        </Card>
      </div>

      {/* Fleet Summary */}
      <Card>
        <CardHeader>
          <CardTitle>Fleet Summary</CardTitle>
        </CardHeader>
        <CardContent>
          <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
            <div>
              <p className="text-sm text-muted-foreground mb-2">Total Vehicles</p>
              <p className="text-4xl font-bold">{vehicles.length}</p>
            </div>
            <div>
              <p className="text-sm text-muted-foreground mb-2">Total Drivers</p>
              <p className="text-4xl font-bold">{drivers.length}</p>
            </div>
            <div>
              <p className="text-sm text-muted-foreground mb-2">Total Trips</p>
              <p className="text-4xl font-bold">{trips.length}</p>
            </div>
          </div>
        </CardContent>
      </Card>

      {/* Fuel Efficiency Report */}
      <Card>
        <CardHeader>
          <CardTitle>Fuel Efficiency Report</CardTitle>
        </CardHeader>
        <CardContent>
          {fuelEfficiency && fuelEfficiency.length > 0 ? (
            <div className="overflow-x-auto">
              <table className="w-full text-sm">
                <thead>
                  <tr className="border-b">
                    <th className="text-left py-2 px-4 font-medium">Vehicle Registration</th>
                    <th className="text-right py-2 px-4 font-medium">Efficiency (km/L)</th>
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

      {/* Vehicle Status Breakdown */}
      <Card>
        <CardHeader>
          <CardTitle>Vehicle Status Breakdown</CardTitle>
        </CardHeader>
        <CardContent>
          {fleetStatus && fleetStatus.length > 0 ? (
            <div className="space-y-3">
              {fleetStatus.map((status: any, index: number) => (
                <div key={status.status} className="flex items-center justify-between p-3 bg-muted rounded">
                  <div className="flex items-center gap-3">
                    <div
                      className="w-3 h-3 rounded-full"
                      style={{ backgroundColor: COLORS[index % COLORS.length] }}
                    ></div>
                    <span className="font-medium">{status.status}</span>
                  </div>
                  <span className="text-lg font-bold">{status.count}</span>
                </div>
              ))}
            </div>
          ) : (
            <div className="text-center py-8 text-muted-foreground">
              No status data available
            </div>
          )}
        </CardContent>
      </Card>
    </div>
  );
}
