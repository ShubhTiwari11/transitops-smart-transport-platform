import { useState } from "react";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Badge } from "@/components/ui/badge";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Loader2, Plus, CheckCircle } from "lucide-react";
import { trpc } from "@/lib/trpc";
import { toast } from "sonner";

export default function Maintenance() {
  const [statusFilter, setStatusFilter] = useState<string>("all");
  const [isCreateOpen, setIsCreateOpen] = useState(false);
  const [formData, setFormData] = useState({
    vehicleId: "",
    description: "",
    cost: "",
    maintenanceDate: new Date().toISOString().split('T')[0],
  });

  const { data: maintenance = [], isLoading, refetch } = trpc.maintenance.list.useQuery({
    status: statusFilter as any,
  });

  const { data: vehicles = [] } = trpc.vehicles.list.useQuery({});

  const createMutation = trpc.maintenance.create.useMutation({
    onSuccess: () => {
      toast.success("Maintenance record created successfully");
      setIsCreateOpen(false);
      setFormData({
        vehicleId: "",
        description: "",
        cost: "",
        maintenanceDate: new Date().toISOString().split('T')[0],
      });
      refetch();
    },
    onError: (error: any) => {
      toast.error(error.message || "Failed to create maintenance record");
    },
  });

  const closeMutation = trpc.maintenance.close.useMutation({
    onSuccess: () => {
      toast.success("Maintenance record closed successfully");
      refetch();
    },
    onError: (error: any) => {
      toast.error(error.message || "Failed to close maintenance record");
    },
  });

  const handleCreateMaintenance = async () => {
    try {
      await createMutation.mutateAsync({
        vehicleId: parseInt(formData.vehicleId),
        description: formData.description,
        cost: parseFloat(formData.cost),
        maintenanceDate: new Date(formData.maintenanceDate),
      });
    } catch (error) {
      // Error is handled by mutation
    }
  };

  const getStatusColor = (status: string) => {
    const colors: Record<string, string> = {
      Active: "bg-yellow-100 text-yellow-800",
      Closed: "bg-green-100 text-green-800",
    };
    return colors[status] || "bg-gray-100 text-gray-800";
  };

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <h1 className="text-3xl font-bold">Maintenance</h1>
        <Dialog open={isCreateOpen} onOpenChange={setIsCreateOpen}>
          <DialogTrigger asChild>
            <Button>
              <Plus className="h-4 w-4 mr-2" />
              New Maintenance
            </Button>
          </DialogTrigger>
          <DialogContent className="max-w-md">
            <DialogHeader>
              <DialogTitle>Create Maintenance Record</DialogTitle>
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
                <label className="text-sm font-medium">Maintenance Date</label>
                <Input
                  type="date"
                  value={formData.maintenanceDate}
                  onChange={(e) => setFormData({ ...formData, maintenanceDate: e.target.value })}
                />
              </div>
              <div>
                <label className="text-sm font-medium">Description</label>
                <Input
                  placeholder="Maintenance details..."
                  value={formData.description}
                  onChange={(e) => setFormData({ ...formData, description: e.target.value })}
                />
              </div>
              <div>
                <label className="text-sm font-medium">Cost (USD)</label>
                <Input
                  type="number"
                  placeholder="0.00"
                  value={formData.cost}
                  onChange={(e) => setFormData({ ...formData, cost: e.target.value })}
                />
              </div>
              <Button
                onClick={handleCreateMaintenance}
                disabled={createMutation.isPending}
                className="w-full"
              >
                {createMutation.isPending ? (
                  <>
                    <Loader2 className="h-4 w-4 mr-2 animate-spin" />
                    Creating...
                  </>
                ) : (
                  "Create Record"
                )}
              </Button>
            </div>
          </DialogContent>
        </Dialog>
      </div>

      <Card>
        <CardHeader>
          <CardTitle>Maintenance Records</CardTitle>
        </CardHeader>
        <CardContent className="space-y-4">
          <div className="flex gap-4 flex-wrap">
            <Select value={statusFilter} onValueChange={setStatusFilter}>
              <SelectTrigger className="w-40">
                <SelectValue placeholder="Filter by status" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="all">All Status</SelectItem>
                <SelectItem value="Active">Active</SelectItem>
                <SelectItem value="Closed">Closed</SelectItem>
              </SelectContent>
            </Select>
          </div>

          {isLoading ? (
            <div className="flex items-center justify-center py-8">
              <Loader2 className="h-6 w-6 animate-spin text-muted-foreground" />
            </div>
          ) : maintenance.length === 0 ? (
            <div className="text-center py-8 text-muted-foreground">
              No maintenance records found
            </div>
          ) : (
            <div className="overflow-x-auto">
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead>Vehicle</TableHead>
                    <TableHead>Date</TableHead>
                    <TableHead>Description</TableHead>
                    <TableHead>Cost (USD)</TableHead>
                    <TableHead>Status</TableHead>
                    <TableHead>Actions</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {maintenance.map((record: any) => (
                    <TableRow key={record.id}>
                      <TableCell className="font-medium">{record.vehicleId}</TableCell>
                      <TableCell>{new Date(record.maintenanceDate).toLocaleDateString()}</TableCell>
                      <TableCell className="text-sm">{record.description}</TableCell>
                      <TableCell>${parseFloat(record.cost).toFixed(2)}</TableCell>
                      <TableCell>
                        <Badge className={getStatusColor(record.status)}>
                          {record.status}
                        </Badge>
                      </TableCell>
                      <TableCell>
                        {record.status === "Active" && (
                          <Button
                            variant="ghost"
                            size="sm"
                            onClick={() => closeMutation.mutate({ maintenanceId: record.id })}
                            disabled={closeMutation.isPending}
                          >
                            <CheckCircle className="h-4 w-4 text-green-600" />
                          </Button>
                        )}
                      </TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
            </div>
          )}
        </CardContent>
      </Card>
    </div>
  );
}
