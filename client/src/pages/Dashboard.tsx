import { useEffect, useState } from "react";
import { useLocation } from "wouter";
import { Button } from "@/components/ui/button";

import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuTrigger } from "@/components/ui/dropdown-menu";
import {
  LayoutDashboard,
  Truck,
  Users,
  Navigation,
  Wrench,
  Fuel,
  DollarSign,
  BarChart3,
  LogOut,
  Menu,
  X,
  ChevronDown,
} from "lucide-react";
import { trpc } from "@/lib/trpc";
import DashboardHome from "./DashboardHome";
import Vehicles from "./Vehicles";
import Drivers from "./Drivers";
import Trips from "./Trips";
import Maintenance from "./Maintenance";
import FuelLogs from "./FuelLogs";
import Expenses from "./Expenses";
import Reports from "./Reports";

const navigationItems = {
  FleetManager: [
    { label: "Dashboard", href: "/dashboard", icon: LayoutDashboard },
    { label: "Vehicles", href: "/dashboard/vehicles", icon: Truck },
    { label: "Drivers", href: "/dashboard/drivers", icon: Users },
    { label: "Trips", href: "/dashboard/trips", icon: Navigation },
    { label: "Maintenance", href: "/dashboard/maintenance", icon: Wrench },
    { label: "Fuel Logs", href: "/dashboard/fuel", icon: Fuel },
    { label: "Expenses", href: "/dashboard/expenses", icon: DollarSign },
    { label: "Reports", href: "/dashboard/reports", icon: BarChart3 },
  ],
  Driver: [
    { label: "Dashboard", href: "/dashboard", icon: LayoutDashboard },
    { label: "My Trips", href: "/dashboard/my-trips", icon: Navigation },
    { label: "Profile", href: "/dashboard/profile", icon: Users },
  ],
  SafetyOfficer: [
    { label: "Dashboard", href: "/dashboard", icon: LayoutDashboard },
    { label: "Drivers", href: "/dashboard/drivers", icon: Users },
    { label: "Maintenance", href: "/dashboard/maintenance", icon: Wrench },
    { label: "Safety Reports", href: "/dashboard/safety-reports", icon: BarChart3 },
  ],
  FinancialAnalyst: [
    { label: "Dashboard", href: "/dashboard", icon: LayoutDashboard },
    { label: "Fuel Logs", href: "/dashboard/fuel", icon: Fuel },
    { label: "Expenses", href: "/dashboard/expenses", icon: DollarSign },
    { label: "Financial Reports", href: "/dashboard/financial-reports", icon: BarChart3 },
  ],
};

function renderPage(pathname: string) {
  const path = pathname.replace("/dashboard", "").split("?")[0];
  console.log("Current location:", location);
  switch (path) {
    case "":
    case "/":
      return <DashboardHome />;
    case "/vehicles":
      return <Vehicles />;
    case "/drivers":
      return <Drivers />;
    case "/trips":
      return <Trips />;
    case "/maintenance":
      return <Maintenance />;
    case "/fuel":
      return <FuelLogs />;
    case "/expenses":
      return <Expenses />;
    case "/reports":
      return <Reports />;
    default:
      return <DashboardHome />;
  }
}

export default function Dashboard() {
  const [location, setLocation] = useLocation();
  const [sidebarOpen, setSidebarOpen] = useState(true);
  const { data: user, isLoading } = trpc.auth.me.useQuery();
  const logoutMutation = trpc.auth.logout.useMutation();

 


useEffect(() => {
  if (!isLoading && !user) {
    setLocation("/login");
  }
}, [isLoading, user, setLocation]);

if (isLoading) {
  return (
    <div className="flex items-center justify-center min-h-screen">
      <div className="text-center">
        <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-blue-600 mx-auto mb-4"></div>
        <p className="text-muted-foreground">Loading...</p>
      </div>
    </div>
  );
}

if (!user) {
  return null;
}

  const handleLogout = async () => {
    await logoutMutation.mutateAsync();
    setLocation("/login");
    window.location.reload();
  };

  const items = navigationItems[user.role as keyof typeof navigationItems] || navigationItems.Driver;

  return (
    <div className="flex h-screen bg-background">
      {/* Sidebar */}
      <div
        className={`${
          sidebarOpen ? "w-64" : "w-0"
        } transition-all duration-300 border-r bg-card overflow-hidden flex flex-col`}
      >
        <div className="p-6 border-b">
          <div className="flex items-center gap-2">
            <div className="w-10 h-10 bg-blue-600 rounded-lg flex items-center justify-center">
              <span className="text-white font-bold">TO</span>
            </div>
            <div>
              <h1 className="font-bold text-lg">TransitOps</h1>
              <p className="text-xs text-muted-foreground">Fleet Management</p>
            </div>
          </div>
        </div>

       
       <div className="space-y-2">
  {items.map((item) => {
    const Icon = item.icon;
    const isActive = location === item.href;

    return (
      <Button
        key={item.href}
        variant="ghost"
        onClick={() => setLocation(item.href)}
        className={`w-full justify-start ${
          isActive ? "bg-blue-100 text-blue-600" : ""
        }`}
      >
        <Icon className="h-4 w-4 mr-2" />
        <span>{item.label}</span>
      </Button>
    );
  })}
</div>

        <div className="p-4 border-t">
          <DropdownMenu>
            <DropdownMenuTrigger asChild>
              <Button variant="ghost" className="w-full justify-between">
                <div className="flex items-center gap-2 flex-1">
                  <div className="w-8 h-8 bg-blue-100 rounded-full flex items-center justify-center">
                    <span className="text-xs font-bold text-blue-600">
                      {user.name?.charAt(0).toUpperCase()}
                    </span>
                  </div>
                  <div className="text-left">
                    <p className="text-sm font-medium">{user.name}</p>
                    <p className="text-xs text-muted-foreground">{user.role}</p>
                  </div>
                </div>
                <ChevronDown className="h-4 w-4" />
              </Button>
            </DropdownMenuTrigger>
            <DropdownMenuContent align="end" className="w-56">
              <DropdownMenuItem onClick={() => setLocation("/dashboard/profile")}>
                Profile Settings
              </DropdownMenuItem>
              <DropdownMenuItem onClick={() => setLocation("/dashboard/change-password")}>
                Change Password
              </DropdownMenuItem>
              <DropdownMenuItem onClick={handleLogout} className="text-red-600">
                <LogOut className="h-4 w-4 mr-2" />
                Logout
              </DropdownMenuItem>
            </DropdownMenuContent>
          </DropdownMenu>
        </div>
      </div>

      {/* Main Content */}
      <div className="flex-1 flex flex-col">
        {/* Top Bar */}
        <div className="border-b bg-card p-4 flex items-center justify-between">
          <Button
            variant="ghost"
            size="icon"
            onClick={() => setSidebarOpen(!sidebarOpen)}
          >
            {sidebarOpen ? <X className="h-5 w-5" /> : <Menu className="h-5 w-5" />}
          </Button>
          <div className="flex items-center gap-4">
            <div className="text-right">
              <p className="text-sm font-medium">{user.name}</p>
              <p className="text-xs text-muted-foreground">{user.role}</p>
            </div>
          </div>
        </div>

        {/* Content Area */}
        <div className="flex-1 overflow-auto p-6">
          {renderPage(location)}
        </div>

      </div>
    </div>
  );
}
