CREATE INDEX IF NOT EXISTS enquiries_branch_id_idx ON public.enquiries (branch_id);
CREATE INDEX IF NOT EXISTS enquiry_status_history_changed_by_idx ON public.enquiry_status_history (changed_by);