# LedgerTalk — Student Expense Agent

An open agentic website for the [Open Agentic Web Challenge](https://cognizant-agenticweb.devpost.com/) by Cognizant.

Students can keep a monthly expense ledger on the page. The same operations are published as site actions, so the page agent network can read the ledger, explain spending, and change it only after the visitor confirms. A second published network, the Campus Aid Desk, lists demo grants and deadlines and can be called by this site.

The project is static HTML, CSS, JavaScript, and JSON. It needs no build step and no server-side agent. Deploy the folder root to GitHub Pages or to https://xinyiyh.xyz/.

## What the challenge requires

The rules require a working open agentic website that conforms to the open agentic web specification in [cognizant-ai-labs/agentic-web](https://github.com/cognizant-ai-labs/agentic-web) (MVP Profile 0.2 or 0.3). A submitted site must contain:

- a publicly accessible conforming `.json` file that describes an agent network and its capabilities
- a `runtime` that can run the agent network in the browser
- an interface that lets users or agents interact with the agent network
- an interface that lets users configure the LLM and keys (the overview calls this optional; the repository description treats visitor-controlled keys as part of an open agentic website)
- an agent network that can interact with the website, and optionally with other agentic websites or be called by them

This is not a WebMCP requirement. The specification lists WebMCP integration as future work.

Judging criteria:

1. **Technological Implementation** — how well it is built, and how effectively it uses the open agentic web specification
2. **Design** — a complete, coherent product, not only a technical proof of concept
3. **Potential Impact** — a specific real problem and audience, shown by the demo; extra community tools can count
4. **Quality of the Idea** — a creative, non-obvious use of an open agentic website

## Architecture

```mermaid
flowchart TD
  Visitor[Visitor in the browser]
  Page[Ledger page: forms, table, chart]
  Demo[Keyless demo harness]
  UI[Reference runtime chat and BYOK settings]
  Network[student_ledger.network.json]
  Front[ledger_concierge]
  Analyst[spending_analyst]
  Coach[budget_coach]
  Actions[Site actions on the local ledger]
  Store[(Browser localStorage)]
  Aid[Campus Aid Desk]
  Catalog[Public demo aid catalog]

  Visitor --> Page
  Visitor --> Demo
  Visitor --> UI
  UI --> Network
  Network --> Front
  Front --> Analyst
  Front --> Coach
  Front --> Actions
  Analyst --> Actions
  Coach --> Actions
  Demo --> Actions
  Page --> Actions
  Actions --> Store
  Front --> Aid
  Aid --> Catalog
```

Published files:

| File | Role |
| --- | --- |
| `agent-manifest.json` | Names `student_ledger`, front agent `ledger_concierge`, network file, router, peer policy, and agent tools |
| `student_ledger.network.json` | Resolved Neuro SAN network: three agents plus website toolbox tools |
| `links.json` | Peer-link map |
| `runtime/` | Unchanged Apache-2.0 browser runtime from the challenge starter kit |
| `campus-aid/` | Second agent site, `campus_aid`, with its own manifest, network, and action bridge |

## Run locally

```shell
cd /workspace/cognizant-hackathon-mvp
node scripts/serve.mjs
```

Open http://127.0.0.1:8090/.

Verify:

```shell
node scripts/verify.mjs
node --test tests/ledger.test.mjs
```

Official Stage 1 check, from a clone of the challenge repo, against a local server:

```shell
node conformance/check_site.mjs http://127.0.0.1:8090/ --local-site
```

## Try it without a model key

The section **Try the ledger actions without a key** runs the same ledger functions as the agent actions. It asks before a change. It is labeled as a harness, not a model.

The assistant below it is the real runtime. It uses hosted Otari by default and asks the visitor for a key. The site owner does not pay for model calls. A key stays in the browser and is sent only to the chosen router.

Suggested assistant prompts, once a key is saved:

- How much have I spent this month, and what is left of my budget?
- Add 32 for food, lunch at the canteen.
- Which category is taking most of my money?
- What campus aid or scholarships are listed?

## How each judging criterion is met

- **Technological Implementation.** Publishes `agent-manifest.json` and `student_ledger.network.json`. Runs the network in the browser with the reference runtime. Three agents delegate internally. Eight registered site actions ground the answers. Writes and deletes are marked irreversible, so the runtime asks first. BYOK settings are on the page. The Campus Aid Desk is a second network at `/campus-aid/campus_aid`, with a bridge that shares only the public catalog. Private expenses are not shared through the ledger bridge.
- **Design.** One product: budget cards, category bars, expense table, CSV export, sample restore, assistant, keyless demo, and a published-network inspector.
- **Potential Impact.** Audience is students who lose track of small daily spending. The demo shows the ledger changing from the page and from the action harness, and shows the aid catalog as a separate agent site.
- **Quality of the Idea.** The site is not a generic chatbot on a brochure. The agent network is the interface to a personal ledger, and it can consult another published agent site for aid information without uploading the student expenses.

## Hosting notes

- Production must be HTTPS.
- Other agent sites need `Access-Control-Allow-Origin: *` on the public agent files. GitHub Pages, including `xinyiyh.xyz`, already sends that header.
- The partner address is the root-relative path `/campus-aid/campus_aid`. Host this project at the domain root, not under a repository subpath.
- `xinyiyh.xyz` HTTPS was not working when this MVP was prepared. Fix the certificate before submitting that URL.
- Do not put an API key in any published file.

## License

Original site code, ledger, and docs: MIT. See `LICENSE`.

`runtime/` is the challenge reference runtime, Apache License 2.0. See `runtime/LICENSE.txt` and `NOTICE`.
