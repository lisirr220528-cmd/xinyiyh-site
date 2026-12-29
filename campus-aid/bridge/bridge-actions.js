async function loadCatalog() {
  const res = await fetch(new URL("../aid-catalog.json", import.meta.url));
  if (!res.ok) throw new Error("Could not read the aid catalog");
  return res.json();
}

class BridgeActions {
  static registerActions(actions) {
    actions.register({
      name: "get_aid_catalog",
      description: "Read the public demo campus aid catalog: programs, amounts, deadlines and eligibility.",
      effect: "read",
      availability: "bridge",
      callerOrigins: ["*"],
      inputSchema: { type: "object", properties: {}, additionalProperties: false },
      execute: () => loadCatalog(),
    });
  }
}

export const registerActions = BridgeActions.registerActions;
