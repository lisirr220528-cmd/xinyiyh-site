// Lets a judge inspect the published agent files and the runtime trace without an extension.

const FILES = [
  ["Manifest", "./agent-manifest.json"],
  ["Network", "./student_ledger.network.json"],
  ["Links", "./links.json"],
  ["Partner manifest", "./campus-aid/agent-manifest.json"],
  ["Partner network", "./campus-aid/campus_aid.network.json"],
];

async function loadFile(path) {
  const res = await fetch(new URL(path, location.href), { cache: "no-store" });
  const text = await res.text();
  return { status: res.status, cors: res.headers.get("access-control-allow-origin") || "(same-origin read; header visible to other origins)", text };
}

function pretty(text) {
  try { return JSON.stringify(JSON.parse(text), null, 2); } catch { return text; }
}

export function startInspector() {
  const select = document.querySelector("#inspect-file");
  const out = document.querySelector("#inspect-out");
  const meta = document.querySelector("#inspect-meta");
  for (const [label, path] of FILES) {
    const opt = document.createElement("option");
    opt.value = path;
    opt.textContent = label + " — " + path;
    select.append(opt);
  }
  async function show() {
    meta.textContent = "Loading…";
    try {
      const result = await loadFile(select.value);
      meta.textContent = "HTTP " + result.status + " · Access-Control-Allow-Origin: " + result.cors;
      out.textContent = pretty(result.text);
    } catch (error) {
      meta.textContent = "Could not load file";
      out.textContent = String(error.message || error);
    }
  }
  select.addEventListener("change", show);
  document.querySelector("#inspect-refresh").addEventListener("click", show);
  show();

  const graph = document.querySelector("#network-graph");
  fetch(new URL("./student_ledger.network.json", location.href)).then((r) => r.json()).then((network) => {
    const agents = (network.tools || []).filter((t) => t && t.name && !t.toolbox && !t.class);
    graph.replaceChildren();
    for (const agent of agents) {
      const card = document.createElement("article");
      card.className = "agent-card";
      const h = document.createElement("h3");
      h.textContent = agent.name;
      const p = document.createElement("p");
      p.textContent = agent.function?.description || "";
      const ul = document.createElement("ul");
      for (const tool of agent.tools || []) {
        const li = document.createElement("li");
        li.textContent = typeof tool === "string" ? tool : JSON.stringify(tool);
        ul.append(li);
      }
      card.append(h, p, ul);
      graph.append(card);
    }
  }).catch((error) => {
    graph.textContent = "Network file could not be read: " + error.message;
  });
}

startInspector();
