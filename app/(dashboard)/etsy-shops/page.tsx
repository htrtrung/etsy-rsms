"use client";

import { useEffect, useState } from "react";
import { Pencil } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import {
  Card,
  CardContent,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import {
  Dialog,
  DialogContent,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { useToast } from "@/hooks/use-toast";
import { shopsApi, usersApi } from "@/lib/api";
import { formatDateTime } from "@/lib/utils";
import { formatShopDisplayName, type ShopAssignment, type ShopSummary, type User } from "@/types/user";

export default function EtsyShopsPage() {
  const { toast } = useToast();
  const [shops, setShops] = useState<ShopSummary[]>([]);
  const [loading, setLoading] = useState(true);
  const [dialogOpen, setDialogOpen] = useState(false);
  const [newShopName, setNewShopName] = useState("");
  const [saving, setSaving] = useState(false);
  const [assignDialogOpen, setAssignDialogOpen] = useState(false);
  const [editingShop, setEditingShop] = useState<ShopSummary | null>(null);
  const [assignments, setAssignments] = useState<ShopAssignment[]>([]);
  const [allStaff, setAllStaff] = useState<User[]>([]);
  const [selectedStaffIds, setSelectedStaffIds] = useState<Set<number>>(new Set());
  const [loadingAssignments, setLoadingAssignments] = useState(false);
  const [savingAssignments, setSavingAssignments] = useState(false);

  const renderShopTypeLabel = (shop: ShopSummary) => {
    const normalizedType = (shop.shop_type || "").toString().trim().toLowerCase();

    if (normalizedType === "builder") {
      return (
        <span className="inline-flex rounded-full border border-emerald-700 bg-emerald-700 px-2.5 py-1 text-[11px] font-bold uppercase tracking-[0.12em] text-white shadow-sm">
          [SHOP NUOI]
        </span>
      );
    }

    if (normalizedType === "seller") {
      return (
        <span className="inline-flex rounded-full border border-sky-700 bg-sky-700 px-2.5 py-1 text-[11px] font-bold uppercase tracking-[0.12em] text-white shadow-sm">
          [SHOP BAN]
        </span>
      );
    }

    if (normalizedType === "mixed") {
      return (
        <span className="inline-flex rounded-full border border-amber-500 bg-amber-500 px-2.5 py-1 text-[11px] font-bold uppercase tracking-[0.12em] text-slate-950 shadow-sm">
          [HON HOP]
        </span>
      );
    }

    return (
      <span className="inline-flex rounded-full border border-slate-500 bg-slate-500 px-2.5 py-1 text-[11px] font-bold uppercase tracking-[0.12em] text-white shadow-sm">
        [CHUA PHAN LOAI]
      </span>
    );
  };

  const renderShopNameCell = (shop: ShopSummary) => (
    <div className="flex flex-wrap items-center gap-2">
      {renderShopTypeLabel(shop)}
      <span className="font-medium text-slate-900">{shop.name}</span>
    </div>
  );

  const fetchShops = async () => {
    setLoading(true);
    try {
      const response = await shopsApi.overview();
      setShops(Array.isArray(response) ? response : []);
    } catch (error) {
      console.error("Failed to fetch shops:", error);
      toast({
        variant: "destructive",
        title: "Error",
        description: "Failed to fetch shops",
      });
    } finally {
      setLoading(false);
    }
  };

  const fetchAllStaff = async () => {
    try {
      const response = await usersApi.list({ skip: 0, limit: 1000 });
      const staffUsers = Array.isArray(response)
        ? response.filter((user: User) => user.role === "STAFF" && user.is_active)
        : [];
      setAllStaff(staffUsers);
    } catch (error) {
      console.error("Failed to fetch staff:", error);
    }
  };

  const fetchAssignments = async (shopId: number) => {
    setLoadingAssignments(true);
    try {
      const response = await shopsApi.getAssignments(shopId);
      setAssignments(Array.isArray(response) ? response : []);
      const activeIds = new Set<number>(
        response
          .filter((assignment: ShopAssignment) => !assignment.unassigned_at)
          .map((assignment: ShopAssignment) => assignment.user_id)
      );
      setSelectedStaffIds(activeIds);
    } catch (error) {
      console.error("Failed to fetch assignments:", error);
      toast({
        variant: "destructive",
        title: "Error",
        description: "Failed to fetch assignment history",
      });
    } finally {
      setLoadingAssignments(false);
    }
  };

  useEffect(() => {
    void fetchShops();
  }, []);

  const handleOpenAdd = () => {
    setNewShopName("");
    setDialogOpen(true);
  };

  const handleCreateShop = async () => {
    if (!newShopName.trim()) {
      toast({
        variant: "destructive",
        title: "Validation error",
        description: "Shop name is required",
      });
      return;
    }

    setSaving(true);
    try {
      await shopsApi.create({ name: newShopName.trim() });
      toast({
        title: "Success",
        description: "Shop created successfully",
      });
      setDialogOpen(false);
      void fetchShops();
    } catch (error: any) {
      toast({
        variant: "destructive",
        title: "Error",
        description: error.response?.data?.detail || "Failed to create shop",
      });
    } finally {
      setSaving(false);
    }
  };

  const handleOpenAssignDialog = async (shop: ShopSummary) => {
    setEditingShop(shop);
    setAssignDialogOpen(true);
    await Promise.all([fetchAllStaff(), fetchAssignments(shop.id)]);
  };

  const handleToggleStaff = (staffId: number) => {
    setSelectedStaffIds((prev) => {
      const next = new Set(prev);
      if (next.has(staffId)) {
        next.delete(staffId);
      } else {
        next.add(staffId);
      }
      return next;
    });
  };

  const handleSaveAssignments = async () => {
    if (!editingShop) return;

    setSavingAssignments(true);
    try {
      await shopsApi.updateAssignments(editingShop.id, {
        staff_user_ids: Array.from(selectedStaffIds),
      });
      toast({
        title: "Success",
        description: "Assignments updated successfully",
      });
      setAssignDialogOpen(false);
      void fetchShops();
    } catch (error: any) {
      toast({
        variant: "destructive",
        title: "Error",
        description: error.response?.data?.detail || "Failed to update assignments",
      });
    } finally {
      setSavingAssignments(false);
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <h2 className="text-2xl font-bold">Etsy Shops</h2>
        <Button onClick={handleOpenAdd}>Add Shop</Button>
      </div>

      <Card>
        <CardHeader>
          <CardTitle>
            {shops.length} Shop{shops.length !== 1 ? "s" : ""}
          </CardTitle>
        </CardHeader>
        <CardContent>
          {loading ? (
            <div className="py-8 text-center">Loading...</div>
          ) : shops.length === 0 ? (
            <div className="py-8 text-center text-gray-500">
              No shops found. Synced Etsy shop names will appear here automatically,
              or you can add a shop manually.
            </div>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full">
                <thead>
                  <tr className="border-b">
                    <th className="px-2 py-3 text-left">Shop Name</th>
                    <th className="px-2 py-3 text-left">Assigned Staff</th>
                    <th className="px-2 py-3 text-left">Action</th>
                  </tr>
                </thead>
                <tbody>
                  {shops.map((shop) => (
                    <tr key={shop.id} className="border-b hover:bg-gray-50">
                      <td className="px-2 py-3">{renderShopNameCell(shop)}</td>
                      <td className="px-2 py-3 text-sm">
                        {shop.assigned_staff && shop.assigned_staff.length > 0
                          ? shop.assigned_staff.join(", ")
                          : "Waiting to be assigned"}
                      </td>
                      <td className="px-2 py-3">
                        <Button
                          variant="outline"
                          size="sm"
                          onClick={() => handleOpenAssignDialog(shop)}
                        >
                          <Pencil className="mr-2 h-4 w-4" />
                          Edit
                        </Button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </CardContent>
      </Card>

      <Dialog open={dialogOpen} onOpenChange={setDialogOpen}>
        <DialogContent className="max-w-md">
          <DialogHeader>
            <DialogTitle>Add Etsy Shop</DialogTitle>
          </DialogHeader>
          <div className="space-y-4">
            <div className="space-y-2">
              <label className="text-sm font-medium">
                Shop Name <span className="text-red-500">*</span>
              </label>
              <Input
                placeholder="Enter Etsy shop name"
                value={newShopName}
                onChange={(event) => setNewShopName(event.target.value)}
              />
            </div>
            {shops.length > 0 && (
              <div className="space-y-1">
                <p className="text-xs text-gray-500">Existing shops:</p>
                <p className="break-words text-xs text-gray-600">
                  {shops.map((shop) => formatShopDisplayName(shop)).join(", ")}
                </p>
              </div>
            )}
          </div>
          <DialogFooter className="pt-4">
            <Button
              type="button"
              variant="outline"
              onClick={() => setDialogOpen(false)}
              disabled={saving}
            >
              Cancel
            </Button>
            <Button type="button" onClick={handleCreateShop} disabled={saving}>
              {saving ? "Saving..." : "Create"}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      <Dialog open={assignDialogOpen} onOpenChange={setAssignDialogOpen}>
        <DialogContent className="max-h-[90vh] max-w-4xl overflow-y-auto">
          <DialogHeader>
            <DialogTitle>
              Manage Staff Assignments - {editingShop ? formatShopDisplayName(editingShop) : ""}
            </DialogTitle>
          </DialogHeader>

          {loadingAssignments ? (
            <div className="py-8 text-center">Loading assignments...</div>
          ) : (
            <div className="space-y-6">
              <div>
                <h3 className="mb-3 text-sm font-semibold">Assignment History</h3>
                <div className="overflow-x-auto rounded-lg border">
                  <table className="w-full">
                    <thead>
                      <tr className="border-b bg-gray-50">
                        <th className="px-3 py-2 text-left text-sm font-medium">Staff</th>
                        <th className="px-3 py-2 text-left text-sm font-medium">Assign Date</th>
                        <th className="px-3 py-2 text-left text-sm font-medium">Unassign Date</th>
                      </tr>
                    </thead>
                    <tbody>
                      {assignments.length === 0 ? (
                        <tr>
                          <td colSpan={3} className="py-4 text-center text-sm text-gray-500">
                            No assignment history yet
                          </td>
                        </tr>
                      ) : (
                        assignments.map((assignment) => (
                          <tr key={assignment.id} className="border-b hover:bg-gray-50">
                            <td className="px-3 py-2 text-sm">{assignment.username}</td>
                            <td className="px-3 py-2 text-sm">
                              {formatDateTime(assignment.assigned_at)}
                            </td>
                            <td className="px-3 py-2 text-sm">
                              {assignment.unassigned_at
                                ? formatDateTime(assignment.unassigned_at)
                                : "-"}
                            </td>
                          </tr>
                        ))
                      )}
                    </tbody>
                  </table>
                </div>
              </div>

              <div>
                <h3 className="mb-3 text-sm font-semibold">Select Staff to Assign</h3>
                <div className="max-h-64 space-y-2 overflow-y-auto rounded-lg border p-4">
                  {allStaff.length === 0 ? (
                    <p className="text-sm text-gray-500">No staff members available</p>
                  ) : (
                    allStaff.map((staff) => (
                      <div key={staff.id} className="flex items-center space-x-2 py-1">
                        <input
                          type="checkbox"
                          id={`staff-${staff.id}`}
                          checked={selectedStaffIds.has(staff.id)}
                          onChange={() => handleToggleStaff(staff.id)}
                          className="h-4 w-4 cursor-pointer"
                        />
                        <label
                          htmlFor={`staff-${staff.id}`}
                          className="flex-1 cursor-pointer text-sm"
                        >
                          {staff.username} ({staff.email})
                        </label>
                      </div>
                    ))
                  )}
                </div>
              </div>
            </div>
          )}

          <DialogFooter className="pt-4">
            <Button
              type="button"
              variant="outline"
              onClick={() => setAssignDialogOpen(false)}
              disabled={savingAssignments}
            >
              Cancel
            </Button>
            <Button
              type="button"
              onClick={handleSaveAssignments}
              disabled={savingAssignments || loadingAssignments}
            >
              {savingAssignments ? "Saving..." : "Save Assignments"}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}
