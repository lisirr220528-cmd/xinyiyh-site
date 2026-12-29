// Registers the student ledger operations with the browser agent runtime.
// agent-manifest.json loads this module through "actions.module".
// Only names listed in actions.agentTools become model tools, called website_<name>.

import { CATEGORIES, CURRENCIES, createLedger } from "./js/ledger.js";

const storage = typeof localStorage === "undefined" ? null : localStorage;
export const ledger = globalThis.__ledgerTalkLedger || createLedger(storage);
globalThis.__ledgerTalkLedger = ledger;

class SiteActions {
  static registerActions(actions) {
    actions.register(SiteActions.readState());
    actions.register(SiteActions.addExpense());
    actions.register(SiteActions.updateExpense());
    actions.register(SiteActions.setBudget());
    actions.register(SiteActions.setCurrency());
    actions.register(SiteActions.deleteExpense());
    actions.register(SiteActions.clearLedger());
    actions.register(SiteActions.exportCsv());
  }

  static readState() {
    return {
      name: "get_ledger_state",
      description: "Read the student's expenses, categories, currency, monthly budget, and this month's summary (spent, remaining, top category). Call this before answering about spending, and again in a later turn because the student can also edit the page.",
      effect: "read",
      inputSchema: { type: "object", properties: {}, additionalProperties: false },
      execute: () => ledger.getState(),
    };
  }

  static addExpense() {
    return {
      name: "add_expense",
      description: "Record one expense the student asked to add. amount is required. category must be one of the ledger categories. date is YYYY-MM-DD and defaults to today. The visitor confirms before it is saved.",
      effect: "irreversible",
      inputSchema: {
        type: "object",
        additionalProperties: false,
        required: ["amount", "category"],
        properties: {
          amount: { type: "number", minimum: 0.01, maximum: 1000000, description: "Amount spent, greater than 0." },
          category: { type: "string", enum: CATEGORIES, description: "One ledger category." },
          date: { type: "string", description: "YYYY-MM-DD. Omit to use today." },
          note: { type: "string", maxLength: 120, description: "Short note, optional." },
        },
      },
      execute: (args) => ledger.addExpense(args),
    };
  }

  static updateExpense() {
    return {
      name: "update_expense",
      description: "Change fields of one existing expense. id comes from website_get_ledger_state. The visitor confirms before the change is saved.",
      effect: "irreversible",
      inputSchema: {
        type: "object",
        additionalProperties: false,
        required: ["id"],
        properties: {
          id: { type: "string", description: "Expense id, such as e3." },
          amount: { type: "number", minimum: 0.01, maximum: 1000000 },
          category: { type: "string", enum: CATEGORIES },
          date: { type: "string", description: "YYYY-MM-DD" },
          note: { type: "string", maxLength: 120 },
        },
      },
      execute: (args) => ledger.updateExpense(args),
    };
  }

  static setBudget() {
    return {
      name: "set_monthly_budget",
      description: "Set the monthly spending budget. The visitor confirms before it is saved.",
      effect: "irreversible",
      inputSchema: {
        type: "object",
        additionalProperties: false,
        required: ["amount"],
        properties: {
          amount: { type: "number", minimum: 0, maximum: 10000000, description: "Monthly budget in the ledger currency." },
        },
      },
      execute: (args) => ledger.setMonthlyBudget(args),
    };
  }

  static setCurrency() {
    return {
      name: "set_currency",
      description: "Change the display currency label. This does not convert amounts. The visitor confirms first.",
      effect: "irreversible",
      inputSchema: {
        type: "object",
        additionalProperties: false,
        required: ["currency"],
        properties: { currency: { type: "string", enum: CURRENCIES } },
      },
      execute: (args) => ledger.setCurrency(args),
    };
  }

  static deleteExpense() {
    return {
      name: "delete_expense",
      description: "Delete one expense by id. This cannot be undone from the assistant. The visitor confirms first.",
      effect: "irreversible",
      inputSchema: {
        type: "object",
        additionalProperties: false,
        required: ["id"],
        properties: { id: { type: "string", description: "Expense id from website_get_ledger_state." } },
      },
      execute: (args) => ledger.deleteExpense(args),
    };
  }

  static clearLedger() {
    return {
      name: "clear_ledger",
      description: "Delete every expense in this browser. The monthly budget is kept. The visitor confirms first.",
      effect: "irreversible",
      inputSchema: { type: "object", properties: {}, additionalProperties: false },
      execute: () => ledger.clearLedger(),
    };
  }

  static exportCsv() {
    return {
      name: "export_ledger_csv",
      description: "Return the ledger as CSV text. This only reads; it does not download a file by itself.",
      effect: "read",
      inputSchema: { type: "object", properties: {}, additionalProperties: false },
      execute: () => ledger.exportCsv(),
    };
  }
}

export const registerActions = SiteActions.registerActions;
