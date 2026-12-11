#!/usr/bin/env python3
"""Generate the Drizzle schema (apps/api/src/db/schema/*.ts) from the blueprint workbook.

Source of truth: docs/blueprint/UddoyktaHub_SRS_Traceability_Blueprint_v4.xlsx, sheets "DB Tables" and
"DB Columns" (102 tables, blueprint doc 06). The only deliberate differences are in AUTH_OVERRIDES below:
the few columns Better Auth needs to store users, sessions, sign-in methods and one-time codes in the
blueprint's own tables (users, sessions, credentials, otp_challenges).

Usage (from repo root):  python3 apps/api/scripts/gen-schema.py   (needs openpyxl)
Then:                    pnpm db:generate   (writes a SQL migration to apps/api/drizzle/)
"""
import os
import re
import sys
from collections import OrderedDict

import openpyxl

ROOT = os.path.abspath(os.path.join(os.path.dirname(__file__), "..", "..", ".."))
XLSX = os.path.join(ROOT, "docs", "blueprint", "UddoyktaHub_SRS_Traceability_Blueprint_v4.xlsx")
OUT = os.path.join(ROOT, "apps", "api", "src", "db", "schema")

MODULE_FILES = OrderedDict([
    ("IAM", "iam"), ("ORG", "org"), ("ENT", "ent"), ("LMS", "lms"), ("BIZ", "biz"), ("MEN", "mentorship"),
    ("INC", "incubation"), ("MKT", "mkt"), ("ORD", "ord"), ("PAY", "pay"), ("SUB", "sub"), ("COM", "com"),
    ("AI", "ai"), ("ANL", "anl"), ("ADM", "adm"), ("GOV", "gov"),
])

# Columns Better Auth needs (https://www.better-auth.com/docs/concepts/database#core-schema). Each entry:
# (column, type, notes). "replace" swaps a blueprint column's definition.
AUTH_OVERRIDES = {
    "users": {
        "add": [
            ("email", "text", "NOT NULL UNIQUE"),  # Better Auth core field; phone sign-ups get a placeholder
            ("email_verified", "boolean", "NOT NULL DEFAULT false"),
            ("image", "text", ""),
            ("phone_number", "text", "UNIQUE"),  # E.164, mirrors the primary mobile identity
            ("phone_number_verified", "boolean", "NOT NULL DEFAULT false"),
        ],
        "replace": {"status": ("text", "NOT NULL DEFAULT 'pending' CHECK (pending|active|suspended|restricted|closure_requested|closed)")},
    },
    "sessions": {
        "add": [("token", "text", "NOT NULL UNIQUE")],
        "replace": {
            "user_id": ("uuid", "FK users NOT NULL"),
            "expires_at": ("timestamptz", "NOT NULL"),
            "ip": ("text", ""),  # Better Auth writes raw strings (may be empty); inet would reject them
        },
    },
    "credentials": {
        # Better Auth "account": one row per sign-in method (provider), not one per user.
        "add": [
            ("provider_id", "text", "NOT NULL"),
            ("account_id", "text", "NOT NULL"),
            ("access_token", "text", ""),
            ("refresh_token", "text", ""),
            ("id_token", "text", ""),
            ("access_token_expires_at", "timestamptz", ""),
            ("refresh_token_expires_at", "timestamptz", ""),
            ("scope", "text", ""),
        ],
        "replace": {"user_id": ("uuid", "FK users NOT NULL")},
        "indexes": "UNIQUE(provider_id,account_id)",
    },
    "otp_challenges": {
        # Better Auth "verification": identifier (e.g. phone number) + value (code and attempt counter).
        "add": [("identifier", "text", "NOT NULL"), ("value", "text", "NOT NULL")],
        "replace": {"expires_at": ("timestamptz", "NOT NULL")},
        "indexes": "identifier",
    },
}

# Academy: the workbook keeps one status on `courses`, but FR-LMS-016 needs each version reviewed, published and
# retired on its own (learners stay on the version they took), and EP-040 needs "reviewer != author".
AUTH_OVERRIDES["course_versions"] = {
    "add": [
        ("status", "text", "NOT NULL DEFAULT 'draft' CHECK (draft|in_review|published|retired)"),
        ("submitted_by", "uuid", "FK users NULL"),
    ],
    "indexes": "status",
}

# Marketplace (FR-ORD-012, BR-011): a dispute needs the raiser's description and the operations decision note,
# and a refund records its checker (maker-checker, FR-PAY-008) separately from the requester.
AUTH_OVERRIDES["disputes"] = {
    "add": [
        ("details", "text", ""),
        ("resolution_note", "text", ""),
        ("resolved_at", "timestamptz", ""),
    ],
}
AUTH_OVERRIDES["refunds"] = {"add": [("decided_by", "uuid", "FK users NULL")]}

# Incubation (Appendix only, no FRs; selection rules pending AP-05): an application needs its applicant, pitch,
# reviewer scores and the decision note, so the institution can select and the applicant can see the outcome.
AUTH_OVERRIDES["incubation_applications"] = {
    "add": [
        ("applicant_user_id", "uuid", "FK users NULL"),
        ("pitch", "text", ""),
        ("scores", "jsonb", ""),
        ("total_score", "int", ""),
        ("decision_note", "text", ""),
        ("reviewed_by", "uuid", "FK users NULL"),
        ("decided_at", "timestamptz", ""),
    ],
}

# Academy batches (FR-LMS-003 delivery formats, FR-LMS-006/007 self-enrolment with capacity and window): a cohort says
# whether it meets online, in person or both, where (venue + district; partner or institution rooms, never
# platform-owned centres, SRS 2.6), and the learner fee for an open batch (SAMPLE amount, null = sponsored, no fee).
# A paid self-enrolment waits as pending_payment until a verified gateway callback (BR-008) for purpose "cohort".
AUTH_OVERRIDES["cohorts"] = {
    "add": [
        ("delivery_mode", "text", "NOT NULL DEFAULT 'online' CHECK (online|offline|hybrid)"),
        ("venue", "text", ""),
        ("district", "text", ""),
        ("fee_bdt", "numeric(12,2)", ""),
    ],
}
AUTH_OVERRIDES["enrolments"] = {"replace": {"status": ("text", "CHECK (invited|pending_payment|enrolled|withdrawn|completed)")}}
AUTH_OVERRIDES["payment_intents"] = {"replace": {"purpose": ("text", "CHECK (order|subscription|invoice|cohort)")}}

GENERATED = {("cost_worksheets", "margin"): "coalesce(revenue, 0) - coalesce(direct_cost, 0) - coalesce(overhead, 0)"}


def camel(s):
    p = s.split("_")
    return p[0] + "".join(x[:1].upper() + x[1:] for x in p[1:])


def load():
    wb = openpyxl.load_workbook(XLSX, read_only=True)
    tables = OrderedDict()
    for r in list(wb["DB Tables"].iter_rows(values_only=True))[1:]:
        if r[0]:
            tables[r[0]] = {"module": r[1], "scope": r[2], "release": r[3], "indexes": r[5] or "", "refs": r[6] or "", "cols": OrderedDict()}
    for r in list(wb["DB Columns"].iter_rows(values_only=True))[1:]:
        t, c, typ, notes, fk = r[:5]
        if not t:
            continue
        tables[t]["cols"][c] = {"type": typ, "notes": notes or "", "fk": fk}
    for t, ov in AUTH_OVERRIDES.items():
        cols = tables[t]["cols"]
        for c, (typ, notes) in ov.get("replace", {}).items():
            cols[c] = {"type": typ, "notes": notes, "fk": cols[c]["fk"]}
        for c, typ, notes in ov.get("add", []):
            cols[c] = {"type": typ, "notes": notes, "fk": None, "auth": t in ("users", "sessions", "credentials", "otp_challenges")}
        if "user_id" in cols and t == "credentials":
            cols["user_id"]["notes"] = cols["user_id"]["notes"].replace("UNIQUE", "").strip()
        if ov.get("indexes"):
            tables[t]["indexes"] += "; " + ov["indexes"]
    return tables


def fk_target(col):
    if col["fk"]:
        return col["fk"].replace("FK →", "").strip()
    m = re.match(r"FK (\w+)", col["notes"])
    return m.group(1) if m else None


def col_ts(table, name, col, imports):
    typ, notes = col["type"], col["notes"]
    js = camel(name)
    arr = typ.endswith("[]")
    base = typ[:-2] if arr else typ
    if base == "uuid":
        expr = f"uuid('{name}')"; imports.add("uuid")
    elif base == "timestamptz":
        expr = f"timestamp('{name}', {{ withTimezone: true }})"; imports.add("timestamp")
    elif base == "text":
        expr = f"text('{name}')"; imports.add("text")
    elif base == "jsonb":
        expr = f"jsonb('{name}')"; imports.add("jsonb")
    elif base == "int":
        expr = f"integer('{name}')"; imports.add("integer")
    elif base == "bigint":
        expr = f"bigint('{name}', {{ mode: 'number' }})"; imports.add("bigint")
    elif base == "boolean":
        expr = f"boolean('{name}')"; imports.add("boolean")
    elif base == "date":
        expr = f"date('{name}')"; imports.add("date")
    elif base == "inet":
        expr = f"inet('{name}')"; imports.add("inet")
    elif base.startswith("numeric"):
        m = re.match(r"numeric\((\d+),(\d+)\)", base)
        expr = f"numeric('{name}', {{ precision: {m.group(1)}, scale: {m.group(2)} }})" if m else f"numeric('{name}')"
        imports.add("numeric")
    else:
        raise SystemExit(f"unknown type {typ} on {table}.{name}")
    if arr:
        expr += ".array()"
    if name == "id":
        return js, expr + ".primaryKey().defaultRandom()"
    if (table, name) in GENERATED:
        imports.add("sql")
        return js, expr + f".generatedAlwaysAs(sql`{GENERATED[(table, name)]}`)"
    if re.search(r"\bNOT NULL\b", notes):
        expr += ".notNull()"
    m = re.search(r"DEFAULT\s+('?[\w]+'?)", notes, re.I)
    if m:
        v = m.group(1)
        if v.lower() == "now()" or (v.lower() == "now"):
            expr += ".defaultNow()"
        elif v.lower() in ("true", "false"):
            expr += f".default({v.lower()})"
        else:
            expr += f".default('{v.strip(chr(39))}')"
    if re.search(r"\bUNIQUE\b", notes):
        expr += ".unique()"
    if name == "updated_at":
        expr += ".$onUpdate(() => new Date())"
    return js, expr


def check_values(notes):
    m = re.search(r"(?:CHECK|UNIQUE)\s*\(([^)]*\|[^)]*)\)", notes)
    return [v.strip() for v in m.group(1).split("|")] if m else None


def gen():
    tables = load()
    by_module = OrderedDict((m, []) for m in MODULE_FILES)
    where = {}
    for t, spec in tables.items():
        by_module[spec["module"]].append(t)
        where[t] = MODULE_FILES[spec["module"]]
    os.makedirs(OUT, exist_ok=True)
    total_cols = 0
    for mod, tnames in by_module.items():
        if not tnames:
            continue
        imports, deps, body = {"pgTable"}, set(), []
        for t in tnames:
            spec = tables[t]
            var = camel(t)
            lines, extras = [], []
            for name, col in spec["cols"].items():
                js, expr = col_ts(t, name, col, imports)
                target = fk_target(col)
                if target:
                    tv = camel(target)
                    expr += f".references((): AnyPgColumn => {tv}.id)"
                    imports.add("AnyPgColumn")
                    if where[target] != MODULE_FILES[mod]:
                        deps.add((where[target], tv))
                    if "indexed" in col["notes"]:
                        extras.append(f"index('{t}_{name}_idx').on(t.{js})"); imports.add("index")
                vals = check_values(col["notes"])
                if vals:
                    imports.add("check"); imports.add("sql")
                    quoted = ", ".join("'" + v.replace("'", "''") + "'" for v in vals)
                    extras.append(f"check('{t}_{name}_check', sql`${{t.{js}}} in ({quoted})`)")
                comment = ""
                if col.get("auth"):
                    comment = " // Better Auth field"
                elif t not in ("users", "sessions", "credentials", "otp_challenges") and name in [a[0] for a in AUTH_OVERRIDES.get(t, {}).get("add", [])]:
                    comment = " // not in workbook: see gen-schema.py"
                elif re.fullmatch(r"\(.*\)", col["notes"].strip()):
                    comment = f" // {col['notes'].strip()[1:-1]}"
                lines.append(f"    {js}: {expr},{comment}")
                total_cols += 1
            existing = set(spec["cols"])
            for part in [p.strip() for p in spec["indexes"].split(";") if p.strip()]:
                m = re.match(r"UNIQUE\(([^)]*)\)(?:\s+WHERE\s+(.*))?$", part)
                cols = [c.strip() for c in (m.group(1) if m else part).split(",")]
                if not all(c in existing for c in cols):
                    print(f"skip index {t}: {part}", file=sys.stderr)
                    continue
                on = ", ".join(f"t.{camel(c)}" for c in cols)
                iname = f"{t}_{'_'.join(cols)}_{'uq' if m else 'idx'}"
                if m:
                    imports.add("uniqueIndex")
                    e = f"uniqueIndex('{iname}').on({on})"
                    if m.group(2):
                        imports.add("sql")
                        cond = re.sub(r"(\w+) IS NULL", lambda x: f"${{t.{camel(x.group(1))}}} is null", m.group(2))
                        e += f".where(sql`{cond}`)"
                    extras.append(e)
                else:
                    if len(cols) == 1 and re.search(r"\bUNIQUE\b", spec["cols"][cols[0]]["notes"]):
                        continue  # already unique-indexed
                    imports.add("index")
                    extras.append(f"index('{iname}').on({on})")
            doc = f"/** {t} · {spec['module']} · scope {spec['scope'].split(':')[0]} · release {spec['release']} · {spec['refs']} */"
            tail = ""
            if extras:
                tail = ",\n  (t) => [\n" + "".join(f"    {e},\n" for e in dict.fromkeys(extras)) + "  ]"
            body.append(f"{doc}\nexport const {var} = pgTable(\n  '{t}',\n  {{\n" + "\n".join(lines) + f"\n  }}{tail},\n);\n")
        pg = sorted(i for i in imports if i not in ("sql",))
        head = [
            "// GENERATED by apps/api/scripts/gen-schema.py from the blueprint workbook (DB Tables / DB Columns).",
            "// Do not edit by hand: change the generator or the workbook, then re-run it.",
            "import { " + ", ".join(sorted(set(pg) - {"AnyPgColumn"})) + " } from 'drizzle-orm/pg-core';",
        ]
        if "AnyPgColumn" in imports:
            head.append("import type { AnyPgColumn } from 'drizzle-orm/pg-core';")
        if "sql" in imports:
            head.append("import { sql } from 'drizzle-orm';")
        for f in sorted({d[0] for d in deps}):
            names = sorted(d[1] for d in deps if d[0] == f)
            head.append(f"import {{ {', '.join(names)} }} from './{f}.js';")
        with open(os.path.join(OUT, f"{MODULE_FILES[mod]}.ts"), "w") as fh:
            fh.write("\n".join(head) + "\n\n" + "\n".join(body))
    with open(os.path.join(OUT, "index.ts"), "w") as fh:
        fh.write("// GENERATED by apps/api/scripts/gen-schema.py. All 102 blueprint tables, one file per SRS module.\n")
        for mod, tnames in by_module.items():
            if tnames:
                fh.write(f"export * from './{MODULE_FILES[mod]}.js';\n")
    print(f"{len(tables)} tables, {total_cols} columns -> {OUT}")


ROLE_COLUMNS = ["VIS", "ENT", "TRN", "INS", "SME", "SEL", "BUY", "OPS", "FIN", "SUP", "ADM", "AUD"]


def gen_matrix():
    """Writes the PROPOSED role-permission matrix (AP-08, not approved) for the seed script."""
    import json
    wb = openpyxl.load_workbook(XLSX, read_only=True)
    rows = list(wb["Role-Permission (PROPOSED)"].iter_rows(values_only=True))[1:]
    out = []
    for r in rows:
        if not r[0]:
            continue
        code = re.sub(r"[^a-z0-9]+", "_", r[0].lower().split("(")[0]).strip("_")
        grants = {role: v for role, v in zip(ROLE_COLUMNS, r[1:13]) if v and v.strip() not in ("\u2014", "-", "")}
        out.append({"code": code, "capability": r[0], "basis": r[13], "grants": grants})
    path = os.path.join(ROOT, "apps", "api", "src", "db", "seed", "permission-matrix.ts")
    os.makedirs(os.path.dirname(path), exist_ok=True)
    with open(path, "w") as fh:
        fh.write("// GENERATED by apps/api/scripts/gen-schema.py from the blueprint workbook, sheet 'Role-Permission (PROPOSED)'.\n")
        fh.write("// PROPOSED - NOT APPROVED (AP-08). A missing role means no access ('\u2014' in the sheet).\n")
        fh.write("export const PERMISSION_MATRIX: { code: string; capability: string; basis: string; grants: Record<string, string> }[] = ")
        fh.write(json.dumps(out, ensure_ascii=False, indent=2))
        fh.write(";\n")
    print(f"{len(out)} capabilities -> {path}")


if __name__ == "__main__":
    gen()
    gen_matrix()
