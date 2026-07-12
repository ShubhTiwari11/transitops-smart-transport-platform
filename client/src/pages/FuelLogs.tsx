import { useState } from "react";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Loader2, Plus } from "lucide-react";
import { trpc } from "@/lib/trpc";
import { toast } from "sonner";

export default function FuelLogs() {
  const [isCreateOpen, setIsCreateOpen] = useState(false);
  const [formData, setFormData] = useState({
    vehicleId: "",
    liters: "",
    costPerLiter: "",
    fuelDate: new Date().toISOString().split('T')[0],
    notes: "",
  });

  const { data: fuelLogs = [], isLoading, refetch } = trpc.fuelLogs.list.useQuery({});
  const { data: vehicles = [] } = trpc.vehicles.list.useQuery({});

  const createMutation = trpc.fuelLogs.create.useMutation({
    onSuccess: () => {
      toast.success("Fuel log created successfully");
      setIsCreateOpen(false);
      setFormData({
        vehicleId: "",
        liters: "",
        costPerLiter: "",
        fuelDate: new Date().toISOString().split('T')[0],
        notes: "",
      });
      refetch();
    },
    onError: (error: any) => {
      toast.error(error.message || "Failed to create fuel log");
    },
  });

  const handleCreateFuelLog = async () => {
    try {
      await createMutation.mutateAsync({
        vehicleId: parseInt(formData.vehicleId),
        liters: parseFloat(formData.liters),
        costPerLiter: parseFloat(formData.costPerLiter),
        fuelDate: new Date(formData.fuelDate),
        notes: formData.notes,
      });
    } catch (error) {
      // Error is handled by mutation
    }
  };

  const totalCost = fuelLogs.reduce((sum: number, log: any) => {
    return sum + (parseFloat(log.liters) * parseFloat(log.costPerLiter));
  }, 0);

  const totalLiters = fuelLogs.reduce((sum: number, log: any) => {
    return sum + parseFloat(log.liters);
  }, 0);

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <h1 className="text-3xl font-bold">Fuel Logs</h1>
        <Dialog open={isCreateOpen} onOpenChange={setIsCreateOpen}>
          <DialogTrigger asChild>
            <Button>
              <Plus className="h-4 w-4 mr-2" />
              Log Fuel
            </Button>
          </DialogTrigger>
          <DialogContent className="max-w-md">
            <DialogHeader>
              <DialogTitle>Log Fuel Consumption</DialogTitle>
            </DialogHeader>
            <div className="space-y-4">
              <div>
                <label className="text-sm font-medium">Vehicle</label>
                <Select value={formData.vehicleId} onValueChange={(value) => setFormData({ ...formData, vehicleId: value })}>
                  <SelectTrigger>
                    <SelectValue placeholder="Select vehicle" />
                  </SelectTrigger>
                  <SelectContent>
                    {vehicles.map((v: any) => (
                      <SelectItem key={v.id} value={v.id.toString()}>
                        {v.registrationNumber} - {v.name}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
              <div>
                <label className="text-sm font-medium">Liters</label>
                <Input
                  type="number"
                  placeholder="50.5"
                  value={formData.liters}
                  onChange={(e) => setFormData({ ...formData, liters: e.target.value })}
                />
              </div>
              <div>
                <label className="text-sm font-medium">Cost per Liter (USD)</label>
                <Input
                  type="number"
                  placeholder="1.50"
                  value={formData.costPerLiter}
                  onChange={(e) => setFormData({ ...formData, costPerLiter: e.target.value })}
                />
              </div>
              <div>
                <label className="text-sm font-medium">Date</label>
                <Input
                  type="date"
                  value={formData.fuelDate}
                  onChange={(e) => setFormData({ ...formData, fuelDate: e.target.value })}
                />
              </div>
              <div>
                <label className="text-sm font-medium">Notes (Optional)</label>
                <Input
                  placeholder="Additional notes..."
                  value={formData.notes}
                  onChange={(e) => setFormData({ ...formData, notes: e.target.value })}
                />
              </div>
              <Button
                onClick={handleCreateFuelLog}
                disabled={createMutation.isPending}
                className="w-full"
              >
                {createMutation.isPending ? (
                  <>
                    <Loader2 className="h-4 w-4 mr-2 animate-spin" />
                    Logging...
                  </>
                ) : (
                  "Log Fuel"
                )}
              </Button>
            </div>
          </DialogContent>
        </Dialog>
      </div>

      {/* Summary Cards */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        <Card>
          <CardContent className="p-6">
            <p className="text-sm text-muted-foreground">Total Fuel (Liters)</p>
            <p className="text-3xl font-bold mt-2">{totalLiters.toFixed(2)}</p>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="p-6">
            <p className="text-sm text-muted-foreground">Total Cost</p>
            <p className="text-3xl font-bold mt-2">${totalCost.toFixed(2)}</p>
          </CardContent>
        </Card>
      </div>

      <Card>
        <CardHeader>
          <CardTitle>Fuel Consumption Records</CardTitle>
        </CardHeader>
        <CardContent>
          {isLoading ? (
            <div className="flex items-center justify-center py-8">
              <Loader2 className="h-6 w-6 animate-spin text-muted-foreground" />
            </div>
          ) : fuelLogs.length === 0 ? (
            <div className="text-center py-8 text-muted-foreground">
              No fuel logs found
            </div>
          ) : (
            <div className="overflow-x-auto">
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead>Vehicle</TableHead>
                    <TableHead>Date</TableHead>
                    <TableHead>Liters</TableHead>
                    <TableHead>Cost/Liter</TableHead>
                    <TableHead>Total Cost</TableHead>
                    <TableHead>Notes</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {fuelLogs.map((log: any) => {
                    const totalLogCost = parseFloat(log.liters) * parseFloat(log.costPerLiter);
                    return (
                      <TableRow key={log.id}>
                        <TableCell className="font-medium">{log.vehicleId}</TableCell>
                        <TableCell>{new Date(log.fuelDate).toLocaleDateString()}</TableCell>
                        <TableCell>{parseFloat(log.liters).toFixed(2)}</TableCell>
                        <TableCell>${parseFloat(log.costPerLiter).toFixed(2)}</TableCell>
                        <TableCell className="font-medium">${totalLogCost.toFixed(2)}</TableCell>
                        <TableCell className="text-sm text-muted-foreground">{log.notes}</TableCell>
                      </TableRow>
                    );
                  })}
                </TableBody>
              </Table>
            </div>
          )}
        </CardContent>
      </Card>
    </div>
  );
}
