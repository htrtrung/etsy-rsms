"use client";

import { useEffect, useMemo, useState } from "react";
import { useRouter, usePathname } from "next/navigation";
import Link from "next/link";
import {
  LayoutDashboard,
  Users,
  ShoppingCart,
  Settings,
  LogOut,
  Menu,
  Search,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { authApi } from "@/lib/api";
import { cn } from "@/lib/utils";
import type { User } from "@/types";

const navItems = [
  { href: "/dashboard", label: "Dashboard", icon: LayoutDashboard },
  { href: "/orders", label: "Orders", icon: ShoppingCart },
  {
    href: "/etsy-shops",
    label: "Etsy Shops",
    icon: Settings,
    aliases: ["/etsy-accounts", "/ebay-accounts"],
  },
  { href: "/etsy-spy", label: "Etsy Spy", icon: Search },
  { href: "/users", label: "Users", icon: Users, superAdminOnly: true },
];

const matchesNavItem = (
  pathname: string,
  href: string,
  aliases: string[] = []
) => {
  const paths = [href, ...aliases];

  return paths.some((path) => {
    if (pathname === path) {
      return true;
    }

    return path !== "/dashboard" && pathname.startsWith(`${path}/`);
  });
};

export default function DashboardLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const router = useRouter();
  const pathname = usePathname();
  const [user, setUser] = useState<User | null>(null);
  const [sidebarOpen, setSidebarOpen] = useState(true);
  const [isCheckingAuth, setIsCheckingAuth] = useState(true);

  useEffect(() => {
    const verifyAuth = async () => {
    const token = localStorage.getItem("access_token");

    if (!token) {
        router.replace("/login");
      return;
    }

      try {
        const currentUser = await authApi.getMe();
        localStorage.setItem("user", JSON.stringify(currentUser));
        setUser(currentUser);
      } catch {
        localStorage.removeItem("access_token");
        localStorage.removeItem("refresh_token");
        localStorage.removeItem("user");
        router.replace("/login");
        return;
      } finally {
        setIsCheckingAuth(false);
    }
    };

    verifyAuth();
  }, [router]);

  const visibleNavItems = useMemo(() => {
    return navItems.filter((item) => {
      if (item.superAdminOnly && user?.role !== "SUPER_ADMIN") {
        return false;
      }
      return true;
    });
  }, [user]);

  const handleLogout = () => {
    localStorage.removeItem("access_token");
    localStorage.removeItem("refresh_token");
    localStorage.removeItem("user");
    router.replace("/login");
  };

  if (isCheckingAuth) {
    return null;
  }

  return (
    <div className="min-h-screen bg-gray-50">
      <aside
        className={cn(
          "fixed left-0 top-0 z-40 h-screen transition-transform bg-white border-r",
          sidebarOpen ? "w-64" : "w-16"
        )}
      >
        <div className="h-full px-3 py-4 overflow-y-auto">
          <div className="flex items-center justify-between mb-6 px-2">
            {sidebarOpen && (
              <span className="text-xl font-bold text-gray-900">RSRM</span>
            )}
            <Button
              variant="ghost"
              size="icon"
              onClick={() => setSidebarOpen(!sidebarOpen)}
            >
              <Menu className="h-5 w-5" />
            </Button>
          </div>

          <nav className="space-y-1">
            {visibleNavItems.map((item) => {
              const Icon = item.icon;
              const isActive = matchesNavItem(
                pathname,
                item.href,
                item.aliases
              );
              return (
                <Link
                  key={item.href}
                  href={item.href}
                  className={cn(
                    "flex items-center px-3 py-2 rounded-lg transition-colors",
                    isActive
                      ? "bg-primary text-primary-foreground"
                      : "text-gray-700 hover:bg-gray-100"
                  )}
                >
                  <Icon className="h-5 w-5 flex-shrink-0" />
                  {sidebarOpen && <span className="ml-3">{item.label}</span>}
                </Link>
              );
            })}
          </nav>
        </div>
      </aside>

      <div
        className={cn(
          "transition-margin",
          sidebarOpen ? "ml-64" : "ml-16"
        )}
      >
        <header className="bg-white border-b px-6 py-4">
          <div className="flex items-center justify-between">
            <h1 className="text-lg font-semibold">
              {visibleNavItems.find((item) =>
                matchesNavItem(pathname, item.href, item.aliases)
              )?.label || "Dashboard"}
            </h1>
            <div className="flex items-center gap-4">
              {user && (
                <span className="text-sm text-gray-600">
                  {user.username} ({user.role})
                </span>
              )}
              <Button variant="ghost" size="sm" onClick={handleLogout}>
                <LogOut className="h-4 w-4 mr-2" />
                Logout
              </Button>
            </div>
          </div>
        </header>

        <main className="p-6">{children}</main>
      </div>
    </div>
  );
}
