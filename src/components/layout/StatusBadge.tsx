import { Badge } from "@/components/ui/badge";
import { ENQUIRY_STATUS_LABELS, type EnquiryStatus } from "@/lib/domain";

const STATUS_TONE: Record<string, "default" | "secondary" | "destructive" | "outline"> = {
  approved: "default",
  published: "default",
  active: "default",
  booking_confirmed: "default",
  responded: "secondary",
  site_visit_requested: "secondary",
  negotiation: "secondary",
  trial: "secondary",
  pending: "outline",
  pending_review: "outline",
  submitted: "outline",
  viewed: "outline",
  draft: "outline",
  changes_requested: "outline",
  grace_period: "outline",
  rejected: "destructive",
  suspended: "destructive",
  expired: "destructive",
  cancelled: "destructive",
  closed: "destructive",
};

export function StatusBadge({ status }: { status: string }) {
  const label =
    status in ENQUIRY_STATUS_LABELS
      ? ENQUIRY_STATUS_LABELS[status as EnquiryStatus]
      : status.replace(/_/g, " ").replace(/\b\w/g, (c) => c.toUpperCase());
  const variant = STATUS_TONE[status] ?? "outline";
  return <Badge variant={variant} className="font-medium capitalize">{label}</Badge>;
}