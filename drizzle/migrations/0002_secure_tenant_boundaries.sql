REVOKE INSERT, UPDATE, DELETE ON public.business_members FROM authenticated;
REVOKE INSERT ON public.subscriptions FROM authenticated;
REVOKE INSERT ON public.enquiry_status_history FROM authenticated;
REVOKE INSERT ON public.audit_logs FROM authenticated;
CREATE OR REPLACE FUNCTION public.guard_business_changes() RETURNS trigger LANGUAGE plpgsql SET search_path = public AS $$
BEGIN
 IF current_user IN ('postgres','service_role') OR (SELECT public.has_role((SELECT auth.uid()), 'superadmin')) THEN RETURN NEW; END IF;
 IF TG_OP = 'INSERT' THEN
  IF NEW.verification_status <> 'pending' OR NEW.status <> 'active' THEN RAISE EXCEPTION 'Approval requires Superadmin'; END IF;
 ELSE
  IF NEW.status IS DISTINCT FROM OLD.status OR NEW.verified_by IS DISTINCT FROM OLD.verified_by OR NEW.verified_at IS DISTINCT FROM OLD.verified_at OR NEW.verification_notes IS DISTINCT FROM OLD.verification_notes THEN RAISE EXCEPTION 'Verification fields require Superadmin'; END IF;
  IF NEW.verification_status IS DISTINCT FROM OLD.verification_status AND NOT (OLD.verification_status IN ('rejected','changes_requested') AND NEW.verification_status='pending') THEN RAISE EXCEPTION 'Approval requires Superadmin'; END IF;
 END IF;
 RETURN NEW;
END $$;
CREATE TRIGGER guard_business_changes BEFORE INSERT OR UPDATE ON public.businesses FOR EACH ROW EXECUTE FUNCTION public.guard_business_changes();
CREATE OR REPLACE FUNCTION public.guard_venue_changes() RETURNS trigger LANGUAGE plpgsql SET search_path = public AS $$
BEGIN
 IF NOT EXISTS(SELECT 1 FROM public.branches WHERE id=NEW.branch_id AND business_id=NEW.business_id) THEN RAISE EXCEPTION 'Branch does not belong to business'; END IF;
 IF current_user IN ('postgres','service_role') OR (SELECT public.has_role((SELECT auth.uid()), 'superadmin')) THEN RETURN NEW; END IF;
 IF TG_OP='INSERT' AND NEW.publication_status NOT IN ('draft','pending_review') THEN RAISE EXCEPTION 'Publishing requires Superadmin'; END IF;
 IF TG_OP='UPDATE' THEN
  IF NEW.business_id IS DISTINCT FROM OLD.business_id OR NEW.is_featured IS DISTINCT FROM OLD.is_featured OR NEW.moderation_notes IS DISTINCT FROM OLD.moderation_notes THEN RAISE EXCEPTION 'Protected venue fields'; END IF;
  IF NEW.publication_status IS DISTINCT FROM OLD.publication_status AND NOT (OLD.publication_status IN ('draft','rejected') AND NEW.publication_status='pending_review') THEN RAISE EXCEPTION 'Publishing requires Superadmin'; END IF;
 END IF;
 RETURN NEW;
END $$;
CREATE TRIGGER guard_venue_changes BEFORE INSERT OR UPDATE ON public.venues FOR EACH ROW EXECUTE FUNCTION public.guard_venue_changes();
CREATE OR REPLACE FUNCTION public.guard_venue_child() RETURNS trigger LANGUAGE plpgsql SET search_path = public AS $$
BEGIN
 IF NOT EXISTS(SELECT 1 FROM public.venues WHERE id=NEW.venue_id AND business_id=NEW.business_id) THEN RAISE EXCEPTION 'Venue does not belong to business'; END IF;
 RETURN NEW;
END $$;
CREATE TRIGGER guard_package_parent BEFORE INSERT OR UPDATE ON public.venue_packages FOR EACH ROW EXECUTE FUNCTION public.guard_venue_child();
CREATE TRIGGER guard_availability_parent BEFORE INSERT OR UPDATE ON public.availability_blocks FOR EACH ROW EXECUTE FUNCTION public.guard_venue_child();
CREATE OR REPLACE FUNCTION public.guard_enquiry() RETURNS trigger LANGUAGE plpgsql SET search_path = public AS $$
DECLARE valid_transition boolean;
BEGIN
 IF TG_OP='INSERT' THEN
  IF NOT EXISTS(SELECT 1 FROM public.venues v JOIN public.businesses b ON b.id=v.business_id WHERE v.id=NEW.venue_id AND v.business_id=NEW.business_id AND v.branch_id=NEW.branch_id AND v.publication_status='published' AND b.verification_status='approved' AND b.status='active') THEN RAISE EXCEPTION 'Venue is not accepting enquiries'; END IF;
  IF NEW.status <> 'submitted' THEN RAISE EXCEPTION 'New enquiries must be submitted'; END IF;
  IF NEW.event_date < CURRENT_DATE THEN RAISE EXCEPTION 'Event date cannot be in the past'; END IF;
 ELSE
  IF NEW.business_id IS DISTINCT FROM OLD.business_id OR NEW.branch_id IS DISTINCT FROM OLD.branch_id OR NEW.venue_id IS DISTINCT FROM OLD.venue_id OR NEW.customer_id IS DISTINCT FROM OLD.customer_id THEN RAISE EXCEPTION 'Enquiry ownership cannot change'; END IF;
  IF NEW.status IS DISTINCT FROM OLD.status THEN
   valid_transition := CASE OLD.status
    WHEN 'submitted' THEN NEW.status IN ('viewed','responded','site_visit_requested','closed')
    WHEN 'viewed' THEN NEW.status IN ('responded','site_visit_requested','negotiation','closed')
    WHEN 'responded' THEN NEW.status IN ('site_visit_requested','negotiation','booking_confirmed','closed')
    WHEN 'site_visit_requested' THEN NEW.status IN ('responded','negotiation','booking_confirmed','closed')
    WHEN 'negotiation' THEN NEW.status IN ('site_visit_requested','booking_confirmed','closed')
    WHEN 'booking_confirmed' THEN NEW.status='closed'
    ELSE false END;
   IF NOT valid_transition THEN RAISE EXCEPTION 'Invalid enquiry transition'; END IF;
  END IF;
 END IF;
 RETURN NEW;
END $$;
CREATE TRIGGER guard_enquiry BEFORE INSERT OR UPDATE ON public.enquiries FOR EACH ROW EXECUTE FUNCTION public.guard_enquiry();
ALTER TABLE public.enquiries ADD COLUMN response_note text NOT NULL DEFAULT '';
CREATE OR REPLACE FUNCTION public.record_enquiry_history() RETURNS trigger LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
BEGIN
 IF TG_OP='INSERT' THEN
  INSERT INTO public.enquiry_status_history(business_id,enquiry_id,from_status,to_status,changed_by,note) VALUES(NEW.business_id,NEW.id,NULL,NEW.status,(SELECT auth.uid()),'Enquiry submitted');
 ELSIF NEW.status IS DISTINCT FROM OLD.status THEN
  INSERT INTO public.enquiry_status_history(business_id,enquiry_id,from_status,to_status,changed_by,note) VALUES(NEW.business_id,NEW.id,OLD.status,NEW.status,(SELECT auth.uid()),NEW.response_note);
 END IF;
 RETURN NEW;
END $$;
CREATE TRIGGER record_enquiry_history AFTER INSERT OR UPDATE ON public.enquiries FOR EACH ROW EXECUTE FUNCTION public.record_enquiry_history();
CREATE OR REPLACE FUNCTION public.enforce_tenant_quota() RETURNS trigger LANGUAGE plpgsql SECURITY DEFINER SET search_path=public AS $$
DECLARE sub public.subscriptions; plan public.subscription_plans; used integer; quota integer;
BEGIN
 PERFORM 1 FROM public.businesses WHERE id=NEW.business_id FOR UPDATE;
 SELECT * INTO sub FROM public.subscriptions WHERE business_id=NEW.business_id ORDER BY created_at DESC LIMIT 1;
 IF sub.id IS NULL OR sub.status NOT IN ('trial','active','grace_period') OR (sub.current_period_end < now() AND (sub.grace_until IS NULL OR sub.grace_until < now())) THEN RAISE EXCEPTION 'Subscription is inactive or expired'; END IF;
 SELECT * INTO plan FROM public.subscription_plans WHERE id=sub.plan_id;
 IF TG_TABLE_NAME='branches' THEN
  quota=COALESCE(sub.override_branch_limit,plan.branch_limit);
  SELECT count(*) INTO used FROM public.branches WHERE business_id=NEW.business_id AND status='active' AND id<>NEW.id;
 ELSE
  quota=COALESCE(sub.override_venue_limit,plan.venue_limit);
  SELECT count(*) INTO used FROM public.venues WHERE business_id=NEW.business_id AND id<>NEW.id;
 END IF;
 IF used>=quota THEN RAISE EXCEPTION 'Plan limit reached (%/%). Request an upgrade.',used,quota; END IF;
 RETURN NEW;
END $$;
CREATE TRIGGER enforce_branch_quota BEFORE INSERT ON public.branches FOR EACH ROW EXECUTE FUNCTION public.enforce_tenant_quota();
CREATE TRIGGER enforce_venue_quota BEFORE INSERT ON public.venues FOR EACH ROW EXECUTE FUNCTION public.enforce_tenant_quota();