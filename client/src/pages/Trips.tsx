import { useState } from "react";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Badge } from "@/components/ui/badge";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Loader2, Plus, CheckCircle, XCircle } from "lucide-react";
import { trpc } from "@/lib/trpc";
import { toast } from "sonner";

export default function Trips() {
  const [statusFilter, setStatusFilter] = useState<string>("");
  const [isCreateOpen, setIsCreateOpen] = useState(false);
  const [isCompleteOpen, setIsCompleteOpen] = useState(false);
  const [selectedTrip, setSelectedTrip] = useState<any>(null);

  const [formData, setFormData] = useState({
    vehicleId: "",
    driverId: "",
    pickupLocation: "",
    dropoffLocation: "",
    cargoWeight: "",
    distance: "",
    notes: "",
  });

  const [completeData, setCompleteData] = useState({
    endOdometer: "",
    fuelConsumed: "",
    notes: "",
  });

  const { data: trips = [], isLoading, refetch } = trpc.trips.list.useQuery({
    status: statusFilter as any,
  });

  const { data: vehicles = [] } = trpc.vehicles.list.useQuery({});
  const { data: drivers = [] } = trpc.drivers.list.useQuery({});

  const createMutation = trpc.trips.create.useMutation({
    onSuccess: () => {
      toast.success("Trip created successfully");
      setIsCreateOpen(false);
      setFormData({
        vehicleId: "",
        driverId: "",
        pickupLocation: "",
        dropoffLocation: "",
        cargoWeight: "",
        distance: "",
        notes: "",
      });
      refetch();
    },
    onError: (error: any) => {
      toast.error(error.message || "Failed to create trip");
    },
  });

  const dispatchMutation = trpc.trips.dispatch.useMutation({
    onSuccess: () => {
      toast.success("Trip dispatched successfully");
      refetch();
    },
    onError: (error: any) => {
      toast.error(error.message || "Failed to dispatch trip");
    },
  });

  const completeMutation = trpc.trips.complete.useMutation({
    onSuccess: () => {
      toast.success("Trip completed successfully");
      setIsCompleteOpen(false);
      setCompleteData({ endOdometer: "", fuelConsumed: "", notes: "" });
      refetch();
    },
    onError: (error: any) => {
      toast.error(error.message || "Failed to complete trip");
    },
  });

  const cancelMutation = trpc.trips.cancel.useMutation({
    onSuccess: () => {
      toast.success("Trip cancelled successfully");
      refetch();
    },
    onError: (error: any) => {
      toast.error(error.message || "Failed to cancel trip");
    },
  });

  const handleCreateTrip = async () => {
    try {
      await createMutation.mutateAsync({
        vehicleId: parseInt(formData.vehicleId),
        driverId: parseInt(formData.driverId),
        source: formData.pickupLocation,
        destination: formData.dropoffLocation,
        cargoWeight: parseFloat(formData.cargoWeight),
        distance: parseFloat(formData.distance),
        notes: formData.notes,
      });
    } catch (error) {
      // Error is handled by mutation
    }
  };

  const handleCompleteTrip = async () => {
    if (!selectedTrip) return;
    try {
      await completeMutation.mutateAsync({
        tripId: selectedTrip.id,
        ...completeData,
        endOdometer: parseFloat(completeData.endOdometer),
        fuelConsumed: parseFloat(completeData.fuelConsumed),
      });
    } catch (error) {
      // Error is handled by mutation
    }
  };

  const getStatusColor = (status: string) => {
    const colors: Record<string, string> = {
      Draft: "bg-gray-100 text-gray-800",
      Dispatched: "bg-blue-100 text-blue-800",
      Completed: "bg-green-100 text-green-800",
      Cancelled: "bg-red-100 text-red-800",
    };
    return colors[status] || "bg-gray-100 text-gray-800";
  };

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <h1 className="text-3xl font-bold">Trips</h1>
        <Dialog open={isCreateOpen} onOpenChange={setIsCreateOpen}>
          <DialogTrigger asChild>
            <Button>
              <Plus className="h-4 w-4 mr-2" />
              Create Trip
            </Button>
          </DialogTrigger>
          <DialogContent className="max-w-md max-h-96 overflow-y-auto">
            <DialogHeader>
              <DialogTitle>Create New Trip</DialogTitle>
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
                <label className="text-sm font-medium">Driver</label>
                <Select value={formData.driverId} onValueChange={(value) => setFormData({ ...formData, driverId: value })}>
                  <SelectTrigger>
                    <SelectValue placeholder="Select driver" />
                  </SelectTrigger>
                  <SelectContent>
                    {drivers.map((d: any) => (
                      <SelectItem key={d.id} value={d.id.toString()}>
                        {d.name}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
              <div>
                <label className="text-sm font-medium">Pickup Location</label>
                <Input
                  placeholder="e.g., Warehouse A"
                  value={formData.pickupLocation}
                  onChange={(e) => setFormData({ ...formData, pickupLocation: e.target.value })}
                />
              </div>
              <div>
                <label className="text-sm font-medium">Dropoff Location</label>
                <Input
                  placeholder="e.g., Customer B"
                  value={formData.dropoffLocation}
                  onChange={(e) => setFormData({ ...formData, dropoffLocation: e.target.value })}
                />
              </div>
              <div>
                <label className="text-sm font-medium">Cargo Weight (kg)</label>
                <Input
                  type="number"
                  placeholder="450"
                  value={formData.cargoWeight}
                  onChange={(e) => setFormData({ ...formData, cargoWeight: e.target.value })}
                />
              </div>
              <div>
                <label className="text-sm font-medium">Distance (km)</label>
                <Input
                  type="number"
                  placeholder="50"
                  value={formData.distance}
                  onChange={(e) => setFormData({ ...formData, distance: e.target.value })}
                />
              </div>
              <div>
                <label className="text-sm font-medium">Notes (Optional)</label>
                <Input
                  placeholder="Special instructions..."
                  value={formData.notes}
                  onChange={(e) => setFormData({ ...formData, notes: e.target.value })}
                />
              </div>
              <Button
                onClick={handleCreateTrip}
                disabled={createMutation.isPending}
                className="w-full"
              >
                {createMutation.isPending ? (
                  <>
                    <Loader2 className="h-4 w-4 mr-2 animate-spin" />
                    Creating...
                  </>
                ) : (
                  "Create Trip"
                )}
              </Button>
            </div>
          </DialogContent>
        </Dialog>
      </div>

      <Card>
        <CardHeader>
          <CardTitle>Trip Management</CardTitle>
        </CardHeader>
        <CardContent className="space-y-4">
          <div className="flex gap-4 flex-wrap">
            <Select value={statusFilter} onValueChange={setStatusFilter}>
              <SelectTrigger className="w-40">
                <SelectValue placeholder="Filter by status" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="all">All Status</SelectItem>
                <SelectItem value="Draft">Draft</SelectItem>
                <SelectItem value="Dispatched">Dispatched</SelectItem>
                <SelectItem value="Completed">Completed</SelectItem>
                <SelectItem value="Cancelled">Cancelled</SelectItem>
              </SelectContent>
            </Select>
          </div>

          {isLoading ? (
            <div className="flex items-center justify-center py-8">
              <Loader2 className="h-6 w-6 animate-spin text-muted-foreground" />
            </div>
          ) : trips.length === 0 ? (
            <div className="text-center py-8 text-muted-foreground">
              No trips found
            </div>
          ) : (
            <div className="overflow-x-auto">
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead>Vehicle</TableHead>
                    <TableHead>Driver</TableHead>
                    <TableHead>Route</TableHead>
                    <TableHead>Cargo (kg)</TableHead>
                    <TableHead>Status</TableHead>
                    <TableHead>Actions</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {trips.map((trip: any) => (
                    <TableRow key={trip.id}>
                      <TableCell className="font-medium">{trip.vehicleId}</TableCell>
                      <TableCell>{trip.driverId}</TableCell>
                      <TableCell className="text-sm">
                        {trip.pickupLocation} → {trip.dropoffLocation}
                      </TableCell>
                      <TableCell>{trip.cargoWeight}</TableCell>
                      <TableCell>
                        <Badge className={getStatusColor(trip.status)}>
                          {trip.status}
                        </Badge>
                      </TableCell>
                      <TableCell>
                        <div className="flex gap-2">
                          {trip.status === "Draft" && (
                            <Button
                              variant="ghost"
                              size="sm"
                              onClick={() => dispatchMutation.mutate({ tripId: trip.id })}
                              disabled={dispatchMutation.isPending}
                            >
                              <CheckCircle className="h-4 w-4 text-blue-600" />
                            </Button>
                          )}
                          {trip.status === "Dispatched" && (
                            <>
                              <Dialog open={isCompleteOpen && selectedTrip?.id === trip.id} onOpenChange={(open) => {
                                if (open) {
                                  setSelectedTrip(trip);
                                  setIsCompleteOpen(true);
                                } else {
                                  setIsCompleteOpen(false);
                                }
                              }}>
                                <DialogTrigger asChild>
                                  <Button variant="ghost" size="sm">
                                    <CheckCircle className="h-4 w-4 text-green-600" />
                                  </Button>
                                </DialogTrigger>
                                <DialogContent className="max-w-md">
                                  <DialogHeader>
                                    <DialogTitle>Complete Trip</DialogTitle>
                                  </DialogHeader>
                                  <div className="space-y-4">
                                    <div>
                                      <label className="text-sm font-medium">End Odometer (km)</label>
                                      <Input
                                        type="number"
                                        placeholder="Final odometer reading"
                                        value={completeData.endOdometer}
                                        onChange={(e) => setCompleteData({ ...completeData, endOdometer: e.target.value })}
                                      />
                                    </div>
                                    <div>
                                      <label className="text-sm font-medium">Fuel Consumed (L)</label>
                                      <Input
                                        type="number"
                                        placeholder="Liters"
                                        value={completeData.fuelConsumed}
                                        onChange={(e) => setCompleteData({ ...completeData, fuelConsumed: e.target.value })}
                                      />
                                    </div>
                                    <div>
                                      <label className="text-sm font-medium">Notes (Optional)</label>
                                      <Input
                                        placeholder="Trip notes..."
                                        value={completeData.notes}
                                        onChange={(e) => setCompleteData({ ...completeData, notes: e.target.value })}
                                      />
                                    </div>
                                    <Button
                                      onClick={handleCompleteTrip}
                                      disabled={completeMutation.isPending}
                                      className="w-full"
                                    >
                                      {completeMutation.isPending ? (
                                        <>
                                          <Loader2 className="h-4 w-4 mr-2 animate-spin" />
                                          Completing...
                                        </>
                                      ) : (
                                        "Complete Trip"
                                      )}
                                    </Button>
                                  </div>
                                </DialogContent>
                              </Dialog>
                              <Button
                                variant="ghost"
                                size="sm"
                                onClick={() => cancelMutation.mutate({ tripId: trip.id })}
                                disabled={cancelMutation.isPending}
                              >
                                <XCircle className="h-4 w-4 text-red-600" />
                              </Button>
                            </>
                          )}
                        </div>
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
