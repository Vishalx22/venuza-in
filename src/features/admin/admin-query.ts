import { queryOptions } from "@tanstack/react-query";
import { getAdminDashboardData } from "@/lib/admin.functions";

export const adminDashboardQuery = queryOptions({
  queryKey: ["admin", "dashboard"],
  queryFn: () => getAdminDashboardData(),
});