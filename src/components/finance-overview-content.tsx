import {
  BarChart3,
  ChevronLeft,
  ChevronRight,
  Coins,
  FileText,
  GraduationCap,
  Users,
  Wallet,
} from "lucide-react";
import { useState } from "react";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { formatKES } from "@/lib/format";

const TABLE_PAGE_SIZE = 5;

type FeeBreakdownRow = {
  key: string;
  label: string;
  learners: number;
  billed: number;
  received: number;
  overpayment: number;
};

type OverpaidLearner = {
  id: string;
  name: string;
  admission_number: string | null;
  grade: string;
  stream: string;
  billed: number;
  received: number;
  overpayment: number;
};

export function FinanceOverviewContent({
  totals,
  feeBreakdown,
}: {
  totals: { billed: number; received: number; outstanding: number };
  feeBreakdown: {
    byGrade: FeeBreakdownRow[];
    byStream: FeeBreakdownRow[];
    overpaidLearners: OverpaidLearner[];
    overpayment: number;
  };
}) {
  const [gradePage, setGradePage] = useState(1);
  const [streamPage, setStreamPage] = useState(1);
  const [overpaidPage, setOverpaidPage] = useState(1);
  const gradePageCount = Math.max(1, Math.ceil(feeBreakdown.byGrade.length / TABLE_PAGE_SIZE));
  const streamPageCount = Math.max(1, Math.ceil(feeBreakdown.byStream.length / TABLE_PAGE_SIZE));
  const overpaidPageCount = Math.max(
    1,
    Math.ceil(feeBreakdown.overpaidLearners.length / TABLE_PAGE_SIZE),
  );
  const currentGradePage = Math.min(gradePage, gradePageCount);
  const currentStreamPage = Math.min(streamPage, streamPageCount);
  const currentOverpaidPage = Math.min(overpaidPage, overpaidPageCount);
  const visibleGradeRows = getPageRows(feeBreakdown.byGrade, currentGradePage);
  const visibleStreamRows = getPageRows(feeBreakdown.byStream, currentStreamPage);
  const visibleOverpaidLearners = getPageRows(feeBreakdown.overpaidLearners, currentOverpaidPage);

  return (
    <>
      <div className="mb-6 grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
        {[
          {
            label: "Total billed",
            value: totals.billed,
            icon: FileText,
            hint: "Fees invoiced to learners",
            iconStyle: "bg-blue-50 text-blue-700 dark:bg-blue-950/50 dark:text-blue-300",
            accent: "bg-blue-500",
          },
          {
            label: "Total received",
            value: totals.received,
            icon: Wallet,
            hint: "Payments recorded",
            iconStyle:
              "bg-emerald-50 text-emerald-700 dark:bg-emerald-950/50 dark:text-emerald-300",
            accent: "bg-emerald-500",
          },
          {
            label: "Outstanding balance",
            value: totals.outstanding,
            icon: Coins,
            hint: "Remaining after payments",
            iconStyle: "bg-amber-50 text-amber-700 dark:bg-amber-950/50 dark:text-amber-300",
            accent: "bg-amber-500",
          },
        ].map((item) => (
          <Card
            key={item.label}
            className="relative overflow-hidden border-slate-200 bg-white shadow-sm transition-shadow hover:shadow-md dark:border-slate-800 dark:bg-slate-900"
          >
            <div className={`absolute inset-x-0 top-0 h-1 ${item.accent}`} />
            <CardContent className="flex min-h-32 items-start justify-between gap-4 p-5">
              <div className="min-w-0">
                <p className="text-xs font-semibold uppercase tracking-[0.12em] text-slate-500 dark:text-slate-400">
                  {item.label}
                </p>
                <p className="mt-2 break-words text-xl font-bold tracking-tight text-slate-950 tabular-nums dark:text-white sm:text-2xl">
                  {formatKES(item.value)}
                </p>
                <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">{item.hint}</p>
              </div>
              <div
                className={`grid size-11 shrink-0 place-items-center rounded-xl ${item.iconStyle}`}
              >
                <item.icon className="size-5" />
              </div>
            </CardContent>
          </Card>
        ))}
      </div>

      <Card className="mb-6 overflow-hidden border-slate-200 shadow-sm dark:border-slate-800">
        <CardHeader className="flex flex-col gap-4 border-b bg-gradient-to-r from-blue-50/80 via-white to-emerald-50/50 sm:flex-row sm:items-center sm:justify-between dark:from-blue-950/30 dark:via-slate-900 dark:to-emerald-950/20">
          <div className="flex items-start gap-3">
            <div className="grid size-11 shrink-0 place-items-center rounded-xl bg-blue-100 text-blue-700 ring-1 ring-blue-200 dark:bg-blue-900/50 dark:text-blue-300 dark:ring-blue-800">
              <BarChart3 className="size-5" />
            </div>
            <div>
              <p className="mb-1 text-[10px] font-bold uppercase tracking-[0.16em] text-blue-700 dark:text-blue-300">
                Collection analytics
              </p>
              <CardTitle className="text-lg font-bold tracking-tight">
                Fee collection breakdown
              </CardTitle>
              <p className="mt-1 max-w-2xl text-sm text-slate-600 dark:text-slate-300">
                Billed and received amounts grouped by each learner&apos;s current placement.
              </p>
            </div>
          </div>
          <div className="flex shrink-0 items-center gap-3 rounded-xl border border-amber-300 bg-amber-50 px-4 py-2.5 shadow-sm dark:border-amber-800 dark:bg-amber-950/40">
            <div className="grid size-9 place-items-center rounded-lg bg-amber-200/70 text-amber-800 dark:bg-amber-900/70 dark:text-amber-200">
              <Coins className="size-4" />
            </div>
            <div>
              <p className="text-[10px] font-bold uppercase tracking-wider text-amber-800 dark:text-amber-300">
                Overpayment
              </p>
              <p className="text-base font-extrabold tabular-nums text-amber-950 dark:text-amber-100">
                {formatKES(feeBreakdown.overpayment)}
              </p>
            </div>
          </div>
        </CardHeader>
        <CardContent className="grid gap-6 p-4 sm:p-6">
          {[
            {
              title: "Per grade",
              allRows: feeBreakdown.byGrade,
              rows: visibleGradeRows,
              page: currentGradePage,
              onPageChange: setGradePage,
              icon: GraduationCap,
              panelClass: "border-blue-200 dark:border-blue-900/60",
              iconClass: "bg-blue-100 text-blue-700 dark:bg-blue-900/60 dark:text-blue-300",
              headerClass: "bg-blue-50/80 dark:bg-blue-950/40",
            },
            {
              title: "Per stream",
              allRows: feeBreakdown.byStream,
              rows: visibleStreamRows,
              page: currentStreamPage,
              onPageChange: setStreamPage,
              icon: Users,
              panelClass: "border-violet-200 dark:border-violet-900/60",
              iconClass: "bg-violet-100 text-violet-700 dark:bg-violet-900/60 dark:text-violet-300",
              headerClass: "bg-violet-50/80 dark:bg-violet-950/40",
            },
          ].map(
            ({
              title,
              allRows,
              rows,
              page,
              onPageChange,
              icon: SectionIcon,
              panelClass,
              iconClass,
              headerClass,
            }) => (
              <div
                key={title}
                className={`min-w-0 overflow-hidden rounded-2xl border ${panelClass}`}
              >
                <div className={`flex items-center justify-between gap-3 px-4 py-3 ${headerClass}`}>
                  <h3 className="flex items-center gap-2 text-sm font-bold text-slate-800 dark:text-slate-100">
                    <span className={`grid size-8 place-items-center rounded-lg ${iconClass}`}>
                      <SectionIcon className="size-4" />
                    </span>
                    {title}
                  </h3>
                  <span className="rounded-full bg-white/80 px-2.5 py-1 text-[10px] font-semibold text-slate-600 shadow-sm dark:bg-slate-900/70 dark:text-slate-300">
                    {allRows.length} groups
                  </span>
                </div>
                <div className="overflow-x-auto bg-white dark:bg-slate-950/30">
                  <Table className="min-w-[620px]">
                    <TableHeader className="bg-slate-50/80 dark:bg-slate-900/70">
                      <TableRow className="hover:bg-transparent">
                        <TableHead className="text-xs font-semibold uppercase tracking-wide">
                          {title.replace("Per ", "")}
                        </TableHead>
                        <TableHead className="text-right text-xs font-semibold uppercase tracking-wide">
                          Learners
                        </TableHead>
                        <TableHead className="text-right text-xs font-semibold uppercase tracking-wide">
                          Billed
                        </TableHead>
                        <TableHead className="text-right text-xs font-semibold uppercase tracking-wide">
                          Received
                        </TableHead>
                        <TableHead className="text-right text-xs font-semibold uppercase tracking-wide">
                          Overpaid
                        </TableHead>
                      </TableRow>
                    </TableHeader>
                    <TableBody>
                      {allRows.length === 0 ? (
                        <TableRow>
                          <TableCell
                            colSpan={5}
                            className="py-8 text-center text-sm text-muted-foreground"
                          >
                            No fee data yet.
                          </TableCell>
                        </TableRow>
                      ) : (
                        rows.map((row) => (
                          <TableRow
                            key={row.key}
                            className="odd:bg-slate-50/60 transition-colors hover:bg-blue-50/60 dark:odd:bg-slate-900/30 dark:hover:bg-slate-900/60"
                          >
                            <TableCell className="font-semibold text-slate-800 dark:text-slate-100">
                              {row.label}
                            </TableCell>
                            <TableCell className="text-right tabular-nums">
                              {row.learners}
                            </TableCell>
                            <TableCell className="whitespace-nowrap text-right tabular-nums">
                              {formatKES(row.billed)}
                            </TableCell>
                            <TableCell className="whitespace-nowrap text-right tabular-nums">
                              {formatKES(row.received)}
                            </TableCell>
                            <TableCell className="whitespace-nowrap text-right font-medium tabular-nums text-amber-700 dark:text-amber-400">
                              {formatKES(row.overpayment)}
                            </TableCell>
                          </TableRow>
                        ))
                      )}
                    </TableBody>
                  </Table>
                </div>
                <TablePagination
                  page={page}
                  total={allRows.length}
                  pageSize={TABLE_PAGE_SIZE}
                  onPageChange={onPageChange}
                />
              </div>
            ),
          )}
        </CardContent>
      </Card>

      <Card className="mb-6 overflow-hidden border-slate-200 shadow-sm dark:border-slate-800">
        <CardHeader className="flex flex-col gap-4 border-b bg-slate-50/80 sm:flex-row sm:items-center sm:justify-between dark:bg-slate-900/70">
          <div>
            <CardTitle className="text-lg font-bold tracking-tight">
              Students with overpayments
            </CardTitle>
            <p className="mt-1 max-w-2xl text-sm text-muted-foreground">
              These learners have paid more than their billed fees and are ready for return.
            </p>
          </div>
          <div className="flex shrink-0 items-center gap-3 rounded-xl border border-emerald-200 bg-emerald-50 px-4 py-2.5 dark:border-emerald-900/60 dark:bg-emerald-950/20">
            <div className="grid size-9 place-items-center rounded-lg bg-emerald-100 text-emerald-700 dark:bg-emerald-900/50 dark:text-emerald-300">
              <Wallet className="size-4" />
            </div>
            <div>
              <p className="text-xs font-medium text-emerald-700 dark:text-emerald-400">
                Returnable
              </p>
              <p className="font-bold tabular-nums text-emerald-900 dark:text-emerald-200">
                {formatKES(feeBreakdown.overpayment)}
              </p>
            </div>
          </div>
        </CardHeader>
        <CardContent className="p-4 sm:p-6">
          {feeBreakdown.overpaidLearners.length === 0 ? (
            <div className="rounded-xl border border-dashed border-slate-300 bg-slate-50/60 px-4 py-10 text-center text-sm text-slate-600 dark:border-slate-700 dark:bg-slate-900/40 dark:text-slate-300">
              No learners have paid more than their billed fees.
            </div>
          ) : (
            <div className="overflow-x-auto rounded-xl border border-slate-200 bg-white dark:border-slate-800 dark:bg-slate-950/30">
              <Table className="min-w-[850px]">
                <TableHeader className="bg-slate-50 dark:bg-slate-900">
                  <TableRow className="hover:bg-transparent">
                    <TableHead className="text-xs font-semibold uppercase tracking-wide">
                      Student
                    </TableHead>
                    <TableHead className="text-xs font-semibold uppercase tracking-wide">
                      Admission
                    </TableHead>
                    <TableHead className="text-xs font-semibold uppercase tracking-wide">
                      Grade
                    </TableHead>
                    <TableHead className="text-xs font-semibold uppercase tracking-wide">
                      Stream
                    </TableHead>
                    <TableHead className="text-right text-xs font-semibold uppercase tracking-wide">
                      Billed
                    </TableHead>
                    <TableHead className="text-right text-xs font-semibold uppercase tracking-wide">
                      Paid
                    </TableHead>
                    <TableHead className="text-right text-xs font-semibold uppercase tracking-wide">
                      Refund due
                    </TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {visibleOverpaidLearners.map((learner) => (
                    <TableRow
                      key={learner.id}
                      className="transition-colors hover:bg-emerald-50/50 dark:hover:bg-emerald-950/20"
                    >
                      <TableCell className="font-semibold text-slate-800 dark:text-slate-100">
                        {learner.name}
                      </TableCell>
                      <TableCell>{learner.admission_number}</TableCell>
                      <TableCell>{learner.grade}</TableCell>
                      <TableCell>{learner.stream}</TableCell>
                      <TableCell className="whitespace-nowrap text-right tabular-nums">
                        {formatKES(learner.billed)}
                      </TableCell>
                      <TableCell className="whitespace-nowrap text-right tabular-nums">
                        {formatKES(learner.received)}
                      </TableCell>
                      <TableCell className="whitespace-nowrap text-right font-bold tabular-nums text-emerald-700 dark:text-emerald-400">
                        {formatKES(learner.overpayment)}
                      </TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
            </div>
          )}
          {feeBreakdown.overpaidLearners.length > 0 && (
            <TablePagination
              page={currentOverpaidPage}
              total={feeBreakdown.overpaidLearners.length}
              pageSize={TABLE_PAGE_SIZE}
              onPageChange={setOverpaidPage}
            />
          )}
        </CardContent>
      </Card>
    </>
  );
}

function getPageRows<T>(rows: T[], page: number) {
  const start = (page - 1) * TABLE_PAGE_SIZE;
  return rows.slice(start, start + TABLE_PAGE_SIZE);
}

function TablePagination({
  page,
  total,
  pageSize,
  onPageChange,
}: {
  page: number;
  total: number;
  pageSize: number;
  onPageChange: (page: number) => void;
}) {
  if (total <= pageSize) return null;

  const pageCount = Math.ceil(total / pageSize);
  const start = (page - 1) * pageSize + 1;
  const end = Math.min(page * pageSize, total);

  return (
    <div className="flex flex-wrap items-center justify-between gap-3 border-t border-slate-200 px-4 py-3 dark:border-slate-800">
      <p className="text-xs text-slate-500 dark:text-slate-400">
        Showing{" "}
        <span className="font-semibold text-slate-700 dark:text-slate-200">
          {start}–{end}
        </span>{" "}
        of <span className="font-semibold text-slate-700 dark:text-slate-200">{total}</span>
      </p>
      <div className="flex items-center gap-2">
        <Button
          type="button"
          variant="outline"
          size="icon"
          className="size-8 rounded-lg"
          aria-label="Previous page"
          onClick={() => onPageChange(page - 1)}
          disabled={page === 1}
        >
          <ChevronLeft className="size-4" />
        </Button>
        <span className="min-w-20 text-center text-xs font-medium text-slate-600 dark:text-slate-300">
          Page {page} of {pageCount}
        </span>
        <Button
          type="button"
          variant="outline"
          size="icon"
          className="size-8 rounded-lg"
          aria-label="Next page"
          onClick={() => onPageChange(page + 1)}
          disabled={page === pageCount}
        >
          <ChevronRight className="size-4" />
        </Button>
      </div>
    </div>
  );
}
