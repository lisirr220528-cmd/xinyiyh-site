const catalog = await fetch(new URL("./aid-catalog.json", import.meta.url)).then((r) => r.json());
const root = document.querySelector("#programs");
for (const program of catalog.programs) {
  const card = document.createElement("article");
  card.className = "agent-card";
  const h = document.createElement("h3");
  h.textContent = program.name;
  const p = document.createElement("p");
  p.textContent = program.amount + " · deadline " + program.deadline + ". " + program.eligibility;
  card.append(h, p);
  root.append(card);
}
document.querySelector("#apply-note").textContent = catalog.note + " " + catalog.howToApply;

const status = document.querySelector("#assistant-status");
try {
  const { boot } = await import("../runtime/index.js");
  const siteBase = new URL("./", import.meta.url).href;
  await boot("#agent-app", {
    originUrl: siteBase,
    sandboxWorkerUrl: new URL("../runtime/sandbox-worker.js", siteBase).href,
  });
  status.textContent = "Campus Aid Desk assistant loaded. Add your AI provider key in AI model settings to chat.";
} catch (error) {
  status.textContent = "The assistant could not load. The catalog above is still readable.";
  console.error(error);
}
