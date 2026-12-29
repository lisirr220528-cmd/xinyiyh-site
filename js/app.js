import { CATEGORIES, CURRENCIES, createLedger } from "./ledger.js";

const storage = typeof localStorage === "undefined" ? null : localStorage;
export const ledger = globalThis.__ledgerTalkLedger || createLedger(storage);
globalThis.__ledgerTalkLedger = ledger;

const $ = (sel) => document.querySelector(sel);

function money(amount, currency) {
  const n = Number(amount);
  return currency + " " + n.toFixed(2);
}

function render() {
  const state = ledger.getState();
  const s = state.summary;
  $("#stat-budget").textContent = s.monthlyBudget == null ? "Not set" : money(s.monthlyBudget, s.currency);
  $("#stat-spent").textContent = money(s.spent, s.currency);
  $("#stat-left").textContent = s.remaining == null ? "—" : money(s.remaining, s.currency);
  $("#stat-left").classList.toggle("over", !!s.overBudget);
  $("#stat-top").textContent = s.topCategory || "None yet";
  $("#month-label").textContent = s.month;

  const bars = $("#bars");
  bars.replaceChildren();
  const max = Math.max(1, ...Object.values(s.byCategory));
  for (const cat of CATEGORIES) {
    const value = s.byCategory[cat] || 0;
    const row = document.createElement("div");
    row.className = "bar-row";
    const label = document.createElement("span");
    label.textContent = cat;
    const track = document.createElement("span");
    track.className = "bar-track";
    const fill = document.createElement("span");
    fill.className = "bar-fill";
    fill.style.width = Math.round((value / max) * 100) + "%";
    track.append(fill);
    const amt = document.createElement("span");
    amt.className = "bar-amt";
    amt.textContent = money(value, s.currency);
    row.append(label, track, amt);
    bars.append(row);
  }

  const body = $("#expense-body");
  body.replaceChildren();
  if (!state.expenses.length) {
    const tr = document.createElement("tr");
    const td = document.createElement("td");
    td.colSpan = 6;
    td.textContent = "No expenses yet. Add one here, or ask the assistant.";
    tr.append(td);
    body.append(tr);
  }
  for (const e of state.expenses) {
    const tr = document.createElement("tr");
    for (const value of [e.id, e.date, money(e.amount, state.currency), e.category, e.note || "—"]) {
      const td = document.createElement("td");
      td.textContent = value;
      tr.append(td);
    }
    const td = document.createElement("td");
    const btn = document.createElement("button");
    btn.type = "button";
    btn.className = "linkish";
    btn.textContent = "Delete";
    btn.addEventListener("click", () => {
      if (confirm("Delete expense " + e.id + " (" + e.note + ")? This cannot be undone.")) {
        ledger.deleteExpense({ id: e.id });
      }
    });
    td.append(btn);
    tr.append(td);
    body.append(tr);
  }
  $("#currency").value = state.currency;
  $("#budget-input").value = state.monthlyBudget ?? "";
}

function fillSelect(select, values) {
  select.replaceChildren();
  for (const v of values) {
    const opt = document.createElement("option");
    opt.value = v;
    opt.textContent = v;
    select.append(opt);
  }
}

function showFormError(message) {
  const el = $("#form-error");
  el.textContent = message || "";
  el.hidden = !message;
}

export function startPage() {
  fillSelect($("#category"), CATEGORIES);
  fillSelect($("#currency"), CURRENCIES);
  $("#expense-date").value = ledger.getState().today;
  ledger.subscribe(render);
  render();

  $("#expense-form").addEventListener("submit", (event) => {
    event.preventDefault();
    const result = ledger.addExpense({
      amount: Number($("#amount").value),
      category: $("#category").value,
      date: $("#expense-date").value,
      note: $("#note").value,
    });
    if (!result.ok) {
      showFormError(result.reason);
      return;
    }
    showFormError("");
    $("#amount").value = "";
    $("#note").value = "";
  });

  $("#budget-form").addEventListener("submit", (event) => {
    event.preventDefault();
    const result = ledger.setMonthlyBudget({ amount: Number($("#budget-input").value) });
    showFormError(result.ok ? "" : result.reason);
  });

  $("#currency").addEventListener("change", () => {
    ledger.setCurrency({ currency: $("#currency").value });
  });

  $("#export-csv").addEventListener("click", () => {
    const result = ledger.exportCsv();
    const blob = new Blob([result.csv], { type: "text/csv" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = "student-ledger.csv";
    a.click();
    URL.revokeObjectURL(url);
  });

  $("#restore-sample").addEventListener("click", () => {
    if (confirm("Replace the current ledger with the sample month?")) ledger.restoreSample();
  });

  $("#clear-ledger").addEventListener("click", () => {
    if (confirm("Delete every expense in this browser? The monthly budget stays.")) ledger.clearLedger();
  });
}

startPage();
