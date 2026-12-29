// Keyless judge harness. It does not call a model.
// It runs the same ledger methods the registered website actions use, and it asks
// before every change, the same rule the runtime applies to irreversible actions.

import { ledger } from "./app.js";
import { CATEGORIES } from "./ledger.js";

const logEl = () => document.querySelector("#demo-log");

function log(line, kind = "info") {
  const item = document.createElement("li");
  item.className = "demo-" + kind;
  item.textContent = line;
  logEl().append(item);
  logEl().scrollTop = logEl().scrollHeight;
}

function confirmChange(title, details) {
  return new Promise((resolve) => {
    const dialog = document.createElement("dialog");
    dialog.className = "assistant-review";
    const h = document.createElement("h2");
    h.textContent = title;
    h.tabIndex = -1;
    const p = document.createElement("p");
    p.textContent = "Demo harness, same ledger rules as the agent actions. Nothing is sent to a model.";
    const pre = document.createElement("pre");
    pre.textContent = JSON.stringify(details, null, 2);
    const row = document.createElement("div");
    row.className = "dialog-actions";
    const no = document.createElement("button");
    no.type = "button";
    no.textContent = "Don't change it";
    const yes = document.createElement("button");
    yes.type = "button";
    yes.className = "primary";
    yes.textContent = "Confirm change";
    row.append(no, yes);
    dialog.append(h, p, pre, row);
    document.body.append(dialog);
    const finish = (value) => {
      dialog.close();
      dialog.remove();
      resolve(value);
    };
    no.addEventListener("click", () => finish(false));
    yes.addEventListener("click", () => finish(true));
    dialog.addEventListener("cancel", (event) => {
      event.preventDefault();
      finish(false);
    });
    dialog.showModal();
    h.focus();
  });
}

function parseAmount(text) {
  const m = String(text).replace(/,/g, "").match(/(\d+(?:\.\d+)?)/);
  return m ? Number(m[1]) : null;
}

function parseCategory(text) {
  const lower = text.toLowerCase();
  return CATEGORIES.find((c) => lower.includes(c)) || null;
}

function parseDate(text) {
  const m = text.match(/\b(\d{4}-\d{2}-\d{2})\b/);
  return m ? m[1] : undefined;
}

function parseId(text) {
  const m = text.toLowerCase().match(/\be\d+\b/);
  return m ? m[0] : null;
}

export async function runDemo(text) {
  const request = String(text || "").trim();
  if (!request) return;
  log("You: " + request, "user");
  const lower = request.toLowerCase();

  if (/\b(summary|summarize|how much|spent|remaining|budget left|overview)\b/.test(lower) && !/\b(add|set|delete|clear)\b/.test(lower)) {
    const state = ledger.getState();
    const s = state.summary;
    log("website_get_ledger_state → spent " + s.currency + " " + s.spent.toFixed(2) + " of budget " + s.monthlyBudget + ", remaining " + s.remaining + ", top category " + (s.topCategory || "none") + ".", "tool");
    return;
  }

  if (/\b(list|show).*(expense|ledger)|what did i spend\b/.test(lower)) {
    const state = ledger.getState();
    const lines = state.expenses.slice(0, 8).map((e) => e.id + " " + e.date + " " + e.amount + " " + e.category + " " + e.note);
    log("website_get_ledger_state → " + state.expenses.length + " expenses. " + (lines.join(" | ") || "empty"), "tool");
    return;
  }

  if (/\bexport|csv\b/.test(lower)) {
    const result = ledger.exportCsv();
    log("website_export_ledger_csv → " + result.rows + " rows.", "tool");
    return;
  }

  if (/\badd|record|log\b/.test(lower) && /expense|spent|paid|\d/.test(lower)) {
    const amount = parseAmount(request);
    const category = parseCategory(request) || "other";
    const date = parseDate(request);
    const noteMatch = request.match(/(?:for|note)\s+(.+)$/i);
    const args = { amount, category, date, note: noteMatch ? noteMatch[1].trim() : request.slice(0, 80) };
    if (amount == null) {
      log("Could not find an amount. Try: add 32 food for lunch", "err");
      return;
    }
    const ok = await confirmChange("Add this expense?", args);
    if (!ok) {
      log("Visitor declined add_expense. Nothing changed.", "cancel");
      return;
    }
    const result = ledger.addExpense(args);
    log(result.ok ? "website_add_expense → saved " + result.expense.id + " " + result.expense.amount + " " + result.expense.category : "Refused: " + result.reason, result.ok ? "tool" : "err");
    return;
  }

  if (/\bset\b.*\bbudget\b|\bbudget\b.*\bto\b/.test(lower)) {
    const amount = parseAmount(request);
    if (amount == null) {
      log("Could not find a budget amount. Try: set budget to 2000", "err");
      return;
    }
    const ok = await confirmChange("Set the monthly budget?", { amount });
    if (!ok) {
      log("Visitor declined set_monthly_budget. Nothing changed.", "cancel");
      return;
    }
    const result = ledger.setMonthlyBudget({ amount });
    log(result.ok ? "website_set_monthly_budget → " + result.monthlyBudget : "Refused: " + result.reason, result.ok ? "tool" : "err");
    return;
  }

  if (/\bdelete|remove\b/.test(lower)) {
    const id = parseId(request);
    if (!id) {
      log("Name an expense id, such as delete e3.", "err");
      return;
    }
    const ok = await confirmChange("Delete this expense?", { id });
    if (!ok) {
      log("Visitor declined delete_expense. Nothing changed.", "cancel");
      return;
    }
    const result = ledger.deleteExpense({ id });
    log(result.ok ? "website_delete_expense → removed " + result.removed.id : "Refused: " + result.reason, result.ok ? "tool" : "err");
    return;
  }

  if (/\bclear\b/.test(lower)) {
    const ok = await confirmChange("Delete every expense?", { action: "clear_ledger" });
    if (!ok) {
      log("Visitor declined clear_ledger. Nothing changed.", "cancel");
      return;
    }
    const result = ledger.clearLedger();
    log("website_clear_ledger → removed " + result.removedCount, "tool");
    return;
  }

  if (/aid|scholarship|grant|bursary|campus/.test(lower)) {
    log("Partner path: the real assistant asks campus_aid at ./campus-aid/campus_aid after policy checks. This harness reads the published partner catalog instead of calling a model.", "info");
    try {
      const res = await fetch(new URL("./campus-aid/aid-catalog.json", location.href));
      const catalog = await res.json();
      const names = catalog.programs.map((p) => p.name + " (" + p.amount + ", deadline " + p.deadline + ")").join("; ");
      log("campus_aid catalog → " + names, "tool");
    } catch (error) {
      log("Could not read the campus aid catalog: " + error.message, "err");
    }
    return;
  }

  log("Demo harness understood: summary, list expenses, add 32 food for lunch, set budget to 2000, delete e3, clear ledger, export csv, campus aid. For a real model, use the assistant below with your own key.", "info");
}

export function startDemo() {
  const form = document.querySelector("#demo-form");
  form.addEventListener("submit", async (event) => {
    event.preventDefault();
    const input = document.querySelector("#demo-input");
    const text = input.value;
    input.value = "";
    await runDemo(text);
  });
  document.querySelectorAll("[data-demo]").forEach((btn) => {
    btn.addEventListener("click", () => runDemo(btn.getAttribute("data-demo")));
  });
}

startDemo();
