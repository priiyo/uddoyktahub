"use client";
import { useMemo, useState } from "react";
import { AnimatePresence, motion } from "motion/react";
import { ArrowDown, ArrowUp, ChevronLeft, ChevronRight, Download, Search } from "lucide-react";
import { cn } from "@/lib/utils";
import { useI18n } from "@/i18n";
import { Input, Select } from "@/components/ui/form";
import { Button } from "@/components/ui/button";
import { EmptyState } from "@/components/ui/empty";
import { statusLabel } from "@/components/shared/status";

export type Column<T> = {
  key: string;
  header: string;
  cell: (row: T) => React.ReactNode;
  sort?: (row: T) => string | number;
  className?: string;
  hideOnMobile?: boolean;
  align?: "left" | "right";
};
export type Filter<T> = { key: string; label: string; options: { value: string; label: string }[]; test: (row: T, v: string) => boolean };

export function DataTable<T extends { id: string }>({
  rows, columns, search, filters = [], onRowClick, pageSize = 10, empty, toolbar, exportName, mobileCard, initialSort, rowClassName,
}: {
  rows: T[];
  columns: Column<T>[];
  search?: (row: T) => string;
  filters?: Filter<T>[];
  onRowClick?: (row: T) => void;
  pageSize?: number;
  empty?: { title: string; body?: string; action?: React.ReactNode };
  toolbar?: React.ReactNode;
  exportName?: string;
  mobileCard?: (row: T) => React.ReactNode;
  initialSort?: { key: string; dir: "asc" | "desc" };
  rowClassName?: (row: T) => string | undefined;
}) {
  const { tx, num, lang } = useI18n();
  // Filter options built from raw status keys (label === value) get the same readable, translated label as StatusBadge.
  const optLabel = (o: { value: string; label: string }) => { if (o.label !== o.value) return o.label; const l = statusLabel(o.value, lang); return l === o.value ? l.charAt(0).toUpperCase() + l.slice(1).replace(/_/g, " ") : l; };
  const [q, setQ] = useState("");
  const [fv, setFv] = useState<Record<string, string>>({});
  const [sort, setSort] = useState<{ key: string; dir: "asc" | "desc" } | null>(initialSort ?? null);
  const [page, setPage] = useState(0);

  const filtered = useMemo(() => {
    let r = rows;
    if (q && search) {
      const s = q.toLowerCase();
      r = r.filter((x) => search(x).toLowerCase().includes(s));
    }
    for (const f of filters) if (fv[f.key]) r = r.filter((x) => f.test(x, fv[f.key]));
    if (sort) {
      const col = columns.find((c) => c.key === sort.key);
      if (col?.sort) {
        const g = col.sort;
        r = [...r].sort((a, b) => {
          const A = g(a), B = g(b);
          const c = A < B ? -1 : A > B ? 1 : 0;
          return sort.dir === "asc" ? c : -c;
        });
      }
    }
    return r;
  }, [rows, q, fv, sort, columns, filters, search]);

  const pages = Math.max(1, Math.ceil(filtered.length / pageSize));
  const p = Math.min(page, pages - 1);
  const view = filtered.slice(p * pageSize, p * pageSize + pageSize);

  function exportCsv() {
    const head = columns.map((c) => c.header);
    const body = filtered.map((r) =>
      columns.map((c) => {
        const v = c.sort ? c.sort(r) : "";
        return `"${String(v).replace(/"/g, '""')}"`;
      }),
    );
    const csv = [head.join(","), ...body.map((b) => b.join(","))].join("\n");
    const blob = new Blob(["﻿" + "# DEMO export – sample data only\n" + csv], { type: "text/csv;charset=utf-8" });
    const a = document.createElement("a");
    a.href = URL.createObjectURL(blob);
    a.download = `${exportName ?? "export"}-DEMO.csv`;
    a.click();
    URL.revokeObjectURL(a.href);
  }

  return (
    <div className="overflow-hidden rounded-lg border border-line bg-surface shadow-card">
      {(search || filters.length > 0 || toolbar || exportName) && (
        <div className="flex flex-col gap-2 border-b border-line p-3 sm:flex-row sm:items-center">
          {search && (
            <div className="sm:w-72">
              <Input
                value={q}
                onChange={(e) => {
                  setQ(e.target.value);
                  setPage(0);
                }}
                placeholder={tx("Search…", "খুঁজুন…")}
                aria-label={tx("Search table", "টেবিলে খুঁজুন")}
                leading={<Search className="h-4 w-4" />}
                className="h-8.5"
              />
            </div>
          )}
          <div className="flex flex-wrap gap-2">
            {filters.map((f) => (
              <div key={f.key} className="min-w-[140px]">
                <Select
                  aria-label={f.label}
                  value={fv[f.key] ?? ""}
                  onChange={(e) => {
                    setFv({ ...fv, [f.key]: e.target.value });
                    setPage(0);
                  }}
                  className="h-8.5 text-[13px]"
                >
                  <option value="">{f.label}: {tx("All", "সব")}</option>
                  {f.options.map((o) => (
                    <option key={o.value} value={o.value}>
                      {optLabel(o)}
                    </option>
                  ))}
                </Select>
              </div>
            ))}
          </div>
          <div className="flex items-center gap-2 sm:ml-auto">
            {toolbar}
            {exportName && (
              <Button variant="secondary" size="sm" onClick={exportCsv}>
                <Download className="h-3.5 w-3.5" />
                {tx("Export CSV", "CSV এক্সপোর্ট")}
              </Button>
            )}
          </div>
        </div>
      )}

      {filtered.length === 0 ? (
        <EmptyState compact kind="search" title={empty?.title ?? tx("Nothing here yet", "এখনো কিছু নেই")} body={empty?.body ?? (q ? tx("Try a different search or clear filters.", "অন্য কিছু খুঁজুন বা ফিল্টার মুছুন।") : undefined)} action={empty?.action} />
      ) : (
        <>
          {/* Desktop/tablet table */}
          <div className="scrollbar-thin hidden overflow-x-auto md:block">
            <table className="w-full text-left text-[13.5px] md:min-w-[640px]">
              <thead>
                <tr className="border-b border-line bg-ink-50/60 text-[12px] text-ink-500">
                  {columns.map((c) => (
                    <th key={c.key} scope="col" className={cn("px-4 py-2.5 font-medium whitespace-nowrap", c.align === "right" && "text-right", c.hideOnMobile && "hidden md:table-cell", c.className)}>
                      {c.sort ? (
                        <button
                          className="inline-flex items-center gap-1 hover:text-ink-900"
                          onClick={() => setSort((s) => (s?.key === c.key ? { key: c.key, dir: s.dir === "asc" ? "desc" : "asc" } : { key: c.key, dir: "asc" }))}
                        >
                          {c.header}
                          {sort?.key === c.key && (sort.dir === "asc" ? <ArrowUp className="h-3 w-3" /> : <ArrowDown className="h-3 w-3" />)}
                        </button>
                      ) : (
                        c.header
                      )}
                    </th>
                  ))}
                </tr>
              </thead>
              <tbody>
                <AnimatePresence initial={false}>
                  {view.map((r, i) => (
                    <motion.tr
                      key={r.id}
                      layout="position"
                      initial={{ opacity: 0 }}
                      animate={{ opacity: 1, transition: { delay: i * 0.015 } }}
                      exit={{ opacity: 0 }}
                      onClick={onRowClick ? () => onRowClick(r) : undefined}
                      onKeyDown={onRowClick ? (e) => e.key === "Enter" && onRowClick(r) : undefined}
                      tabIndex={onRowClick ? 0 : undefined}
                      className={cn("border-b border-line last:border-0 transition-colors", onRowClick && "cursor-pointer hover:bg-ink-50/70 focus-visible:bg-ink-50", rowClassName?.(r))}
                    >
                      {columns.map((c) => (
                        <td key={c.key} className={cn("px-3 py-3 align-middle text-ink-800 md:px-4", c.align === "right" && "text-right", c.hideOnMobile && "hidden md:table-cell", c.className)}>
                          {c.cell(r)}
                        </td>
                      ))}
                    </motion.tr>
                  ))}
                </AnimatePresence>
              </tbody>
            </table>
          </div>
          {/* Mobile cards: a custom card if given, otherwise built from the columns. */}
          <ul className="divide-y divide-line md:hidden">
            {view.map((r) => (
              <li key={r.id}>
                <div
                  role={onRowClick ? "button" : undefined}
                  tabIndex={onRowClick ? 0 : undefined}
                  onClick={onRowClick ? () => onRowClick(r) : undefined}
                  onKeyDown={onRowClick ? (e) => e.key === "Enter" && onRowClick(r) : undefined}
                  className={cn("block w-full min-w-0 p-4 text-left", onRowClick && "active:bg-ink-50", rowClassName?.(r))}
                >
                  {mobileCard ? mobileCard(r) : <AutoCard row={r} columns={columns} />}
                </div>
              </li>
            ))}
          </ul>
          {pages > 1 && (
            <div className="flex items-center justify-between border-t border-line px-4 py-2.5 text-[12.5px] text-ink-500">
              <span>
                {num(p * pageSize + 1)}–{num(Math.min(filtered.length, (p + 1) * pageSize))} {tx("of", "এর মধ্যে")} {num(filtered.length)}
              </span>
              <div className="flex gap-1">
                <Button size="icon-sm" variant="ghost" aria-label={tx("Previous page", "আগের পাতা")} disabled={p === 0} onClick={() => setPage(p - 1)}>
                  <ChevronLeft className="h-4 w-4" />
                </Button>
                <Button size="icon-sm" variant="ghost" aria-label={tx("Next page", "পরের পাতা")} disabled={p >= pages - 1} onClick={() => setPage(p + 1)}>
                  <ChevronRight className="h-4 w-4" />
                </Button>
              </div>
            </div>
          )}
        </>
      )}
    </div>
  );
}

/** Phone layout for any table: first column as the title, the rest as labelled pairs, action columns at the bottom. */
function AutoCard<T>({ row, columns }: { row: T; columns: Column<T>[] }) {
  const [first, ...rest] = columns;
  const fields = rest.filter((c) => c.header.trim());
  const actions = rest.filter((c) => !c.header.trim());
  return (
    <div className="min-w-0 text-[13px]">
      <div className="min-w-0 font-medium break-words text-ink-900">{first.cell(row)}</div>
      {fields.length > 0 && (
        <dl className="mt-2.5 grid grid-cols-2 gap-x-4 gap-y-2.5">
          {fields.map((c) => (
            <div key={c.key} className="min-w-0">
              <dt className="text-[11.5px] text-ink-500">{c.header}</dt>
              <dd className="mt-0.5 min-w-0 break-words text-ink-800">{c.cell(row)}</dd>
            </div>
          ))}
        </dl>
      )}
      {actions.length > 0 && <div className="mt-3 flex flex-wrap items-center gap-2" onClick={(e) => e.stopPropagation()}>{actions.map((c) => <div key={c.key}>{c.cell(row)}</div>)}</div>}
    </div>
  );
}
