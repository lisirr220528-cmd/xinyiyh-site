async function loadCatalog() {
  const res = await fetch(new URL("./aid-catalog.json", import.meta.url));
  if (!res.ok) throw new Error("Could not read the aid catalog");
  return res.json();
}

class AidActions {
  static registerActions(actions) {
    actions.register({
      name: "get_aid_catalog",
      description: "Read the demo campus aid programs: name, amount, deadline, eligibility, and how applications work.",
      effect: "read",
      inputSchema: { type: "object", properties: {}, additionalProperties: false },
      execute: () => loadCatalog(),
    });
  }
}

export const registerActions = AidActions.registerActions;
