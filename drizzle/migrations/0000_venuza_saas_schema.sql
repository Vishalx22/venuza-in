-- 1. Domain Enums
CREATE TYPE public.app_role AS ENUM ('superadmin', 'owner', 'branch_manager', 'staff', 'customer');
CREATE TYPE public.verification_status AS ENUM ('pending', 'approved', 'rejected', 'changes_requested');
CREATE TYPE public.business_status AS ENUM ('active', 'suspended');
CREATE TYPE public.business_member_role AS ENUM ('owner', 'business_admin', 'branch_manager', 'staff');
CREATE TYPE public.publication_status AS ENUM ('draft', 'pending_review', 'published', 'rejected', 'suspended');
CREATE TYPE public.enquiry_status AS ENUM (
  'submitted',
  'viewed',
  'responded',
  'site_visit_requested',
  'negotiation',
  'booking_confirmed',
  'closed'
);
CREATE TYPE public.subscription_status AS ENUM (
  'trial',
  'active',
  'past_due',
  'grace_period',
  'expired',
  'cancelled',
  'suspended'
);
CREATE TYPE public.availability_block_type AS ENUM ('owner_hold', 'maintenance', 'tentative_event');

-- 2. Updated-at trigger helper
CREATE OR REPLACE FUNCTION public.set_updated_at()
RETURNS trigger
LANGUAGE plpgsql
SET search_path = public
AS $$
BEGIN
  NEW.updated_at = now();
  RETURN NEW;
END;
$$;

-- 3. Profiles (references auth.users)
CREATE TABLE public.profiles (
  id uuid PRIMARY KEY REFERENCES auth.users(id) ON DELETE CASCADE,
  email text NOT NULL,
  full_name text NOT NULL DEFAULT '',
  phone text NOT NULL DEFAULT '',
  preferred_contact_method text NOT NULL DEFAULT 'phone',
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);

GRANT SELECT, INSERT, UPDATE ON public.profiles TO authenticated;
GRANT ALL ON public.profiles TO service_role;
ALTER TABLE public.profiles ENABLE ROW LEVEL SECURITY;

CREATE TRIGGER profiles_set_updated_at
  BEFORE UPDATE ON public.profiles
  FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();

-- 4. User Roles (separate table, references auth.users)
CREATE TABLE public.user_roles (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  role public.app_role NOT NULL,
  created_at timestamptz NOT NULL DEFAULT now(),
  UNIQUE (user_id, role)
);

CREATE INDEX user_roles_user_id_idx ON public.user_roles (user_id);

GRANT SELECT ON public.user_roles TO authenticated;
GRANT ALL ON public.user_roles TO service_role;
ALTER TABLE public.user_roles ENABLE ROW LEVEL SECURITY;

-- 5. Security Definer role helper
CREATE OR REPLACE FUNCTION public.has_role(_user_id uuid, _role public.app_role)
RETURNS boolean
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
  SELECT EXISTS (
    SELECT 1
    FROM public.user_roles
    WHERE user_id = _user_id
      AND role = _role
  )
$$;

REVOKE EXECUTE ON FUNCTION public.has_role(uuid, public.app_role) FROM public, anon;
GRANT EXECUTE ON FUNCTION public.has_role(uuid, public.app_role) TO authenticated, service_role;

-- Policies for profiles & user_roles
CREATE POLICY "Users and superadmins can read profiles"
  ON public.profiles FOR SELECT TO authenticated
  USING (
    id = (SELECT auth.uid())
    OR (SELECT public.has_role((SELECT auth.uid()), 'superadmin'))
  );

CREATE POLICY "Users can insert own profile"
  ON public.profiles FOR INSERT TO authenticated
  WITH CHECK (id = (SELECT auth.uid()));

CREATE POLICY "Users can update own profile"
  ON public.profiles FOR UPDATE TO authenticated
  USING (id = (SELECT auth.uid()))
  WITH CHECK (id = (SELECT auth.uid()));

CREATE POLICY "Users and superadmins can read user_roles"
  ON public.user_roles FOR SELECT TO authenticated
  USING (
    user_id = (SELECT auth.uid())
    OR (SELECT public.has_role((SELECT auth.uid()), 'superadmin'))
  );

-- Auto-create profile + default customer role on signup
CREATE OR REPLACE FUNCTION public.handle_new_user()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
BEGIN
  INSERT INTO public.profiles (id, email, full_name, phone)
  VALUES (
    NEW.id,
    COALESCE(NEW.email, ''),
    COALESCE(NEW.raw_user_meta_data ->> 'full_name', split_part(COALESCE(NEW.email, ''), '@', 1)),
    COALESCE(NEW.raw_user_meta_data ->> 'phone', '')
  )
  ON CONFLICT (id) DO NOTHING;

  INSERT INTO public.user_roles (user_id, role)
  VALUES (NEW.id, 'customer')
  ON CONFLICT (user_id, role) DO NOTHING;

  RETURN NEW;
END;
$$;

CREATE TRIGGER on_auth_user_created
  AFTER INSERT ON auth.users
  FOR EACH ROW EXECUTE FUNCTION public.handle_new_user();

-- 6. Businesses (Tenant Root)
CREATE TABLE public.businesses (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  legal_name text NOT NULL,
  display_name text NOT NULL,
  slug text NOT NULL UNIQUE,
  city text NOT NULL DEFAULT 'Pune',
  locality text NOT NULL DEFAULT '',
  contact_email text NOT NULL DEFAULT '',
  contact_phone text NOT NULL DEFAULT '',
  gst_or_reg_number text NOT NULL DEFAULT '',
  description text NOT NULL DEFAULT '',
  verification_status public.verification_status NOT NULL DEFAULT 'pending',
  verification_notes text NOT NULL DEFAULT '',
  verified_by uuid,
  verified_at timestamptz,
  status public.business_status NOT NULL DEFAULT 'active',
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);

CREATE INDEX businesses_verification_status_idx ON public.businesses (verification_status, created_at DESC);

GRANT SELECT ON public.businesses TO anon;
GRANT SELECT, INSERT, UPDATE ON public.businesses TO authenticated;
GRANT ALL ON public.businesses TO service_role;
ALTER TABLE public.businesses ENABLE ROW LEVEL SECURITY;

CREATE TRIGGER businesses_set_updated_at
  BEFORE UPDATE ON public.businesses
  FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();

-- 7. Business Members
CREATE TABLE public.business_members (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  business_id uuid NOT NULL REFERENCES public.businesses(id) ON DELETE CASCADE,
  user_id uuid NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  member_role public.business_member_role NOT NULL DEFAULT 'owner',
  status text NOT NULL DEFAULT 'active',
  created_at timestamptz NOT NULL DEFAULT now(),
  UNIQUE (business_id, user_id)
);

CREATE INDEX business_members_user_business_idx ON public.business_members (user_id, business_id);
CREATE INDEX business_members_business_id_idx ON public.business_members (business_id);

GRANT SELECT, INSERT, UPDATE, DELETE ON public.business_members TO authenticated;
GRANT ALL ON public.business_members TO service_role;
ALTER TABLE public.business_members ENABLE ROW LEVEL SECURITY;

-- Helper for non-recursive tenant membership lookup
CREATE OR REPLACE FUNCTION public.user_business_ids()
RETURNS SETOF uuid
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
  SELECT business_id
  FROM public.business_members
  WHERE user_id = (SELECT auth.uid())
    AND status = 'active'
$$;

REVOKE EXECUTE ON FUNCTION public.user_business_ids() FROM public, anon;
GRANT EXECUTE ON FUNCTION public.user_business_ids() TO authenticated, service_role;

CREATE POLICY "Members and superadmins can view business_members"
  ON public.business_members FOR SELECT TO authenticated
  USING (
    user_id = (SELECT auth.uid())
    OR business_id IN (SELECT public.user_business_ids())
    OR (SELECT public.has_role((SELECT auth.uid()), 'superadmin'))
  );

CREATE POLICY "Users can join business they own or superadmin manages"
  ON public.business_members FOR INSERT TO authenticated
  WITH CHECK (
    user_id = (SELECT auth.uid())
    OR business_id IN (SELECT public.user_business_ids())
    OR (SELECT public.has_role((SELECT auth.uid()), 'superadmin'))
  );

CREATE POLICY "Business members or superadmins can update memberships"
  ON public.business_members FOR UPDATE TO authenticated
  USING (
    business_id IN (SELECT public.user_business_ids())
    OR (SELECT public.has_role((SELECT auth.uid()), 'superadmin'))
  )
  WITH CHECK (
    business_id IN (SELECT public.user_business_ids())
    OR (SELECT public.has_role((SELECT auth.uid()), 'superadmin'))
  );

CREATE POLICY "Business members or superadmins can delete memberships"
  ON public.business_members FOR DELETE TO authenticated
  USING (
    business_id IN (SELECT public.user_business_ids())
    OR (SELECT public.has_role((SELECT auth.uid()), 'superadmin'))
  );

-- Businesses RLS policies
CREATE POLICY "Public can read approved active businesses"
  ON public.businesses FOR SELECT TO anon
  USING (verification_status = 'approved' AND status = 'active');

CREATE POLICY "Authenticated can read approved businesses or own tenant or superadmin"
  ON public.businesses FOR SELECT TO authenticated
  USING (
    (verification_status = 'approved' AND status = 'active')
    OR id IN (SELECT public.user_business_ids())
    OR (SELECT public.has_role((SELECT auth.uid()), 'superadmin'))
  );

CREATE POLICY "Authenticated users can create a business"
  ON public.businesses FOR INSERT TO authenticated
  WITH CHECK (true);

CREATE POLICY "Members and superadmins can update business"
  ON public.businesses FOR UPDATE TO authenticated
  USING (
    id IN (SELECT public.user_business_ids())
    OR (SELECT public.has_role((SELECT auth.uid()), 'superadmin'))
  )
  WITH CHECK (
    id IN (SELECT public.user_business_ids())
    OR (SELECT public.has_role((SELECT auth.uid()), 'superadmin'))
  );

-- 8. Branches
CREATE TABLE public.branches (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  business_id uuid NOT NULL REFERENCES public.businesses(id) ON DELETE CASCADE,
  name text NOT NULL,
  locality text NOT NULL DEFAULT '',
  address_line_1 text NOT NULL DEFAULT '',
  city text NOT NULL DEFAULT 'Pune',
  state text NOT NULL DEFAULT 'Maharashtra',
  postal_code text NOT NULL DEFAULT '',
  phone text NOT NULL DEFAULT '',
  status text NOT NULL DEFAULT 'active',
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);

CREATE INDEX branches_business_id_idx ON public.branches (business_id);
CREATE INDEX branches_city_locality_idx ON public.branches (city, locality);

GRANT SELECT ON public.branches TO anon;
GRANT SELECT, INSERT, UPDATE, DELETE ON public.branches TO authenticated;
GRANT ALL ON public.branches TO service_role;
ALTER TABLE public.branches ENABLE ROW LEVEL SECURITY;

CREATE TRIGGER branches_set_updated_at
  BEFORE UPDATE ON public.branches
  FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();

CREATE POLICY "Public can read active branches of approved businesses"
  ON public.branches FOR SELECT TO anon
  USING (
    status = 'active'
    AND business_id IN (SELECT id FROM public.businesses WHERE verification_status = 'approved' AND status = 'active')
  );

CREATE POLICY "Authenticated can read public or own tenant branches or superadmin"
  ON public.branches FOR SELECT TO authenticated
  USING (
    (status = 'active' AND business_id IN (SELECT id FROM public.businesses WHERE verification_status = 'approved' AND status = 'active'))
    OR business_id IN (SELECT public.user_business_ids())
    OR (SELECT public.has_role((SELECT auth.uid()), 'superadmin'))
  );

CREATE POLICY "Members and superadmins can insert branches"
  ON public.branches FOR INSERT TO authenticated
  WITH CHECK (
    business_id IN (SELECT public.user_business_ids())
    OR (SELECT public.has_role((SELECT auth.uid()), 'superadmin'))
  );

CREATE POLICY "Members and superadmins can update branches"
  ON public.branches FOR UPDATE TO authenticated
  USING (
    business_id IN (SELECT public.user_business_ids())
    OR (SELECT public.has_role((SELECT auth.uid()), 'superadmin'))
  )
  WITH CHECK (
    business_id IN (SELECT public.user_business_ids())
    OR (SELECT public.has_role((SELECT auth.uid()), 'superadmin'))
  );

CREATE POLICY "Members and superadmins can delete branches"
  ON public.branches FOR DELETE TO authenticated
  USING (
    business_id IN (SELECT public.user_business_ids())
    OR (SELECT public.has_role((SELECT auth.uid()), 'superadmin'))
  );

-- 9. Subscription Plans
CREATE TABLE public.subscription_plans (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  code text NOT NULL UNIQUE,
  name text NOT NULL,
  description text NOT NULL DEFAULT '',
  billing_interval text NOT NULL DEFAULT 'monthly',
  price_amount numeric(12, 2) NOT NULL DEFAULT 0,
  currency_code text NOT NULL DEFAULT 'INR',
  branch_limit integer NOT NULL DEFAULT 1,
  venue_limit integer NOT NULL DEFAULT 3,
  staff_limit integer NOT NULL DEFAULT 3,
  analytics_access boolean NOT NULL DEFAULT false,
  featured_listing_access boolean NOT NULL DEFAULT false,
  active boolean NOT NULL DEFAULT true,
  sort_order integer NOT NULL DEFAULT 0,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);

GRANT SELECT ON public.subscription_plans TO anon;
GRANT SELECT, INSERT, UPDATE, DELETE ON public.subscription_plans TO authenticated;
GRANT ALL ON public.subscription_plans TO service_role;
ALTER TABLE public.subscription_plans ENABLE ROW LEVEL SECURITY;

CREATE TRIGGER subscription_plans_set_updated_at
  BEFORE UPDATE ON public.subscription_plans
  FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();

CREATE POLICY "Public can read active plans"
  ON public.subscription_plans FOR SELECT TO anon
  USING (active = true);

CREATE POLICY "Authenticated can read active plans or superadmin all"
  ON public.subscription_plans FOR SELECT TO authenticated
  USING (
    active = true
    OR (SELECT public.has_role((SELECT auth.uid()), 'superadmin'))
  );

CREATE POLICY "Superadmins can insert plans"
  ON public.subscription_plans FOR INSERT TO authenticated
  WITH CHECK ((SELECT public.has_role((SELECT auth.uid()), 'superadmin')));

CREATE POLICY "Superadmins can update plans"
  ON public.subscription_plans FOR UPDATE TO authenticated
  USING ((SELECT public.has_role((SELECT auth.uid()), 'superadmin')))
  WITH CHECK ((SELECT public.has_role((SELECT auth.uid()), 'superadmin')));

CREATE POLICY "Superadmins can delete plans"
  ON public.subscription_plans FOR DELETE TO authenticated
  USING ((SELECT public.has_role((SELECT auth.uid()), 'superadmin')));

-- 10. Subscriptions
CREATE TABLE public.subscriptions (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  business_id uuid NOT NULL REFERENCES public.businesses(id) ON DELETE CASCADE,
  plan_id uuid NOT NULL REFERENCES public.subscription_plans(id) ON DELETE RESTRICT,
  status public.subscription_status NOT NULL DEFAULT 'trial',
  starts_at timestamptz NOT NULL DEFAULT now(),
  current_period_start timestamptz NOT NULL DEFAULT now(),
  current_period_end timestamptz NOT NULL DEFAULT (now() + interval '30 days'),
  grace_until timestamptz,
  override_branch_limit integer,
  override_venue_limit integer,
  notes text NOT NULL DEFAULT '',
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);

CREATE INDEX subscriptions_business_id_idx ON public.subscriptions (business_id, created_at DESC);
CREATE INDEX subscriptions_plan_id_idx ON public.subscriptions (plan_id);

GRANT SELECT, INSERT, UPDATE ON public.subscriptions TO authenticated;
GRANT ALL ON public.subscriptions TO service_role;
ALTER TABLE public.subscriptions ENABLE ROW LEVEL SECURITY;

CREATE TRIGGER subscriptions_set_updated_at
  BEFORE UPDATE ON public.subscriptions
  FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();

CREATE POLICY "Members and superadmins can read subscriptions"
  ON public.subscriptions FOR SELECT TO authenticated
  USING (
    business_id IN (SELECT public.user_business_ids())
    OR (SELECT public.has_role((SELECT auth.uid()), 'superadmin'))
  );

CREATE POLICY "Members or superadmins can insert subscriptions"
  ON public.subscriptions FOR INSERT TO authenticated
  WITH CHECK (
    business_id IN (SELECT public.user_business_ids())
    OR (SELECT public.has_role((SELECT auth.uid()), 'superadmin'))
  );

CREATE POLICY "Superadmins can update subscriptions"
  ON public.subscriptions FOR UPDATE TO authenticated
  USING ((SELECT public.has_role((SELECT auth.uid()), 'superadmin')))
  WITH CHECK ((SELECT public.has_role((SELECT auth.uid()), 'superadmin')));

-- 11. Payment Transactions
CREATE TABLE public.payment_transactions (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  business_id uuid NOT NULL REFERENCES public.businesses(id) ON DELETE RESTRICT,
  subscription_id uuid NOT NULL REFERENCES public.subscriptions(id) ON DELETE RESTRICT,
  provider text NOT NULL DEFAULT 'razorpay_sandbox',
  provider_order_id text NOT NULL,
  provider_payment_id text UNIQUE,
  amount numeric(12, 2) NOT NULL,
  currency_code text NOT NULL DEFAULT 'INR',
  status text NOT NULL DEFAULT 'verified',
  verified_at timestamptz,
  created_at timestamptz NOT NULL DEFAULT now()
);

CREATE INDEX payment_transactions_business_idx ON public.payment_transactions (business_id, created_at DESC);
CREATE INDEX payment_transactions_subscription_idx ON public.payment_transactions (subscription_id);

GRANT SELECT ON public.payment_transactions TO authenticated;
GRANT ALL ON public.payment_transactions TO service_role;
ALTER TABLE public.payment_transactions ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Members and superadmins can read payment_transactions"
  ON public.payment_transactions FOR SELECT TO authenticated
  USING (
    business_id IN (SELECT public.user_business_ids())
    OR (SELECT public.has_role((SELECT auth.uid()), 'superadmin'))
  );

-- 12. Amenities Catalog
CREATE TABLE public.amenities (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  code text NOT NULL UNIQUE,
  name text NOT NULL,
  category text NOT NULL DEFAULT 'General',
  active boolean NOT NULL DEFAULT true
);

GRANT SELECT ON public.amenities TO anon, authenticated;
GRANT ALL ON public.amenities TO service_role;
ALTER TABLE public.amenities ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Anyone can read active amenities"
  ON public.amenities FOR SELECT TO anon, authenticated
  USING (active = true);

-- 13. Venues
CREATE TABLE public.venues (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  business_id uuid NOT NULL REFERENCES public.businesses(id) ON DELETE CASCADE,
  branch_id uuid NOT NULL REFERENCES public.branches(id) ON DELETE CASCADE,
  name text NOT NULL,
  slug text NOT NULL UNIQUE,
  description text NOT NULL DEFAULT '',
  venue_type text NOT NULL DEFAULT 'Banquet Hall',
  event_types text[] NOT NULL DEFAULT ARRAY['Wedding', 'Reception', 'Engagement', 'Corporate'],
  min_capacity integer NOT NULL DEFAULT 50,
  max_capacity integer NOT NULL DEFAULT 500,
  currency_code text NOT NULL DEFAULT 'INR',
  indicative_price_min numeric(12, 2) NOT NULL DEFAULT 50000,
  indicative_price_max numeric(12, 2) NOT NULL DEFAULT 200000,
  cover_image_key text NOT NULL DEFAULT 'baner-grand',
  publication_status public.publication_status NOT NULL DEFAULT 'draft',
  moderation_notes text NOT NULL DEFAULT '',
  is_featured boolean NOT NULL DEFAULT false,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);

CREATE INDEX venues_business_id_idx ON public.venues (business_id);
CREATE INDEX venues_branch_id_idx ON public.venues (branch_id);
CREATE INDEX venues_pub_status_idx ON public.venues (publication_status, venue_type);

GRANT SELECT ON public.venues TO anon;
GRANT SELECT, INSERT, UPDATE, DELETE ON public.venues TO authenticated;
GRANT ALL ON public.venues TO service_role;
ALTER TABLE public.venues ENABLE ROW LEVEL SECURITY;

CREATE TRIGGER venues_set_updated_at
  BEFORE UPDATE ON public.venues
  FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();

CREATE POLICY "Public can read published venues"
  ON public.venues FOR SELECT TO anon
  USING (
    publication_status = 'published'
    AND business_id IN (SELECT id FROM public.businesses WHERE verification_status = 'approved' AND status = 'active')
  );

CREATE POLICY "Authenticated can read published or own tenant venues or superadmin"
  ON public.venues FOR SELECT TO authenticated
  USING (
    (publication_status = 'published' AND business_id IN (SELECT id FROM public.businesses WHERE verification_status = 'approved' AND status = 'active'))
    OR business_id IN (SELECT public.user_business_ids())
    OR (SELECT public.has_role((SELECT auth.uid()), 'superadmin'))
  );

CREATE POLICY "Members and superadmins can insert venues"
  ON public.venues FOR INSERT TO authenticated
  WITH CHECK (
    business_id IN (SELECT public.user_business_ids())
    OR (SELECT public.has_role((SELECT auth.uid()), 'superadmin'))
  );

CREATE POLICY "Members and superadmins can update venues"
  ON public.venues FOR UPDATE TO authenticated
  USING (
    business_id IN (SELECT public.user_business_ids())
    OR (SELECT public.has_role((SELECT auth.uid()), 'superadmin'))
  )
  WITH CHECK (
    business_id IN (SELECT public.user_business_ids())
    OR (SELECT public.has_role((SELECT auth.uid()), 'superadmin'))
  );

CREATE POLICY "Members and superadmins can delete venues"
  ON public.venues FOR DELETE TO authenticated
  USING (
    business_id IN (SELECT public.user_business_ids())
    OR (SELECT public.has_role((SELECT auth.uid()), 'superadmin'))
  );

-- 14. Venue Amenities
CREATE TABLE public.venue_amenities (
  venue_id uuid NOT NULL REFERENCES public.venues(id) ON DELETE CASCADE,
  amenity_id uuid NOT NULL REFERENCES public.amenities(id) ON DELETE CASCADE,
  PRIMARY KEY (venue_id, amenity_id)
);

CREATE INDEX venue_amenities_amenity_idx ON public.venue_amenities (amenity_id);

GRANT SELECT ON public.venue_amenities TO anon;
GRANT SELECT, INSERT, DELETE ON public.venue_amenities TO authenticated;
GRANT ALL ON public.venue_amenities TO service_role;
ALTER TABLE public.venue_amenities ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Public can read venue_amenities for published venues"
  ON public.venue_amenities FOR SELECT TO anon
  USING (venue_id IN (SELECT id FROM public.venues WHERE publication_status = 'published'));

CREATE POLICY "Authenticated can read venue_amenities"
  ON public.venue_amenities FOR SELECT TO authenticated
  USING (
    venue_id IN (SELECT id FROM public.venues WHERE publication_status = 'published')
    OR venue_id IN (SELECT id FROM public.venues WHERE business_id IN (SELECT public.user_business_ids()))
    OR (SELECT public.has_role((SELECT auth.uid()), 'superadmin'))
  );

CREATE POLICY "Members and superadmins can insert venue_amenities"
  ON public.venue_amenities FOR INSERT TO authenticated
  WITH CHECK (
    venue_id IN (SELECT id FROM public.venues WHERE business_id IN (SELECT public.user_business_ids()))
    OR (SELECT public.has_role((SELECT auth.uid()), 'superadmin'))
  );

CREATE POLICY "Members and superadmins can delete venue_amenities"
  ON public.venue_amenities FOR DELETE TO authenticated
  USING (
    venue_id IN (SELECT id FROM public.venues WHERE business_id IN (SELECT public.user_business_ids()))
    OR (SELECT public.has_role((SELECT auth.uid()), 'superadmin'))
  );

-- 15. Venue Packages
CREATE TABLE public.venue_packages (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  business_id uuid NOT NULL REFERENCES public.businesses(id) ON DELETE CASCADE,
  venue_id uuid NOT NULL REFERENCES public.venues(id) ON DELETE CASCADE,
  name text NOT NULL,
  description text NOT NULL DEFAULT '',
  price_amount numeric(12, 2) NOT NULL,
  currency_code text NOT NULL DEFAULT 'INR',
  guest_limit integer NOT NULL DEFAULT 200,
  active boolean NOT NULL DEFAULT true,
  created_at timestamptz NOT NULL DEFAULT now()
);

CREATE INDEX venue_packages_venue_id_idx ON public.venue_packages (venue_id);
CREATE INDEX venue_packages_business_id_idx ON public.venue_packages (business_id);

GRANT SELECT ON public.venue_packages TO anon;
GRANT SELECT, INSERT, UPDATE, DELETE ON public.venue_packages TO authenticated;
GRANT ALL ON public.venue_packages TO service_role;
ALTER TABLE public.venue_packages ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Public can read active packages of published venues"
  ON public.venue_packages FOR SELECT TO anon
  USING (active = true AND venue_id IN (SELECT id FROM public.venues WHERE publication_status = 'published'));

CREATE POLICY "Authenticated can read public or tenant packages or superadmin"
  ON public.venue_packages FOR SELECT TO authenticated
  USING (
    (active = true AND venue_id IN (SELECT id FROM public.venues WHERE publication_status = 'published'))
    OR business_id IN (SELECT public.user_business_ids())
    OR (SELECT public.has_role((SELECT auth.uid()), 'superadmin'))
  );

CREATE POLICY "Members and superadmins can insert venue_packages"
  ON public.venue_packages FOR INSERT TO authenticated
  WITH CHECK (
    business_id IN (SELECT public.user_business_ids())
    OR (SELECT public.has_role((SELECT auth.uid()), 'superadmin'))
  );

CREATE POLICY "Members and superadmins can update venue_packages"
  ON public.venue_packages FOR UPDATE TO authenticated
  USING (
    business_id IN (SELECT public.user_business_ids())
    OR (SELECT public.has_role((SELECT auth.uid()), 'superadmin'))
  )
  WITH CHECK (
    business_id IN (SELECT public.user_business_ids())
    OR (SELECT public.has_role((SELECT auth.uid()), 'superadmin'))
  );

CREATE POLICY "Members and superadmins can delete venue_packages"
  ON public.venue_packages FOR DELETE TO authenticated
  USING (
    business_id IN (SELECT public.user_business_ids())
    OR (SELECT public.has_role((SELECT auth.uid()), 'superadmin'))
  );

-- 16. Availability Blocks (Informational only)
CREATE TABLE public.availability_blocks (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  business_id uuid NOT NULL REFERENCES public.businesses(id) ON DELETE CASCADE,
  venue_id uuid NOT NULL REFERENCES public.venues(id) ON DELETE CASCADE,
  start_date date NOT NULL,
  end_date date NOT NULL,
  block_type public.availability_block_type NOT NULL DEFAULT 'tentative_event',
  note text NOT NULL DEFAULT '',
  created_at timestamptz NOT NULL DEFAULT now(),
  CHECK (end_date >= start_date)
);

CREATE INDEX availability_blocks_venue_idx ON public.availability_blocks (venue_id, start_date);
CREATE INDEX availability_blocks_business_idx ON public.availability_blocks (business_id);

GRANT SELECT ON public.availability_blocks TO anon;
GRANT SELECT, INSERT, UPDATE, DELETE ON public.availability_blocks TO authenticated;
GRANT ALL ON public.availability_blocks TO service_role;
ALTER TABLE public.availability_blocks ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Public can read availability dates for published venues"
  ON public.availability_blocks FOR SELECT TO anon
  USING (venue_id IN (SELECT id FROM public.venues WHERE publication_status = 'published'));

CREATE POLICY "Authenticated can read public or tenant availability"
  ON public.availability_blocks FOR SELECT TO authenticated
  USING (
    venue_id IN (SELECT id FROM public.venues WHERE publication_status = 'published')
    OR business_id IN (SELECT public.user_business_ids())
    OR (SELECT public.has_role((SELECT auth.uid()), 'superadmin'))
  );

CREATE POLICY "Members and superadmins can insert availability_blocks"
  ON public.availability_blocks FOR INSERT TO authenticated
  WITH CHECK (
    business_id IN (SELECT public.user_business_ids())
    OR (SELECT public.has_role((SELECT auth.uid()), 'superadmin'))
  );

CREATE POLICY "Members and superadmins can update availability_blocks"
  ON public.availability_blocks FOR UPDATE TO authenticated
  USING (
    business_id IN (SELECT public.user_business_ids())
    OR (SELECT public.has_role((SELECT auth.uid()), 'superadmin'))
  )
  WITH CHECK (
    business_id IN (SELECT public.user_business_ids())
    OR (SELECT public.has_role((SELECT auth.uid()), 'superadmin'))
  );

CREATE POLICY "Members and superadmins can delete availability_blocks"
  ON public.availability_blocks FOR DELETE TO authenticated
  USING (
    business_id IN (SELECT public.user_business_ids())
    OR (SELECT public.has_role((SELECT auth.uid()), 'superadmin'))
  );

-- 17. Favourites
CREATE TABLE public.favourites (
  user_id uuid NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  venue_id uuid NOT NULL REFERENCES public.venues(id) ON DELETE CASCADE,
  created_at timestamptz NOT NULL DEFAULT now(),
  PRIMARY KEY (user_id, venue_id)
);

CREATE INDEX favourites_venue_idx ON public.favourites (venue_id);

GRANT SELECT, INSERT, DELETE ON public.favourites TO authenticated;
GRANT ALL ON public.favourites TO service_role;
ALTER TABLE public.favourites ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Users can read own favourites"
  ON public.favourites FOR SELECT TO authenticated
  USING (user_id = (SELECT auth.uid()));

CREATE POLICY "Users can insert own favourites"
  ON public.favourites FOR INSERT TO authenticated
  WITH CHECK (user_id = (SELECT auth.uid()));

CREATE POLICY "Users can delete own favourites"
  ON public.favourites FOR DELETE TO authenticated
  USING (user_id = (SELECT auth.uid()));

-- 18. Enquiries (Lead management — never instant booking)
CREATE TABLE public.enquiries (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  business_id uuid NOT NULL REFERENCES public.businesses(id) ON DELETE RESTRICT,
  branch_id uuid NOT NULL REFERENCES public.branches(id) ON DELETE RESTRICT,
  venue_id uuid NOT NULL REFERENCES public.venues(id) ON DELETE RESTRICT,
  customer_id uuid REFERENCES public.profiles(id) ON DELETE SET NULL,
  customer_name text NOT NULL,
  customer_email text NOT NULL,
  customer_phone text NOT NULL,
  event_type text NOT NULL,
  event_date date,
  date_flexible boolean NOT NULL DEFAULT false,
  guest_count integer NOT NULL CHECK (guest_count > 0),
  budget_min numeric(12, 2),
  budget_max numeric(12, 2),
  currency_code text NOT NULL DEFAULT 'INR',
  message text NOT NULL DEFAULT '',
  status public.enquiry_status NOT NULL DEFAULT 'submitted',
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);

CREATE INDEX enquiries_business_created_idx ON public.enquiries (business_id, created_at DESC);
CREATE INDEX enquiries_customer_created_idx ON public.enquiries (customer_id, created_at DESC);
CREATE INDEX enquiries_venue_idx ON public.enquiries (venue_id);

GRANT SELECT, INSERT, UPDATE ON public.enquiries TO authenticated;
GRANT ALL ON public.enquiries TO service_role;
ALTER TABLE public.enquiries ENABLE ROW LEVEL SECURITY;

CREATE TRIGGER enquiries_set_updated_at
  BEFORE UPDATE ON public.enquiries
  FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();

CREATE POLICY "Customers, tenant members, and superadmins can read enquiries"
  ON public.enquiries FOR SELECT TO authenticated
  USING (
    customer_id = (SELECT auth.uid())
    OR business_id IN (SELECT public.user_business_ids())
    OR (SELECT public.has_role((SELECT auth.uid()), 'superadmin'))
  );

CREATE POLICY "Authenticated customers can insert enquiries for published venues"
  ON public.enquiries FOR INSERT TO authenticated
  WITH CHECK (
    customer_id = (SELECT auth.uid())
    AND venue_id IN (SELECT id FROM public.venues WHERE publication_status = 'published')
  );

CREATE POLICY "Tenant members and superadmins can update enquiries"
  ON public.enquiries FOR UPDATE TO authenticated
  USING (
    business_id IN (SELECT public.user_business_ids())
    OR (SELECT public.has_role((SELECT auth.uid()), 'superadmin'))
  )
  WITH CHECK (
    business_id IN (SELECT public.user_business_ids())
    OR (SELECT public.has_role((SELECT auth.uid()), 'superadmin'))
  );

-- 19. Enquiry Status History (Append-only)
CREATE TABLE public.enquiry_status_history (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  business_id uuid NOT NULL REFERENCES public.businesses(id) ON DELETE RESTRICT,
  enquiry_id uuid NOT NULL REFERENCES public.enquiries(id) ON DELETE CASCADE,
  from_status public.enquiry_status,
  to_status public.enquiry_status NOT NULL,
  changed_by uuid REFERENCES public.profiles(id) ON DELETE SET NULL,
  note text NOT NULL DEFAULT '',
  changed_at timestamptz NOT NULL DEFAULT now()
);

CREATE INDEX enquiry_history_enquiry_idx ON public.enquiry_status_history (enquiry_id, changed_at DESC);
CREATE INDEX enquiry_history_business_idx ON public.enquiry_status_history (business_id);

GRANT SELECT, INSERT ON public.enquiry_status_history TO authenticated;
GRANT ALL ON public.enquiry_status_history TO service_role;
ALTER TABLE public.enquiry_status_history ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Authorized parties can read enquiry_status_history"
  ON public.enquiry_status_history FOR SELECT TO authenticated
  USING (
    business_id IN (SELECT public.user_business_ids())
    OR enquiry_id IN (SELECT id FROM public.enquiries WHERE customer_id = (SELECT auth.uid()))
    OR (SELECT public.has_role((SELECT auth.uid()), 'superadmin'))
  );

CREATE POLICY "Tenant members, customers on submit, and superadmins can insert history"
  ON public.enquiry_status_history FOR INSERT TO authenticated
  WITH CHECK (
    business_id IN (SELECT public.user_business_ids())
    OR enquiry_id IN (SELECT id FROM public.enquiries WHERE customer_id = (SELECT auth.uid()))
    OR (SELECT public.has_role((SELECT auth.uid()), 'superadmin'))
  );

-- 20. Audit Logs (Privileged & security-relevant actions)
CREATE TABLE public.audit_logs (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  actor_user_id uuid,
  actor_email text NOT NULL DEFAULT '',
  business_id uuid,
  action text NOT NULL,
  target_type text NOT NULL,
  target_id text NOT NULL,
  outcome text NOT NULL DEFAULT 'success',
  details jsonb NOT NULL DEFAULT '{}'::jsonb,
  created_at timestamptz NOT NULL DEFAULT now()
);

CREATE INDEX audit_logs_created_at_idx ON public.audit_logs (created_at DESC);
CREATE INDEX audit_logs_business_id_idx ON public.audit_logs (business_id);

GRANT SELECT, INSERT ON public.audit_logs TO authenticated;
GRANT ALL ON public.audit_logs TO service_role;
ALTER TABLE public.audit_logs ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Superadmins can read audit_logs"
  ON public.audit_logs FOR SELECT TO authenticated
  USING ((SELECT public.has_role((SELECT auth.uid()), 'superadmin')));

CREATE POLICY "Superadmins can insert audit_logs"
  ON public.audit_logs FOR INSERT TO authenticated
  WITH CHECK ((SELECT public.has_role((SELECT auth.uid()), 'superadmin')));

-- 21. Seed Static Catalog: Subscription Plans (from Venuza Product Blueprint)
INSERT INTO public.subscription_plans
  (code, name, description, billing_interval, price_amount, currency_code, branch_limit, venue_limit, staff_limit, analytics_access, featured_listing_access, active, sort_order)
VALUES
  ('starter', 'Starter', 'Ideal for single-branch halls & boutique venues starting digital enquiry management.', 'monthly', 999.00, 'INR', 1, 2, 2, false, false, true, 1),
  ('growth', 'Growth', 'For growing hospitality groups operating multiple branches across Pune & PCMC.', 'monthly', 1999.00, 'INR', 3, 6, 8, true, false, true, 2),
  ('business', 'Business', 'High-volume banquet & lawn portfolios with featured marketplace placement.', 'monthly', 3999.00, 'INR', 5, 15, 20, true, true, true, 3),
  ('enterprise', 'Enterprise', 'Custom multi-property contracts with dedicated onboarding and elevated quotas.', 'annual', 39999.00, 'INR', 25, 100, 100, true, true, true, 4)
ON CONFLICT (code) DO NOTHING;

-- 22. Seed Static Catalog: Amenities
INSERT INTO public.amenities (code, name, category)
VALUES
  ('valet_parking', 'Valet Parking', 'Access & Parking'),
  ('in_house_catering', 'In-House Catering', 'Food & Beverage'),
  ('ac_banquet', 'Central Air Conditioning', 'Comfort'),
  ('bridal_suite', 'Bridal & Green Rooms', 'Hospitality'),
  ('open_lawn', 'Landscaped Lawn & Mandap', 'Space'),
  ('av_stage', 'Audio, Stage & LED Wall', 'Technical'),
  ('power_backup', '100% DG Power Backup', 'Utilities'),
  ('alcohol_permitted', 'Liquor Licence / Bar Setup', 'Food & Beverage'),
  ('wheelchair_access', 'Wheelchair Accessible', 'Access & Parking'),
  ('guest_rooms', 'On-Site Guest Rooms', 'Hospitality')
ON CONFLICT (code) DO NOTHING;
