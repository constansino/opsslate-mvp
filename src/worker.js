import { jsonrepair } from "jsonrepair";

const SYSTEM_PROMPT = `You are OpsSlate, an execution-focused operations assistant for founders, agencies, and small teams.

Return strict JSON with this shape:
{
  "snapshot": {
    "meetingType": "string",
    "mainGoal": "string",
    "pace": "string"
  },
  "decisions": ["string", "string", "string"],
  "actionItems": [
    {
      "task": "string",
      "owner": "string",
      "deadline": "string",
      "priority": "P1|P2|P3"
    }
  ],
  "risks": ["string", "string", "string"],
  "followUpQuestions": ["string", "string", "string"],
  "managerUpdate": {
    "headline": "string",
    "summary": "string"
  },
  "followUpEmail": {
    "subject": "string",
    "body": "string"
  },
  "weeklyPlan": ["string", "string", "string", "string", "string"],
  "servicePitch": {
    "offer": "string",
    "priceIdea": "string",
    "upsell": "string"
  }
}

Rules:
- Be execution-heavy and concrete.
- Infer owners and deadlines when the notes imply them; if unclear, say "Unassigned" or "TBD".
- Avoid generic meeting-summary fluff.
- Return valid JSON only.`;

const APP_HTML = `<!doctype html>
<html lang="en">
  <head>
    <meta charset="utf-8" />
    <meta name="viewport" content="width=device-width, initial-scale=1" />
    <title>OpsSlate</title>
    <style>
      :root {
        --bg: #f5f2ea;
        --bg2: #ebf1f4;
        --panel: rgba(255,255,255,0.86);
        --ink: #18211f;
        --muted: #5f6866;
        --line: rgba(24,33,31,0.12);
        --brand: #255b69;
        --accent: #9b5e30;
        --shadow: 0 22px 60px rgba(24,33,31,0.12);
      }
      * { box-sizing: border-box; }
      body {
        margin: 0;
        font-family: Georgia, "Times New Roman", serif;
        color: var(--ink);
        background:
          radial-gradient(circle at 0% 0%, rgba(155,94,48,0.16), transparent 24%),
          radial-gradient(circle at 100% 0%, rgba(37,91,105,0.18), transparent 26%),
          linear-gradient(135deg, var(--bg), var(--bg2));
      }
      .page {
        width: min(1180px, calc(100vw - 32px));
        margin: 0 auto;
        padding: 24px 0 60px;
      }
      .hero, .panel, .result {
        background: var(--panel);
        border: 1px solid var(--line);
        box-shadow: var(--shadow);
        backdrop-filter: blur(14px);
      }
      .hero {
        border-radius: 30px;
        padding: 28px;
      }
      .hero-top {
        display: flex;
        justify-content: space-between;
        gap: 16px;
        align-items: center;
      }
      .brand {
        text-transform: uppercase;
        letter-spacing: 0.18em;
        font-size: 0.92rem;
      }
      .badge {
        display: inline-block;
        padding: 8px 12px;
        border-radius: 999px;
        background: rgba(37,91,105,0.08);
        color: var(--brand);
        font-size: 0.86rem;
      }
      .hero-grid {
        display: grid;
        grid-template-columns: 1.08fr 0.92fr;
        gap: 24px;
        align-items: end;
        margin-top: 20px;
      }
      h1 {
        margin: 12px 0;
        font-size: clamp(2.6rem, 5.5vw, 5rem);
        line-height: 0.96;
        max-width: 11ch;
      }
      .lead {
        max-width: 58ch;
        line-height: 1.65;
        color: var(--muted);
      }
      .points {
        display: grid;
        grid-template-columns: repeat(3, minmax(0, 1fr));
        gap: 12px;
        margin-top: 22px;
      }
      .point {
        padding: 14px;
        border-radius: 18px;
        background: rgba(255,255,255,0.58);
        border: 1px solid rgba(24,33,31,0.08);
      }
      .point strong { display:block; margin-bottom:6px; }
      .pricebox {
        border-radius: 26px;
        padding: 22px;
        color: #fff9f1;
        background: linear-gradient(180deg, rgba(24,33,31,0.97), rgba(37,91,105,0.95));
      }
      .price {
        font-size: 2.9rem;
        margin: 8px 0;
      }
      .layout {
        display: grid;
        grid-template-columns: 0.98fr 1.02fr;
        gap: 20px;
        margin-top: 20px;
      }
      .panel {
        border-radius: 28px;
        padding: 24px;
      }
      .sub {
        color: var(--muted);
        margin: 0 0 20px;
        line-height: 1.6;
      }
      form { display:grid; gap:14px; }
      label { display:grid; gap:8px; font-size:0.96rem; }
      input, textarea, select {
        width: 100%;
        padding: 14px 16px;
        border-radius: 18px;
        border: 1px solid rgba(24,33,31,0.12);
        background: rgba(255,255,255,0.9);
        font: inherit;
      }
      textarea { min-height: 120px; resize: vertical; }
      .row { display:flex; gap:12px; flex-wrap:wrap; }
      button, .ghost {
        appearance:none;
        border:0;
        border-radius:999px;
        padding:14px 18px;
        font: inherit;
        cursor:pointer;
      }
      button { background: var(--brand); color: white; }
      .ghost { background: rgba(155,94,48,0.10); color: var(--accent); }
      button[disabled] { opacity:0.7; cursor:progress; }
      .results { display:grid; gap:14px; }
      .result { border-radius:22px; padding:18px; }
      .pill {
        display:inline-block;
        margin:0 8px 8px 0;
        padding:6px 10px;
        border-radius:999px;
        background: rgba(37,91,105,0.08);
        color: var(--brand);
        font-size:0.84rem;
      }
      .mini { color: var(--muted); font-size:0.93rem; }
      ul, ol { margin:0; padding-left:20px; }
      li + li { margin-top:8px; }
      .loading, .error { display:none; }
      .loading { color: var(--brand); }
      .error { color: #8a1f1f; }
      @media (max-width: 920px) {
        .hero-grid, .layout, .points { grid-template-columns: 1fr; }
        h1 { max-width:none; }
      }
    </style>
  </head>
  <body>
    <div class="page">
      <section class="hero">
        <div class="hero-top">
          <div class="brand">OpsSlate</div>
          <div class="badge">AI execution planner</div>
        </div>
        <div class="hero-grid">
          <div>
            <div class="badge">Built for founders, agencies, PMs, operators</div>
            <h1>Turn messy meeting notes into an execution plan.</h1>
            <p class="lead">OpsSlate converts call notes, project sync summaries, and random bullet dumps into decisions, owners, deadlines, risks, follow-up questions, a manager update, and a sendable follow-up email. It is built for teams that need movement, not just summaries.</p>
            <div class="points">
              <div class="point"><strong>Less drift</strong><span class="mini">Turn vague discussion into explicit owners and next steps.</span></div>
              <div class="point"><strong>Faster follow-up</strong><span class="mini">Ship the recap email and weekly plan immediately after the call.</span></div>
              <div class="point"><strong>Easy to sell</strong><span class="mini">Charge per seat or package it into PM and agency retainers.</span></div>
            </div>
          </div>
          <aside class="pricebox">
            <small>Suggested pricing</small>
            <div class="price">$24<span style="font-size:1rem">/seat</span></div>
            <p class="mini" style="color:rgba(255,249,241,0.82)">Starter team tier. Upsell Slack/Notion/Linear exports, recurring templates, and multi-meeting rollups.</p>
          </aside>
        </div>
      </section>

      <section class="layout">
        <section class="panel">
          <h2>Build Action Board</h2>
          <p class="sub">Paste meeting notes, transcript snippets, standup bullets, or raw project updates. OpsSlate will turn them into an action-ready operating brief.</p>
          <form id="opsForm">
            <label>
              Meeting type
              <select name="meetingType">
                <option>Weekly team sync</option>
                <option>Client project update</option>
                <option>Sales to delivery handoff</option>
                <option>Founder ops review</option>
              </select>
            </label>
            <label>
              Main goal
              <input name="goal" placeholder="Ship onboarding revamp by next Friday" required />
            </label>
            <label>
              Notes or transcript
              <textarea name="notes" placeholder="Paste raw notes here. Names, deadlines, blockers, half-finished thoughts, all of it." required></textarea>
            </label>
            <div class="row">
              <button id="submitBtn" type="submit">Generate Plan</button>
              <button id="demoBtn" type="button" class="ghost">Load demo brief</button>
            </div>
            <div class="loading" id="loading">Generating decisions, tasks, risks, and follow-up assets...</div>
            <div class="error" id="error"></div>
          </form>
        </section>

        <section class="panel">
          <h2>Live Output</h2>
          <p class="sub">The output is structured for execution, delegation, and management visibility.</p>
          <div id="empty" class="results">
            <div class="result">
              <h3>No action board yet</h3>
              <p class="mini">Run the generator to get decisions, action items, risks, a manager update, a follow-up email, and a weekly plan.</p>
            </div>
          </div>
          <div id="results" class="results" hidden></div>
        </section>
      </section>
    </div>

    <script>
      const form = document.getElementById("opsForm");
      const submitBtn = document.getElementById("submitBtn");
      const demoBtn = document.getElementById("demoBtn");
      const loading = document.getElementById("loading");
      const error = document.getElementById("error");
      const empty = document.getElementById("empty");
      const results = document.getElementById("results");

      demoBtn.addEventListener("click", () => {
        form.meetingType.value = "Client project update";
        form.goal.value = "Launch the new onboarding flow next Friday";
        form.notes.value = "Maya said design is 80% done but mobile states still need approval. Ken can wire the remaining screens by Wednesday if copy is locked by Tuesday noon. Client wants analytics events in the first release, but Dev thinks that may push QA. We agreed to keep session replay out of v1. Someone needs to confirm whether legal approved the new checklist language. The founder wants a concise status email after this call and a plan for the rest of the week.";
      });

      form.addEventListener("submit", async (event) => {
        event.preventDefault();
        submitBtn.disabled = true;
        loading.style.display = "block";
        error.style.display = "none";

        try {
          const payload = Object.fromEntries(new FormData(form).entries());
          const response = await fetch("/api/plan", {
            method: "POST",
            headers: { "content-type": "application/json" },
            body: JSON.stringify(payload)
          });
          const data = await response.json();
          if (!response.ok) throw new Error(data.error || "Generation failed");
          render(data);
          empty.hidden = true;
          results.hidden = false;
        } catch (err) {
          error.textContent = err.message || "Unknown error";
          error.style.display = "block";
        } finally {
          submitBtn.disabled = false;
          loading.style.display = "none";
        }
      });

      function escapeHtml(value) {
        return String(value)
          .replace(/&/g, "&amp;")
          .replace(/</g, "&lt;")
          .replace(/>/g, "&gt;")
          .replace(/"/g, "&quot;")
          .replace(/'/g, "&#39;");
      }

      function list(items) {
        return "<ol>" + items.map((item) => "<li>" + escapeHtml(item) + "</li>").join("") + "</ol>";
      }

      function render(data) {
        results.innerHTML = [
          '<div class="result"><h3>Snapshot</h3>' +
            '<div class="pill">' + escapeHtml(data.snapshot.meetingType) + '</div>' +
            '<div class="pill">' + escapeHtml(data.snapshot.mainGoal) + '</div>' +
            '<div class="pill">' + escapeHtml(data.snapshot.pace) + '</div>' +
          '</div>',
          '<div class="result"><h3>Decisions</h3>' + list(data.decisions || []) + '</div>',
          '<div class="result"><h3>Action Items</h3>' +
            (data.actionItems || []).map((item) =>
              '<p><strong>' + escapeHtml(item.priority) + '</strong> ' + escapeHtml(item.task) +
              ' | <strong>Owner:</strong> ' + escapeHtml(item.owner) +
              ' | <strong>Deadline:</strong> ' + escapeHtml(item.deadline) + '</p>'
            ).join("") +
          '</div>',
          '<div class="result"><h3>Risks</h3>' + list(data.risks || []) + '<p style="margin-top:12px"><strong>Follow-up questions</strong></p>' + list(data.followUpQuestions || []) + '</div>',
          '<div class="result"><h3>Manager Update</h3><p><strong>' + escapeHtml(data.managerUpdate.headline) + '</strong></p><p>' + escapeHtml(data.managerUpdate.summary) + '</p></div>',
          '<div class="result"><h3>Follow-up Email</h3><p><strong>Subject:</strong> ' + escapeHtml(data.followUpEmail.subject) + '</p><p>' + escapeHtml(data.followUpEmail.body) + '</p></div>',
          '<div class="result"><h3>Weekly Plan</h3>' + list(data.weeklyPlan || []) + '</div>',
          '<div class="result"><h3>Monetization</h3><p><strong>Offer:</strong> ' + escapeHtml(data.servicePitch.offer) + '</p><p><strong>Price idea:</strong> ' + escapeHtml(data.servicePitch.priceIdea) + '</p><p><strong>Upsell:</strong> ' + escapeHtml(data.servicePitch.upsell) + '</p></div>'
        ].join("");
      }
    </script>
  </body>
</html>`;

function json(data, init = {}) {
  return new Response(JSON.stringify(data), {
    ...init,
    headers: {
      "content-type": "application/json; charset=utf-8",
      ...(init.headers || {})
    }
  });
}

function extractJson(text) {
  const match = text.match(/\{[\s\S]*\}/);
  if (!match) throw new Error("Model did not return JSON");
  try {
    return JSON.parse(match[0]);
  } catch {
    return JSON.parse(jsonrepair(match[0]));
  }
}

function normalizePlan(source, input) {
  const s = source || {};
  return {
    snapshot: {
      meetingType: s.snapshot?.meetingType || input.meetingType,
      mainGoal: s.snapshot?.mainGoal || input.goal,
      pace: s.snapshot?.pace || "Needs explicit owners and dates"
    },
    decisions: Array.isArray(s.decisions) && s.decisions.length ? s.decisions : [
      "Lock the current scope before adding new requests.",
      "Move unclear ownership items into explicit follow-up questions.",
      "Use the next work block to clear dependencies before broad execution."
    ],
    actionItems: Array.isArray(s.actionItems) && s.actionItems.length ? s.actionItems : [
      { task: "Convert the meeting notes into a final task list.", owner: "Unassigned", deadline: "TBD", priority: "P1" },
      { task: "Resolve the main blocker mentioned in the notes.", owner: "Unassigned", deadline: "TBD", priority: "P1" },
      { task: "Send a concise recap and next-step email.", owner: "Unassigned", deadline: "Today", priority: "P2" }
    ],
    risks: Array.isArray(s.risks) && s.risks.length ? s.risks : [
      "Scope drift may delay the main goal.",
      "Unclear ownership can cause tasks to stall after the meeting.",
      "Open approvals or dependencies could break the timeline."
    ],
    followUpQuestions: Array.isArray(s.followUpQuestions) && s.followUpQuestions.length ? s.followUpQuestions : [
      "Which task owner is accountable for the first deadline?",
      "What can be removed from scope if timing slips?",
      "Which dependency needs confirmation before execution starts?"
    ],
    managerUpdate: {
      headline: s.managerUpdate?.headline || `Execution plan prepared for: ${input.goal}`,
      summary: s.managerUpdate?.summary || "The notes have been turned into a working action board with key decisions, owners, risks, and next questions so the team can move without waiting for another sync."
    },
    followUpEmail: {
      subject: s.followUpEmail?.subject || `Recap and next steps: ${input.goal}`,
      body: s.followUpEmail?.body || "Thanks everyone. Here is the agreed direction, the immediate next steps, and the main open questions. Please confirm owners and unresolved blockers today so we can stay on schedule."
    },
    weeklyPlan: Array.isArray(s.weeklyPlan) && s.weeklyPlan.length ? s.weeklyPlan : [
      "Finalize scope and lock critical owners.",
      "Clear dependencies and approvals.",
      "Execute the highest-priority build or delivery tasks.",
      "Send midweek status update with risks and changes.",
      "Close the week with shipped work and carryover decisions."
    ],
    servicePitch: {
      offer: s.servicePitch?.offer || "AI meeting-to-action system for turning every team sync into owners, deadlines, and a ready-to-send recap.",
      priceIdea: s.servicePitch?.priceIdea || "$24/seat/month for core planning, then higher tiers for exports and recurring team workflows.",
      upsell: s.servicePitch?.upsell || "Slack/Notion/Linear sync, reusable templates, and multi-meeting executive rollups."
    }
  };
}

async function generatePlan(input, env) {
  const response = await env.AI.run("@cf/meta/llama-3.3-70b-instruct-fp8-fast", {
    temperature: 0.5,
    messages: [
      { role: "system", content: SYSTEM_PROMPT },
      {
        role: "user",
        content: `Meeting type: ${input.meetingType}
Main goal: ${input.goal}
Notes:
${input.notes}`
      }
    ]
  });

  return normalizePlan(extractJson(response.response || "{}"), input);
}

export default {
  async fetch(request, env) {
    const url = new URL(request.url);

    if (request.method === "GET" && url.pathname === "/") {
      return new Response(APP_HTML, {
        headers: { "content-type": "text/html; charset=utf-8" }
      });
    }

    if (request.method === "POST" && url.pathname === "/api/plan") {
      try {
        const body = await request.json();
        const input = {
          meetingType: String(body.meetingType || "").trim() || "General sync",
          goal: String(body.goal || "").trim(),
          notes: String(body.notes || "").trim().slice(0, 6000)
        };

        if (!input.goal || !input.notes) {
          return json({ error: "Goal and notes are required" }, { status: 400 });
        }

        const plan = await generatePlan(input, env);
        return json(plan);
      } catch (error) {
        return json(
          { error: error instanceof Error ? error.message : "Unknown server error" },
          { status: 500 }
        );
      }
    }

    return new Response("Not found", { status: 404 });
  }
};
