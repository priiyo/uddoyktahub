/* DEMO / audit only: exposes the simulated service layer on window.__svc so security tests can call actions directly,
   the way a tampered client would, and prove the service itself refuses them (audit phase 8). Same status as window.__demo. */
import * as ops from "@/services/ops";
import * as admin from "@/services/admin";
import * as billing from "@/services/billing";
import * as academy from "@/services/academy";
import * as mentor from "@/services/mentor";
import * as incubation from "@/services/incubation";
import * as seller from "@/services/seller";
import * as policy from "@/services/policy";
import * as support from "@/services/support";
import * as market from "@/services/market";

if (typeof window !== "undefined") (window as unknown as { __svc?: unknown }).__svc = { ops, admin, billing, academy, mentor, incubation, seller, support, market, policy };
