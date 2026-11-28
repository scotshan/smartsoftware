ALTER TABLE public.journal_entries
  ADD COLUMN IF NOT EXISTS financial_transaction_id uuid;

CREATE TABLE IF NOT EXISTS public.financial_periods (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  school_id uuid NOT NULL REFERENCES public.schools(id) ON DELETE CASCADE,
  name text NOT NULL,
  start_date date NOT NULL,
  end_date date NOT NULL,
  status text NOT NULL DEFAULT 'open' CHECK (status IN ('open', 'closed')),
  created_by uuid,
  created_at timestamptz NOT NULL DEFAULT now(),
  CHECK (end_date >= start_date),
  UNIQUE (school_id, name)
);

CREATE TABLE IF NOT EXISTS public.financial_transactions (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  school_id uuid NOT NULL REFERENCES public.schools(id) ON DELETE CASCADE,
  transaction_reference text NOT NULL,
  source_module text NOT NULL,
  source_record_id uuid,
  transaction_date date NOT NULL DEFAULT current_date,
  description text NOT NULL,
  amount numeric(14, 2) NOT NULL CHECK (amount > 0),
  payment_method text,
  created_by uuid,
  approved_by uuid,
  posting_status text NOT NULL DEFAULT 'draft'
    CHECK (posting_status IN ('draft', 'posted', 'reversed')),
  reversal_reference uuid REFERENCES public.financial_transactions(id),
  journal_entry_id uuid UNIQUE REFERENCES public.journal_entries(id),
  created_at timestamptz NOT NULL DEFAULT now(),
  UNIQUE (school_id, transaction_reference)
);

CREATE UNIQUE INDEX IF NOT EXISTS financial_transactions_source_record_unique
  ON public.financial_transactions (school_id, source_module, source_record_id)
  WHERE source_record_id IS NOT NULL;

ALTER TABLE public.journal_entries
  ADD CONSTRAINT journal_entries_financial_transaction_fkey
  FOREIGN KEY (financial_transaction_id)
  REFERENCES public.financial_transactions(id);

CREATE UNIQUE INDEX IF NOT EXISTS journal_entries_financial_transaction_unique
  ON public.journal_entries (financial_transaction_id)
  WHERE financial_transaction_id IS NOT NULL;

CREATE INDEX IF NOT EXISTS financial_transactions_school_date_idx
  ON public.financial_transactions (school_id, transaction_date DESC);

CREATE INDEX IF NOT EXISTS financial_periods_school_dates_idx
  ON public.financial_periods (school_id, start_date, end_date);

GRANT SELECT ON public.financial_transactions TO authenticated;
GRANT SELECT, INSERT, UPDATE, DELETE ON public.financial_periods TO authenticated;
GRANT ALL ON public.financial_transactions, public.financial_periods TO service_role;
ALTER TABLE public.financial_transactions ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.financial_periods ENABLE ROW LEVEL SECURITY;

CREATE POLICY financial_transactions_select ON public.financial_transactions
  FOR SELECT TO authenticated
  USING (public.is_school_member(school_id) OR public.is_super_admin());

CREATE POLICY financial_periods_select ON public.financial_periods
  FOR SELECT TO authenticated
  USING (public.is_school_member(school_id) OR public.is_super_admin());

CREATE POLICY financial_periods_write ON public.financial_periods
  FOR ALL TO authenticated
  USING (
    public.has_school_role(school_id, ARRAY['admin','accountant','principal','deputy']::public.app_role[])
    OR public.is_super_admin()
  )
  WITH CHECK (
    public.has_school_role(school_id, ARRAY['admin','accountant','principal','deputy']::public.app_role[])
    OR public.is_super_admin()
  );

CREATE OR REPLACE FUNCTION public.guard_financial_period()
RETURNS trigger
LANGUAGE plpgsql
AS $$
BEGIN
  IF TG_OP = 'DELETE' THEN
    IF EXISTS (
      SELECT 1
      FROM public.financial_transactions
      WHERE school_id = OLD.school_id
        AND posting_status IN ('posted', 'reversed')
        AND transaction_date BETWEEN OLD.start_date AND OLD.end_date
    ) THEN
      RAISE EXCEPTION 'A financial period containing posted transactions cannot be deleted';
    END IF;
    RETURN OLD;
  END IF;

  IF EXISTS (
    SELECT 1
    FROM public.financial_periods AS period
    WHERE period.school_id = NEW.school_id
      AND period.id IS DISTINCT FROM NEW.id
      AND daterange(period.start_date, period.end_date, '[]')
        && daterange(NEW.start_date, NEW.end_date, '[]')
  ) THEN
    RAISE EXCEPTION 'Financial periods for a school cannot overlap';
  END IF;
  RETURN NEW;
END;
$$;

CREATE TRIGGER trg_financial_periods_guard
  BEFORE INSERT OR UPDATE OR DELETE ON public.financial_periods
  FOR EACH ROW EXECUTE FUNCTION public.guard_financial_period();

CREATE OR REPLACE FUNCTION public.guard_chart_account()
RETURNS trigger
LANGUAGE plpgsql
AS $$
DECLARE
  parent_code text;
BEGIN
  IF NEW.parent_account_id IS NOT NULL THEN
    SELECT account_code INTO parent_code
    FROM public.chart_of_accounts
    WHERE id = NEW.parent_account_id
      AND school_id = NEW.school_id
      AND id IS DISTINCT FROM NEW.id;
    IF parent_code IS NULL OR NEW.account_code NOT LIKE parent_code || '%' THEN
      RAISE EXCEPTION 'A parent account must belong to this school and be a code prefix';
    END IF;
  END IF;

  IF TG_OP = 'UPDATE' AND auth.uid() IS NOT NULL AND (
    NEW.school_id IS DISTINCT FROM OLD.school_id
    OR NEW.account_code IS DISTINCT FROM OLD.account_code
    OR NEW.account_type IS DISTINCT FROM OLD.account_type
    OR NEW.normal_balance IS DISTINCT FROM OLD.normal_balance
    OR NEW.parent_account_id IS DISTINCT FROM OLD.parent_account_id
  ) AND EXISTS (
    SELECT 1 FROM public.journal_entry_lines WHERE account_id = OLD.id
  ) THEN
    RAISE EXCEPTION 'An account used by journal entries cannot be reclassified or renumbered';
  END IF;
  RETURN NEW;
END;
$$;

CREATE TRIGGER trg_chart_accounts_guard
  BEFORE INSERT OR UPDATE ON public.chart_of_accounts
  FOR EACH ROW EXECUTE FUNCTION public.guard_chart_account();

ALTER TABLE public.journal_entries
  DROP CONSTRAINT IF EXISTS journal_entries_source_check;

ALTER TABLE public.journal_entries
  ADD CONSTRAINT journal_entries_source_check
  CHECK (source IN (
    'manual', 'fees_module', 'inventory_module', 'payroll_module', 'other',
    'pocket_money_module', 'expense_module', 'other_income_module', 'transfer_module'
  ));

CREATE OR REPLACE FUNCTION public.seed_school_chart_of_accounts(_school_id uuid)
RETURNS integer
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  account_row record;
  parent_id uuid;
  inserted_count integer := 0;
BEGIN
  IF auth.uid() IS NOT NULL
    AND coalesce(auth.role(), '') <> 'service_role'
    AND NOT (
      public.has_school_role(_school_id, ARRAY['admin','accountant','principal','deputy']::public.app_role[])
      OR public.is_super_admin()
    )
  THEN
    RAISE EXCEPTION 'You are not allowed to manage this school chart of accounts';
  END IF;

  FOR account_row IN
    SELECT *
    FROM (VALUES
      ('1000', 'Assets', 'asset', 'debit', NULL::text),
      ('1100', 'Cash and Cash Equivalents', 'asset', 'debit', '1000'),
      ('1110', 'Cash on Hand', 'asset', 'debit', '1100'),
      ('1120', 'Petty Cash', 'asset', 'debit', '1100'),
      ('1130', 'M-Pesa / Mobile Money', 'asset', 'debit', '1100'),
      ('1140', 'Bank - Main Operating Account', 'asset', 'debit', '1100'),
      ('1150', 'Bank - Fees Collection Account', 'asset', 'debit', '1100'),
      ('1160', 'Bank - Pocket Money Account', 'asset', 'debit', '1100'),
      ('1200', 'Receivables', 'asset', 'debit', '1000'),
      ('1210', 'Student Fees Receivable', 'asset', 'debit', '1200'),
      ('1220', 'Other Receivables', 'asset', 'debit', '1200'),
      ('1230', 'Allowance for Doubtful Fees', 'asset', 'credit', '1200'),
      ('1300', 'Inventory', 'asset', 'debit', '1000'),
      ('1310', 'Teaching Materials and Stationery', 'asset', 'debit', '1300'),
      ('1320', 'Canteen / School Shop Stock', 'asset', 'debit', '1300'),
      ('1330', 'Uniforms and Merchandise', 'asset', 'debit', '1300'),
      ('1400', 'Prepayments and Other Current Assets', 'asset', 'debit', '1000'),
      ('1500', 'Property, Plant and Equipment', 'asset', 'debit', '1000'),
      ('1510', 'Property, Plant and Equipment - Cost', 'asset', 'debit', '1500'),
      ('1590', 'Accumulated Depreciation', 'asset', 'credit', '1500'),
      ('2000', 'Liabilities', 'liability', 'credit', NULL::text),
      ('2100', 'Payables', 'liability', 'credit', '2000'),
      ('2110', 'Accounts Payable', 'liability', 'credit', '2100'),
      ('2120', 'Accrued Expenses', 'liability', 'credit', '2100'),
      ('2130', 'Salaries Payable', 'liability', 'credit', '2100'),
      ('2140', 'Statutory Deductions Payable', 'liability', 'credit', '2100'),
      ('2200', 'Deferred / Unearned Income', 'liability', 'credit', '2000'),
      ('2210', 'Deferred School Fees', 'liability', 'credit', '2200'),
      ('2300', 'Student Funds Held', 'liability', 'credit', '2000'),
      ('2310', 'Student Pocket Money Liability', 'liability', 'credit', '2300'),
      ('2320', 'Student Deposits / Caution Money', 'liability', 'credit', '2300'),
      ('2400', 'Short-term Borrowings', 'liability', 'credit', '2000'),
      ('2500', 'Long-term Liabilities', 'liability', 'credit', '2000'),
      ('3000', 'Equity', 'equity', 'credit', NULL::text),
      ('3100', 'School Capital', 'equity', 'credit', '3000'),
      ('3200', 'Accumulated Surplus / (Deficit)', 'equity', 'credit', '3000'),
      ('3300', 'Current Year Surplus / (Deficit)', 'equity', 'credit', '3000'),
      ('4000', 'Income', 'revenue', 'credit', NULL::text),
      ('4100', 'School Fee Income', 'revenue', 'credit', '4000'),
      ('4110', 'Tuition Income', 'revenue', 'credit', '4100'),
      ('4120', 'Boarding Income', 'revenue', 'credit', '4100'),
      ('4130', 'Activity and Examination Income', 'revenue', 'credit', '4100'),
      ('4200', 'Other Operating Income', 'revenue', 'credit', '4000'),
      ('4210', 'Canteen Sales', 'revenue', 'credit', '4200'),
      ('4220', 'Uniform Sales', 'revenue', 'credit', '4200'),
      ('4230', 'Transport Income', 'revenue', 'credit', '4200'),
      ('4240', 'Donations and Miscellaneous Income', 'revenue', 'credit', '4200'),
      ('5000', 'Cost of Sales', 'expense', 'debit', NULL::text),
      ('5100', 'Cost of Canteen / Shop Sales', 'expense', 'debit', '5000'),
      ('5200', 'Cost of Uniforms Sold', 'expense', 'debit', '5000'),
      ('6000', 'Operating Expenses', 'expense', 'debit', NULL::text),
      ('6100', 'Personnel Costs', 'expense', 'debit', '6000'),
      ('6200', 'Academic and Student Costs', 'expense', 'debit', '6000'),
      ('6300', 'Administrative Expenses', 'expense', 'debit', '6000'),
      ('6400', 'Facilities and Maintenance', 'expense', 'debit', '6000'),
      ('6500', 'Transport and Travel', 'expense', 'debit', '6000'),
      ('6600', 'Depreciation', 'expense', 'debit', '6000'),
      ('7000', 'Other Income and Expenses', 'revenue', 'credit', NULL::text),
      ('7100', 'Interest Income', 'revenue', 'credit', '7000'),
      ('7200', 'Gains on Disposal', 'revenue', 'credit', '7000'),
      ('7300', 'Finance Costs and Losses', 'expense', 'debit', '7000')
    ) AS accounts(account_code, account_name, account_type, normal_balance, parent_code)
    ORDER BY length(account_code), account_code
  LOOP
    parent_id := NULL;
    IF account_row.parent_code IS NOT NULL THEN
      SELECT id INTO parent_id
      FROM public.chart_of_accounts
      WHERE school_id = _school_id AND account_code = account_row.parent_code;
      IF parent_id IS NULL THEN
        RAISE EXCEPTION 'Missing parent account %', account_row.parent_code;
      END IF;
    END IF;

    INSERT INTO public.chart_of_accounts (
      school_id, account_code, account_name, account_type, normal_balance, parent_account_id
    )
    VALUES (
      _school_id,
      account_row.account_code,
      account_row.account_name,
      account_row.account_type,
      account_row.normal_balance,
      parent_id
    )
    ON CONFLICT (school_id, account_code) DO UPDATE
      SET account_name = EXCLUDED.account_name,
          account_type = EXCLUDED.account_type,
          normal_balance = EXCLUDED.normal_balance,
          parent_account_id = EXCLUDED.parent_account_id,
          updated_at = now();

    inserted_count := inserted_count + 1;
  END LOOP;

  RETURN inserted_count;
END;
$$;

CREATE OR REPLACE FUNCTION public.post_or_reverse_invoice_journal()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  transaction_id uuid;
  journal_id uuid;
BEGIN
  IF TG_OP = 'INSERT' AND NEW.status = 'issued' THEN
    PERFORM public.create_finance_journal_entry(
      NEW.school_id, 'fees_module', NEW.id, NEW.issue_date, NEW.term_id,
      'Invoice ' || NEW.invoice_number, '1210', '4100', NEW.total
    );
  ELSIF TG_OP = 'UPDATE' AND OLD.status = 'draft' AND NEW.status = 'issued' THEN
    PERFORM public.create_finance_journal_entry(
      NEW.school_id, 'fees_module', NEW.id, NEW.issue_date, NEW.term_id,
      'Invoice ' || NEW.invoice_number, '1210', '4100', NEW.total
    );
  ELSIF TG_OP = 'UPDATE' AND OLD.status = 'issued' AND NEW.status = 'void' THEN
    IF EXISTS (
      SELECT 1 FROM public.payments
      WHERE school_id = OLD.school_id AND invoice_id = OLD.id AND NOT is_reversed
    ) THEN
      RAISE EXCEPTION 'Reverse linked payments before voiding this invoice';
    END IF;
    SELECT journal_entry_id INTO journal_id
    FROM public.financial_transactions
    WHERE school_id = OLD.school_id
      AND source_module = 'fees_module'
      AND source_record_id = OLD.id
      AND posting_status = 'posted';
    IF journal_id IS NOT NULL THEN
      PERFORM public.reverse_journal_entry(journal_id, 'Void invoice ' || OLD.invoice_number);
    END IF;
  END IF;
  RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS trg_invoices_auto_journal ON public.invoices;
CREATE TRIGGER trg_invoices_auto_journal
  AFTER INSERT OR UPDATE ON public.invoices
  FOR EACH ROW EXECUTE FUNCTION public.post_or_reverse_invoice_journal();

CREATE OR REPLACE FUNCTION public.prevent_posted_invoice_mutation()
RETURNS trigger
LANGUAGE plpgsql
AS $$
BEGIN
  IF TG_OP = 'DELETE' THEN
    IF EXISTS (
      SELECT 1 FROM public.financial_transactions
      WHERE school_id = OLD.school_id
        AND source_module = 'fees_module'
        AND source_record_id = OLD.id
    ) THEN
      RAISE EXCEPTION 'An invoiced financial transaction cannot be deleted; void it with an authorized reversal';
    END IF;
    RETURN OLD;
  END IF;

  IF EXISTS (
    SELECT 1 FROM public.financial_transactions
    WHERE school_id = OLD.school_id
      AND source_module = 'fees_module'
      AND source_record_id = OLD.id
      AND posting_status IN ('posted', 'reversed')
  ) THEN
    IF NEW.school_id IS DISTINCT FROM OLD.school_id
      OR NEW.learner_id IS DISTINCT FROM OLD.learner_id
      OR NEW.academic_year_id IS DISTINCT FROM OLD.academic_year_id
      OR NEW.term_id IS DISTINCT FROM OLD.term_id
      OR NEW.invoice_number IS DISTINCT FROM OLD.invoice_number
      OR NEW.issue_date IS DISTINCT FROM OLD.issue_date
      OR NEW.total IS DISTINCT FROM OLD.total
      OR (OLD.status = 'void' AND NEW.status IS DISTINCT FROM OLD.status)
      OR (OLD.status = 'issued' AND NEW.status NOT IN ('issued', 'void'))
    THEN
      RAISE EXCEPTION 'Posted invoices are immutable; void and reverse the invoice instead';
    END IF;
  END IF;
  RETURN NEW;
END;
$$;

CREATE TRIGGER trg_invoices_accounting_guard
  BEFORE UPDATE OR DELETE ON public.invoices
  FOR EACH ROW EXECUTE FUNCTION public.prevent_posted_invoice_mutation();

CREATE OR REPLACE FUNCTION public.prevent_posted_payment_mutation()
RETURNS trigger
LANGUAGE plpgsql
AS $$
BEGIN
  IF TG_OP = 'DELETE' THEN
    IF EXISTS (
      SELECT 1 FROM public.financial_transactions
      WHERE school_id = OLD.school_id
        AND source_module = 'fees_module'
        AND source_record_id = OLD.id
    ) THEN
      RAISE EXCEPTION 'A payment with accounting history cannot be deleted; reverse it instead';
    END IF;
    RETURN OLD;
  END IF;

  IF EXISTS (
    SELECT 1 FROM public.financial_transactions
    WHERE school_id = OLD.school_id
      AND source_module = 'fees_module'
      AND source_record_id = OLD.id
  ) THEN
    IF OLD.is_reversed OR NOT NEW.is_reversed
      OR NEW.school_id IS DISTINCT FROM OLD.school_id
      OR NEW.learner_id IS DISTINCT FROM OLD.learner_id
      OR NEW.invoice_id IS DISTINCT FROM OLD.invoice_id
      OR NEW.term_id IS DISTINCT FROM OLD.term_id
      OR NEW.receipt_number IS DISTINCT FROM OLD.receipt_number
      OR NEW.amount IS DISTINCT FROM OLD.amount
      OR NEW.method IS DISTINCT FROM OLD.method
      OR NEW.reference IS DISTINCT FROM OLD.reference
      OR NEW.paid_at IS DISTINCT FROM OLD.paid_at
      OR NEW.payer_name IS DISTINCT FROM OLD.payer_name
      OR NEW.notes IS DISTINCT FROM OLD.notes
      OR NEW.recorded_by IS DISTINCT FROM OLD.recorded_by
    THEN
      RAISE EXCEPTION 'Posted payments are immutable; reverse the payment instead';
    END IF;
  END IF;
  RETURN NEW;
END;
$$;

CREATE TRIGGER trg_payments_accounting_guard
  BEFORE UPDATE OR DELETE ON public.payments
  FOR EACH ROW EXECUTE FUNCTION public.prevent_posted_payment_mutation();

CREATE OR REPLACE FUNCTION public.reverse_payment_journal()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  journal_id uuid;
BEGIN
  IF NOT OLD.is_reversed AND NEW.is_reversed THEN
    SELECT transaction.journal_entry_id INTO journal_id
    FROM public.financial_transactions AS transaction
    WHERE transaction.school_id = NEW.school_id
      AND transaction.source_module = 'fees_module'
      AND transaction.source_record_id = NEW.id
      AND transaction.posting_status = 'posted';
    IF journal_id IS NULL THEN
      RAISE EXCEPTION 'The payment has no posted journal entry to reverse';
    END IF;
    PERFORM public.reverse_journal_entry(journal_id, 'Reversal of receipt ' || NEW.receipt_number);
  END IF;
  RETURN NEW;
END;
$$;

CREATE TRIGGER trg_payments_reverse_journal
  AFTER UPDATE OF is_reversed ON public.payments
  FOR EACH ROW EXECUTE FUNCTION public.reverse_payment_journal();

REVOKE ALL ON FUNCTION public.clear_school_journal(uuid) FROM PUBLIC, authenticated;

REVOKE ALL ON FUNCTION public.seed_school_chart_of_accounts(uuid) FROM PUBLIC;
GRANT EXECUTE ON FUNCTION public.seed_school_chart_of_accounts(uuid) TO authenticated, service_role;

DO $$
DECLARE
  school_row record;
BEGIN
  FOR school_row IN SELECT id FROM public.schools LOOP
    PERFORM public.seed_school_chart_of_accounts(school_row.id);
  END LOOP;
END;
$$;

CREATE OR REPLACE FUNCTION public.post_journal_entry(_journal_entry_id uuid)
RETURNS public.journal_entries
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  entry_row public.journal_entries;
  debit_total numeric;
  credit_total numeric;
  line_count integer;
  account_count integer;
BEGIN
  SELECT * INTO entry_row
  FROM public.journal_entries
  WHERE id = _journal_entry_id
  FOR UPDATE;

  IF entry_row.id IS NULL THEN
    RAISE EXCEPTION 'Journal entry not found';
  END IF;
  IF coalesce(auth.role(), '') <> 'service_role'
    AND (
      auth.uid() IS NULL
      OR NOT (
        public.has_school_role(entry_row.school_id, ARRAY['admin','accountant','principal','deputy']::public.app_role[])
        OR public.is_super_admin()
      )
    )
  THEN
    RAISE EXCEPTION 'You are not allowed to post journal entries for this school';
  END IF;
  IF entry_row.status <> 'draft' THEN
    RAISE EXCEPTION 'Only draft entries can be posted';
  END IF;
  IF entry_row.financial_transaction_id IS NULL OR NOT EXISTS (
    SELECT 1
    FROM public.financial_transactions AS transaction
    WHERE transaction.id = entry_row.financial_transaction_id
      AND transaction.school_id = entry_row.school_id
      AND transaction.posting_status = 'draft'
  ) THEN
    RAISE EXCEPTION 'A financial transaction draft is required before posting a journal entry';
  END IF;

  SELECT count(*), count(DISTINCT line.account_id),
         coalesce(sum(line.debit_amount), 0), coalesce(sum(line.credit_amount), 0)
    INTO line_count, account_count, debit_total, credit_total
  FROM public.journal_entry_lines AS line
  WHERE line.journal_entry_id = _journal_entry_id
    AND line.school_id = entry_row.school_id;

  IF line_count < 2 OR account_count < 2 OR debit_total <= 0 OR debit_total <> credit_total THEN
    RAISE EXCEPTION 'Journal entry must use at least two accounts and have equal debit and credit totals';
  END IF;
  IF EXISTS (
    SELECT 1
    FROM public.journal_entry_lines AS line
    JOIN public.chart_of_accounts AS account ON account.id = line.account_id
    WHERE line.journal_entry_id = _journal_entry_id
      AND (line.school_id <> entry_row.school_id OR account.school_id <> entry_row.school_id OR NOT account.is_active)
  ) THEN
    RAISE EXCEPTION 'Journal entry contains an inactive or cross-school account';
  END IF;

  UPDATE public.journal_entries
  SET status = 'posted', posted_by = auth.uid(), posted_at = now(), updated_at = now()
  WHERE id = _journal_entry_id
  RETURNING * INTO entry_row;

  RETURN entry_row;
END;
$$;

REVOKE ALL ON FUNCTION public.post_journal_entry(uuid) FROM PUBLIC;
GRANT EXECUTE ON FUNCTION public.post_journal_entry(uuid) TO authenticated, service_role;

CREATE OR REPLACE FUNCTION public.require_draft_journal_insert()
RETURNS trigger
LANGUAGE plpgsql
AS $$
BEGIN
  IF NEW.status <> 'draft' THEN
    RAISE EXCEPTION 'Journal entries must be created as drafts and posted through the financial transaction engine';
  END IF;
  RETURN NEW;
END;
$$;

CREATE TRIGGER trg_journal_entries_require_draft
  BEFORE INSERT ON public.journal_entries
  FOR EACH ROW EXECUTE FUNCTION public.require_draft_journal_insert();

CREATE OR REPLACE FUNCTION public.prevent_posted_journal_edit()
RETURNS trigger
LANGUAGE plpgsql
AS $$
BEGIN
  IF OLD.status IN ('posted', 'reversed') AND NEW.status = OLD.status
    AND OLD.financial_transaction_id IS NULL
    AND NEW.financial_transaction_id IS NOT NULL
    AND NEW.school_id IS NOT DISTINCT FROM OLD.school_id
    AND NEW.entry_number IS NOT DISTINCT FROM OLD.entry_number
    AND NEW.entry_date IS NOT DISTINCT FROM OLD.entry_date
    AND NEW.term_id IS NOT DISTINCT FROM OLD.term_id
    AND NEW.academic_year_id IS NOT DISTINCT FROM OLD.academic_year_id
    AND NEW.source IS NOT DISTINCT FROM OLD.source
    AND NEW.source_reference_id IS NOT DISTINCT FROM OLD.source_reference_id
    AND NEW.narration IS NOT DISTINCT FROM OLD.narration
    AND NEW.created_by IS NOT DISTINCT FROM OLD.created_by
    AND NEW.posted_by IS NOT DISTINCT FROM OLD.posted_by
    AND NEW.posted_at IS NOT DISTINCT FROM OLD.posted_at
    AND NEW.reversed_by_entry_id IS NOT DISTINCT FROM OLD.reversed_by_entry_id
    AND NEW.created_at IS NOT DISTINCT FROM OLD.created_at
    AND EXISTS (
      SELECT 1
      FROM public.financial_transactions AS transaction
      WHERE transaction.id = NEW.financial_transaction_id
        AND transaction.journal_entry_id = OLD.id
        AND transaction.school_id = OLD.school_id
    )
  THEN
    RETURN NEW;
  END IF;

  IF OLD.status IN ('posted', 'reversed') THEN
    IF OLD.status <> 'posted'
      OR NEW.status <> 'reversed'
      OR NEW.reversed_by_entry_id IS NULL
      OR NEW.school_id IS DISTINCT FROM OLD.school_id
      OR NEW.entry_number IS DISTINCT FROM OLD.entry_number
      OR NEW.entry_date IS DISTINCT FROM OLD.entry_date
      OR NEW.term_id IS DISTINCT FROM OLD.term_id
      OR NEW.academic_year_id IS DISTINCT FROM OLD.academic_year_id
      OR NEW.source IS DISTINCT FROM OLD.source
      OR NEW.source_reference_id IS DISTINCT FROM OLD.source_reference_id
      OR NEW.narration IS DISTINCT FROM OLD.narration
      OR NEW.created_by IS DISTINCT FROM OLD.created_by
      OR NEW.posted_by IS DISTINCT FROM OLD.posted_by
      OR NEW.posted_at IS DISTINCT FROM OLD.posted_at
      OR NEW.created_at IS DISTINCT FROM OLD.created_at
      OR NEW.financial_transaction_id IS DISTINCT FROM OLD.financial_transaction_id
      OR NOT EXISTS (
        SELECT 1
        FROM public.journal_entries AS reversal
        WHERE reversal.id = NEW.reversed_by_entry_id
          AND reversal.school_id = OLD.school_id
          AND reversal.source_reference_id = OLD.id
          AND reversal.status = 'posted'
      )
    THEN
      RAISE EXCEPTION 'Posted journal entries are immutable; create a posted reversal instead';
    END IF;
  END IF;
  RETURN NEW;
END;
$$;

CREATE OR REPLACE FUNCTION public.prevent_posted_line_edit()
RETURNS trigger
LANGUAGE plpgsql
AS $$
DECLARE
  journal_id uuid;
BEGIN
  journal_id := CASE WHEN TG_OP = 'DELETE' THEN OLD.journal_entry_id ELSE NEW.journal_entry_id END;
  IF EXISTS (
    SELECT 1
    FROM public.journal_entries
    WHERE id = journal_id AND status IN ('posted', 'reversed')
  ) THEN
    RAISE EXCEPTION 'Posted journal lines are immutable';
  END IF;
  IF TG_OP <> 'DELETE' AND NOT EXISTS (
    SELECT 1
    FROM public.journal_entries AS entry
    JOIN public.chart_of_accounts AS account ON account.id = NEW.account_id
    WHERE entry.id = NEW.journal_entry_id
      AND entry.school_id = NEW.school_id
      AND account.school_id = NEW.school_id
  ) THEN
    RAISE EXCEPTION 'Journal line, entry, and account must belong to the same school';
  END IF;
  RETURN CASE WHEN TG_OP = 'DELETE' THEN OLD ELSE NEW END;
END;
$$;

CREATE OR REPLACE FUNCTION public.prevent_financial_transaction_edit()
RETURNS trigger
LANGUAGE plpgsql
AS $$
BEGIN
  IF TG_OP = 'DELETE' THEN
    RAISE EXCEPTION 'Financial transactions cannot be deleted';
  END IF;
  IF OLD.posting_status = 'reversed'
    AND OLD.reversal_reference IS NULL
    AND NEW.reversal_reference IS NOT NULL
    AND NEW.school_id IS NOT DISTINCT FROM OLD.school_id
    AND NEW.transaction_reference IS NOT DISTINCT FROM OLD.transaction_reference
    AND NEW.source_module IS NOT DISTINCT FROM OLD.source_module
    AND NEW.source_record_id IS NOT DISTINCT FROM OLD.source_record_id
    AND NEW.transaction_date IS NOT DISTINCT FROM OLD.transaction_date
    AND NEW.description IS NOT DISTINCT FROM OLD.description
    AND NEW.amount IS NOT DISTINCT FROM OLD.amount
    AND NEW.payment_method IS NOT DISTINCT FROM OLD.payment_method
    AND NEW.created_by IS NOT DISTINCT FROM OLD.created_by
    AND NEW.approved_by IS NOT DISTINCT FROM OLD.approved_by
    AND NEW.posting_status IS NOT DISTINCT FROM OLD.posting_status
    AND NEW.journal_entry_id IS NOT DISTINCT FROM OLD.journal_entry_id
    AND NEW.created_at IS NOT DISTINCT FROM OLD.created_at
    AND EXISTS (
      SELECT 1
      FROM public.financial_transactions AS reversal
      JOIN public.journal_entries AS original_entry
        ON original_entry.id = OLD.journal_entry_id
        AND original_entry.status = 'reversed'
      JOIN public.journal_entries AS reversal_entry
        ON reversal_entry.id = reversal.journal_entry_id
        AND reversal_entry.source_reference_id = original_entry.id
        AND reversal_entry.status = 'posted'
      WHERE reversal.id = NEW.reversal_reference
        AND reversal.school_id = OLD.school_id
        AND reversal.posting_status = 'posted'
    )
  THEN
    RETURN NEW;
  END IF;
  IF OLD.posting_status IN ('posted', 'reversed')
    AND (
      OLD.posting_status <> 'posted'
      OR
      NEW.school_id IS DISTINCT FROM OLD.school_id
      OR NEW.transaction_reference IS DISTINCT FROM OLD.transaction_reference
      OR NEW.source_module IS DISTINCT FROM OLD.source_module
      OR NEW.source_record_id IS DISTINCT FROM OLD.source_record_id
      OR NEW.transaction_date IS DISTINCT FROM OLD.transaction_date
      OR NEW.description IS DISTINCT FROM OLD.description
      OR NEW.amount IS DISTINCT FROM OLD.amount
      OR NEW.payment_method IS DISTINCT FROM OLD.payment_method
      OR NEW.created_by IS DISTINCT FROM OLD.created_by
      OR NEW.approved_by IS DISTINCT FROM OLD.approved_by
      OR NEW.journal_entry_id IS DISTINCT FROM OLD.journal_entry_id
      OR NEW.created_at IS DISTINCT FROM OLD.created_at
      OR NEW.posting_status NOT IN ('posted', 'reversed')
      OR (
        NEW.posting_status = 'posted'
        AND NEW.reversal_reference IS DISTINCT FROM OLD.reversal_reference
      )
      OR (NEW.posting_status = 'reversed' AND NEW.reversal_reference IS NULL)
    )
  THEN
    RAISE EXCEPTION 'Posted financial transactions are immutable; create a reversal instead';
  END IF;
  RETURN NEW;
END;
$$;

CREATE TRIGGER trg_financial_transactions_immutable
  BEFORE UPDATE OR DELETE ON public.financial_transactions
  FOR EACH ROW EXECUTE FUNCTION public.prevent_financial_transaction_edit();

CREATE OR REPLACE FUNCTION public.post_financial_transaction(
  _school_id uuid,
  _source_module text,
  _source_record_id uuid,
  _transaction_date date,
  _description text,
  _payment_method text,
  _lines jsonb,
  _term_id uuid DEFAULT NULL
)
RETURNS uuid
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  transaction_id uuid;
  transaction_ref text;
  journal_id uuid;
  source_type text;
  entry_year_id uuid;
  line_count integer;
  valid_account_count integer;
  debit_total numeric;
  credit_total numeric;
  existing_transaction public.financial_transactions;
  transaction_amount numeric(14, 2);
BEGIN
  IF coalesce(auth.role(), '') <> 'service_role'
    AND (
      auth.uid() IS NULL
      OR NOT (
        public.has_school_role(_school_id, ARRAY['admin','accountant','principal','deputy']::public.app_role[])
        OR public.is_super_admin()
      )
    )
  THEN
    RAISE EXCEPTION 'You are not allowed to post financial transactions for this school';
  END IF;
  IF nullif(btrim(_source_module), '') IS NULL OR nullif(btrim(_description), '') IS NULL THEN
    RAISE EXCEPTION 'A source module and transaction description are required';
  END IF;
  IF jsonb_typeof(_lines) IS DISTINCT FROM 'array' THEN
    RAISE EXCEPTION 'Journal lines must be supplied as an array';
  END IF;

  SELECT count(*),
         coalesce(sum(line.debit), 0),
         coalesce(sum(line.credit), 0)
    INTO line_count, debit_total, credit_total
  FROM jsonb_to_recordset(_lines) AS line(
    account_code text,
    debit numeric,
    credit numeric,
    description text
  );
  IF line_count < 2 OR debit_total <= 0 OR debit_total <> credit_total THEN
    RAISE EXCEPTION 'Transaction journal must have at least two balanced lines';
  END IF;
  IF EXISTS (
    SELECT 1
    FROM jsonb_to_recordset(_lines) AS line(
      account_code text,
      debit numeric,
      credit numeric,
      description text
    )
    WHERE line.account_code IS NULL
      OR line.debit IS NULL
      OR line.credit IS NULL
      OR line.debit < 0
      OR line.credit < 0
      OR (line.debit = 0 AND line.credit = 0)
      OR (line.debit > 0 AND line.credit > 0)
  ) THEN
    RAISE EXCEPTION 'Each journal line must have a valid account and exactly one positive debit or credit';
  END IF;
  IF EXISTS (
    SELECT 1
    FROM jsonb_to_recordset(_lines) AS line(
      account_code text,
      debit numeric,
      credit numeric,
      description text
    )
    WHERE line.debit <> round(line.debit, 2)
      OR line.credit <> round(line.credit, 2)
  ) THEN
    RAISE EXCEPTION 'Financial amounts must be entered to two decimal places';
  END IF;

  SELECT count(*) INTO valid_account_count
  FROM jsonb_to_recordset(_lines) AS line(
    account_code text,
    debit numeric,
    credit numeric,
    description text
  )
  JOIN public.chart_of_accounts AS account
    ON account.school_id = _school_id
    AND account.account_code = line.account_code
    AND account.is_active;
  IF valid_account_count <> line_count THEN
    RAISE EXCEPTION 'Journal lines contain an unknown or inactive account code';
  END IF;

  IF EXISTS (
    SELECT 1 FROM public.financial_periods
    WHERE school_id = _school_id
      AND status = 'closed'
      AND coalesce(_transaction_date, current_date) BETWEEN start_date AND end_date
  ) THEN
    RAISE EXCEPTION 'The transaction date falls within a closed financial period';
  END IF;

  transaction_amount := debit_total;
  transaction_id := gen_random_uuid();
  transaction_ref := 'FTX-' || to_char(coalesce(_transaction_date, current_date), 'YYYY')
    || '-' || upper(substr(replace(transaction_id::text, '-', ''), 1, 12));
  INSERT INTO public.financial_transactions (
    id, school_id, transaction_reference, source_module, source_record_id,
    transaction_date, description, amount, payment_method, created_by, approved_by
  )
  VALUES (
    transaction_id, _school_id, transaction_ref, btrim(_source_module), _source_record_id,
    coalesce(_transaction_date, current_date), btrim(_description), transaction_amount,
    nullif(btrim(_payment_method), ''), auth.uid(), auth.uid()
  )
  ON CONFLICT (school_id, source_module, source_record_id)
    WHERE source_record_id IS NOT NULL
  DO NOTHING
  RETURNING id INTO transaction_id;

  IF transaction_id IS NULL THEN
    SELECT * INTO existing_transaction
    FROM public.financial_transactions
    WHERE school_id = _school_id
      AND source_module = btrim(_source_module)
      AND source_record_id = _source_record_id
    FOR UPDATE;
    IF existing_transaction.amount <> transaction_amount
      OR existing_transaction.transaction_date <> coalesce(_transaction_date, current_date)
      OR existing_transaction.description <> btrim(_description)
      OR existing_transaction.payment_method IS DISTINCT FROM nullif(btrim(_payment_method), '')
    THEN
      RAISE EXCEPTION 'The source record was already posted with different transaction values';
    END IF;
    IF existing_transaction.posting_status = 'posted' THEN
      RETURN existing_transaction.id;
    END IF;
    RAISE EXCEPTION 'A transaction already exists for this source record and is not posted';
  END IF;

  source_type := CASE btrim(_source_module)
    WHEN 'manual' THEN 'manual'
    WHEN 'fees_module' THEN 'fees_module'
    WHEN 'inventory_module' THEN 'inventory_module'
    WHEN 'payroll_module' THEN 'payroll_module'
    WHEN 'pocket_money_module' THEN 'pocket_money_module'
    WHEN 'expense_module' THEN 'expense_module'
    WHEN 'other_income_module' THEN 'other_income_module'
    WHEN 'transfer_module' THEN 'transfer_module'
    ELSE 'other'
  END;

  IF _term_id IS NOT NULL THEN
    SELECT academic_year_id INTO entry_year_id
    FROM public.terms
    WHERE id = _term_id AND school_id = _school_id;
    IF NOT FOUND THEN
      RAISE EXCEPTION 'The selected term does not belong to this school';
    END IF;
  END IF;

  INSERT INTO public.journal_entries (
    school_id, entry_number, entry_date, term_id, academic_year_id, source,
    source_reference_id, narration, status, created_by, financial_transaction_id
  )
  VALUES (
    _school_id,
    public.next_journal_entry_number(_school_id),
    coalesce(_transaction_date, current_date),
    _term_id,
    entry_year_id,
    source_type,
    _source_record_id,
    btrim(_description),
    'draft',
    auth.uid(),
    transaction_id
  )
  RETURNING id INTO journal_id;

  INSERT INTO public.journal_entry_lines (
    school_id, journal_entry_id, account_id, debit_amount, credit_amount, description
  )
  SELECT
    _school_id,
    journal_id,
    account.id,
    line.debit,
    line.credit,
    nullif(line.description, '')
  FROM jsonb_to_recordset(_lines) AS line(
    account_code text,
    debit numeric,
    credit numeric,
    description text
  )
  JOIN public.chart_of_accounts AS account
    ON account.school_id = _school_id
    AND account.account_code = line.account_code
    AND account.is_active;

  PERFORM public.post_journal_entry(journal_id);

  UPDATE public.financial_transactions
  SET posting_status = 'posted', journal_entry_id = journal_id
  WHERE id = transaction_id;

  RETURN transaction_id;
END;
$$;

REVOKE ALL ON FUNCTION public.post_financial_transaction(uuid, text, uuid, date, text, text, jsonb, uuid) FROM PUBLIC;
GRANT EXECUTE ON FUNCTION public.post_financial_transaction(uuid, text, uuid, date, text, text, jsonb, uuid)
  TO authenticated, service_role;

CREATE OR REPLACE FUNCTION public.reverse_journal_entry(
  _journal_entry_id uuid,
  _narration text DEFAULT NULL
)
RETURNS public.journal_entries
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  original public.journal_entries;
  original_transaction public.financial_transactions;
  reversal public.journal_entries;
  reversal_transaction_id uuid := gen_random_uuid();
  reversal_reference text;
  reversal_amount numeric(14, 2);
BEGIN
  SELECT * INTO original
  FROM public.journal_entries
  WHERE id = _journal_entry_id
  FOR UPDATE;

  IF original.id IS NULL THEN
    RAISE EXCEPTION 'Journal entry not found';
  END IF;
  IF coalesce(auth.role(), '') <> 'service_role'
    AND (
      auth.uid() IS NULL
      OR NOT (
        public.has_school_role(original.school_id, ARRAY['admin','accountant','principal','deputy']::public.app_role[])
        OR public.is_super_admin()
      )
    )
  THEN
    RAISE EXCEPTION 'You are not allowed to reverse journal entries for this school';
  END IF;
  IF original.status <> 'posted' OR original.reversed_by_entry_id IS NOT NULL THEN
    RAISE EXCEPTION 'Only unreversed posted entries can be reversed';
  END IF;
  IF nullif(btrim(coalesce(_narration, '')), '') IS NULL
    AND _narration IS NOT NULL
  THEN
    RAISE EXCEPTION 'A reversal narration cannot be empty';
  END IF;

  SELECT * INTO original_transaction
  FROM public.financial_transactions
  WHERE id = original.financial_transaction_id
  FOR UPDATE;

  IF coalesce(auth.role(), '') <> 'service_role' AND EXISTS (
    SELECT 1
    FROM public.financial_periods
    WHERE school_id = original.school_id
      AND status = 'closed'
      AND current_date BETWEEN start_date AND end_date
  ) THEN
    RAISE EXCEPTION 'The current financial period is closed';
  END IF;

  SELECT coalesce(sum(debit_amount), 0)::numeric(14, 2)
    INTO reversal_amount
  FROM public.journal_entry_lines
  WHERE journal_entry_id = original.id;
  IF reversal_amount <= 0 THEN
    RAISE EXCEPTION 'The original journal entry has no posted amount';
  END IF;

  reversal_reference := 'FTX-' || to_char(current_date, 'YYYY')
    || '-' || upper(substr(replace(reversal_transaction_id::text, '-', ''), 1, 12));
  INSERT INTO public.financial_transactions (
    id, school_id, transaction_reference, source_module, source_record_id,
    transaction_date, description, amount, payment_method, created_by, approved_by,
    posting_status, reversal_reference
  )
  VALUES (
    reversal_transaction_id,
    original.school_id,
    reversal_reference,
    'reversal',
    coalesce(original_transaction.id, original.id),
    current_date,
    coalesce(nullif(btrim(_narration), ''), 'Reversal of ' || original.entry_number),
    reversal_amount,
    original_transaction.payment_method,
    auth.uid(),
    auth.uid(),
    'draft',
    original_transaction.id
  );

  INSERT INTO public.journal_entries (
    school_id, entry_number, entry_date, term_id, academic_year_id, source,
    source_reference_id, narration, status, created_by, financial_transaction_id
  )
  VALUES (
    original.school_id,
    public.next_journal_entry_number(original.school_id),
    current_date,
    original.term_id,
    original.academic_year_id,
    'other',
    original.id,
    coalesce(nullif(btrim(_narration), ''), 'Reversal of ' || original.entry_number),
    'draft',
    auth.uid(),
    reversal_transaction_id
  )
  RETURNING * INTO reversal;

  INSERT INTO public.journal_entry_lines (
    school_id, journal_entry_id, account_id, debit_amount, credit_amount, description
  )
  SELECT
    line.school_id,
    reversal.id,
    line.account_id,
    line.credit_amount,
    line.debit_amount,
    'Reversal of ' || original.entry_number
  FROM public.journal_entry_lines AS line
  WHERE line.journal_entry_id = original.id;

  PERFORM public.post_journal_entry(reversal.id);

  UPDATE public.financial_transactions
  SET posting_status = 'posted', journal_entry_id = reversal.id
  WHERE id = reversal_transaction_id;

  UPDATE public.journal_entries
  SET status = 'reversed',
      reversed_by_entry_id = reversal.id,
      updated_at = now()
  WHERE id = original.id;

  IF original_transaction.id IS NOT NULL THEN
    UPDATE public.financial_transactions
    SET posting_status = 'reversed', reversal_reference = reversal_transaction_id
    WHERE id = original_transaction.id;
  END IF;

  RETURN reversal;
END;
$$;

REVOKE ALL ON FUNCTION public.reverse_journal_entry(uuid, text) FROM PUBLIC;
GRANT EXECUTE ON FUNCTION public.reverse_journal_entry(uuid, text) TO authenticated, service_role;

INSERT INTO public.financial_transactions (
  school_id, transaction_reference, source_module, source_record_id, transaction_date,
  description, amount, created_by, approved_by, posting_status, journal_entry_id
)
SELECT
  entry.school_id,
  'FTX-' || to_char(entry.entry_date, 'YYYY') || '-'
    || upper(substr(replace(entry.id::text, '-', ''), 1, 12)),
  CASE
    WHEN entry.source = 'other'
      AND EXISTS (
        SELECT 1
        FROM public.journal_entries AS original
        WHERE original.id = entry.source_reference_id
          AND original.status = 'reversed'
      )
    THEN 'legacy_reversal'
    ELSE entry.source
  END,
  CASE
    WHEN entry.source = 'other'
      AND EXISTS (
        SELECT 1
        FROM public.journal_entries AS original
        WHERE original.id = entry.source_reference_id
          AND original.status = 'reversed'
      )
    THEN entry.id
    ELSE coalesce(entry.source_reference_id, entry.id)
  END,
  entry.entry_date,
  entry.narration,
  totals.debit_total::numeric(14, 2),
  entry.created_by,
  entry.posted_by,
  entry.status,
  entry.id
FROM public.journal_entries AS entry
CROSS JOIN LATERAL (
  SELECT coalesce(sum(line.debit_amount), 0) AS debit_total
  FROM public.journal_entry_lines AS line
  WHERE line.journal_entry_id = entry.id
) AS totals
WHERE entry.status IN ('posted', 'reversed')
  AND totals.debit_total > 0
ON CONFLICT DO NOTHING;

UPDATE public.journal_entries AS entry
SET financial_transaction_id = transaction.id
FROM public.financial_transactions AS transaction
WHERE transaction.journal_entry_id = entry.id
  AND entry.financial_transaction_id IS NULL;

UPDATE public.financial_transactions AS original
SET reversal_reference = reversal.id
FROM public.journal_entries AS original_entry
JOIN public.journal_entries AS reversal_entry
  ON reversal_entry.source_reference_id = original_entry.id
  AND reversal_entry.status = 'posted'
JOIN public.financial_transactions AS reversal
  ON reversal.journal_entry_id = reversal_entry.id
  AND reversal.posting_status = 'posted'
WHERE original.journal_entry_id = original_entry.id
  AND original.posting_status = 'reversed'
  AND original.reversal_reference IS NULL
  AND original_entry.status = 'reversed';

DO $$
DECLARE
  source_row record;
BEGIN
  PERFORM set_config('request.jwt.claim.role', 'service_role', true);

  FOR source_row IN
    SELECT transaction.journal_entry_id
    FROM public.payments AS payment
    JOIN public.financial_transactions AS transaction
      ON transaction.school_id = payment.school_id
      AND transaction.source_module = 'fees_module'
      AND transaction.source_record_id = payment.id
      AND transaction.posting_status = 'posted'
    WHERE payment.is_reversed
  LOOP
    PERFORM public.reverse_journal_entry(
      source_row.journal_entry_id,
      'Migration reversal for receipt'
    );
  END LOOP;

  FOR source_row IN
    SELECT transaction.journal_entry_id
    FROM public.invoices AS invoice
    JOIN public.financial_transactions AS transaction
      ON transaction.school_id = invoice.school_id
      AND transaction.source_module = 'fees_module'
      AND transaction.source_record_id = invoice.id
      AND transaction.posting_status = 'posted'
    WHERE invoice.status = 'void'
  LOOP
    PERFORM public.reverse_journal_entry(
      source_row.journal_entry_id,
      'Migration reversal for void invoice'
    );
  END LOOP;
END;
$$;

CREATE OR REPLACE FUNCTION public.create_finance_journal_entry(
  _school_id uuid,
  _source text,
  _source_reference_id uuid,
  _entry_date date,
  _term_id uuid,
  _narration text,
  _debit_code text,
  _credit_code text,
  _amount numeric
)
RETURNS uuid
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  transaction_id uuid;
  debit_code text;
  credit_code text;
  term_opening_date date;
BEGIN
  IF coalesce(_amount, 0) <= 0 THEN
    RETURN NULL;
  END IF;

  PERFORM public.seed_school_chart_of_accounts(_school_id);

  debit_code := CASE _debit_code
    WHEN '1100' THEN '1140'
    WHEN '1200' THEN '1210'
    WHEN '1300' THEN '1310'
    WHEN '2100' THEN '2110'
    ELSE _debit_code
  END;
  credit_code := CASE _credit_code
    WHEN '1100' THEN '1140'
    WHEN '1200' THEN '1210'
    WHEN '1300' THEN '1310'
    WHEN '2100' THEN '2110'
    ELSE _credit_code
  END;

  IF _source = 'fees_module' AND _source_reference_id IS NOT NULL THEN
    SELECT term.opening_date INTO term_opening_date
    FROM public.invoices AS invoice
    JOIN public.terms AS term ON term.id = invoice.term_id
    WHERE invoice.id = _source_reference_id
      AND invoice.school_id = _school_id;
    IF term_opening_date > coalesce(_entry_date, current_date) THEN
      credit_code := '2210';
    END IF;
  END IF;

  transaction_id := public.post_financial_transaction(
    _school_id,
    _source,
    _source_reference_id,
    _entry_date,
    _narration,
    NULL,
    jsonb_build_array(
      jsonb_build_object('account_code', debit_code, 'debit', _amount, 'credit', 0, 'description', _narration),
      jsonb_build_object('account_code', credit_code, 'debit', 0, 'credit', _amount, 'description', _narration)
    ),
    _term_id
  );

  RETURN (
    SELECT journal_entry_id
    FROM public.financial_transactions
    WHERE id = transaction_id AND school_id = _school_id
  );
END;
$$;

CREATE OR REPLACE FUNCTION public.auto_post_payment_to_journal()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  cash_account_code text;
  receivable_amount numeric(14, 2);
  deferred_amount numeric(14, 2);
  outstanding_amount numeric(14, 2);
  lines jsonb;
BEGIN
  PERFORM public.seed_school_chart_of_accounts(NEW.school_id);

  cash_account_code := CASE NEW.method
    WHEN 'mpesa' THEN '1130'
    WHEN 'cash' THEN '1110'
    WHEN 'cheque' THEN '1140'
    WHEN 'waiver' THEN '6200'
    ELSE '1150'
  END;

  SELECT greatest(
    coalesce((SELECT sum(invoice.total)
      FROM public.invoices AS invoice
      WHERE invoice.school_id = NEW.school_id
        AND invoice.learner_id = NEW.learner_id
        AND invoice.status = 'issued'), 0)
    - coalesce((SELECT sum(payment.amount)
      FROM public.payments AS payment
      WHERE payment.school_id = NEW.school_id
        AND payment.learner_id = NEW.learner_id
        AND payment.id <> NEW.id
        AND NOT payment.is_reversed), 0),
    0
  )::numeric(14, 2)
  INTO outstanding_amount;

  IF NEW.method = 'waiver' AND NEW.amount > outstanding_amount THEN
    RAISE EXCEPTION 'A fee waiver cannot exceed the learner''s outstanding fee balance';
  END IF;

  receivable_amount := least(NEW.amount, outstanding_amount);
  deferred_amount := NEW.amount - receivable_amount;

  IF NEW.method = 'waiver' THEN
    lines := jsonb_build_array(
      jsonb_build_object('account_code', '6200', 'debit', NEW.amount, 'credit', 0,
        'description', 'Fee waiver ' || NEW.receipt_number),
      jsonb_build_object('account_code', '1210', 'debit', 0, 'credit', NEW.amount,
        'description', 'Fee waiver ' || NEW.receipt_number)
    );
  ELSE
    lines := jsonb_build_array(
      jsonb_build_object('account_code', cash_account_code, 'debit', NEW.amount, 'credit', 0,
        'description', 'Receipt ' || NEW.receipt_number)
    );
    IF receivable_amount > 0 THEN
      lines := lines || jsonb_build_array(
        jsonb_build_object('account_code', '1210', 'debit', 0, 'credit', receivable_amount,
          'description', 'Fee payment ' || NEW.receipt_number)
      );
    END IF;
    IF deferred_amount > 0 THEN
      lines := lines || jsonb_build_array(
        jsonb_build_object('account_code', '2210', 'debit', 0, 'credit', deferred_amount,
          'description', 'Advance fee payment ' || NEW.receipt_number)
      );
    END IF;
  END IF;

  PERFORM public.post_financial_transaction(
    NEW.school_id,
    'fees_module',
    NEW.id,
    NEW.paid_at::date,
    'Receipt ' || NEW.receipt_number || ' (' || NEW.method || ')',
    NEW.method,
    lines,
    NEW.term_id
  );
  RETURN NEW;
END;
$$;

CREATE OR REPLACE FUNCTION public.recognize_earned_school_fees(
  _school_id uuid,
  _earned_through date DEFAULT current_date
)
RETURNS integer
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  invoice_row record;
  recognized_count integer := 0;
BEGIN
  IF coalesce(auth.role(), '') <> 'service_role'
    AND (
      auth.uid() IS NULL
      OR NOT (
        public.has_school_role(_school_id, ARRAY['admin','accountant','principal','deputy']::public.app_role[])
        OR public.is_super_admin()
      )
    )
  THEN
    RAISE EXCEPTION 'You are not allowed to recognize school fee income for this school';
  END IF;
  IF coalesce(_earned_through, current_date) > current_date THEN
    RAISE EXCEPTION 'School fee income cannot be recognized before the service period begins';
  END IF;

  FOR invoice_row IN
    SELECT invoice.id, invoice.total, invoice.term_id, invoice.issue_date
    FROM public.invoices AS invoice
    JOIN public.terms AS term ON term.id = invoice.term_id
    JOIN public.financial_transactions AS transaction
      ON transaction.school_id = invoice.school_id
      AND transaction.source_module = 'fees_module'
      AND transaction.source_record_id = invoice.id
      AND transaction.posting_status = 'posted'
    JOIN public.journal_entry_lines AS line
      ON line.journal_entry_id = transaction.journal_entry_id
      AND line.credit_amount > 0
    JOIN public.chart_of_accounts AS account
      ON account.id = line.account_id AND account.account_code = '2210'
    WHERE invoice.school_id = _school_id
      AND invoice.status = 'issued'
      AND term.opening_date <= coalesce(_earned_through, current_date)
      AND NOT EXISTS (
        SELECT 1
        FROM public.financial_transactions AS recognition
        WHERE recognition.school_id = invoice.school_id
          AND recognition.source_module = 'fee_recognition'
          AND recognition.source_record_id = invoice.id
      )
    GROUP BY invoice.id, invoice.total, invoice.term_id, invoice.issue_date
  LOOP
    PERFORM public.post_financial_transaction(
      _school_id,
      'fee_recognition',
      invoice_row.id,
      coalesce(_earned_through, current_date),
      'Recognize earned fees for invoice ' || invoice_row.id,
      NULL,
      jsonb_build_array(
        jsonb_build_object('account_code', '2210', 'debit', invoice_row.total,
          'credit', 0, 'description', 'Release deferred school fees'),
        jsonb_build_object('account_code', '4100', 'debit', 0,
          'credit', invoice_row.total, 'description', 'Recognize earned school fee income')
      ),
      invoice_row.term_id
    );
    recognized_count := recognized_count + 1;
  END LOOP;

  FOR invoice_row IN
    SELECT payment.id, payment.receipt_number, payment.term_id,
      sum(line.credit_amount)::numeric(14, 2) AS deferred_amount
    FROM public.payments AS payment
    JOIN public.terms AS term
      ON term.id = payment.term_id
      AND term.school_id = payment.school_id
    JOIN public.financial_transactions AS transaction
      ON transaction.school_id = payment.school_id
      AND transaction.source_module = 'fees_module'
      AND transaction.source_record_id = payment.id
      AND transaction.posting_status = 'posted'
    JOIN public.journal_entry_lines AS line
      ON line.journal_entry_id = transaction.journal_entry_id
      AND line.credit_amount > 0
    JOIN public.chart_of_accounts AS account
      ON account.id = line.account_id
      AND account.account_code = '2210'
    WHERE payment.school_id = _school_id
      AND NOT payment.is_reversed
      AND term.opening_date <= coalesce(_earned_through, current_date)
      AND NOT EXISTS (
        SELECT 1
        FROM public.financial_transactions AS recognition
        WHERE recognition.school_id = payment.school_id
          AND recognition.source_module = 'fee_advance_recognition'
          AND recognition.source_record_id = payment.id
      )
    GROUP BY payment.id, payment.receipt_number, payment.term_id
  LOOP
    PERFORM public.post_financial_transaction(
      _school_id,
      'fee_advance_recognition',
      invoice_row.id,
      coalesce(_earned_through, current_date),
      'Recognize advance fee receipt ' || invoice_row.receipt_number,
      NULL,
      jsonb_build_array(
        jsonb_build_object('account_code', '2210', 'debit', invoice_row.deferred_amount,
          'credit', 0, 'description', 'Release deferred school fees'),
        jsonb_build_object('account_code', '4100', 'debit', 0,
          'credit', invoice_row.deferred_amount, 'description', 'Recognize earned school fee income')
      ),
      invoice_row.term_id
    );
    recognized_count := recognized_count + 1;
  END LOOP;

  RETURN recognized_count;
END;
$$;

REVOKE ALL ON FUNCTION public.recognize_earned_school_fees(uuid, date) FROM PUBLIC;
GRANT EXECUTE ON FUNCTION public.recognize_earned_school_fees(uuid, date) TO authenticated, service_role;