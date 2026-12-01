import { useState } from "react";
import { createFileRoute } from "@tanstack/react-router";
import { useQuery } from "@tanstack/react-query";
import { adminDashboardQuery } from "@/features/admin/admin-query";
import { Card, CardContent } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";

export const Route = createFileRoute("/_authenticated/admin/audit")({
  head: () => ({
    meta: [
      { title: "Audit Logs — Venuza Superadmin" },
      { name: "description", content: "Immutable audit trail of privileged actions across Venuza." },
      { property: "og:title", content: "Audit Logs — Venuza Admin" },
      { property: "og:description", content: "Privileged action audit history." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary" },
    ],
  }),
  component: AdminAuditPage,
});

function AdminAuditPage() {
  const { data, isLoading } = useQuery(adminDashboardQuery);
  const [query, setQuery] = useState("");

  if (isLoading || !data) return <p className="text-sm text-muted-foreground">Loading audit logs...</p>;

  const qLower = query.trim().toLowerCase();
  const rows = qLower
    ? data.auditLogs.filter((l) =>
        `${l.action} ${l.actor_email} ${l.target_type} ${JSON.stringify(l.details)}`.toLowerCase().includes(qLower),
      )
    : data.auditLogs;

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="font-display text-3xl font-semibold">Privileged Audit Trail</h1>
          <p className="text-sm text-muted-foreground">
            Immutable record of business verifications, listing moderation, plan updates, and overrides.
          </p>
        </div>
        <Input
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          placeholder="Filter by action, actor, or target..."
          className="max-w-xs"
        />
      </div>

      <Card>
        <CardContent className="p-0">
          <div className="overflow-x-auto">
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Timestamp</TableHead>
                  <TableHead>Actor</TableHead>
                  <TableHead>Action</TableHead>
                  <TableHead>Target</TableHead>
                  <TableHead>Details</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {rows.map((log) => (
                  <TableRow key={log.id}>
                    <TableCell className="whitespace-nowrap text-xs text-muted-foreground">
                      {new Date(log.created_at).toLocaleString("en-IN")}
                    </TableCell>
                    <TableCell className="text-xs font-medium">{log.actor_email || "System"}</TableCell>
                    <TableCell className="font-mono text-xs">{log.action}</TableCell>
                    <TableCell className="text-xs capitalize">{log.target_type}</TableCell>
                    <TableCell className="max-w-xs truncate text-xs text-muted-foreground">
                      {JSON.stringify(log.details)}
                    </TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          </div>
        </CardContent>
      </Card>
    </div>
  );
}