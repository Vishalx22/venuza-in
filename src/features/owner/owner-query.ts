import { queryOptions } from "@tanstack/react-query";
import { getOwnerWorkspace } from "@/lib/owner.functions";

export const ownerWorkspaceQuery = queryOptions({
  queryKey: ["owner", "workspace"],
  queryFn: () => getOwnerWorkspace({ data: {} }),
});