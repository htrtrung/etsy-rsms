"use client";

import { useEffect, useState } from "react";
import { usersApi, shopsApi } from "@/lib/api";
import { formatDateTime } from "@/lib/utils";
import { Button } from "@/components/ui/button";
import {
  Card,
  CardContent,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Badge } from "@/components/ui/badge";
import { UserForm } from "@/components/forms/user-form";
import { useToast } from "@/hooks/use-toast";
import type { User, UserCreate, UserUpdate } from "@/types";
import type { ShopSummary } from "@/types/user";
import { Plus, Pencil, Trash2 } from "lucide-react";

export default function UsersPage() {
  const { toast } = useToast();
  const [users, setUsers] = useState<User[]>([]);
  const [shops, setShops] = useState<ShopSummary[]>([]);
  const [page, setPage] = useState(1);
  const [loading, setLoading] = useState(true);

  const [dialogOpen, setDialogOpen] = useState(false);
  const [editingUser, setEditingUser] = useState<User | null>(null);
  const [formLoading, setFormLoading] = useState(false);

  const pageSize = 20;

  const renderAssignedShops = (assignedShopNames?: string[]) => {
    if (!assignedShopNames || assignedShopNames.length === 0) {
      return <span className="text-muted-foreground">-</span>;
    }

    const grouped = {
      builder: [] as string[],
      seller: [] as string[],
      mixed: [] as string[],
      unknown: [] as string[],
    };

    for (const shopName of assignedShopNames) {
      const matchedShop = shops.find((shop) => shop.name === shopName);
      const shopType = (matchedShop?.shop_type || "unknown").toString().trim().toLowerCase();

      if (shopType === "builder") {
        grouped.builder.push(shopName);
      } else if (shopType === "seller") {
        grouped.seller.push(shopName);
      } else if (shopType === "mixed") {
        grouped.mixed.push(shopName);
      } else {
        grouped.unknown.push(shopName);
      }
    }

    const rows = [
      {
        label: "[SHOP NUOI]",
        items: grouped.builder,
        tone: "border-emerald-200 bg-emerald-50 text-emerald-800",
        chipTone: "bg-emerald-100 text-emerald-900",
      },
      {
        label: "[SHOP BAN]",
        items: grouped.seller,
        tone: "border-sky-200 bg-sky-50 text-sky-800",
        chipTone: "bg-sky-100 text-sky-900",
      },
      {
        label: "[HON HOP]",
        items: grouped.mixed,
        tone: "border-amber-200 bg-amber-50 text-amber-800",
        chipTone: "bg-amber-100 text-amber-900",
      },
      {
        label: "[CHUA PHAN LOAI]",
        items: grouped.unknown,
        tone: "border-slate-200 bg-slate-50 text-slate-700",
        chipTone: "bg-slate-200 text-slate-800",
      },
    ].filter((group) => group.items.length > 0);

    return (
      <div className="space-y-2">
        {rows.map((group) => (
          <div
            key={group.label}
            className={`rounded-lg border px-3 py-2 ${group.tone}`}
          >
            <div className="mb-2 text-[11px] font-semibold uppercase tracking-[0.12em]">
              {group.label}
            </div>
            <div className="flex flex-wrap gap-1.5">
              {group.items.map((item) => (
                <span
                  key={`${group.label}-${item}`}
                  className={`rounded-full px-2.5 py-1 text-xs font-medium ${group.chipTone}`}
                >
                  {item}
                </span>
              ))}
            </div>
          </div>
        ))}
      </div>
    );
  };

  const fetchUsers = async () => {
    setLoading(true);
    try {
      const response = await usersApi.list({
        skip: (page - 1) * pageSize,
        limit: pageSize,
      });
      setUsers(Array.isArray(response) ? response : []);
    } catch (error) {
      console.error("Failed to fetch users:", error);
      toast({
        variant: "destructive",
        title: "Error",
        description: "Failed to fetch users",
      });
    } finally {
      setLoading(false);
    }
  };

  const fetchShops = async () => {
    try {
      const response = await shopsApi.overview();
      setShops(Array.isArray(response) ? response : []);
    } catch (error) {
      console.error("Failed to fetch shops:", error);
    }
  };

  useEffect(() => {
    fetchUsers();
  }, [page]);

  useEffect(() => {
    fetchShops();
  }, []);

  const handleOpenCreate = () => {
    setEditingUser(null);
    setDialogOpen(true);
  };

  const handleOpenEdit = (user: User) => {
    setEditingUser(user);
    setDialogOpen(true);
  };

  const handleFormSubmit = async (data: UserCreate | UserUpdate) => {
    setFormLoading(true);
    try {
      if (editingUser) {
        await usersApi.update(editingUser.id, data as UserUpdate);
        toast({
          title: "Success",
          description: "User updated successfully",
        });
      } else {
        await usersApi.create(data as UserCreate);
        toast({
          title: "Success",
          description: "User created successfully",
        });
      }
      setDialogOpen(false);
      fetchUsers();
    } catch (error: any) {
      toast({
        variant: "destructive",
        title: "Error",
        description: error.response?.data?.detail || "Failed to save user",
      });
    } finally {
      setFormLoading(false);
    }
  };

  const handleDelete = async (user: User) => {
    if (!confirm(`Are you sure you want to delete user "${user.username}"?`)) {
      return;
    }

    try {
      await usersApi.delete(user.id);
      toast({
        title: "Success",
        description: "User deleted successfully",
      });
      fetchUsers();
    } catch (error: any) {
      toast({
        variant: "destructive",
        title: "Error",
        description: error.response?.data?.detail || "Failed to delete user",
      });
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-3 md:flex-row md:items-center md:justify-between">
        <div className="space-y-1">
          <h2 className="text-2xl font-bold">Users</h2>
          <p className="text-sm text-muted-foreground">
            Quan ly tai khoan va phan quyen shop theo nhom shop nuoi / shop ban.
          </p>
        </div>
        <Button onClick={handleOpenCreate}>
          <Plus className="h-4 w-4 mr-2" />
          Add User
        </Button>
      </div>

      <Card>
        <CardHeader>
          <CardTitle>
            {users.length} User{users.length !== 1 ? "s" : ""}
          </CardTitle>
        </CardHeader>
        <CardContent>
          {loading ? (
            <div className="text-center py-8">Loading...</div>
          ) : users.length === 0 ? (
            <div className="text-center py-8 text-gray-500">No users found</div>
          ) : (
            <div className="overflow-x-auto rounded-xl border">
              <table className="w-full">
                <thead>
                  <tr className="border-b bg-muted/40">
                    <th className="text-left py-3 px-3">Username</th>
                    <th className="text-left py-3 px-3">Email</th>
                    <th className="text-left py-3 px-3">Role</th>
                    <th className="text-left py-3 px-3 min-w-[320px]">Shops</th>
                    <th className="text-left py-3 px-3">Status</th>
                    <th className="text-left py-3 px-3">Created</th>
                    <th className="text-left py-3 px-3">Actions</th>
                  </tr>
                </thead>
                <tbody>
                  {users.map((user) => (
                    <tr key={user.id} className="border-b align-top hover:bg-muted/20">
                      <td className="py-3 px-3 font-medium">{user.username}</td>
                      <td className="py-3 px-3">{user.email}</td>
                      <td className="py-3 px-3">
                        <Badge variant="secondary">{user.role}</Badge>
                      </td>
                      <td className="py-3 px-3 text-sm">
                        {renderAssignedShops(user.assigned_shops)}
                      </td>
                      <td className="py-3 px-3">
                        <Badge variant={user.is_active ? "success" : "destructive"}>
                          {user.is_active ? "Active" : "Inactive"}
                        </Badge>
                      </td>
                      <td className="py-3 px-3 text-sm">
                        {formatDateTime(user.created_at)}
                      </td>
                      <td className="py-3 px-3">
                        <div className="flex gap-2">
                          <Button
                            variant="ghost"
                            size="sm"
                            onClick={() => handleOpenEdit(user)}
                          >
                            <Pencil className="h-4 w-4" />
                          </Button>
                          <Button
                            variant="ghost"
                            size="sm"
                            onClick={() => handleDelete(user)}
                            className="text-red-600 hover:text-red-700"
                          >
                            <Trash2 className="h-4 w-4" />
                          </Button>
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}

          <div className="flex items-center justify-end mt-4 gap-2">
                <Button
                  variant="outline"
                  size="sm"
                  onClick={() => setPage(page - 1)}
                  disabled={page === 1}
                >
                  Previous
                </Button>
                <Button
                  variant="outline"
                  size="sm"
                  onClick={() => setPage(page + 1)}
              disabled={users.length < pageSize}
                >
                  Next
                </Button>
              </div>
        </CardContent>
      </Card>

      <Dialog open={dialogOpen} onOpenChange={setDialogOpen}>
        <DialogContent className="max-w-md">
          <DialogHeader>
            <DialogTitle>
              {editingUser ? "Edit User" : "Create User"}
            </DialogTitle>
          </DialogHeader>
          <UserForm
            user={editingUser || undefined}
            onSubmit={handleFormSubmit}
            onCancel={() => setDialogOpen(false)}
            isLoading={formLoading}
            availableShops={shops}
            initialAssignedShopIds={
              editingUser
                ? shops
                    .filter((shop) => editingUser.assigned_shops?.includes(shop.name))
                    .map((shop) => shop.id)
                : []
            }
          />
        </DialogContent>
      </Dialog>
    </div>
  );
}
