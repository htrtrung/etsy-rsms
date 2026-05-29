"use client";

import { useEffect, useState } from "react";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import * as z from "zod";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import {
  Form,
  FormControl,
  FormField,
  FormItem,
  FormLabel,
  FormMessage,
} from "@/components/ui/form";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import type { User, UserCreate, UserUpdate } from "@/types";
import { ROLE_OPTIONS, ShopSummary, formatShopDisplayName } from "@/types/user";

const userSchema = z.object({
  username: z.string().min(3, "Username must be at least 3 characters").max(50),
  email: z.string().email("Invalid email address"),
  password: z.string().min(6, "Password must be at least 6 characters").optional().or(z.literal("")),
  role: z.enum(["SUPER_ADMIN", "ADMIN", "STAFF"]),
  is_active: z.boolean(),
});

type UserFormData = z.infer<typeof userSchema>;

interface UserFormProps {
  user?: User;
  onSubmit: (data: UserCreate | UserUpdate) => Promise<void>;
  onCancel: () => void;
  isLoading?: boolean;
  availableShops: ShopSummary[];
  initialAssignedShopIds?: number[];
}

export function UserForm({
  user,
  onSubmit,
  onCancel,
  isLoading,
  availableShops,
  initialAssignedShopIds,
}: UserFormProps) {
  const form = useForm<UserFormData>({
    resolver: zodResolver(userSchema),
    defaultValues: {
      username: user?.username || "",
      email: user?.email || "",
      password: "",
      role: user?.role || "STAFF",
      is_active: user?.is_active ?? true,
    },
  });

  const [selectedShopIds, setSelectedShopIds] = useState<number[]>(initialAssignedShopIds || []);

  useEffect(() => {
    setSelectedShopIds(initialAssignedShopIds || []);
  }, [initialAssignedShopIds]);

  const handleSubmit = async (data: UserFormData) => {
    const submitData: UserCreate | UserUpdate = {
      username: data.username,
      email: data.email,
      role: data.role,
      is_active: data.is_active,
    };

    if (data.password) {
      submitData.password = data.password;
    }

    // Gửi kèm danh sách shop id để backend gán quyền
    (submitData as any).assigned_shop_ids = selectedShopIds;

    await onSubmit(submitData);
  };

  return (
    <Form {...form}>
      <form onSubmit={form.handleSubmit(handleSubmit)} className="space-y-4">
        <FormField
          control={form.control}
          name="username"
          render={({ field }) => (
            <FormItem>
              <FormLabel>Username</FormLabel>
              <FormControl>
                <Input placeholder="Enter username" {...field} />
              </FormControl>
              <FormMessage />
            </FormItem>
          )}
        />

        <FormField
          control={form.control}
          name="email"
          render={({ field }) => (
            <FormItem>
              <FormLabel>Email</FormLabel>
              <FormControl>
                <Input type="email" placeholder="Enter email" {...field} />
              </FormControl>
              <FormMessage />
            </FormItem>
          )}
        />

        <FormField
          control={form.control}
          name="password"
          render={({ field }) => (
            <FormItem>
              <FormLabel>
                Password {user && "(leave blank to keep current)"}
              </FormLabel>
              <FormControl>
                <Input
                  type="password"
                  placeholder="Enter password"
                  {...field}
                />
              </FormControl>
              <FormMessage />
            </FormItem>
          )}
        />

        <FormField
          control={form.control}
          name="role"
          render={({ field }) => (
            <FormItem>
              <FormLabel>Role</FormLabel>
              <Select onValueChange={field.onChange} defaultValue={field.value}>
                <FormControl>
                  <SelectTrigger>
                    <SelectValue placeholder="Select role" />
                  </SelectTrigger>
                </FormControl>
                <SelectContent>
                  {ROLE_OPTIONS.map((role) => (
                    <SelectItem key={role.value} value={role.value}>
                      {role.label}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
              <FormMessage />
            </FormItem>
          )}
        />

        {/* Assigned shops */}
        <div className="space-y-2">
          <FormLabel>Assigned Shops</FormLabel>
          <div className="max-h-40 overflow-y-auto border rounded-md p-2 space-y-1">
            {availableShops.length === 0 ? (
              <p className="text-sm text-gray-500">
                No shops available yet. You can create shops from the Etsy Shops section.
              </p>
            ) : (
              availableShops.map((shop) => (
                <label key={shop.id} className="flex items-center gap-2 text-sm">
                  <input
                    type="checkbox"
                    className="h-4 w-4"
                    checked={selectedShopIds.includes(shop.id)}
                    onChange={(e) => {
                      setSelectedShopIds((prev) =>
                        e.target.checked
                          ? [...prev, shop.id]
                          : prev.filter((id) => id !== shop.id)
                      );
                    }}
                  />
                  <span>{formatShopDisplayName(shop)}</span>
                </label>
              ))
            )}
          </div>
        </div>

        <div className="flex justify-end gap-2 pt-4">
          <Button type="button" variant="outline" onClick={onCancel}>
            Cancel
          </Button>
          <Button type="submit" disabled={isLoading}>
            {isLoading ? "Saving..." : user ? "Update" : "Create"}
          </Button>
        </div>
      </form>
    </Form>
  );
}
