import { supabase } from "@/lib/supabase";

type JournalLine = {
  accountId: string;
  debit: number;
  credit: number;
  description?: string;
};

export async function postJournalEntry(input: {
  schoolId: string;
  source: "manual" | "fees_module" | "inventory_module" | "payroll_module" | "other";
  sourceReferenceId?: string;
  narration: string;
  entryDate?: string;
  termId?: string;
  academicYearId?: string;
  lines: JournalLine[];
}) {
  const isCentAmount = (amount: number) =>
    Number.isFinite(amount) && Math.abs(amount * 100 - Math.round(amount * 100)) < 1e-8;
  if (
    input.lines.some(
      (line) =>
        !isCentAmount(line.debit) ||
        !isCentAmount(line.credit) ||
        line.debit < 0 ||
        line.credit < 0 ||
        (line.debit === 0) === (line.credit === 0),
    )
  ) {
    throw new Error(
      "Each journal line must contain one non-negative amount to two decimal places.",
    );
  }

  const debit = input.lines.reduce((sum, line) => sum + line.debit, 0);
  const credit = input.lines.reduce((sum, line) => sum + line.credit, 0);
  if (!input.narration.trim()) throw new Error("A journal narration is required.");
  if (
    input.lines.length < 2 ||
    new Set(input.lines.map((line) => line.accountId)).size < 2 ||
    debit <= 0 ||
    Math.round(debit * 100) !== Math.round(credit * 100)
  ) {
    throw new Error("Journal entry must have equal debit and credit totals.");
  }

  const accountIds = [...new Set(input.lines.map((line) => line.accountId))];
  const { data: accounts, error: accountsError } = await supabase
    .from("chart_of_accounts")
    .select("id, account_code")
    .eq("school_id", input.schoolId)
    .in("id", accountIds);
  if (accountsError) throw accountsError;
  const accountCodes = new Map(
    (accounts ?? []).map((account) => [account.id, account.account_code]),
  );
  if (accountCodes.size !== accountIds.length) {
    throw new Error("Journal entry contains an account that does not belong to this school.");
  }
  const transactionLines = input.lines.map((line) => {
    const accountCode = accountCodes.get(line.accountId);
    if (!accountCode) {
      throw new Error("Journal entry contains an account that does not belong to this school.");
    }
    return {
      account_code: accountCode,
      debit: line.debit,
      credit: line.credit,
      description: line.description ?? input.narration.trim(),
    };
  });

  const { data: transactionId, error: postError } = await supabase.rpc(
    "post_financial_transaction",
    {
      _school_id: input.schoolId,
      _source_module: input.source,
      _source_record_id: input.sourceReferenceId ?? null,
      _transaction_date: input.entryDate ?? new Date().toISOString().slice(0, 10),
      _description: input.narration.trim(),
      _payment_method: null,
      _lines: transactionLines,
      _term_id: input.termId ?? null,
    },
  );
  if (postError) throw postError;

  const { data: entry, error: entryError } = await supabase
    .from("journal_entries")
    .select("*")
    .eq("school_id", input.schoolId)
    .eq("financial_transaction_id", transactionId)
    .single();
  if (entryError) throw entryError;
  return entry;
}
