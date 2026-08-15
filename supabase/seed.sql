insert into public.entitlement_definitions (code, value_type, description, default_boolean, default_integer) values
  ('pos_access', 'boolean', 'Access to point-of-sale capability', false, null),
  ('inventory_access', 'boolean', 'Access to inventory capability', false, null),
  ('customer_management', 'boolean', 'Access to customer management', false, null),
  ('customer_credit', 'boolean', 'Access to customer credit', false, null),
  ('purchasing_access', 'boolean', 'Access to purchasing capability', false, null),
  ('expense_management', 'boolean', 'Access to expense management', false, null),
  ('cash_management', 'boolean', 'Access to cash management', false, null),
  ('basic_reports', 'boolean', 'Access to basic reports', false, null),
  ('advanced_reports', 'boolean', 'Access to advanced reports', false, null),
  ('whatsapp_commerce', 'boolean', 'Access to Sugu Commerce and WhatsApp commerce', false, null),
  ('campaigns_access', 'boolean', 'Access to customer campaigns', false, null),
  ('desktop_access', 'boolean', 'Access to Sugu Business Desktop', false, null),
  ('multi_branch', 'boolean', 'Access to multi-branch operations', false, null),
  ('data_export', 'boolean', 'Access to data export', false, null),
  ('integrated_payments', 'boolean', 'Access to integrated provider payments', false, null),
  ('api_access', 'boolean', 'Access to the Sugu API', false, null),
  ('max_active_staff', 'integer', 'Maximum active merchant staff', null, 0),
  ('max_active_branches', 'integer', 'Maximum active merchant branches', null, 0),
  ('max_active_products', 'integer', 'Maximum active merchant products', null, 0),
  ('max_monthly_orders', 'integer', 'Maximum qualifying monthly orders', null, 0),
  ('max_monthly_campaign_recipients', 'integer', 'Maximum qualifying monthly campaign recipients', null, 0),
  ('max_whatsapp_connections', 'integer', 'Maximum active WhatsApp connections', null, 0);

insert into public.plans (id, code, display_name_key, is_active, is_public)
values ('00000000-0000-4000-8000-000000000100', 'development_full_access', 'plans.developmentFullAccess', true, false);

insert into public.plan_versions (id, plan_id, version, status, effective_from)
values ('00000000-0000-4000-8000-000000000101', '00000000-0000-4000-8000-000000000100', 1, 'active', now());

insert into public.plan_entitlements (plan_version_id, entitlement_code, boolean_value, integer_value) values
  ('00000000-0000-4000-8000-000000000101', 'pos_access', true, null),
  ('00000000-0000-4000-8000-000000000101', 'inventory_access', true, null),
  ('00000000-0000-4000-8000-000000000101', 'customer_management', true, null),
  ('00000000-0000-4000-8000-000000000101', 'customer_credit', true, null),
  ('00000000-0000-4000-8000-000000000101', 'purchasing_access', true, null),
  ('00000000-0000-4000-8000-000000000101', 'expense_management', true, null),
  ('00000000-0000-4000-8000-000000000101', 'cash_management', true, null),
  ('00000000-0000-4000-8000-000000000101', 'basic_reports', true, null),
  ('00000000-0000-4000-8000-000000000101', 'advanced_reports', true, null),
  ('00000000-0000-4000-8000-000000000101', 'whatsapp_commerce', true, null),
  ('00000000-0000-4000-8000-000000000101', 'campaigns_access', true, null),
  ('00000000-0000-4000-8000-000000000101', 'desktop_access', true, null),
  ('00000000-0000-4000-8000-000000000101', 'multi_branch', true, null),
  ('00000000-0000-4000-8000-000000000101', 'data_export', true, null),
  ('00000000-0000-4000-8000-000000000101', 'integrated_payments', true, null),
  ('00000000-0000-4000-8000-000000000101', 'api_access', true, null),
  ('00000000-0000-4000-8000-000000000101', 'max_active_staff', null, 1000000),
  ('00000000-0000-4000-8000-000000000101', 'max_active_branches', null, 1000000),
  ('00000000-0000-4000-8000-000000000101', 'max_active_products', null, 1000000),
  ('00000000-0000-4000-8000-000000000101', 'max_monthly_orders', null, 1000000),
  ('00000000-0000-4000-8000-000000000101', 'max_monthly_campaign_recipients', null, 1000000),
  ('00000000-0000-4000-8000-000000000101', 'max_whatsapp_connections', null, 1000000);

-- Deliberately no plan price: commercial FCFA values remain undecided configuration.
