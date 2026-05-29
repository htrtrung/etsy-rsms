"use client";

import { useEffect, useState } from "react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { etsyOrdersApi, shopsApi } from "@/lib/api";

interface Stats {
  totalOrders: number;
  newOrders: number;
  totalShops: number;
  assignedStaffCount: number;
}

export default function DashboardPage() {
  const [stats, setStats] = useState<Stats>({
    totalOrders: 0,
    newOrders: 0,
    totalShops: 0,
    assignedStaffCount: 0,
  });
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const fetchStats = async () => {
      try {
        const [
          ordersStatsRes,
          shopsRes,
        ] = await Promise.all([
          // Order stats from backend (total orders and today's orders)
          etsyOrdersApi.dashboardStats(),
  
          // Shops overview already contains account/staff summary
          shopsApi.overview(),
        ]);

        const totalShops = Array.isArray(shopsRes)
          ? shopsRes.length
          : 0;
        const assignedStaffCount = Array.isArray(shopsRes)
          ? shopsRes.reduce((count: number, shop: any) => {
              return count + (Array.isArray(shop.assigned_staff) ? shop.assigned_staff.length : 0);
            }, 0)
          : 0;
  
        setStats({
          totalOrders: ordersStatsRes.total_orders ?? 0,
          newOrders: ordersStatsRes.today_orders ?? 0,
          totalShops,
          assignedStaffCount,
        });
      } catch (error) {
        console.error("Failed to fetch stats:", error);
      } finally {
        setLoading(false);
      }
    };
  
    fetchStats();
  }, []);

  if (loading) {
    return <div>Loading...</div>;
  }

  return (
    <div className="space-y-6">
      <h2 className="text-2xl font-bold">Dashboard</h2>

      <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-4">
        <Card>
          <CardHeader className="flex flex-row items-center justify-between pb-2">
            <CardTitle className="text-sm font-medium">Total Orders</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">{stats.totalOrders}</div>
            <p className="text-xs text-muted-foreground">
              {stats.newOrders} new orders
            </p>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="flex flex-row items-center justify-between pb-2">
            <CardTitle className="text-sm font-medium">
              Etsy Shops
            </CardTitle>
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">{stats.totalShops}</div>
            <p className="text-xs text-muted-foreground">
              Managed shop spaces
            </p>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="flex flex-row items-center justify-between pb-2">
            <CardTitle className="text-sm font-medium">
              Staff Assignments
            </CardTitle>
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">{stats.assignedStaffCount}</div>
            <p className="text-xs text-muted-foreground">
              Active staff-to-shop links
            </p>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="flex flex-row items-center justify-between pb-2">
            <CardTitle className="text-sm font-medium">Fulfillment</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">--</div>
            <p className="text-xs text-muted-foreground">
              Pending shipments
            </p>
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
