// Student ledger: the single source of truth for the page, the agent actions,
// the keyless demo harness, and the tests. No network calls. Data stays in this browser.

export const CATEGORIES = ["food", "transit", "housing", "study", "fun", "health", "other"];
export const CURRENCIES = ["CNY", "JPY", "USD"];
export const STORAGE_KEY = "ledgertalk.agentic.ledger.v1";

const SAMPLE = {
  version: 1,
  currency: "CNY",
  monthlyBudget: 1800,
  nextId: 7,
  expenses: [
    { id: "e1", date: "2026-12-02", amount: 18.5, category: "food", note: "Campus canteen lunch" },
    { id: "e2", date: "2026-12-04", amount: 6, category: "transit", note: "Metro to library" },
    { id: "e3", date: "2026-12-08", amount: 42, category: "study", note: "Printouts and notebook" },
    { id: "e4", date: "2026-12-12", amount: 65, category: "food", note: "Groceries" },
    { id: "e5", date: "2026-12-18", amount: 28, category: "fun", note: "Cinema with classmates" },
    { id: "e6", date: "2026-12-22", amount: 15, category: "health", note: "Pharmacy" },
  ],
};

function round2(n) {
  return Math.round((n + Number.EPSILON) * 100) / 100;
}

function clone(value) {
  return JSON.parse(JSON.stringify(value));
}

function isDate(value) {
  if (typeof value !== "string" || !/^\d{4}-\d{2}-\d{2}$/.test(value)) return false;
  const [y, m, d] = value.split("-").map(Number);
  const dt = new Date(Date.UTC(y, m - 1, d));
  return dt.getUTCFullYear() === y && dt.getUTCMonth() === m - 1 && dt.getUTCDate() === d;
}

function todayISO(now = new Date()) {
  const y = now.getFullYear();
  const m = String(now.getMonth() + 1).padStart(2, "0");
  const d = String(now.getDate()).padStart(2, "0");
  return y + "-" + m + "-" + d;
}

export class Ledger {
  constructor(storage) {
    this.storage = storage || null;
    this.listeners = new Set();
    this.state = this.load();
  }

  load() {
    if (!this.storage) return clone(SAMPLE);
    try {
      const raw = this.storage.getItem(STORAGE_KEY);
      if (!raw) return clone(SAMPLE);
      const parsed = JSON.parse(raw);
      if (!parsed || !Array.isArray(parsed.expenses)) return clone(SAMPLE);
      return parsed;
    } catch {
      return clone(SAMPLE);
    }
  }

  save() {
    if (!this.storage) return;
    this.storage.setItem(STORAGE_KEY, JSON.stringify(this.state));
  }

  subscribe(fn) {
    this.listeners.add(fn);
    return () => this.listeners.delete(fn);
  }

  emit() {
    this.save();
    for (const fn of this.listeners) fn(this.getState());
  }

  monthOf(date) {
    return String(date).slice(0, 7);
  }

  summarize(month) {
    const target = month || this.monthOf(todayISO());
    const rows = this.state.expenses.filter((e) => this.monthOf(e.date) === target);
    const byCategory = {};
    for (const c of CATEGORIES) byCategory[c] = 0;
    let spent = 0;
    for (const e of rows) {
      byCategory[e.category] = round2((byCategory[e.category] || 0) + e.amount);
      spent = round2(spent + e.amount);
    }
    const budget = this.state.monthlyBudget;
    const remaining = budget == null ? null : round2(budget - spent);
    const top = Object.entries(byCategory).sort((a, b) => b[1] - a[1]).filter(([, v]) => v > 0);
    return {
      month: target,
      currency: this.state.currency,
      monthlyBudget: budget,
      spent,
      remaining,
      overBudget: remaining != null && remaining < 0,
      expenseCount: rows.length,
      byCategory,
      topCategory: top.length ? top[0][0] : null,
    };
  }

  getState() {
    const summary = this.summarize();
    return {
      ok: true,
      currency: this.state.currency,
      monthlyBudget: this.state.monthlyBudget,
      categories: CATEGORIES.slice(),
      currencies: CURRENCIES.slice(),
      today: todayISO(),
      expenses: clone(this.state.expenses).sort((a, b) => b.date.localeCompare(a.date) || b.id.localeCompare(a.id)),
      summary,
      privacy: "Expenses stay in this browser's local storage. They are not uploaded by this site.",
      limits: "This ledger cannot move money, pay bills, or see a bank account. It records what the student enters.",
    };
  }

  validateExpense(input, { partial = false } = {}) {
    const errors = [];
    const out = {};
    if (!partial || input.amount !== undefined) {
      const amount = typeof input.amount === "string" ? Number(input.amount) : input.amount;
      if (typeof amount !== "number" || !Number.isFinite(amount) || amount <= 0 || amount > 1000000) {
        errors.push("amount must be a number greater than 0 and at most 1000000");
      } else out.amount = round2(amount);
    }
    if (!partial || input.category !== undefined) {
      const category = String(input.category || "").trim().toLowerCase();
      if (!CATEGORIES.includes(category)) errors.push("category must be one of: " + CATEGORIES.join(", "));
      else out.category = category;
    }
    if (!partial || input.date !== undefined) {
      const date = input.date == null || input.date === "" ? todayISO() : String(input.date);
      if (!isDate(date)) errors.push("date must be a real calendar day in YYYY-MM-DD");
      else out.date = date;
    }
    if (!partial || input.note !== undefined) {
      const note = input.note == null ? "" : String(input.note).trim();
      if (note.length > 120) errors.push("note must be 120 characters or fewer");
      else out.note = note;
    }
    return { errors, out };
  }

  addExpense(input = {}) {
    const { errors, out } = this.validateExpense(input);
    if (errors.length) return { ok: false, reason: errors.join("; "), changed: false };
    const expense = {
      id: "e" + this.state.nextId++,
      date: out.date,
      amount: out.amount,
      category: out.category,
      note: out.note || "",
    };
    this.state.expenses.push(expense);
    this.emit();
    return { ok: true, expense: clone(expense), summary: this.summarize(this.monthOf(expense.date)) };
  }

  updateExpense(input = {}) {
    const id = String(input.id || "");
    const found = this.state.expenses.find((e) => e.id === id);
    if (!found) return { ok: false, reason: "No expense with id " + id, changed: false };
    const { errors, out } = this.validateExpense(input, { partial: true });
    if (errors.length) return { ok: false, reason: errors.join("; "), changed: false };
    if (!Object.keys(out).length) return { ok: false, reason: "Nothing to update", changed: false };
    Object.assign(found, out);
    this.emit();
    return { ok: true, expense: clone(found), summary: this.summarize(this.monthOf(found.date)) };
  }

  deleteExpense(input = {}) {
    const id = String(input.id || "");
    const index = this.state.expenses.findIndex((e) => e.id === id);
    if (index < 0) return { ok: false, reason: "No expense with id " + id, changed: false };
    const [removed] = this.state.expenses.splice(index, 1);
    this.emit();
    return { ok: true, removed: clone(removed), summary: this.summarize() };
  }

  setMonthlyBudget(input = {}) {
    const amount = typeof input.amount === "string" ? Number(input.amount) : input.amount;
    if (typeof amount !== "number" || !Number.isFinite(amount) || amount < 0 || amount > 10000000) {
      return { ok: false, reason: "amount must be a number from 0 to 10000000", changed: false };
    }
    this.state.monthlyBudget = round2(amount);
    this.emit();
    return { ok: true, monthlyBudget: this.state.monthlyBudget, summary: this.summarize() };
  }

  setCurrency(input = {}) {
    const currency = String(input.currency || "").toUpperCase();
    if (!CURRENCIES.includes(currency)) {
      return { ok: false, reason: "currency must be one of: " + CURRENCIES.join(", "), changed: false };
    }
    this.state.currency = currency;
    this.emit();
    return { ok: true, currency };
  }

  clearLedger() {
    const count = this.state.expenses.length;
    this.state.expenses = [];
    this.emit();
    return { ok: true, removedCount: count, summary: this.summarize() };
  }

  restoreSample() {
    this.state = clone(SAMPLE);
    this.emit();
    return { ok: true, summary: this.summarize() };
  }

  exportCsv() {
    const header = "id,date,amount,currency,category,note";
    const lines = this.state.expenses.map((e) => {
      const note = '"' + String(e.note || "").replace(/"/g, '""') + '"';
      return [e.id, e.date, e.amount, this.state.currency, e.category, note].join(",");
    });
    return { ok: true, csv: [header, ...lines].join("\n"), rows: lines.length };
  }
}

export function createLedger(storage) {
  return new Ledger(storage);
}
