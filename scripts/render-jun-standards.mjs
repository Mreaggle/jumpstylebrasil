import { assessmentScale, evaluateAssessment } from "../src/scripts/jun-assessment.js";

const criteria = [
  {
    id: "power",
    name: "Power",
    iconName: "bolt",
    focus: "Intensity & energy",
    description: "Strength, explosiveness, amplitude and sustained energy throughout the performance.",
    subcriteria: ["Explosiveness", "Intensity", "Endurance", "Amplitude", "Consistency"],
    example: 8
  },
  {
    id: "onbeat",
    name: "Onbeat",
    iconName: "music",
    focus: "Musical synchronization",
    description: "Timing and precision of movements against the beat, tempo and rhythm of the music.",
    subcriteria: ["Rhythmic accuracy", "Consistency", "Musicality", "BPM control", "Synchronization"],
    example: 9
  },
  {
    id: "technique",
    name: "Technique",
    iconName: "target",
    focus: "Execution & control",
    description: "Clean movements, posture, balance, fluidity and overall body control.",
    subcriteria: ["Balance", "Centering", "Posture", "Handmoves", "Fluidity"],
    example: 7.5
  },
  {
    id: "variety",
    name: "Variety",
    iconName: "shuffle",
    focus: "Repertoire & creativity",
    description: "Diversity of tricks, combos, bases, transitions and creative choreography.",
    subcriteria: ["Trickset", "Combos", "Originality", "Creativity", "Complexity"],
    example: 8.5
  }
];

const divisions = [
  ["Beginners", "Fundamentals"],
  ["Intermediate", "Control and repertoire"],
  ["Advanced", "Complexity and identity"]
];
const formats = [
  ["Solo", "1 jumper", 1],
  ["Duo", "2 jumpers", 2],
  ["Trio", "3 jumpers", 3],
  ["Group / Multi", "4+ jumpers", 4]
];
const stages = [
  ["Registration", "Participant sign-up"],
  ["Qualification", "Initial assessment and selection"],
  ["Group stage", "Optional, depending on the format"],
  ["Round of 16", "First knockout round, if applicable"],
  ["Quarterfinals", "Eight competitors remain"],
  ["Semifinals", "Four competitors remain"],
  ["Grand final", "Final head-to-head"]
];
const principles = [
  ["Impartiality", "Evaluate the performance independently of nationality, personal relationships and taste."],
  ["Technical merit", "Assess each performance against the published criteria."],
  ["Qualified judges", "Select judges with relevant technical expertise."],
  ["Transparency", "Publish the criteria and explain how results are determined."],
  ["Constructive feedback", "Identify strengths and explain how to improve technique."],
  ["Review and appeals", "Define how disputes are resolved and decisions are reviewed."],
  ["Consistency", "Apply the same rules to each competitor in a category."]
];
const sections = [
  ["organization", "Organizational structure"],
  ["judging-criteria", "The four judging pillars"],
  ["competition", "Competition format"],
  ["scoring", "Scoring & assessment"],
  ["integrity", "Judging integrity & sources"]
];

export function renderJunStandards({ icon, sitePath, repositoryUrl }) {
  const weight = 100 / criteria.length;
  const example = evaluateAssessment(criteria.map(({ example }) => example));
  const frameworkPath = `${repositoryUrl}/tree/main/JumpstyleFrameworks/JUNFrameworks`;
  const node = (name, responsibility) => `<strong>${name}</strong><span>${responsibility}</span>`;
  const sourceLink = (label, url) => `<a href="${url}">${label} <span aria-hidden="true">↗</span></a>`;

  return `<header class="standards-hero">
    <div class="section-inner standards-hero-layout">
      <div>
        <p class="standards-status">Proposed framework <span aria-hidden="true">·</span> Editorial draft</p>
        <h1>Official JUN <span>League Standards</span></h1>
        <p class="standards-lead">A shared framework for organizing Jumpstyle leagues, evaluating performances and giving technical feedback.</p>
        <div class="standards-actions">
          <a class="jun-button" href="#assessment-calculator">Try the calculator <span aria-hidden="true">↓</span></a>
          <a class="jun-text-link standards-download" href="${sitePath("assets/standards/official-jun-league-standards.pdf")}" download="OFFICIAL JUN LEAGUE STANDARDS.pdf">${icon("download")}Save as PDF</a>
        </div>
      </div>
      <nav class="standards-index" aria-label="Standards sections">
        <h2>On this page</h2>
        <ul>${sections.map(([id, label]) => `<li><a href="#${id}">${label}<span aria-hidden="true">↓</span></a></li>`).join("")}</ul>
      </nav>
    </div>
  </header>

  <section class="jun-section standards-section" id="organization" aria-labelledby="organization-title">
    <div class="section-inner">
      <header class="standards-heading">
        <h2 id="organization-title">Organizational structure</h2>
        <p>JUN develops shared frameworks and best practices. National communities and independent organizations manage their own events.</p>
      </header>
      <ol class="standards-org">
        <li><div class="standards-org-node standards-org-root">${node("JUN", "Shared frameworks, standards and best practices")}</div></li>
        <li><div class="standards-org-node">${node("National community or independent organization", "Autonomous competition management")}</div></li>
        <li><div class="standards-org-node">${node("League administration", "Event rules, governance and coordination")}</div></li>
        <li class="standards-org-branch">
          <ul class="standards-org-roles">
            <li class="standards-org-node">${node("Organizers", "Registration, scheduling and brackets")}</li>
            <li class="standards-org-node">${node("Judges", "Technical evaluation, scoring and feedback")}</li>
            <li class="standards-org-node">${node("Moderators", "Competition integrity and disputes")}</li>
          </ul>
        </li>
        <li><div class="standards-org-node standards-org-competitors">${node("Competitors / Jumpers", "Performances and entry submissions")}</div></li>
      </ol>
    </div>
  </section>

  <section class="jun-section standards-section" id="judging-criteria" aria-labelledby="judging-criteria-title">
    <div class="section-inner">
      <header class="standards-heading">
        <h2 id="judging-criteria-title">The four judging pillars</h2>
        <p>The Jumpstyle Brasil manifesto and FAQ document the four core criteria. The subcriteria below are examples. Organizers can publish additional criteria and explain how they are used.</p>
      </header>
      <div class="standards-criteria">
        ${criteria.map(({ id, name, iconName, focus, description, subcriteria }) => `<article class="standards-criterion standards-accent-${id}">
          <header><span class="standards-criterion-icon">${icon(iconName)}</span><div><h3>${name}</h3><p>${focus}</p></div></header>
          <p class="standards-criterion-description">${description}</p>
          <h4>Illustrative subcriteria</h4>
          <ul>${subcriteria.map((item) => `<li>${item}</li>`).join("")}</ul>
        </article>`).join("")}
      </div>
    </div>
  </section>

  <section class="jun-section standards-section" id="competition" aria-labelledby="competition-title">
    <div class="section-inner">
      <header class="standards-heading">
        <h2 id="competition-title">Competition format</h2>
        <p>Choose divisions, performance formats and tournament stages that suit the size of your league.</p>
      </header>
      <div class="standards-competition">
        <div>
          <h3>Skill divisions</h3>
          <ul class="standards-divisions">${divisions.map(([name, focus]) => `<li>${node(name, focus)}</li>`).join("")}</ul>
          <h3>Performance formats</h3>
          <ul class="standards-formats">${formats.map(([name, group, count]) => `<li><span class="standards-format-icons" aria-hidden="true">${icon("jumper").repeat(count)}</span>${node(name, group)}</li>`).join("")}</ul>
        </div>
        <div class="standards-progression">
          <h3>Example tournament progression</h3>
          <ol>${stages.map(([name, description]) => `<li><div>${node(name, description)}</div></li>`).join("")}</ol>
          <p class="standards-champion">${icon("trophy")}${node("League champion", "Final technical result")}</p>
        </div>
      </div>
    </div>
  </section>

  <section class="jun-section standards-section standards-scoring" id="scoring" aria-labelledby="scoring-title">
    <div class="section-inner">
      <header class="standards-heading">
        <h2 id="scoring-title">Scoring &amp; assessment</h2>
        <p>The proposed system gives each of the four criteria equal weight. Move the sliders to see how the final score changes.</p>
      </header>
      <div class="standards-score-layout">
        <section class="standards-calculator" id="assessment-calculator" aria-labelledby="assessment-title">
          <form data-jun-assessment>
            <div class="standards-calculator-heading">
              <h3 id="assessment-title">Assessment calculator</h3>
              <button type="reset">${icon("reset")}Reset example</button>
            </div>
            <div class="standards-results">
              <dl role="status" aria-atomic="true">
                <div><dt>Final score</dt><dd><span data-final-score>${example.score}</span> <small>/ ${assessmentScale}</small></dd></div>
                <div><dt>Overall performance</dt><dd data-overall-performance>${example.performance}</dd></div>
              </dl>
              <meter aria-hidden="true" min="0" max="100" value="${example.percent}"></meter>
            </div>
            <div class="standards-score-inputs">
              ${criteria.map(({ id, name, iconName, example: value }) => `<div class="standards-score-control standards-accent-${id}">
                <div><label for="score-${id}">${icon(iconName)}${name}</label><span class="standards-input-value"><span data-value-for="score-${id}">${value.toFixed(1)}</span> / ${assessmentScale}</span></div>
                <input id="score-${id}" name="${id}" type="range" min="0" max="${assessmentScale}" step="0.1" value="${value}" style="--score-fill: ${100 * value / assessmentScale}%">
              </div>`).join("")}
            </div>
          </form>
        </section>
        <aside class="standards-scoring-notes" aria-label="Scoring rules">
          <h3>Illustrative weights</h3>
          <ul>${criteria.map(({ id, name }) => `<li class="standards-accent-${id}"><span>${name}</span><strong>${weight}%</strong><span class="standards-weight-track" aria-hidden="true"><span style="width: ${weight}%"></span></span></li>`).join("")}</ul>
          <p class="standards-weight-total"><strong>Total</strong><strong>100%</strong></p>
          <h3>Calculation</h3>
          <p><strong>Final score</strong> = (${criteria.map(({ name }) => name).join(" + ")}) / ${criteria.length}</p>
          <p><strong>Overall performance</strong> = (Final score / ${assessmentScale}) × 100%</p>
          <p>For multiple judges, organizers should publish how scores are combined and ties are resolved.</p>
        </aside>
      </div>
    </div>
  </section>

  <section class="jun-section standards-section" id="integrity" aria-labelledby="integrity-title">
    <div class="section-inner">
      <header class="standards-heading">
        <h2 id="integrity-title">Judging integrity &amp; sources</h2>
        <p>Consistent judging rewards the quality of each performance against criteria shared before the competition.</p>
      </header>
      <div class="standards-integrity">
        <ul class="standards-principles" aria-label="Judging principles">
          ${principles.map(([name, description]) => `<li><span>${icon("check")}</span><div>${node(name, description)}</div></li>`).join("")}
        </ul>
        <div class="standards-references">
          <h3>Source documentation</h3>
          <ul>
            <li>${sourceLink("JUN Frameworks", frameworkPath)}<p>Competition frameworks, technical assessment and feedback.</p></li>
            <li>${sourceLink("JUN historical organizational model", `${repositoryUrl}/blob/main/docs/legacy/README-2025.md`)}<p>Decentralized organization and shared standards in the legacy README.</p></li>
            <li><strong>Jumpstyle Brasil</strong><p>Community definitions of the four core criteria and league evaluation.</p><div class="standards-reference-links">${sourceLink("Manifesto", sitePath("/manifesto/"))}${sourceLink("FAQ", sitePath("/faq/"))}</div></li>
            <li>${sourceLink("Original framework documents", `${frameworkPath}/JUNFrameworks`)}<p>English, Portuguese and Spanish editions from the JUN repository.</p></li>
          </ul>
        </div>
      </div>
      <aside class="standards-scope">
        <h3>Status and scope</h3>
        <p>This editorial draft presents the governance structure, competition formats, subcriteria, scoring and judging procedures as proposals for community review ahead of any formal adoption.</p>
      </aside>
    </div>
  </section>`;
}
