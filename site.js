// Boots the official browser runtime in the assistant section.

export class AssistantMount {
  static GREETING = "I can read this ledger, add or correct an expense, set the monthly budget, and explain where the money went. I can also ask the Campus Aid Desk which demo grants and deadlines it lists. I ask you before I change the ledger.";

  static async start() {
    const status = document.querySelector("#assistant-status");
    const siteBase = new URL("./", import.meta.url).href;
    try {
      const { boot } = await import("./runtime/index.js");
      const booted = await boot("#agent-app", {
        originUrl: siteBase,
        sandboxWorkerUrl: new URL("runtime/sandbox-worker.js", siteBase).href,
      });
      AssistantMount.engine = booted.engine;
      const needsKey = !booted.engine.mockLLM
        && !booted.engine.publisherFundedLLM
        && (!booted.engine.byokKey || booted.engine.byokKey === "demo");
      status.textContent = needsKey
        ? "The model assistant needs your AI provider key. Add it under AI model settings. The demo harness above works without a key."
        : "Assistant connected to this ledger.";
      if (!needsKey) AssistantMount.greet();
      return booted.engine;
    } catch (error) {
      status.textContent = "The assistant could not load. The ledger and the demo harness still work.";
      console.error("Assistant startup failed", error);
      return null;
    }
  }

  static greet() {
    const first = document.querySelector("#ns-msgs .ns-msg.bot");
    if (first) first.textContent = AssistantMount.GREETING;
  }
}

AssistantMount.start();
