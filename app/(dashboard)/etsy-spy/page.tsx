"use client";

import { useEffect, useMemo, useState } from "react";
import { ExternalLink, Plus, Search, Trash2, UserCircle2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import {
  Card,
  CardContent,
  CardDescription,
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
import { authApi, etsySpyApi } from "@/lib/api";
import { formatDateTime } from "@/lib/utils";
import type { EtsySpyShop, EtsySpyShopCreate, User } from "@/types";

const EMPTY_FORM: EtsySpyShopCreate = {
  shop_url: "",
  notes: "",
};

const isPrivilegedRole = (role?: User["role"]) =>
  role === "ADMIN" || role === "SUPER_ADMIN";

const normalizeEtsySpyUrl = (rawUrl: string) => {
  const cleanedUrl = rawUrl.trim();
  if (!cleanedUrl) {
    throw new Error("Shop link is required");
  }

  const urlWithProtocol = /^https?:\/\//i.test(cleanedUrl)
    ? cleanedUrl
    : `https://${cleanedUrl}`;

  let parsedUrl: URL;
  try {
    parsedUrl = new URL(urlWithProtocol);
  } catch {
    throw new Error("Invalid shop link");
  }

  const hostname = parsedUrl.hostname.toLowerCase();
  if (!hostname.includes("etsy.com")) {
    throw new Error("Please enter a valid Etsy shop link");
  }

  const segments = parsedUrl.pathname.split("/").filter(Boolean);
  const loweredSegments = segments.map((segment) => segment.toLowerCase());
  const shopIndex = loweredSegments.indexOf("shop");

  if (shopIndex === -1 || shopIndex + 1 >= segments.length) {
    throw new Error("Please enter a valid Etsy shop link");
  }

  const shopSlug = segments[shopIndex + 1]?.trim();
  if (!shopSlug) {
    throw new Error("Please enter a valid Etsy shop link");
  }

  return `https://www.etsy.com/shop/${shopSlug}`;
};

const extractEtsySpyShopName = (normalizedUrl: string) => {
  const parsedUrl = new URL(normalizedUrl);
  const segments = parsedUrl.pathname.split("/").filter(Boolean);
  const loweredSegments = segments.map((segment) => segment.toLowerCase());
  const shopIndex = loweredSegments.indexOf("shop");

  if (shopIndex !== -1 && shopIndex + 1 < segments.length) {
    return segments[shopIndex + 1];
  }

  return segments.at(-1) || parsedUrl.hostname.replace(/^www\./, "");
};

export default function EtsySpyPage() {
  const { toast } = useToast();
  const [currentUser, setCurrentUser] = useState<User | null>(null);
  const [spyShops, setSpyShops] = useState<EtsySpyShop[]>([]);
  const [loading, setLoading] = useState(true);
  const [dialogOpen, setDialogOpen] = useState(false);
  const [saving, setSaving] = useState(false);
  const [search, setSearch] = useState("");
  const [form, setForm] = useState<EtsySpyShopCreate>(EMPTY_FORM);

  const canSeeAllSpyShops = isPrivilegedRole(currentUser?.role);

  const fetchSpyShops = async () => {
    setLoading(true);
    try {
      const response = await etsySpyApi.list();
      setSpyShops(Array.isArray(response) ? response : []);
    } catch (error) {
      console.error("Failed to fetch Etsy Spy shops:", error);
      toast({
        variant: "destructive",
        title: "Error",
        description: "Failed to fetch Etsy Spy shops",
      });
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    const loadPageData = async () => {
      try {
        const me = await authApi.getMe();
        setCurrentUser(me);
      } catch (error) {
        console.error("Failed to fetch current user:", error);
      }

      await fetchSpyShops();
    };

    void loadPageData();
  }, []);

  const filteredSpyShops = useMemo(() => {
    const keyword = search.trim().toLowerCase();
    if (!keyword) {
      return spyShops;
    }

    return spyShops.filter((shop) =>
      [
        shop.shop_name,
        shop.shop_url,
        shop.notes || "",
        shop.owner_username,
      ].some((value) => value.toLowerCase().includes(keyword))
    );
  }, [search, spyShops]);

  const normalizedShopPreview = useMemo(() => {
    if (!form.shop_url.trim()) {
      return "";
    }

    try {
      return normalizeEtsySpyUrl(form.shop_url);
    } catch {
      return "";
    }
  }, [form.shop_url]);

  const extractedShopNamePreview = useMemo(() => {
    if (!normalizedShopPreview) {
      return "";
    }

    return extractEtsySpyShopName(normalizedShopPreview);
  }, [normalizedShopPreview]);

  const resetForm = () => {
    setForm(EMPTY_FORM);
  };

  const handleOpenAddDialog = () => {
    resetForm();
    setDialogOpen(true);
  };

  const handleCreateSpyShop = async () => {
    let normalizedShopUrl = "";
    let extractedShopName = "";

    try {
      normalizedShopUrl = normalizeEtsySpyUrl(form.shop_url);
      extractedShopName = extractEtsySpyShopName(normalizedShopUrl);
    } catch (error: any) {
      toast({
        variant: "destructive",
        title: "Validation error",
        description: error.message || "Please enter a valid Etsy shop link",
      });
      return;
    }

    setSaving(true);
    try {
      await etsySpyApi.create({
        shop_url: normalizedShopUrl,
        shop_name: extractedShopName,
        notes: form.notes?.trim() || undefined,
      });
      toast({
        title: "Success",
        description: "Etsy Spy shop added successfully",
      });
      setDialogOpen(false);
      resetForm();
      void fetchSpyShops();
    } catch (error: any) {
      toast({
        variant: "destructive",
        title: "Error",
        description: error.response?.data?.detail || "Failed to add Etsy Spy shop",
      });
    } finally {
      setSaving(false);
    }
  };

  const handleDeleteSpyShop = async (spyShop: EtsySpyShop) => {
    if (!confirm(`Delete Etsy Spy shop "${spyShop.shop_name}"?`)) {
      return;
    }

    try {
      await etsySpyApi.delete(spyShop.id);
      toast({
        title: "Success",
        description: "Etsy Spy shop deleted successfully",
      });
      void fetchSpyShops();
    } catch (error: any) {
      toast({
        variant: "destructive",
        title: "Error",
        description: error.response?.data?.detail || "Failed to delete Etsy Spy shop",
      });
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-4 md:flex-row md:items-center md:justify-between">
        <div className="space-y-1">
          <h2 className="text-2xl font-bold">Etsy Spy</h2>
          <p className="text-sm text-gray-500">
            Tinh nang nay tach rieng hoan toan voi Etsy Shops. Moi user tu them
            link shop de theo doi, frontend se tu normalize link va tach ten shop
            truoc khi gui xuong backend.
          </p>
        </div>
        <Button onClick={handleOpenAddDialog}>
          <Plus className="mr-2 h-4 w-4" />
          Add Spy Shop
        </Button>
      </div>

      <div className="rounded-lg border border-amber-200 bg-amber-50 px-4 py-3 text-sm text-amber-900">
        {canSeeAllSpyShops
          ? "Admin va Super Admin xem duoc tat ca shop spy, ke ca cac shop cua nhan vien da bi xoa. Cac shop do van giu ten owner cu de admin tu xu ly khi can."
          : "Ban chi xem duoc cac shop spy do chinh ban them vao he thong."}
      </div>

      <Card>
        <CardHeader className="gap-4 md:flex-row md:items-center md:justify-between md:space-y-0">
          <div className="space-y-1">
            <CardTitle className="text-xl">
              {filteredSpyShops.length} Spy Shop
              {filteredSpyShops.length !== 1 ? "s" : ""}
            </CardTitle>
            <CardDescription>
              Luu link shop Etsy can spy trong mot module rieng, khong dung chung voi
              danh sach account.
            </CardDescription>
          </div>

          <div className="relative w-full md:max-w-sm">
            <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-gray-400" />
            <Input
              value={search}
              onChange={(event) => setSearch(event.target.value)}
              placeholder={
                canSeeAllSpyShops
                  ? "Search shop, link, note, owner..."
                  : "Search shop, link or note..."
              }
              className="pl-9"
            />
          </div>
        </CardHeader>

        <CardContent>
          {loading ? (
            <div className="py-8 text-center">Loading...</div>
          ) : filteredSpyShops.length === 0 ? (
            <div className="py-8 text-center text-gray-500">
              Chua co Etsy Spy shop nao. Them link shop Etsy de bat dau theo doi.
            </div>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full min-w-[860px]">
                <thead>
                  <tr className="border-b">
                    <th className="px-2 py-3 text-left">Shop</th>
                    <th className="px-2 py-3 text-left">Shop Link</th>
                    <th className="px-2 py-3 text-left">Notes</th>
                    {canSeeAllSpyShops && (
                      <th className="px-2 py-3 text-left">Owner</th>
                    )}
                    <th className="px-2 py-3 text-left">Created</th>
                    <th className="px-2 py-3 text-left">Actions</th>
                  </tr>
                </thead>
                <tbody>
                  {filteredSpyShops.map((spyShop) => {
                    const canManageThisShop =
                      canSeeAllSpyShops || currentUser?.id === spyShop.owner_user_id;

                    return (
                      <tr key={spyShop.id} className="border-b align-top hover:bg-gray-50">
                        <td className="px-2 py-3">
                          <div className="font-medium">{spyShop.shop_name}</div>
                        </td>
                        <td className="px-2 py-3 text-sm">
                          <a
                            href={spyShop.shop_url}
                            target="_blank"
                            rel="noreferrer"
                            className="inline-flex max-w-[320px] items-center gap-2 break-all text-blue-600 hover:underline"
                          >
                            <span>{spyShop.shop_url}</span>
                            <ExternalLink className="h-4 w-4 flex-shrink-0" />
                          </a>
                        </td>
                        <td className="px-2 py-3 text-sm text-gray-600">
                          {spyShop.notes || "-"}
                        </td>
                        {canSeeAllSpyShops && (
                          <td className="px-2 py-3 text-sm">
                            <div className="inline-flex items-center gap-2 text-gray-700">
                              <UserCircle2 className="h-4 w-4" />
                              <span>{spyShop.owner_username}</span>
                            </div>
                          </td>
                        )}
                        <td className="px-2 py-3 text-sm text-gray-600">
                          {formatDateTime(spyShop.created_at)}
                        </td>
                        <td className="px-2 py-3">
                          <div className="flex gap-2">
                            <Button
                              variant="outline"
                              size="sm"
                              asChild
                            >
                              <a
                                href={spyShop.shop_url}
                                target="_blank"
                                rel="noreferrer"
                              >
                                Open
                              </a>
                            </Button>
                            {canManageThisShop && (
                              <Button
                                type="button"
                                variant="ghost"
                                size="sm"
                                onClick={() => handleDeleteSpyShop(spyShop)}
                                className="text-red-600 hover:text-red-700"
                              >
                                <Trash2 className="h-4 w-4" />
                              </Button>
                            )}
                          </div>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          )}
        </CardContent>
      </Card>

      <Dialog open={dialogOpen} onOpenChange={setDialogOpen}>
        <DialogContent className="max-w-xl">
          <DialogHeader>
            <DialogTitle>Add Etsy Spy Shop</DialogTitle>
          </DialogHeader>

          <div className="space-y-4">
            <div className="space-y-2">
              <label className="text-sm font-medium">
                Etsy shop link <span className="text-red-500">*</span>
              </label>
              <Input
                placeholder="https://www.etsy.com/shop/your-shop-name"
                value={form.shop_url}
                onChange={(event) =>
                  setForm((current) => ({
                    ...current,
                    shop_url: event.target.value,
                  }))
                }
              />
            </div>

            <div className="grid gap-4 md:grid-cols-2">
              <div className="space-y-2">
                <label className="text-sm font-medium">Normalized URL</label>
                <Input value={normalizedShopPreview} readOnly placeholder="Will be generated from the Etsy link" />
              </div>
              <div className="space-y-2">
                <label className="text-sm font-medium">Detected shop name</label>
                <Input value={extractedShopNamePreview} readOnly placeholder="Will be extracted from the Etsy link" />
              </div>
            </div>

            <div className="space-y-2">
              <label className="text-sm font-medium">Notes</label>
              <Textarea
                placeholder="Optional note for this spy shop"
                value={form.notes}
                onChange={(event) =>
                  setForm((current) => ({
                    ...current,
                    notes: event.target.value,
                  }))
                }
                rows={4}
              />
            </div>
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
            <Button
              type="button"
              onClick={handleCreateSpyShop}
              disabled={saving}
            >
              {saving ? "Saving..." : "Add Shop"}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}
