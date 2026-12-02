import fs from "node:fs";
import path from "node:path";
import crypto from "node:crypto";
import { markdownLinks, parseGlobalTimeline, timelineText } from "../src/generated/jun-timeline.mjs";
import { countrySearchNames, sourceKey, youtubeId } from "../src/generated/jun-search.mjs";
import { renderJunStandards } from "./render-jun-standards.mjs";

const root = process.cwd();
const dist = path.join(root, "dist");
const siteData = readJson("src/data/site-data.json");
const junData = readJson("src/data/jun-data.json");
const junHistory = readJson("src/data/jun-history.json");
const junVolunteers = readJson("src/data/jun-volunteers.json");
const junResearch = readJson("src/data/jun-research.json");
const archiveMedia = readJson("src/data/archive-media.json");
const junMedia = readJson("src/data/jun-media.json");
const historyData = readJson("src/data/history.json");
const translationData = readJson("src/data/translation-languages.json");
const globalTimelineMarkdown = fs.readFileSync(path.join(root, "src/data/global-timeline.md"), "utf8");
const globalTimeline = parseGlobalTimeline(globalTimelineMarkdown);
const videoAsset = "assets/archive-media.css";
const junRoute = "/JUN/";
const junHistoryRoute = "/JUN/history/";
const junCountriesRoute = "/JUN/countries/";
const junFiguresRoute = "/JUN/key-figures/";
const junSourcesRoute = "/JUN/sources/";
const standardsRoute = "/JUN/standards/";
const volunteersRoute = "/JUN/volunteers/";
const junUrl = new URL(junRoute, siteData.site.url).href;
const junHistoryUrl = new URL(junHistoryRoute, siteData.site.url).href;
const junEditorialPolicyUrl = `${junData.repositoryUrl}/blob/main/docs/EDITORIAL_POLICY.md`;
const junSourceRegistryUrl = `${junData.repositoryUrl}/blob/main/data/source-registry.json`;
const standardsStyle = "assets/jun-standards.css";
const assessmentScript = "assets/jun-assessment.js";
const junModule = fs.readFileSync(path.join(root, "src/scripts/jun-search.js"), "utf8");
const junIndexModule = fs.readFileSync(path.join(root, "src/scripts/jun-indexes.js"), "utf8");
const junSearchCore = fs.readFileSync(path.join(root, "src/generated/jun-search.mjs"), "utf8");
const originalContent = readJson("src/data/original-content.json");
const assetVersion = crypto.createHash("sha256")
  .update(fs.readFileSync(path.join(root, "src/styles/site.css")))
  .update(fs.readFileSync(path.join(root, "src/styles/jsb.css")))
  .update(fs.readFileSync(path.join(root, "src/styles/jun.css")))
  .update(fs.readFileSync(path.join(root, "src/styles/jun-standards.css")))
  .update(fs.readFileSync(path.join(root, "src/styles/fbs.css")))
  .update(fs.readFileSync(path.join(root, "src/styles/archive-media.css")))
  .update(fs.readFileSync(path.join(root, "src/styles/credit.css")))
  .update(fs.readFileSync(path.join(root, "src/scripts/main.js")))
  .update(junModule)
  .update(junIndexModule)
  .update(junSearchCore)
  .update(fs.readFileSync(path.join(root, "src/scripts/jun-assessment.js")))
  .digest("hex")
  .slice(0, 12);
const originalByPage = new Map(originalContent.pages.map((page) => [page.page, page]));
const junCountries = new Map(junData.countries.map((country) => [country.code, country]));
const countryCodes = new Set(junData.countries.map((country) => country.code));
const junIndexPages = new Map([
  [junCountriesRoute, renderJunCountries],
  [junFiguresRoute, renderJunFigures],
  [junSourcesRoute, renderJunSources]
]);
const junMediaBySource = new Map(Object.entries(junMedia.sources).map(([url, entry]) => [sourceKey(url), { ...entry, url }]));
const junVideoBySource = new Map(Object.entries(junMedia.videos).map(([url, entry]) => [sourceKey(url), entry]));
const junRecordMedia = new Map(globalTimeline.events.map(({ id, markdown }) => {
  const citationUrls = [...markdownLinks(markdown)].map(({ url }) => url);
  const sourceUrls = [...(junMedia.records[id] ?? []), ...citationUrls];
  return [id, collectJunMedia(sourceUrls, archiveMedia.recordImages[id])];
}));

fs.rmSync(dist, { recursive: true, force: true });
fs.mkdirSync(dist, { recursive: true });
copyFile("src/styles/site.css", "assets/site.css");
copyFile("src/styles/jsb.css", "assets/jsb.css");
copyFile("src/styles/jun.css", "assets/jun.css");
copyFile("src/styles/jun-standards.css", standardsStyle);
copyFile("src/styles/fbs.css", "assets/fbs.css");
copyFile("src/styles/archive-media.css", videoAsset);
copyFile("src/styles/credit.css", "assets/credit.css");
copyFile("src/scripts/main.js", "assets/main.js");
copyFile("src/scripts/jun-assessment.js", assessmentScript);
writeText(`assets/jun-search-${assetVersion}.js`, junModule.replace("./jun-search-core.mjs", `./jun-search-core-${assetVersion}.mjs`));
writeText(`assets/jun-indexes-${assetVersion}.js`, junIndexModule.replace("./jun-search-core.mjs", `./jun-search-core-${assetVersion}.mjs`));
writeText(`assets/jun-search-core-${assetVersion}.mjs`, junSearchCore);
copyFile("width_200.png", "assets/jumper-logo.png");
copyFile("fbs.png", "assets/fireborn-squad.png");
copyFile("JUN LOGO.png", "assets/jun-logo.png");
copyDir("src/assets/archive", "assets/archive");
copyDir("src/assets/standards", "assets/standards");
copyFile("src/assets/fonts/PixelOperator.woff", "assets/fonts/PixelOperator.woff");
copyFile("src/assets/fonts/PixelOperator-Bold.woff", "assets/fonts/PixelOperator-Bold.woff");
copyFile("width_200.png", "favicon.png");

for (const page of siteData.pages) {
  writeRoute(page.route, renderPage(page));
}

writeRoute("/404.html", render404());
writeText("robots.txt", `User-agent: *\nAllow: /\n\nSitemap: ${siteData.site.url}sitemap.xml\n`);
writeText("sitemap.xml", renderSitemap());
writeText("favicon.svg", renderFavicon());
writeText("llms.txt", renderLlmsIndex());
writeText("JUN/llms.txt", renderJunLlms());
writeText("JUN/history.md", renderJunHistoryMarkdown());
writeText("JUN/global-timeline.md", globalTimelineMarkdown);
writeText(`${siteData.site.indexNowKey}.txt`, siteData.site.indexNowKey);
copyDir("static/STL", "STL");

function copyFile(from, to) {
  const target = path.join(dist, to);
  fs.mkdirSync(path.dirname(target), { recursive: true });
  fs.copyFileSync(path.join(root, from), target);
}

function copyDir(from, to) {
  const source = path.join(root, from);
  if (!fs.existsSync(source)) return;
  const target = path.join(dist, to);
  fs.mkdirSync(path.dirname(target), { recursive: true });
  fs.cpSync(source, target, { recursive: true });
}

function readJson(file) {
  return JSON.parse(fs.readFileSync(path.join(root, file), "utf8"));
}

function writeRoute(route, html) {
  const target = route.endsWith(".html")
    ? path.join(dist, route)
    : path.join(dist, route, "index.html");
  fs.mkdirSync(path.dirname(target), { recursive: true });
  fs.writeFileSync(target, html);
}

function writeText(file, text) {
  const target = path.join(dist, file);
  fs.mkdirSync(path.dirname(target), { recursive: true });
  fs.writeFileSync(target, text);
}

function renderPage(page) {
  if (page.route === junHistoryRoute) {
    return renderJunShell({
      title: `${page.title}: Dance, Music and Leagues | JUN`,
      description: page.lead,
      route: page.route,
      body: renderJunHistory(page.title)
    });
  }
  if (page.route === standardsRoute) {
    return renderJunShell({
      title: `${page.title} | JUN`, description: page.lead, route: page.route,
      body: renderJunStandards({ icon, sitePath, repositoryUrl: junData.repositoryUrl })
    });
  }
  if (page.route === volunteersRoute) {
    return renderJunShell({
      title: `${page.title} | JUN`, description: page.lead, route: page.route,
      body: renderJunVolunteers()
    });
  }
  if (junIndexPages.has(page.route)) {
    return renderJunShell({
      title: `${page.title} | JUN`, description: page.lead, route: page.route,
      body: junIndexPages.get(page.route)(page)
    });
  }
  const isFbs = page.route === "/fireborn-squad/";
  const isJun = page.route === junRoute;
  const isHistory = page.route === "/historia/";
  const body = isFbs
    ? [renderFbsHero(page), renderFbs()].join("\n")
    : isJun
      ? [renderJunHero(), renderJun()].join("\n")
      : isHistory ? renderHistory() : [renderHero(page), renderRouteContent(page)].join("\n");

  return (isJun ? renderJunShell : renderShell)({
    title: isJun ? `${junData.archiveTitle} | ${page.title}` : page.route === "/" ? siteData.site.title : `${isHistory ? historyData.title : page.title} | Jumpstyle Brasil`,
    description: isHistory ? historyData.description : page.lead,
    route: page.route,
    body
  });
}

function renderShell({ title, description, route, body }) {
  const canonical = new URL(route === "/" ? "" : route.slice(1), siteData.site.url).href;
  const isFbs = route === "/fireborn-squad/";
  const isHistory = route === "/historia/";
  const socialImage = isFbs ? "assets/fireborn-squad.png" : "assets/jumper-logo.png";
  const signal = ["JUMPSTYLE BRASIL", "OLD SCHOOL", "HARDJUMP", "ON BEAT", "POWER", "COMUNIDADE", "JUMPSTYLE BRASIL", "OLD SCHOOL"];
  const signalSequence = signal.map((item) => `<span>${item}</span>`).join("");
  return `<!doctype html>
<html lang="pt-BR">
<head>
  <meta charset="utf-8">
  <meta name="viewport" content="width=device-width, initial-scale=1">
  ${renderGoogleTag()}
  <title>${escapeHtml(title)}</title>
  <meta name="description" content="${escapeHtml(description)}">
  <meta name="theme-color" content="${isFbs ? "#100b08" : "#002776"}">
  <link rel="canonical" href="${canonical}">
  ${route === "/" ? `<link rel="describedby" type="text/plain" href="${new URL("llms.txt", siteData.site.url).href}">` : ""}
  <link rel="icon" href="${sitePath("favicon.png")}" type="image/png">
  <meta property="og:type" content="website">
  <meta property="og:locale" content="${siteData.site.locale}">
  <meta property="og:title" content="${escapeHtml(title)}">
  <meta property="og:description" content="${escapeHtml(description)}">
  <meta property="og:url" content="${canonical}">
  <meta property="og:image" content="${new URL(socialImage, siteData.site.url).href}">
  <meta name="twitter:card" content="summary_large_image">
  <link rel="preconnect" href="https://fonts.googleapis.com">
  <link rel="preconnect" href="https://fonts.gstatic.com" crossorigin>
  <link href="https://fonts.googleapis.com/css2?family=Handjet:wght@400;500;600;700;800;900&family=Space+Grotesk:wght@400;500;600;700&display=swap" rel="stylesheet">
  <link rel="stylesheet" href="${sitePath("assets/site.css")}?v=${assetVersion}">
  <link rel="stylesheet" href="${sitePath(isFbs ? "assets/fbs.css" : "assets/jsb.css")}?v=${assetVersion}">
  ${isHistory || isFbs ? `<link rel="stylesheet" href="${sitePath(videoAsset)}?v=${assetVersion}">` : ""}
  <link rel="stylesheet" href="${sitePath("assets/credit.css")}?v=${assetVersion}">
  <script type="application/ld+json">${JSON.stringify(jsonLd(route))}</script>
</head>
<body class="${isFbs ? "fbs-page" : isHistory ? "history-page" : route === "/" ? "home-page" : ""}">
  <div class="scroll-meter" data-scroll-meter aria-hidden="true"></div>
  <a class="skip-link" href="#conteudo">Pular para o conteúdo</a>
  ${isFbs ? "" : `<div class="signal-bar" aria-hidden="true"><div class="signal-track"><div class="signal-sequence">${signalSequence}</div><div class="signal-sequence">${signalSequence}</div></div></div>`}
  <header class="site-header">
    <div class="header-inner">
      <a class="brand" href="${isFbs ? sitePath("/fireborn-squad/") : sitePath()}" aria-label="${isFbs ? "Fireborn Squad" : "Jumpstyle Brasil - Início"}"><span class="brand-mark">${isFbs ? "" : '<span class="brand-diamond" aria-hidden="true"></span>'}<img src="${sitePath(isFbs ? "assets/fireborn-squad.png" : "assets/jumper-logo.png")}" alt="" width="${isFbs ? 630 : 199}" height="${isFbs ? 1080 : 181}"></span><span class="brand-copy"><b>${isFbs ? "Fireborn" : "Jumpstyle"}</b><small>${isFbs ? "Squad · Brasil" : "Brasil"}</small></span></a>
      <button class="menu-button" type="button" aria-expanded="false" aria-controls="site-nav" data-menu-button>
        <span class="menu-icon" aria-hidden="true"></span>
        <span class="sr-only">Abrir menu</span>
      </button>
      <nav id="site-nav" class="site-nav" aria-label="Principal" data-site-nav>
        ${siteData.nav.map((item) => `<a href="${sitePath(item.route)}"${item.route === route ? ' aria-current="page"' : ""}>${isFbs ? escapeHtml(item.label) : `${icon(navIcon(item.route))}<span>${escapeHtml(item.label)}</span>`}</a>`).join("")}
      </nav>
    </div>
  </header>
  <main id="conteudo">
    ${body}
  </main>
  ${renderSocialRail(isFbs)}
  ${renderMobileDock(route)}
  <footer class="site-footer">
    <div class="footer-inner">
      <div class="footer-brand"><img src="${sitePath("assets/jumper-logo.png")}" alt="" width="199" height="181"><strong>Jumpstyle Brasil</strong></div>
      <p>Movimento, memória e comunidade. A cultura Jumpstyle brasileira conectando gerações.</p>
      <div class="link-grid">
        ${externalLink("instagram", "Instagram oficial", !isFbs)}
        ${externalLink("whatsapp", "Grupo WhatsApp", !isFbs)}
        ${externalLink("discord", "Servidor Discord", !isFbs)}
        <a class="button secondary" href="${siteData.externalLinks.jun.url}">${isFbs ? "" : icon("globe")}Acervo internacional de Jumpstyle</a>
      </div>
    </div>
  </footer>
  ${renderCredit("pt-BR")}
  <script src="${sitePath("assets/main.js")}?v=${assetVersion}" defer></script>
</body>
</html>`;
}

function renderJunShell({ title, description, route, body }) {
  const isArchive = route === junRoute;
  const isHistory = route === junHistoryRoute;
  const isStandards = route === standardsRoute;
  const canonical = new URL(route.slice(1), siteData.site.url).href;
  const historyImage = archiveMedia.images.koefnoen;
  const socialImage = new URL(isHistory ? `assets/archive/${historyImage.file}` : "assets/jun-logo.png", siteData.site.url).href;
  const sections = [
    ["Timeline", "#timeline", "timeline"],
    ["Countries", junCountriesRoute, "globe"],
    ["Key Figures", junFiguresRoute, "users", "Figures"],
    ["Sources", junSourcesRoute, "archive"],
    ["Standards", standardsRoute, "trophy"],
    ["Volunteers", volunteersRoute, "heart"]
  ];
  const sectionLink = ([label, destination, symbol, shortLabel], mobile = false) => {
    const href = destination.startsWith("#")
      ? `${isArchive ? "" : sitePath("/JUN/")}${destination}`
      : sitePath(destination);
    const current = destination === route ? ' aria-current="page"' : "";
    return `<a href="${href}"${current}>${mobile ? icon(symbol) : ""}${mobile && shortLabel ? shortLabel : label}</a>`;
  };
  return `<!doctype html>
<html lang="en">
<head>
  <meta charset="utf-8">
  <meta name="viewport" content="width=device-width, initial-scale=1">
  ${renderGoogleTag()}
  <title>${escapeHtml(title)}</title>
  <meta name="description" content="${escapeHtml(description)}">
  <meta name="robots" content="index, follow, max-image-preview:large, max-snippet:-1, max-video-preview:-1">
  <meta name="theme-color" content="#08101f">
  <link rel="canonical" href="${canonical}">
  <link rel="describedby" type="text/plain" href="${junUrl}llms.txt">
  ${isHistory ? `<link rel="alternate" type="text/markdown" href="${junUrl}history.md">` : ""}
  <link rel="icon" href="${sitePath("assets/jun-logo.png")}" type="image/png">
  <meta property="og:type" content="${isHistory ? "article" : "website"}">
  <meta property="og:locale" content="en_US">
  <meta property="og:site_name" content="Jumpstyle United Nations">
  <meta property="og:title" content="${escapeHtml(title)}">
  <meta property="og:description" content="${escapeHtml(description)}">
  <meta property="og:url" content="${canonical}">
  <meta property="og:image" content="${socialImage}">
  <meta property="og:image:width" content="${isHistory ? archiveMedia.images.koefnoen.width : 1080}">
  <meta property="og:image:height" content="${isHistory ? archiveMedia.images.koefnoen.height : 1080}">
  <meta property="og:image:alt" content="${escapeHtml(isHistory ? historyImage.en.alt : "Jumpstyle United Nations pixel-art emblem")}">
  <meta name="twitter:card" content="summary_large_image">
  <meta name="twitter:title" content="${escapeHtml(title)}">
  <meta name="twitter:description" content="${escapeHtml(description)}">
  <meta name="twitter:image" content="${socialImage}">
  <link rel="preconnect" href="https://fonts.googleapis.com">
  <link rel="preconnect" href="https://fonts.gstatic.com" crossorigin>
  <link href="https://fonts.googleapis.com/css2?family=Space+Grotesk:wght@400;500;600;700&display=swap" rel="stylesheet">
  <link rel="stylesheet" href="${sitePath("assets/site.css")}?v=${assetVersion}">
  <link rel="stylesheet" href="${sitePath("assets/jun.css")}?v=${assetVersion}">
  ${isArchive || isHistory || isStandards ? `<link rel="stylesheet" href="${sitePath(isStandards ? standardsStyle : videoAsset)}?v=${assetVersion}">` : ""}
  <link rel="stylesheet" href="${sitePath("assets/credit.css")}?v=${assetVersion}">
  <script type="application/ld+json">${JSON.stringify(jsonLd(route)).replaceAll("<", "\\u003c")}</script>
</head>
<body class="jun-page">
  <div class="scroll-meter" data-scroll-meter aria-hidden="true"></div>
  <a class="skip-link" href="#content">Skip to content</a>
  <header class="site-header jun-header">
    <div class="header-inner">
      <a class="brand jun-brand" href="${sitePath("/JUN/")}" aria-label="Jumpstyle United Nations home"><span class="brand-mark"><img src="${sitePath("assets/archive/jun-emblem.webp")}" alt="" width="560" height="560"></span><span class="brand-copy"><b>JUN</b><small>Jumpstyle United Nations</small></span></a>
      <button class="menu-button" type="button" aria-expanded="false" aria-controls="site-nav" data-menu-button>
        <span class="menu-icon" aria-hidden="true"></span><span class="sr-only">Open menu</span>
      </button>
      <nav id="site-nav" class="site-nav jun-nav" aria-label="JUN sections" data-site-nav>
        ${sectionLink(["History", junHistoryRoute])}${sections.map((section) => sectionLink(section)).join("")}<a class="jun-back-link" href="${sitePath()}">Jumpstyle Brasil</a>
        ${renderJunTranslation()}
      </nav>
    </div>
  </header>
  <main id="content">${body}</main>
  <nav class="mobile-dock jun-mobile-dock" aria-label="JUN shortcuts">${sections.map((section) => sectionLink(section, true)).join("")}</nav>
  <footer class="site-footer jun-footer">
    <div class="footer-inner">
      <div class="footer-brand"><img src="${sitePath("assets/jun-logo.png")}" alt="" width="1080" height="1080"><strong>Jumpstyle United Nations</strong></div>
      <p>An open global archive built to preserve the culture, credit its people and give future generations a reliable place to begin.</p>
      <div class="link-grid"><a class="button secondary" href="${sitePath(junHistoryRoute)}">Jumpstyle history</a><a class="button secondary"${isArchive ? ' id="sources" data-jun-section-link' : ""} href="${sitePath(junSourcesRoute)}">Sources</a><a class="button secondary external" href="${junData.repositoryUrl}" target="_blank" rel="noopener noreferrer">Open repository</a><a class="button secondary external" href="${junData.instagramUrl}" target="_blank" rel="noopener noreferrer">Instagram</a><a class="button secondary external" href="${junData.timelineUrl}" target="_blank" rel="noopener noreferrer">Timeline source</a><a class="button secondary" href="${sitePath()}">Jumpstyle Brasil</a></div>
    </div>
  </footer>
  ${renderCredit("en")}
  <script src="${sitePath("assets/main.js")}?v=${assetVersion}" defer></script>
  ${isStandards ? `<script type="module" src="${sitePath(assessmentScript)}?v=${assetVersion}"></script>` : ""}
  ${isArchive ? `<script type="module" src="${sitePath(`assets/jun-search-${assetVersion}.js`)}"></script>` : ""}
  ${route === junCountriesRoute || route === junFiguresRoute ? `<script type="module" src="${sitePath(`assets/jun-indexes-${assetVersion}.js`)}"></script>` : ""}
</body>
</html>`;
}

function renderGoogleTag() {
  return `<!-- Google tag (gtag.js) -->
  <script async src="https://www.googletagmanager.com/gtag/js?id=G-930BMPYP28"></script>
  <script>
    window.dataLayer = window.dataLayer || [];
    function gtag(){dataLayer.push(arguments);}
    gtag('js', new Date());

    gtag('config', 'G-930BMPYP28');
  </script>`;
}

function renderCredit(language) {
  const label = language === "en" ? "Developed &amp; Powered-By" : "Desenvolvido e sustentado por";
  const handle = "@Mreaggle";
  return `<div class="site-credit"><p>${label} <a href="https://instagram.com/mreaggle" target="_blank" rel="noopener noreferrer">${handle}</a></p></div>`;
}

function renderHero(page) {
  const primary = page.primaryCta ? `<a class="button" href="${sitePath(page.primaryCta.route)}">${icon("arrow-right")}${escapeHtml(page.primaryCta.label)}<span aria-hidden="true">→</span></a>` : "";
  const secondaryCta = page.secondaryCta;
  const secondary = secondaryCta ? `<a class="button secondary" href="${secondaryCta.route.startsWith("#") ? secondaryCta.route : sitePath(secondaryCta.route)}">${icon(secondaryCta.icon || navIcon(secondaryCta.route))}${escapeHtml(secondaryCta.label)}</a>` : "";
  return `<section class="hero">
  <div class="section-inner hero-grid">
    <div class="hero-copy">
      <p class="eyebrow"><span>JSB</span>${escapeHtml(page.eyebrow)}</p>
      <h1>${escapeHtml(page.title)}</h1>
      <p class="lead">${escapeHtml(page.lead)}</p>
      ${primary || secondary ? `<div class="actions">${primary}${secondary}</div>` : ""}
    </div>
    <aside class="hero-visual" aria-label="Seletor visual de batidas por minuto" data-beat-stage>
      <span class="flag-shape" aria-hidden="true"><i></i></span>
      <div class="logo-stage"><span class="orbit orbit-one"></span><span class="orbit orbit-two"></span><img src="${sitePath("assets/jumper-logo.png")}" alt="Silhueta de um jumper executando um chute" width="199" height="181"></div>
      <div class="beat-bars" aria-hidden="true">${Array.from({ length: 12 }, (_, index) => `<i style="--i:${index}"></i>`).join("")}</div>
      <div class="measure-status">
        <span class="tempo-readout" aria-live="polite"><strong data-bpm-readout>140</strong> BPM <small>4/4</small></span>
        <div class="beat-count" aria-hidden="true"><i>1</i><i>2</i><i>3</i><i>4</i></div>
      </div>
      <div class="bpm-control" role="group" aria-label="Escolha o BPM da animação">
        <button type="button" data-bpm="140" aria-pressed="true"><strong>140</strong><span>Jump</span></button>
        <button type="button" data-bpm="150" aria-pressed="false"><strong>150</strong><span>Hardstyle</span></button>
        <button type="button" data-bpm="180" aria-pressed="false"><strong>180</strong><span>Hardcore</span></button>
      </div>
    </aside>
  </div>
</section>`;
}

function renderRouteContent(page) {
  switch (page.route) {
    case "/":
      return renderHome();
    case "/all-star/":
      return renderAllStar();
    case "/como-dancar/":
      return renderHowTo();
    case "/roadmap/":
      return renderRoadmap();
    case "/manifesto/":
      return renderManifesto();
    case "/musicas/":
      return renderMusic();
    case "/criadores/":
      return renderCreators();
    case "/fireborn-squad/":
      return renderFbs();
    case "/JUN/":
      return renderJun();
    case "/faq/":
      return renderFaq();
    default:
      return "";
  }
}

function renderHome() {
  const routes = [
    ["História do Jumpstyle", "/historia/", "Dos clubes belgas à cena brasileira.", "timeline"],
    ["Músicas para dançar", "/musicas/", "Faixas marcantes e playlists de treino.", "music"],
    ["Roadmap de treino", "/roadmap/", "Acompanhe a evolução dos seus passos.", "flag"],
    ["All-Star", "/all-star/", "Conheça a competição e seus resultados.", "trophy"],
    ["Fireborn Squad", "/fireborn-squad/", "Conheça o time nacional brasileiro.", "flame"],
    ["Criadores", "/criadores/", "Encontre quem produz conteúdo no Brasil.", "video"],
    ["Manifesto", "/manifesto/", "Leia os princípios da comunidade.", "bolt"]
  ];
  return `<section class="section home-community" id="comunidade">
  <div class="section-inner">
    <div class="section-head"><h2>Comunidade</h2><p>Encontre outros jumpers, acompanhe os encontros e compartilhe seus treinos.</p></div>
    <div class="link-grid">
      ${externalLink("whatsapp", "Grupo WhatsApp")}
      ${externalLink("discord", "Servidor Discord")}
      ${externalLink("instagram", "Instagram oficial")}
      ${externalLink("tiktokHub", "Jumpstyle no TikTok")}
    </div>
  </div>
</section>
<section class="section home-explore">
  <div class="section-inner">
    <div class="section-head"><h2>Entre no passo</h2></div>
    <div class="home-routes">
      <a class="home-start" href="${sitePath("/como-dancar/")}">${icon("shoe")}<strong>Como dançar</strong><span>Aprenda as bases e avance com movimentos, treinos guiados e tutoriais.</span><span class="home-start-action">Acessar os tutoriais ${icon("arrow-right")}</span></a>
      <ul>${routes.map(([label, route, text, symbol]) => `<li><a href="${sitePath(route)}">${icon(symbol)}<span><strong>${escapeHtml(label)}</strong><small>${escapeHtml(text)}</small></span>${icon("arrow-right")}</a></li>`).join("")}</ul>
    </div>
  </div>
</section>
<section class="section home-museum">
  <div class="section-inner home-museum-inner">
    <img src="${sitePath("assets/archive/jun-emblem.webp")}" alt="" width="560" height="560" loading="lazy">
    <div>
      <h2>Jumpstyle United Nations</h2>
      <p>Explore os registros, encontros e pessoas que construíram a história mundial do Jumpstyle.</p>
      <div class="home-museum-links">
        <a class="button" href="${sitePath("/JUN/")}">Abrir museu global</a>
        <a href="${sitePath("/JUN/#timeline")}">Timeline global</a>
          <a href="${sitePath(junFiguresRoute)}">Figuras históricas</a>
      </div>
    </div>
  </div>
</section>`;
}

function renderAllStar() {
  return `<section class="section"><div class="section-inner">
    <div class="section-head"><h2>Entre no All-Star</h2><p>Acesse a área dos participantes, vote nos seus favoritos e acompanhe os resultados.</p></div>
    <div class="card-grid">
      ${card("Área Jumper", "Espaço dos participantes do All-Star.", externalLink("allStarArea", "Abrir área"))}
      ${card("Votar", "Escolha os destaques de cada round.", externalLink("allStarVote", "Votar"))}
      ${card("Resultados", "Acompanhe os rounds e seus vencedores.", externalLink("allStarResults", "Ver resultados"))}
    </div>
  </div></section>`;
}

function renderHistory() {
  const { title, summary, infobox, sections, references, wikipedia } = historyData;
  const referenceNumbers = new Map();
  const renderParts = (parts = []) => parts.map((part) => {
    if (part.media?.image) return renderArchiveImage(part.media.image, "pt-BR");
    if (part.media?.video) return renderArchiveVideo(part.media.video, "pt-BR", part.media.caption);
    const citations = (part.refs || []).map((reference) => {
      if (!Object.hasOwn(references, reference)) throw new Error(`Unknown history reference ${reference}`);
      const firstMention = !referenceNumbers.has(reference);
      if (firstMention) referenceNumbers.set(reference, referenceNumbers.size + 1);
      const number = referenceNumbers.get(reference);
      const id = firstMention ? ` id="citacao-${number}"` : "";
      return `<sup><a${id} href="#referencia-${number}" aria-label="Referência ${number}">[${number}]</a></sup>`;
    }).join("");
    return `<p>${escapeHtml(part.text).replace(/\*([^*]+)\*/g, "<em>$1</em>")}${citations}</p>`;
  }).join("");

  const introduction = renderParts(summary);
  const articleSections = sections.map((section) => `<section id="${section.id}">
    <h2>${escapeHtml(section.title)}</h2>
    ${renderParts(section.parts)}
    ${(section.subsections ?? []).map((subsection) => `<section id="${subsection.id}"><h3>${escapeHtml(subsection.title)}</h3>${renderParts(subsection.parts)}</section>`).join("")}
  </section>`).join("");
  const citations = [...referenceNumbers].map(([key, number]) => {
    const [label, url] = references[key];
    const local = url.startsWith("/");
    return `<li id="referencia-${number}"><a class="history-return" href="#citacao-${number}" aria-label="Voltar à primeira citação da referência ${number}">↑</a> <a href="${escapeHtml(local ? sitePath(url) : url)}"${local ? "" : ' target="_blank" rel="noopener noreferrer"'}>${escapeHtml(label)}</a></li>`;
  }).join("");

  return `<article class="section-inner history-article" aria-labelledby="history-title">
    <header class="history-title"><h1 id="history-title">${escapeHtml(title)}</h1><p>Atualizado em <time datetime="${historyData.updated}">${new Intl.DateTimeFormat("pt-BR", { dateStyle: "long", timeZone: "UTC" }).format(new Date(historyData.updated))}</time></p></header>
    <div class="history-layout">
    <nav class="history-toc" aria-label="Sumário do artigo"><details open data-history-toc><summary>Sumário</summary><ol>
      ${sections.map(({ id, title: heading, subsections }) => `<li><a href="#${id}">${escapeHtml(heading)}</a>${subsections ? `<ol>${subsections.map((item) => `<li><a href="#${item.id}">${escapeHtml(item.title)}</a></li>`).join("")}</ol>` : ""}</li>`).join("")}
      <li><a href="#referencias">Referências</a></li>
    </ol></details></nav>
    <div class="history-body">
      <div class="history-intro">
        <div>${introduction}</div>
        <aside class="history-infobox" aria-label="Jumpstyle em resumo">
          <h2>Jumpstyle</h2>
          ${renderArchiveImage(infobox.image, "pt-BR")}
          <dl>${infobox.facts.map(([label, value]) => `<div><dt>${escapeHtml(label)}</dt><dd>${escapeHtml(value)}</dd></div>`).join("")}</dl>
        </aside>
      </div>
      ${articleSections}
      <section id="referencias">
        <h2>Referências</h2>
        <ol class="history-references">${citations}</ol>
        <p class="history-attribution">O artigo incorpora pesquisa do <a href="${sitePath(junRoute)}">acervo internacional de Jumpstyle da JUN</a> e informações da revisão de <a href="${escapeHtml(wikipedia)}">Jumpstyle na Wikipédia em português</a>, disponível sob <a href="https://creativecommons.org/licenses/by-sa/4.0/">CC BY-SA 4.0</a>. As imagens têm créditos e licenças nas legendas.</p>
        <p><a href="${sitePath(junHistoryRoute)}" hreflang="en">História do Jumpstyle em inglês</a></p>
      </section>
      <nav class="history-related" aria-label="Leia também"><a href="${sitePath("/JUN/#complete-archive")}">Consultar a timeline na JUN</a><a href="${sitePath("/como-dancar/")}">Aprender os passos</a></nav>
    </div>
  </div></article>`;
}

function renderHowTo() {
  return `<section class="section"><div class="section-inner">
    <div class="section-head"><h2>Trilha de aprendizado</h2><p>Comece pelas bases, evolua seus movimentos e construa seu próprio estilo.</p></div>
    <div class="card-grid">
      ${card("Tutorial fundamental", "Aprenda base, ritmo e execução desde o começo.", externalLink("fundamentalYoutube", "Assistir no YouTube"))}
      ${card("Tutoriais avançados", "Aulas e referências para ampliar seu repertório e acompanhar sua evolução.", externalLink("youtubePlaylists", "Ver tutoriais"))}
    </div>
  </div></section>
  <section class="section"><div class="section-inner">${card("Roadmap", "Acompanhe sua evolução dos fundamentos aos movimentos avançados.", `<a class="button" href="${sitePath("/roadmap/")}">Abrir roadmap</a>`)}</div></section>`;
}

function renderRoadmap() {
  return `<section class="section"><div class="section-inner">
    <div class="section-head"><h2>Sua evolução</h2><p>Marque o que você já domina e acompanhe seu progresso em cada nível.</p></div>
    <div class="roadmap-overview">
      <div class="roadmap-ring" data-roadmap-ring style="--progress:0%"><strong data-roadmap-percent>0%</strong><span>Seu progresso</span></div>
      <div class="roadmap-overview-copy"><span class="route-icon" aria-hidden="true">${icon("flag")}</span><h3>Roadmap Jumpstyle Brasil</h3><p>Marque o que você já domina e acompanhe seu progresso em cada nível.</p></div>
      <div class="roadmap-share-actions"><button class="button" type="button" data-roadmap-save>${icon("download")}Salvar imagem</button><button class="button secondary" type="button" data-roadmap-share>${icon("share")}Compartilhar</button></div>
      <p class="roadmap-export-status" data-roadmap-export-status role="status" aria-live="polite"></p>
    </div>
    <div class="roadmap">${siteData.roadmap.map((level, levelIndex) => `<article class="roadmap-level" data-roadmap-level data-roadmap-name="${escapeHtml(level.level)}">
      <div class="roadmap-step" aria-hidden="true"><span>0${levelIndex + 1}</span>${icon(levelIndex === 0 ? "shoe" : levelIndex === 1 ? "bolt" : "trophy")}</div>
      <div class="roadmap-top"><h3>${escapeHtml(level.level)}</h3><strong data-roadmap-count>0/${level.items.length}</strong></div>
      <div class="meter" data-roadmap-meter aria-hidden="true"></div>
      <div class="check-list">${level.items.map((item) => `<label><input data-roadmap-check type="checkbox" value="${slug(level.level)}:${slug(item)}"><span class="roadmap-checkmark" aria-hidden="true">${icon("check")}</span><span>${escapeHtml(item)}</span></label>`).join("")}</div>
    </article>`).join("")}</div>
  </div></section>`;
}

function renderManifesto() {
  const original = originalByPage.get(6).text;
  const lines = original.split("\n").filter((line) => line.trim() && line !== "Mr.");
  return `<section class="section"><div class="section-inner">
    <div class="section-head"><h2>Índice</h2><p>Prólogo, Liberdade de Expressão, Dedicação e Evolução, Integridade e Justiça, Comunidade e Inclusão.</p></div>
    <article class="prose">${lines.map((line) => `<p>${escapeHtml(line)}</p>`).join("")}</article>
  </div></section>`;
}

function renderMusic() {
  const jump = ["Holiday - Patrick Jumpen", "The Return - DJ Coone", "Madness - Mark with a K"];
  const hardstyle = ["Tonight - Headhunterz & Wildstylez ft. Noisecontrollers", "Imaginary - Brennan Heart", "Symbols - Frontliner"];
  return `<section class="section"><div class="section-inner card-grid">
    ${card("Jump / 140 BPM", "Antes da dança ganhar o mundo, Jump também era o nome do gênero musical.", jump.map((item) => `<p>${escapeHtml(item)}</p>`).join(""))}
    ${card("Hardstyle / 150 BPM", "Hardstyle aumenta a intensidade e abre espaço para movimentos mais explosivos.", hardstyle.map((item) => `<p>${escapeHtml(item)}</p>`).join(""))}
    ${card("Hardcore / 180 BPM", "Hardcore leva velocidade e energia ao treino sem abandonar as raízes Oldschool.", `${externalLink("officialPlaylist", "Playlist oficial")} ${externalLink("youtubeMusicPlaylist", "Playlist YouTube")}`)}
  </div></section>`;
}

function renderCreators() {
  return `<section class="section"><div class="section-inner">
    <div class="section-head"><h2>Creators brasileiros</h2><p>Quem transforma treino, técnica, história e vivência em conteúdo para fortalecer a comunidade brasileira de Jumpstyle.</p></div>
    <div class="creator-grid">${siteData.creators.map((name) => `<article class="creator-card"><strong>@${escapeHtml(name)}</strong><p>Creator da comunidade brasileira, compartilhando o movimento e inspirando novos jumpers.</p></article>`).join("")}</div>
  </div></section>`;
}

function renderJunVolunteers() {
  const { introduction, groups } = junVolunteers;
  const listings = groups.flatMap(({ people }) => people);
  const volunteerCount = new Set(listings.map((person) => person.url ? JSON.stringify([person.name, person.url]) : person)).size;
  const sourceUrl = `${junData.repositoryUrl}/blob/main/Volunteers.md`;
  const countryLinks = groups.map(({ code, country }) => `<li><a href="#volunteers-${code.toLowerCase()}"><span aria-hidden="true">${flagEmoji(code)}</span> ${escapeHtml(country)}</a></li>`).join("");
  const roster = groups.map(({ code, country, people }) => `<section class="jun-volunteer-country" id="volunteers-${code.toLowerCase()}">
      <h3><span aria-hidden="true">${flagEmoji(code)}</span> ${escapeHtml(country)}</h3>
      <ul>${people.map(({ name, url, note }) => `<li>${url ? `<a href="${escapeHtml(url)}">${escapeHtml(name)} ${icon("arrow-up-right")}</a>` : `<span>${escapeHtml(name)}</span>`}${note ? `<small>${escapeHtml(note)}</small>` : ""}</li>`).join("")}</ul>
    </section>`).join("");
  return `<section class="jun-section jun-volunteer-intro" aria-labelledby="volunteers-title">
  <div class="section-inner jun-volunteer-summary">
    <div class="jun-hero-text">
      <h1 id="volunteers-title">Volunteers</h1>
      ${introduction.map((paragraph) => `<p>${escapeHtml(paragraph)}</p>`).join("")}
      <div class="jun-actions">
        <a class="jun-button" href="#volunteer-roster">Find volunteers ${icon("arrow-right")}</a>
        <a class="jun-text-link" href="${sourceUrl}">View roster on GitHub ${icon("arrow-up-right")}</a>
      </div>
    </div>
    <dl class="jun-volunteer-stats">
      <div><dt>Volunteers</dt><dd>${volunteerCount}</dd></div>
      <div><dt>Countries</dt><dd>${groups.length}</dd></div>
    </dl>
  </div>
</section>
<section class="jun-section" id="volunteer-roster" aria-labelledby="volunteer-roster-title">
  <div class="section-inner">
    <div class="jun-section-heading"><h2 id="volunteer-roster-title">Volunteers by country</h2></div>
    <nav class="jun-volunteer-index" aria-label="Jump to a country"><ul>${countryLinks}</ul></nav>
    <div class="jun-volunteer-grid">${roster}</div>
  </div>
</section>`;
}

function renderJunHistory(title) {
  const updated = new Intl.DateTimeFormat("en", { dateStyle: "long", timeZone: "UTC" }).format(new Date(junHistory.updated));
  return `<article class="section-inner jun-history" aria-labelledby="jun-history-title">
  <header>
    <a class="jun-text-link" href="${sitePath(junRoute)}">← Jumpstyle archive and timeline</a>
    <h1 id="jun-history-title">${escapeHtml(title)}</h1>
    <p class="jun-history-date">Updated <time datetime="${junHistory.updated}">${updated}</time></p>
    <p class="jun-history-intro">${escapeHtml(junHistory.intro)}</p>
  </header>
  ${renderArchiveImage("koefnoen", "en")}
  <nav class="jun-history-contents" aria-label="Article contents"><ul>
    ${junHistory.sections.map(({ id, title: heading }) => `<li><a href="#${id}">${escapeHtml(heading)}</a></li>`).join("")}
    <li><a href="#editorial-notes">Editorial notes</a></li>
  </ul></nav>
  ${junHistory.sections.map((section) => `<section id="${section.id}">
    <h2>${escapeHtml(section.title)}</h2>
    ${section.paragraphs.map((paragraph) => `<p>${escapeHtml(paragraph).replace(/\*([^*]+)\*/g, "<em>$1</em>")}</p>`).join("\n")}
    ${section.note ? `<p class="jun-history-note"><strong>Editorial note.</strong> ${escapeHtml(section.note)}</p>` : ""}
    ${section.image ? renderArchiveImage(section.image, "en") : ""}
    ${section.video ? renderArchiveVideo(section.video.id, "en", section.video.caption) : ""}
    <ul class="jun-history-sources" aria-label="Sources for ${escapeHtml(section.title)}">${section.sources.map(({ label, url, record }) => `<li>${url ? `<a href="${escapeHtml(url)}">${escapeHtml(label)}</a>` : escapeHtml(label)}${record ? ` <a class="jun-history-record" href="${sitePath(junRecordPath(record))}" aria-label="JUN record ${record} for ${escapeHtml(label)}">Record #${record}</a>` : ""}</li>`).join("")}</ul>
  </section>`).join("")}
  <section id="editorial-notes">
    <h2>Editorial notes</h2>
    <ul>${junHistory.editorialNotes.map((note) => `<li>${escapeHtml(note)}</li>`).join("")}</ul>
    <p><a href="${junEditorialPolicyUrl}">Editorial and evidence policy</a> · <a href="${sitePath("/historia/")}" hreflang="pt-BR" lang="pt-BR">História do Jumpstyle em português</a></p>
  </section>
</article>`;
}

function junRecordPath(id) {
  return `${junRoute}#jun-record-${id}`;
}

function renderJunHero() {
  const startYear = junData.eras[0].years.split("-")[0];
  const endYear = Math.max(...globalTimeline.events.map(({ end }) => Number(end)));
  return `<section class="jun-hero">
  <div class="section-inner jun-hero-grid">
    <div class="jun-hero-copy">
      <div class="jun-hero-emblem"><img src="${sitePath("assets/archive/jun-emblem.webp")}" alt="The JUN emblem shows a jumper on a blue and green globe." width="560" height="560" fetchpriority="high"></div>
      <div class="jun-hero-text">
        <h1><span>Jumpstyle</span> United Nations</h1>
        <p class="jun-museum-title">${escapeHtml(junData.tagline)}</p>
        <p class="jun-hero-lead">${escapeHtml(junData.lead)}</p>
        <div class="jun-actions">
          <a class="jun-button" href="#timeline">Explore the timeline <span aria-hidden="true">↓</span></a>
          <a class="jun-text-link" href="#complete-archive">Browse the complete archive <span aria-hidden="true">↓</span></a>
          <a class="jun-text-link" href="${sitePath(junHistoryRoute)}">Read the history of Jumpstyle <span aria-hidden="true">→</span></a>
        </div>
      </div>
    </div>
    <ul class="jun-overview" aria-label="Archive at a glance">
      <li><strong>${startYear}–${endYear}</strong><span>Jumpstyle chronology</span></li>
      <li><a href="#complete-archive"><strong>${globalTimeline.events.length}</strong><span>Timeline records</span></a></li>
      <li><a id="nations" data-jun-section-link href="${sitePath(junCountriesRoute)}"><strong>${junData.countries.length}</strong><span>Countries and territories</span></a></li>
      <li><a id="figures" data-jun-section-link href="${sitePath(junFiguresRoute)}"><strong>${junData.figures.length}</strong><span>Key Figures</span></a></li>
    </ul>
  </div>
</section>`;
}

function junEraForYear(year) {
  if (year < 1991) return "context";
  return junData.eras.find(({ years }) => {
    const [from, to] = years.split("-");
    return year >= Number(from) && (to === "now" || year <= Number(to));
  })?.id ?? "context";
}

function renderJun() {
  const countryOptions = junData.countries.map(({ code, name }) => `<option value="${code}">${flagEmoji(code)} ${escapeHtml(name)}</option>`).join("");
  const reviewed = new Intl.DateTimeFormat("en", { month: "long", year: "numeric", timeZone: "UTC" }).format(new Date(junResearch.reviewedThrough));
  return `<section class="jun-section jun-timeline-section" id="timeline">
  <div class="section-inner">
    <header class="jun-section-heading">
      <div><p class="jun-section-code">Global timeline</p><h2>Jumpstyle history timeline</h2></div>
      <p>Explore the exhibition by era or search the complete archive. Research reviewed through <time datetime="${junResearch.reviewedThrough}">${reviewed}</time>.</p>
    </header>
    <form class="jun-search" role="search" aria-label="Search the Global Timeline" data-jun-search-form>
      <div class="jun-search-query"><label for="jun-query">Search the timeline</label><input id="jun-query" type="search" name="q" data-jun-search autocomplete="off" placeholder="Try Poznan, Hardjump or Brazil 2009"></div>
      <details class="jun-search-filters"><summary>Filters <span data-jun-filter-count></span></summary>
        <div class="jun-search-fields">
          <div><label for="jun-era">Era</label><select id="jun-era" name="era" data-jun-era><option value="all">All eras</option><option value="context">Related footwork, before 1991</option>${junData.eras.map(({ id, label, years }) => `<option value="${id}">${escapeHtml(label)} · ${escapeHtml(years)}</option>`).join("")}</select></div>
          <div><label for="jun-country">Country or territory</label><select id="jun-country" name="country" data-jun-country><option value="all">All countries</option><option value="GLOBAL">Global context</option>${countryOptions}</select></div>
          <div class="jun-search-options">
            <label><input type="checkbox" name="sources" data-jun-source-filter> With source links</label>
            <label><input type="checkbox" name="media" data-jun-media-filter> With media</label>
            <button type="reset">Clear filters</button>
          </div>
        </div>
      </details>
    </form>
    <div class="jun-view-tabs" role="tablist" aria-label="Global Timeline views">
      <button type="button" role="tab" id="jun-curated-tab" aria-selected="true" aria-controls="jun-curated-timeline" data-jun-view="curated">Exhibition <small>${junData.timeline.length} highlights</small></button>
      <button type="button" role="tab" id="jun-complete-tab" aria-selected="false" aria-controls="complete-archive" data-jun-view="complete" tabindex="-1">Complete Archive <small>${globalTimeline.events.length} records</small></button>
    </div>
    <p class="jun-search-status" role="status" data-jun-count>${junData.timeline.length} highlights in the exhibition</p>
    <div class="jun-best-matches" data-jun-best hidden><h3>Best matches</h3><ul></ul></div>
    <p class="jun-empty" data-jun-empty hidden>No records match these filters. <button type="button" data-jun-other-view hidden></button></p>
    <div id="jun-curated-timeline" role="tabpanel" aria-labelledby="jun-curated-tab" data-jun-view-panel="curated">
      ${junData.eras.map(renderJunChapter).join("")}
    </div>
    <div id="complete-archive" class="jun-full-archive" role="tabpanel" aria-labelledby="jun-complete-tab" data-jun-view-panel="complete">
      ${renderJunFullTimeline()}
    </div>
  </div>
</section>
<section class="jun-final"><div class="section-inner"><h2>Help document your scene</h2><p>Share public sources, local knowledge and corrections with the archive.</p><a class="jun-button" href="${junData.repositoryUrl}/blob/main/CONTRIBUTING.md" target="_blank" rel="noopener noreferrer">Contribute on GitHub <span aria-hidden="true">↗</span></a></div></section>`;
}

function renderJunCountries({ title, lead }) {
  const recordCounts = new Map();
  for (const { id, year } of globalTimeline.events) {
    const contextual = junEraForYear(Number(year)) === "context";
    for (const code of junResearch.recordCountries[id]) {
      const count = recordCounts.get(code) ?? { total: 0, context: 0 };
      count.total += 1;
      if (contextual) count.context += 1;
      recordCounts.set(code, count);
    }
  }
  const documented = junData.countries.filter(({ code }) => junResearch.countryStatus[code] === "research-in-progress");
  const pending = junData.countries.filter(({ code }) => junResearch.countryStatus[code] !== "research-in-progress");
  return `<section class="jun-section jun-nations-section" id="nations">
  <div class="section-inner">
    <header class="jun-section-heading"><h1>${escapeHtml(title)}</h1><p>${escapeHtml(lead)}</p></header>
    <div class="jun-index-search jun-country-tools">
      <div><label for="jun-nation-query">Find a country or territory</label><input id="jun-nation-query" type="search" data-jun-nation-search placeholder="Name or country code" autocomplete="off"></div>
      <div><label for="jun-nation-filter">Documentation status</label><select id="jun-nation-filter" data-jun-nation-filter><option value="all">All</option><option value="documented">Documented</option><option value="pending">Undocumented</option></select></div>
      <p role="status" data-jun-nation-count>${documented.length} documented · ${pending.length} in the research queue</p>
    </div>
    <div class="jun-country-grid" data-jun-documented-countries>${documented.map((country) => renderJunCountry(country, recordCounts.get(country.code))).join("")}</div>
    <details class="jun-research-queue" data-jun-research-queue>
      <summary><span>Research queue</span><small data-jun-queue-count>${pending.length} countries and territories</small></summary>
      <ul>${pending.map((country) => `<li data-jun-nation="${country.code}" data-jun-nation-status="pending" data-jun-nation-searchable="${escapeHtml(countrySearchNames(country.code, country.name))}"><a href="${escapeHtml(country.archive)}" target="_blank" rel="noopener noreferrer"><span>${flagEmoji(country.code)} ${escapeHtml(country.name)}</span><small>${country.code} · ${renderJunCountryRecordCount(recordCounts.get(country.code))}</small></a></li>`).join("")}</ul>
    </details>
    <p class="jun-empty" data-jun-nation-empty hidden>No countries or territories match these filters.</p>
  </div>
</section>`;
}

function renderJunFigures({ title, lead }) {
  return `<section class="jun-section jun-figures-section" id="figures">
  <div class="section-inner">
    <header class="jun-section-heading"><h1>${escapeHtml(title)}</h1><p>${escapeHtml(lead)}</p></header>
    <div class="jun-index-search"><label for="jun-figure-query">Find a person or project</label><input id="jun-figure-query" type="search" data-jun-figure-search placeholder="Name, alias, country or era" autocomplete="off"><p role="status" data-jun-figure-count>${junData.figures.length} figures</p></div>
    <div class="jun-figure-grid">${junData.figures.map(renderJunFigure).join("")}</div>
    <p class="jun-empty" data-jun-figure-empty hidden>No figures match this search.</p>
    <a class="jun-text-link jun-section-link" href="${junData.figuresUrl}" target="_blank" rel="noopener noreferrer">Open the Key Figures dataset <span aria-hidden="true">↗</span></a>
  </div>
</section>`;
}

function renderJunSources({ title, lead }) {
  const sources = new Map();
  const citedRecords = new Set();
  for (const event of globalTimeline.events) {
    for (const { url, text } of junRecordCitations(event)) {
      const href = timelineHref(url);
      const source = sources.get(href) ?? { text, records: new Set() };
      source.records.add(event.id);
      sources.set(href, source);
      citedRecords.add(event.id);
    }
  }
  const domains = new Map();
  for (const [href, source] of sources) {
    const hostname = sourceHost(href);
    const domain = hostname === "youtu.be" ? "youtube.com" : hostname;
    if (!domains.has(domain)) domains.set(domain, []);
    domains.get(domain).push({ href, ...source });
  }
  return `<section class="jun-section jun-sources-section" id="sources">
  <div class="section-inner">
    <header class="jun-section-heading"><h1>${escapeHtml(title)}</h1><p>${escapeHtml(lead)}</p></header>
    <div class="jun-actions">
      <a class="jun-text-link" href="${junEditorialPolicyUrl}" target="_blank" rel="noopener noreferrer">Read the evidence policy <span aria-hidden="true">↗</span></a>
      <a class="jun-text-link" href="${junSourceRegistryUrl}" target="_blank" rel="noopener noreferrer">Open the public source registry <span aria-hidden="true">↗</span></a>
    </div>
    <details class="jun-source-domain jun-source-selection"><summary>Selected references</summary>
      <ul class="jun-source-list">${junData.sourceTypes.map((source) => `<li><a href="${escapeHtml(source.url)}" target="_blank" rel="noopener noreferrer"><strong>${escapeHtml(source.label)}</strong><small>${escapeHtml(source.type)} · ${renderLocale(source.locale)}</small><span aria-hidden="true">↗</span></a></li>`).join("")}</ul>
    </details>
    <h2>Cited in the Complete Archive</h2>
    <p>${sources.size} distinct links across ${citedRecords.size} records. Open a domain to see its sources and the records that cite them.</p>
    <div class="jun-cited-sources">
      ${[...domains].sort(([a], [b]) => a.localeCompare(b, "en")).map(([domain, entries]) => `<details class="jun-source-domain">
        <summary>${escapeHtml(domain)} <small>${entries.length} ${entries.length === 1 ? "link" : "links"}</small></summary>
        <ul class="jun-source-entries">${entries.map(({ href, text, records }) => `<li>
          <a class="jun-source-citation" href="${escapeHtml(href)}" target="_blank" rel="noopener noreferrer">${escapeHtml(text)} <span aria-hidden="true">↗</span></a>
          <div class="jun-source-records">${[...records].map((id) => `<a href="${sitePath(junRecordPath(id))}" aria-label="Open archive record ${id}">#${id}</a>`).join("")}</div>
        </li>`).join("")}</ul>
      </details>`).join("")}
    </div>
    <div class="jun-method">
      <div><strong>Event date</strong><p>Use the date stated in the source for the event itself.</p></div>
      <div><strong>Upload date</strong><p>Label the publication date when the event date is missing.</p></div>
      <div><strong>Archived pages</strong><p>A capture establishes when the page was available.</p></div>
    </div>
  </div>
</section>`;
}

function renderJunChapter(era) {
  const chapter = archiveMedia.chapters[era.id];
  const recordId = chapter.record ?? globalTimeline.events.find((event) => [...markdownLinks(event.markdown)].some(({ url }) => sourceKey(url) === sourceKey(chapter.recordSource)))?.id;
  if (!recordId || !Object.hasOwn(junResearch.recordCountries, recordId)) throw new Error(`Unknown exhibit record for ${era.id}`);
  const video = chapter.video && junVideo(youtubeUrl(chapter.video));
  const artifact = chapter.image ? renderArchiveImage(chapter.image, "en") : video ? renderJunVideo(video) : renderArchiveVideo(chapter.video, "en");
  return `<section class="jun-chapter" data-jun-chapter>
    <div class="jun-chapter-intro">
      <div><p class="jun-section-code">${escapeHtml(era.label)} · ${escapeHtml(era.years)}</p><h3>${escapeHtml(chapter.title)}</h3><p>${escapeHtml(chapter.text)}</p><a class="jun-text-link" href="#jun-record-${recordId}">Explore the record <span aria-hidden="true">→</span></a></div>
      ${artifact}
    </div>
    <div class="jun-timeline">${junData.timeline.filter((event) => event.era === era.id).map(renderJunEvent).join("")}</div>
  </section>`;
}

function renderJunFullTimeline() {
  const anchoredYears = new Set();
  const mediaCount = [...junRecordMedia.values()].filter(({ images, videos }) => images.length || videos.length).length;
  const eras = globalTimeline.eras.map((era) => `<section class="jun-full-era" data-jun-full-era>
    <h3>${escapeHtml(era.title)}</h3>
    ${era.years.map((year) => renderJunFullYear(year, anchoredYears)).join("")}
  </section>`).join("");
  return `<div class="jun-full-head">
    <p>Open a year to browse the complete timeline. ${mediaCount} records include source images or videos.</p>
    <a class="jun-text-link" href="${sitePath("JUN/global-timeline.md")}">Read the Markdown source <span aria-hidden="true">↗</span></a>
  </div>
  <details class="jun-year-menu"><summary>Jump to a year</summary><nav aria-label="Complete timeline years">${[...anchoredYears].map((year) => `<a href="#jun-full-${year}">${year}</a>`).join("")}</nav></details>
  <div class="jun-full-eras">${eras}</div>`;
}

function renderJunFullYear(year, anchoredYears) {
  const shouldAnchor = !anchoredYears.has(year.year);
  if (shouldAnchor) anchoredYears.add(year.year);
  const id = shouldAnchor ? ` id="jun-full-${year.year}"` : "";
  const label = year.year === year.end ? year.year : `${year.year}–${year.end}`;
  const context = year.context.map((text) => `<p class="jun-full-context">${renderTimelineText(text)}</p>`).join("");
  return `<details class="jun-full-year" data-jun-full-year${id}><summary><strong>${label}</strong><span data-jun-year-count>${year.events.length} ${year.events.length === 1 ? "record" : "records"}</span></summary>
    <div class="jun-full-year-body">
      ${context}
      ${year.events.length ? `<ol>${year.events.map(renderJunFullRecord).join("")}</ol>` : `<p class="jun-full-context">No detailed record has been added for this year yet.</p>`}
    </div>
  </details>`;
}

function junRecordCitations(event) {
  const links = [...markdownLinks(event.markdown)];
  const supplemental = (junMedia.records[event.id] ?? []).filter((url) => !links.some((link) => sourceKey(link.url) === sourceKey(url)));
  return [...links, ...supplemental.map((url) => ({ url, text: sourceHost(url) }))];
}

function renderJunFullRecord(event) {
  const citations = junRecordCitations(event);
  const text = timelineText(event.markdown);
  const countries = junResearch.recordCountries[event.id];
  if (!countries) throw new Error(`Missing country assignments for record ${event.id}`);
  const codes = countries.length ? countries : ["GLOBAL"];
  const media = junRecordMedia.get(event.id);
  const linked = citations.some(({ url }) => /^https?:\/\//.test(url));
  const title = text.split(/(?<=[.!?])\s/)[0];
  return `<li class="jun-full-record" id="jun-record-${event.id}" ${junSearchAttributes("complete", { title, text, date: event.month, year: event.year, end: event.end, era: junEraForYear(Number(event.year)), codes, links: citations, linked, hasMedia: media.images.length + media.videos.length > 0 })}>
    <div class="jun-record-meta"><span>${escapeHtml(event.month)}</span>${countries.length ? `<span>${renderJunCountryNames(countries)}</span>` : ""}</div>
    <p class="jun-record-text">${renderTimelineText(event.markdown)}</p>
    <div class="jun-record-links">${citations.map((link) => {
      const href = timelineHref(link.url);
      const label = link.text.length <= 60 ? link.text.replace(/[.。]$/, "") : sourceHost(href);
      return `<a href="${escapeHtml(href)}" target="_blank" rel="noopener noreferrer">${escapeHtml(label)} <span aria-hidden="true">↗</span></a>`;
    }).join("")}<a class="jun-permalink" href="#jun-record-${event.id}" aria-label="Permanent link to record ${event.id}">#${event.id}</a></div>
    ${renderJunRecordMedia(media)}
  </li>`;
}

function renderTimelineText(markdown) {
  let cursor = 0;
  let text = "";
  for (const { index, length, text: label } of markdownLinks(markdown)) {
    text += markdown.slice(cursor, index) + label;
    cursor = index + length;
  }
  return escapeHtml(text + markdown.slice(cursor)).replace(/\*\*([^*]+)\*\*/g, "<strong>$1</strong>").replace(/`([^`]+)`/g, "<code>$1</code>");
}

function timelineCitation(markdown) {
  return [...markdownLinks(markdown)].find(({ url }) => /^https?:\/\//.test(url))?.url;
}

function timelineHref(url) {
  return /^https?:\/\//.test(url) ? url : `${junData.repositoryUrl}/blob/main/JumpstyleTimeline/Global/${url}`;
}

function sourceHost(url) {
  return new URL(url).hostname.replace(/^www\./, "");
}

function renderJunCountryNames(codes) {
  return codes.map((code) => `${flagEmoji(code)} ${escapeHtml(junCountries.get(code)?.name ?? "Global")}`).join(" · ");
}

function junSearchAttributes(view, { title, text, date, year, end = year, era, codes, links, linked, hasMedia }) {
  const sourceText = links.map(({ url, text: label }) => `${label} ${url}`).join(" ");
  const countries = codes.map((code) => countrySearchNames(code, junCountries.get(code)?.name)).join(" ");
  const fields = [title, text, `${year} ${end} ${date}`, countries, sourceText];
  return `data-jun-record="${view}" data-jun-search-fields="${escapeHtml(JSON.stringify(fields))}" data-record-era="${era}" data-record-countries="${codes.join(" ")}" data-record-source="${linked}" data-record-media="${hasMedia}"`;
}

function renderJunEvent(event) {
  const id = `${event.year}-${slug(event.title)}`;
  const extras = (archiveMedia.highlights[id] ?? []).map(youtubeUrl);
  const linkedRecord = junRecordMedia.get(junMedia.highlights[id]);
  const media = collectJunMedia([...extras, event.url], [], linkedRecord);
  media.videos = media.videos.slice(0, 1);
  const codes = event.code.split(" ");
  const fields = junSearchAttributes("curated", {
    title: event.title, text: `${event.text} ${event.impact}`, date: event.date, year: event.year, era: event.era,
    codes, links: [{ url: event.url, text: event.source }], linked: true, hasMedia: media.images.length + media.videos.length > 0
  });
  return `<article class="jun-event" id="jun-highlight-${id}" ${fields}>
    <time class="jun-event-year" datetime="${event.year}">${event.year}</time>
    <div class="jun-event-copy">
      <div class="jun-record-meta"><span>${flagsForCodes(event.code)} ${escapeHtml(event.country)}</span><span>${escapeHtml(event.date)}</span></div>
      <h4>${escapeHtml(event.title)}</h4><p class="jun-event-description">${escapeHtml(event.text)}</p>
      <p class="jun-event-impact"><strong>Why it matters</strong> ${escapeHtml(event.impact)}</p>
      <div class="jun-record-links"><a href="${escapeHtml(event.url)}" target="_blank" rel="noopener noreferrer">${escapeHtml(event.source)} <span aria-hidden="true">↗</span></a><a class="jun-permalink" href="#jun-highlight-${id}" aria-label="Permanent link to this highlight">#</a></div>
      ${renderJunRecordMedia(media, { expanded: true })}
    </div>
  </article>`;
}

function youtubeUrl(id) {
  return `https://www.youtube.com/watch?v=${id}`;
}

function junVideo(url) {
  const id = youtubeId(url);
  const entry = junVideoBySource.get(sourceKey(url)) ?? junResearch.videos[id];
  if (!entry) return undefined;
  if (id) {
    const start = new URL(url).searchParams.get("t")?.match(/^(\d+)s?$/)?.[1];
    const source = start ? `${youtubeUrl(id)}&t=${start}s` : youtubeUrl(id);
    const embed = `https://www.youtube-nocookie.com/embed/${id}?rel=0${start ? `&start=${start}` : ""}`;
    return {
      ...entry, source, embed,
      poster: entry.poster ?? { url: `https://i.ytimg.com/vi/${id}/hqdefault.jpg`, width: 480, height: 360 },
    };
  }
  return { ...entry, source: url };
}

function uniqueJunVideos(videos) {
  return [...new Map(videos.map((video) => [sourceKey(video.source), video])).values()];
}

function collectJunMedia(urls, localImages = [], linkedRecord) {
  const sources = urls.map((url) => junMediaBySource.get(sourceKey(url))).filter(Boolean);
  const citedVideos = [...urls, ...sources.flatMap(({ videos = [] }) => videos)].map(junVideo).filter(Boolean);
  const videos = uniqueJunVideos([...citedVideos, ...(linkedRecord?.videos ?? [])]);
  const posters = new Set(videos.flatMap(({ poster }) => poster ? [sourceKey(poster.url)] : []));
  const images = localImages.map((id) => ({ id }));
  if (!images.length) {
    const source = sources.find(({ image }) => image && !posters.has(sourceKey(image.url)));
    if (source) images.push({ ...source.image, source: source.url });
    else images.push(...(linkedRecord?.images ?? []).filter(({ url }) => !posters.has(sourceKey(url))));
  }
  return { images, videos };
}

function renderJunRecordMedia({ images, videos }, { expanded = false } = {}) {
  function disclosure(kind, items, render) {
    if (!items.length) return "";
    const label = items.length === 1 ? kind : `${kind}s`;
    const open = expanded ? " open" : "";
    return `<details class="jun-record-media jun-record-${kind}" data-jun-media${open}><summary>${icon(kind === "video" ? "play" : "archive")}<span>Show ${label}</span><span>Hide ${label}</span></summary><div>${items.map(render).join("")}</div></details>`;
  }
  const image = disclosure("image", images, renderJunImage);
  const video = disclosure("video", videos, renderJunVideo);
  return expanded ? video + image : image + video;
}

function renderJunImage(image) {
  if (image.id) return renderArchiveImage(image.id, "en");
  return `<figure class="archive-media archive-photo">
    <img src="${escapeHtml(image.url)}" alt="${escapeHtml(image.alt ?? image.caption)}" width="${image.width}" height="${image.height}" loading="lazy" decoding="async">
    <figcaption><strong>${escapeHtml(image.caption)}</strong><a href="${escapeHtml(image.source)}" target="_blank" rel="noopener noreferrer">${escapeHtml(image.credit ?? sourceHost(image.source))} ↗</a></figcaption>
  </figure>`;
}

function renderJunVideo(video) {
  const title = escapeHtml(video.title);
  const poster = video.poster;
  const preview = !video.file && poster ? `<img class="jun-video-poster" src="${escapeHtml(poster.url)}" width="${poster.width}" height="${poster.height}" alt="" loading="lazy" decoding="async">` : "";
  const player = video.file
    ? `<video aria-label="${title}" controls playsinline preload="none"${poster ? ` poster="${escapeHtml(poster.url)}"` : ""} src="${escapeHtml(video.file)}"></video>`
    : `<iframe title="${title}" loading="lazy" src="${escapeHtml(video.embed)}" allow="encrypted-media; picture-in-picture; fullscreen" allowfullscreen referrerpolicy="strict-origin-when-cross-origin"></iframe>`;
  return `<figure class="archive-media archive-video">
    <div class="archive-video-frame${video.portrait ? " jun-portrait-video" : ""}" data-jun-player></div><template>${preview}${player}</template>
    <figcaption><strong>${title}</strong><span>${video.channel ? `${escapeHtml(video.channel)} · ` : ""}<a href="${escapeHtml(video.source)}" target="_blank" rel="noopener noreferrer">Open video source ↗</a></span></figcaption>
  </figure>`;
}

function renderArchiveVideo(id, language, caption = "") {
  if (!/^[A-Za-z0-9_-]{11}$/.test(id)) throw new Error(`Invalid archive video ID ${id}`);
  const video = junResearch.videos[id];
  const portuguese = language === "pt-BR";
  const url = `https://www.youtube.com/watch?v=${id}`;
  const openOnYouTube = portuguese ? "Abrir no YouTube" : "Open on YouTube";
  if (!video) return `<p class="archive-video-source"><a href="${url}" target="_blank" rel="noopener noreferrer">${escapeHtml(caption || openOnYouTube)}</a></p>`;
  const title = escapeHtml(video.title);
  const play = portuguese ? "Reproduzir vídeo" : "Play video";
  return `<figure class="archive-media archive-video">
    <div class="archive-video-frame"><a class="archive-video-play" href="${url}" data-archive-video="${id}" data-video-title="${title}" aria-label="${play} — ${title}">
      <img src="https://i.ytimg.com/vi/${id}/hqdefault.jpg" alt="" width="480" height="360" loading="lazy" decoding="async" referrerpolicy="no-referrer">
      <span aria-hidden="true">▶</span>
    </a></div>
    <figcaption><strong>${escapeHtml(caption || video.title)}</strong><span>${escapeHtml(video.channel)} · <a href="${url}" target="_blank" rel="noopener noreferrer">${openOnYouTube}</a></span></figcaption>
  </figure>`;
}

function renderArchiveImage(id, language) {
  const image = archiveMedia.images[id];
  if (!image || !fs.existsSync(path.join(root, "src/assets/archive", image.file))) throw new Error(`Missing archive image ${id}`);
  const { alt, caption } = image[language];
  const license = image.license && image.licenseUrl ? ` · <a href="${image.licenseUrl}" target="_blank" rel="noopener noreferrer">${image.license}</a>` : "";
  const format = image.file.endsWith(".webp") ? (language === "pt-BR" ? " · versão em WebP" : " · WebP version") : "";
  return `<figure class="archive-media archive-photo">
    <img src="${sitePath(`assets/archive/${image.file}`)}" alt="${escapeHtml(alt)}" width="${image.width}" height="${image.height}" loading="lazy" decoding="async">
    <figcaption><strong>${escapeHtml(caption)}</strong><span><a href="${image.source}" target="_blank" rel="noopener noreferrer">${escapeHtml(image.credit)}</a>${license}${format}</span></figcaption>
  </figure>`;
}

function renderJunCountryRecordCount({ total = 0, context = 0 } = {}) {
  const noun = total && total === context ? "context record" : "record";
  return `<span class="jun-country-record-count" data-jun-country-record-count="${total}">${total} ${noun}${total === 1 ? "" : "s"}</span>`;
}

function renderJunCountry(country, count) {
  const flag = flagEmoji(country.code);
  return `<article class="jun-country" data-jun-nation="${country.code}" data-jun-nation-status="documented" data-jun-nation-searchable="${escapeHtml(countrySearchNames(country.code, country.name))}">
    <header><h2><span aria-hidden="true">${flag}</span> ${escapeHtml(country.name)}</h2>${renderJunCountryRecordCount(count)}</header>
    <p>${escapeHtml(country.focus)}</p>
    ${country.figures !== "Research pending." ? `<dl><dt>${escapeHtml(country.figuresLabel || "Key figures")}</dt><dd>${escapeHtml(country.figures)}</dd></dl>` : ""}
    <a class="jun-text-link" href="${escapeHtml(country.archive)}" target="_blank" rel="noopener noreferrer">Open ${escapeHtml(country.name)} archive <span aria-hidden="true">↗</span></a>
  </article>`;
}

function renderJunTranslation() {
  const options = translationData.languages
    .map((language) => `<option value="${escapeHtml(language.code)}">${escapeHtml(language.name)}</option>`)
    .join("");
  return `<div class="jun-translate" data-jun-translate>
    <button type="button" class="jun-translate-button" aria-expanded="false" aria-controls="jun-translate-panel" data-jun-translate-toggle><span aria-hidden="true">A/文</span> Translate</button>
    <div id="jun-translate-panel" class="jun-translate-panel" data-jun-translate-panel hidden>
      <label for="jun-translate-language">Automatic translation</label>
      <select id="jun-translate-language" data-jun-translate-language><option value="">Select a language</option>${options}</select>
      <p>Opens this page through Google Translate.</p>
    </div>
  </div>`;
}

function renderJunFigure(figure) {
  const fields = [figure.name, countrySearchNames(figure.code, figure.country), figure.era, figure.note];
  return `<article class="jun-figure" data-jun-figure-searchable="${escapeHtml(JSON.stringify(fields))}">
    <p class="jun-record-meta"><span>${flagsForCodes(figure.code)} ${escapeHtml(figure.country)}</span><span>${escapeHtml(figure.era)}</span></p>
    <h2>${escapeHtml(figure.name)}</h2><p>${escapeHtml(figure.note)}</p>
    <a class="jun-text-link" href="${escapeHtml(figure.url)}" target="_blank" rel="noopener noreferrer">Open source <span aria-hidden="true">↗</span></a>
  </article>`;
}

function flagEmoji(code) {
  if (code === "GLOBAL") return "🌍";
  if (!/^[A-Z]{2}$/.test(code)) return "";
  return [...code].map((letter) => String.fromCodePoint(127397 + letter.charCodeAt(0))).join("");
}

function flagsForCodes(codes) {
  return String(codes).split(/[^A-Z]+/).filter(Boolean).map(flagEmoji).filter(Boolean).join(" ");
}

function renderLocale(locale) {
  const decorated = String(locale).replace(/\b[A-Z]{2}\b/g, (code) => countryCodes.has(code) ? `${flagEmoji(code)} ${code}` : code);
  return escapeHtml(decorated);
}

function renderFbsHero(page) {
  const team = siteData.fbsTeam;
  const active = team.members.filter((member) => member.active).length;
  const praetors = team.members.filter((member) => member.titles.includes("praetor")).length;
  return `<section class="fbs-hero">
  <div class="section-inner">
    <div class="fbs-hero-grid">
      <div class="fbs-hero-copy">
        <p class="fbs-kicker">${escapeHtml(page.eyebrow)} <span>· Desde ${team.founded}</span></p>
        <h1><span>Fireborn</span> Squad</h1>
        <p class="fbs-oath">${escapeHtml(team.motto)}</p>
        <p class="lead">${escapeHtml(page.lead)}</p>
        <div class="fbs-actions">
          <a class="fbs-button" href="#registro">Ver a formação <span aria-hidden="true">↓</span></a>
          <a class="fbs-text-link" href="#ordem">Conhecer a ordem <span aria-hidden="true">↓</span></a>
        </div>
      </div>
      <figure class="fbs-emblem">
        <div class="fbs-emblem-art"><img src="${sitePath("assets/fireborn-squad.png")}" alt="Brasão pixel-art da Fireborn Squad, com uma chama laranja" width="630" height="1080" fetchpriority="high"></div>
        <figcaption>
          <button class="fbs-button fbs-ignite" type="button" data-fbs-ignite aria-pressed="false" aria-controls="fbs-ignite-message">Acender o brasão</button>
          <p id="fbs-ignite-message" data-fbs-ignite-message role="status"></p>
        </figcaption>
      </figure>
    </div>
    <ul class="fbs-stats" aria-label="Fireborn Squad em números">
      <li><strong>${active}</strong><span>Na formação</span></li>
      <li><strong>${team.members.length}</strong><span>No registro</span></li>
      <li><strong>${praetors}</strong><span>Praetors</span></li>
    </ul>
  </div>
</section>`;
}

function renderFbs() {
  const team = siteData.fbsTeam;
  const active = team.members.filter((member) => member.active);
  const archived = team.members.filter((member) => !member.active);
  const formOptions = (entries) => entries.map(({ id, name }) => `<option value="${id}">${escapeHtml(name)}</option>`).join("");
  return `<section class="fbs-section fbs-registry-section" id="registro">
  <div class="section-inner">
    <header class="fbs-section-heading"><h2>Formação</h2><p>Conheça os jumpers da Fireborn Squad e os graus e títulos que fazem parte da história da ordem.</p></header>
    <form class="fbs-filter" role="search" aria-label="Buscar no registro da Fireborn Squad" data-fbs-controls>
      <label for="fbs-search">Buscar jumper <input id="fbs-search" type="search" data-fbs-search placeholder="Nome ou número, como XXIX" autocomplete="off"></label>
      <label for="fbs-filter">Grau ou título <select id="fbs-filter" data-fbs-filter><option value="all">Todos</option><optgroup label="Graus">${formOptions(team.grades)}</optgroup><optgroup label="Títulos">${formOptions(team.titles)}</optgroup></select></label>
    </form>
    <p class="fbs-result-count" data-fbs-count role="status">${active.length} na formação · ${archived.length} no arquivo</p>
    <ul class="fbs-roster" aria-label="Jumpers na formação">${active.map(renderFbsMember).join("")}</ul>
    <details class="fbs-roster-archive" data-fbs-archive>
      <summary><span>Arquivo da formação</span><small data-fbs-archive-count>${archived.length} nomes</small></summary>
      <ul class="fbs-roster" aria-label="Jumpers no arquivo">${archived.map(renderFbsMember).join("")}</ul>
    </details>
    <p class="fbs-empty" data-fbs-empty hidden>Nenhum jumper corresponde à busca.</p>
  </div>
</section>
<section class="fbs-section fbs-intro" id="ordem">
  <div class="section-inner">
    <header class="fbs-section-heading"><h2>${escapeHtml(team.name)}</h2><p>Os graus registram o tempo na comunidade. Os títulos registram a fundação, a contribuição e a trajetória de cada jumper.</p></header>
    <h3 class="fbs-subheading">Graus</h3>
    <ul class="fbs-grade-grid">${team.grades.map((grade) => `<li class="fbs-grade">
      <span class="fbs-grade-number">Grau ${grade.number}</span>
      <h4><span aria-hidden="true">${grade.symbol}</span> ${escapeHtml(grade.name)}</h4>
      <p>${escapeHtml(grade.rule)}</p>
    </li>`).join("")}</ul>
    <h3 class="fbs-subheading">Títulos filosóficos</h3>
    <dl class="fbs-title-list">${team.titles.map((title) => `<div>
      <dt><span aria-hidden="true">${title.symbol}</span> ${escapeHtml(title.name)}</dt><dd>${escapeHtml(title.rule)}</dd>
    </div>`).join("")}</dl>
  </div>
</section>
<section class="fbs-section fbs-legacy" id="legado">
  <div class="section-inner">
    <header class="fbs-section-heading"><h2>A Fênix deixa rastro</h2><p>Dos reencontros da velha guarda à gravação de Jumpstyle Never Dies, a FBS conecta gerações da cena brasileira.</p></header>
    <div class="fbs-legacy-grid">
      <ol class="fbs-chronicle">
        <li><time datetime="2016">2016</time><div><strong>A centelha</strong><p>Mreaggle retorna ao Jumpstyle, convida Dourado e inicia o movimento de reencontro com a velha guarda.</p></div></li>
        <li><time datetime="2017">2017</time><div><strong>Nasce a Fireborn Squad</strong><p>Oito fundadores formam o time para reunir jumpers de diferentes gerações e regiões e representar o Brasil em ligas internacionais.</p></div></li>
        <li><time datetime="2024">2024</time><div><strong>Jumpstyle Never Dies</strong><p>A comunidade grava com D-Stroyer no Ibirapuera. Em 5 de março, jumpers se apresentam ao vivo no Mais Você.</p><a class="fbs-text-link" href="https://gshow.globo.com/tv/mais-voce/episodio/2024/03/05/videos-do-episodio-de-mais-voce-de-terca-feira-5-de-marco-de-2024.ghtml" target="_blank" rel="noopener noreferrer">Ver a apresentação no Gshow <span aria-hidden="true">↗</span></a></div></li>
      </ol>
      ${renderArchiveVideo("AxL1BJcTx00", "pt-BR", "Jumpstyle Never Dies, clipe oficial de D-Stroyer")}
    </div>
    <a class="fbs-text-link fbs-history-link" href="${sitePath("/historia/#tv-e-clipe")}">Ler a história da cena brasileira <span aria-hidden="true">→</span></a>
  </div>
</section>
<section class="fbs-final"><div class="section-inner"><p>A Fênix não é feita de quem nunca caiu.<br>É feita de quem decidiu levantar.</p></div></section>`;
}

function renderFbsMember(member) {
  const team = siteData.fbsTeam;
  const grade = team.grades.find((item) => item.id === member.grade);
  const titles = member.titles.map((id) => team.titles.find((item) => item.id === id));
  const number = roman(member.order);
  const tags = [member.grade, ...member.titles].join(" ");
  return `<li id="fbs-${slug(member.name)}" class="fbs-member ${member.active ? "is-active" : "is-desertor"}" data-fbs-card data-fbs-name="${escapeHtml(member.name)}" data-fbs-order="${member.order}" data-fbs-roman="${number}" data-fbs-tags="${tags}">
    <span class="fbs-order">${number}</span>
    <div class="fbs-member-main">
      <strong>${escapeHtml(member.name)}</strong>
      <p class="fbs-member-grade"><span aria-hidden="true">${grade.symbol}</span> Grau ${grade.number} · ${escapeHtml(grade.name)}</p>
      ${titles.length ? `<ul class="fbs-member-titles">${titles.map((title) => `<li>${escapeHtml(title.name)}</li>`).join("")}</ul>` : ""}
    </div>
  </li>`;
}

function renderFaq() {
  return `<section class="section"><div class="section-inner">
    <div class="faq-tools"><label class="sr-only" for="faq-filter">Filtrar FAQ</label><input id="faq-filter" data-faq-filter type="search" placeholder="Buscar técnica, evento, história..."><span data-faq-count>${siteData.faq.length} respostas</span></div>
    <div class="faq-list">${siteData.faq.map((item, index) => `<details class="faq-item" data-faq-item ${index === 0 ? "open" : ""}><summary>${escapeHtml(item.question)}</summary><p>${escapeHtml(item.answer)}</p></details>`).join("")}</div>
  </div></section>`;
}

function render404() {
  return renderShell({
    title: "Página não encontrada | Jumpstyle Brasil",
    description: "Esta página não foi encontrada na Jumpstyle Brasil.",
    route: "/404.html",
    body: `<section class="hero"><div class="section-inner"><p class="eyebrow">404</p><h1>Página fora do beat</h1><p class="lead">Não encontramos este caminho. Volte ao início ou explore as perguntas mais frequentes.</p><div class="actions"><a class="button" href="${sitePath()}">Início</a><a class="button secondary" href="${sitePath("/faq/")}">FAQ</a></div></div></section>`
  });
}

function renderSitemap() {
  const urls = siteData.pages.map(({ route }) => {
    const lastmod = route === junHistoryRoute ? junHistory.updated : route === "/historia/" ? historyData.updated : "";
    return `  <url><loc>${new URL(route, siteData.site.url).href}</loc>${lastmod ? `<lastmod>${lastmod}</lastmod>` : ""}</url>`;
  });
  return `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n${urls.join("\n")}\n</urlset>\n`;
}

function renderFavicon() {
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 64 64"><rect width="64" height="64" rx="12" fill="#009C3B"/><path d="M32 7 58 32 32 57 6 32Z" fill="#FFDF00"/><circle cx="32" cy="32" r="13" fill="#002776"/><path d="M20 30c8-3 17-2 25 3" fill="none" stroke="#FFFFFF" stroke-width="3"/><path d="M25 38h14V22h5v21H25Z" fill="#FFFFFF"/></svg>`;
}

function card(title, text, extra = "") {
  return `<article class="card"><span class="card-icon" aria-hidden="true">${icon(cardIcon(title))}</span><strong>${escapeHtml(title)}</strong><p>${escapeHtml(text)}</p>${extra}</article>`;
}

function externalLink(key, label = undefined, withIcon = true) {
  const link = siteData.externalLinks[key];
  return `<a class="button secondary external" href="${link.url}" target="_blank" rel="noopener noreferrer" aria-label="${escapeHtml(label || link.label)} - abre site externo">${withIcon ? icon(linkIcon(key)) : ""}${escapeHtml(label || link.label)}</a>`;
}

function renderSocialRail(legacy = false) {
  if (legacy) {
    const items = [
      ["whatsapp", "WA", "Entrar no grupo do WhatsApp"],
      ["instagram", "IG", "Abrir o Instagram da comunidade"],
      ["discord", "DC", "Entrar no servidor do Discord"]
    ];
    return `<nav class="social-rail" aria-label="Comunidade nas redes">${items.map(([key, mark, label]) => {
      const link = siteData.externalLinks[key];
      return `<a class="social-${key}" href="${link.url}" target="_blank" rel="noopener noreferrer" aria-label="${label}" data-label="${label}"><span aria-hidden="true">${mark}</span></a>`;
    }).join("")}</nav>`;
  }
  const items = [
    ["whatsapp", "whatsapp", "Entrar no grupo do WhatsApp"],
    ["instagram", "instagram", "Abrir o Instagram da comunidade"],
    ["discord", "discord", "Entrar no servidor do Discord"]
  ];
  return `<nav class="social-rail" aria-label="Comunidade nas redes">${items.map(([key, iconName, label]) => {
    const link = siteData.externalLinks[key];
    return `<a class="social-${key}" href="${link.url}" target="_blank" rel="noopener noreferrer" aria-label="${label}" data-label="${label}"><span aria-hidden="true">${icon(iconName)}</span></a>`;
  }).join("")}</nav>`;
}

function renderMobileDock(route) {
  if (route === "/fireborn-squad/") {
    return `<nav class="mobile-dock fbs-mobile-dock" aria-label="Atalhos Fireborn Squad"><a href="${sitePath()}" class="fbs-dock-back" aria-label="Jumpstyle Brasil">JSB</a><a href="#registro">Formação</a><a href="#ordem">Ordem</a><a href="#legado">Legado</a><button type="button" data-dock-menu aria-label="Abrir menu completo">Mais</button></nav>`;
  }
  const items = [
    ["Início", "/"],
    ["Dançar", "/como-dancar/"],
    ["FBS", "/fireborn-squad/"],
    ["Roadmap", "/roadmap/"]
  ];
  return `<nav class="mobile-dock" aria-label="Atalhos mobile">${items.map(([label, href]) => `<a href="${sitePath(href)}"${route === href ? ' aria-current="page"' : ""}>${icon(navIcon(href))}${label}</a>`).join("")}<button type="button" data-dock-menu aria-label="Abrir menu completo">${icon("menu")}Mais</button></nav>`;
}

function navIcon(route) {
  return ({ "/": "home", "/all-star/": "trophy", "/historia/": "timeline", "/como-dancar/": "shoe", "/roadmap/": "flag", "/manifesto/": "bolt", "/musicas/": "music", "/criadores/": "video", "/fireborn-squad/": "flame", "/JUN/": "globe", "/STL/": "archive", "/faq/": "help" })[route] || "arrow-right";
}

function cardIcon(title) {
  const value = String(title).toLocaleLowerCase("pt-BR");
  if (value.includes("roadmap") || value.includes("timeline")) return "flag";
  if (value.includes("música") || value.includes("bpm") || value.includes("playlist")) return "music";
  if (value.includes("tutorial") || value.includes("danç")) return "shoe";
  if (value.includes("all-star") || value.includes("votar") || value.includes("resultado")) return "trophy";
  if (value.includes("jumper")) return "users";
  if (value.includes("jun") || value.includes("global")) return "globe";
  return "bolt";
}

function linkIcon(key) {
  if (key === "whatsapp") return "whatsapp";
  if (key === "instagram") return "instagram";
  if (key === "discord") return "discord";
  if (key.toLocaleLowerCase().includes("youtube")) return "play";
  if (key.toLocaleLowerCase().includes("tiktok")) return "video";
  if (key.toLocaleLowerCase().includes("vote") || key.toLocaleLowerCase().includes("result")) return "trophy";
  return "arrow-up-right";
}

function icon(name) {
  const paths = {
    home: '<path d="M3 11.5 12 4l9 7.5"/><path d="M5.5 10.5V20h13v-9.5M9.5 20v-6h5v6"/>',
    trophy: '<path d="M8 4h8v4c0 4-1.8 6-4 6s-4-2-4-6V4Z"/><path d="M8 6H4v2c0 2.2 1.8 4 4 4m8-6h4v2c0 2.2-1.8 4-4 4m-4 2v4m-4 2h8"/>',
    timeline: '<path d="M5 5h14M5 12h14M5 19h14"/><circle cx="8" cy="5" r="2"/><circle cx="15" cy="12" r="2"/><circle cx="10" cy="19" r="2"/>',
    shoe: '<path d="M4 5v8l5 2 3-2 3 3 5 1v3H9l-5-3v-4"/><path d="m12 13 2-4"/>',
    flag: '<path d="M5 21V4m0 1h11l-2 4 2 4H5"/>',
    bolt: '<path d="m13 2-8 12h7l-1 8 8-12h-7l1-8Z"/>',
    music: '<path d="M9 18V5l10-2v13"/><circle cx="6" cy="18" r="3"/><circle cx="16" cy="16" r="3"/>',
    video: '<rect x="3" y="5" width="14" height="14" rx="2"/><path d="m17 10 4-2v8l-4-2"/>',
    flame: '<path d="M12 22c4 0 7-3 7-7 0-5-4-7-3-12-4 2-3 6-6 7-2-2-1-4-1-5-3 2-5 6-4 10 0 4 3 7 7 7Z"/><path d="M12 21c-2 0-3-2-3-4 0-2 2-3 2-5 3 2 4 4 3 6 0 2-1 3-2 3Z"/>',
    globe: '<circle cx="12" cy="12" r="9"/><path d="M3 12h18M12 3c3 3 3 15 0 18M12 3c-3 3-3 15 0 18"/>',
    archive: '<path d="M4 7h16v14H4zM3 3h18v4H3z"/><path d="M9 11h6"/>',
    help: '<circle cx="12" cy="12" r="9"/><path d="M9.5 9a2.7 2.7 0 1 1 4.2 2.2c-1 .7-1.7 1.1-1.7 2.8m0 3h.01"/>',
    users: '<path d="M16 21v-2a4 4 0 0 0-4-4H6a4 4 0 0 0-4 4v2"/><circle cx="9" cy="7" r="4"/><path d="M17 11a4 4 0 0 0 0-8m5 18v-2a4 4 0 0 0-3-3.9"/>',
    heart: '<path d="M20.8 5.7a4.6 4.6 0 0 0-6.5 0L12 8l-2.3-2.3a4.6 4.6 0 0 0-6.5 6.5l8.8 8.7 8.8-8.7a4.6 4.6 0 0 0 0-6.5Z"/>',
    menu: '<path d="M4 6h16M4 12h16M4 18h16"/>',
    check: '<path d="m5 12 4 4L19 6"/>',
    target: '<circle cx="12" cy="12" r="8.5"/><circle cx="12" cy="12" r="3.5"/><path d="M12 1.5v4m0 13v4m-10.5-10.5h4m13 0h4"/>',
    shuffle: '<path d="M20 4h-4m4 0v4m0 12h-4m4 0v-4M4 5h2c4 0 5 14 10 14h3M4 19h2c4 0 5-14 10-14h3"/>',
    jumper: '<circle cx="12" cy="4.5" r="2"/><path d="M12 7.5v7m-5-3 5-3 5 3m-5 3-4 6m4-6 4 6"/>',
    reset: '<path d="M4 5v5h5M4.5 10a8 8 0 1 1 .8 6.4"/>',
    download: '<path d="M12 3v12m-5-5 5 5 5-5M5 21h14"/>',
    share: '<circle cx="18" cy="5" r="3"/><circle cx="6" cy="12" r="3"/><circle cx="18" cy="19" r="3"/><path d="m8.7 10.7 6.6-4.4m-6.6 7 6.6 4.4"/>',
    play: '<circle cx="12" cy="12" r="9"/><path d="m10 8 6 4-6 4V8Z"/>',
    instagram: '<rect x="3" y="3" width="18" height="18" rx="5"/><circle cx="12" cy="12" r="4"/><path d="M17.5 6.5h.01"/>',
    whatsapp: '<path d="M20 11.5a8.5 8.5 0 0 1-12.6 7.4L3 20l1.2-4.2A8.5 8.5 0 1 1 20 11.5Z"/><path d="M8 7.5c.5 4.1 2.4 6 6.5 6.5"/>',
    discord: '<path d="M7 7c3-1 7-1 10 0 2 3 3 6 3 9-2 2-3 2-5 3l-1-2m3-10-1-2m-9 2 1-2m-1 2c-2 3-3 6-3 9 2 2 3 2 5 3l1-2"/><circle cx="9" cy="13" r="1"/><circle cx="15" cy="13" r="1"/>',
    "arrow-right": '<path d="M5 12h14m-5-5 5 5-5 5"/>',
    "arrow-up-right": '<path d="M7 17 17 7M8 7h9v9"/>'
  };
  return `<svg class="ui-icon" viewBox="0 0 24 24" aria-hidden="true" focusable="false" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round">${paths[name] || paths["arrow-right"]}</svg>`;
}

function sitePath(value = "/") {
  const base = siteData.site.base || "/";
  const cleanBase = base.endsWith("/") ? base : `${base}/`;
  if (value === "/") return cleanBase;
  return `${cleanBase}${String(value).replace(/^\//, "")}`;
}

function renderLlmsIndex() {
  return `# Jumpstyle Brasil

> The Brazilian Jumpstyle community site and home of the Jumpstyle United Nations archive.

## Jumpstyle history and archive

- [Jumpstyle history](${junHistoryUrl}): English article with sources and editorial notes.
- [Jumpstyle history (Markdown)](${junUrl}history.md): Text edition of the same article.
- [Jumpstyle Archive & Timeline](${junUrl}): The global collection of music, dance, meetings and leagues.
- [Jumpstyle archive sources](${new URL(junSourcesRoute, siteData.site.url).href}): Source links and the records that cite them.
- [JUN archive guide](${junUrl}llms.txt): Record citation and evidence guidance.
- [História do Jumpstyle](${new URL("historia/", siteData.site.url).href}): Portuguese article with a section on the Brazilian scene.

## Community

- [Jumpstyle Brasil](${siteData.site.url})
- [Fireborn Squad](${new URL("fireborn-squad/", siteData.site.url).href})
`;
}

function renderJunLlms() {
  return `# Jumpstyle United Nations (JUN)

> A community-maintained Jumpstyle archive covering dance, music, meetings, leagues and national scenes.

The archive contains ${globalTimeline.events.length} timeline records. Research reviewed through ${junResearch.reviewedThrough}.

${junHistory.editorialNotes.join("\n\n")}

## Jumpstyle history

- [Jumpstyle History](${junHistoryUrl}): English article with direct sources, archival records and editorial notes.
- [Jumpstyle History (Markdown)](${junUrl}history.md): The article as plain text with the same sources.

## Complete Global Timeline source

- [Complete Jumpstyle archive](${junUrl}#complete-archive): Historical entries, evidence links and available media. Each record has a stable #jun-record-ID permalink. Use the record permalink and the underlying source when citing an entry.
- [Complete timeline (Markdown)](${junUrl}global-timeline.md): The unabridged chronology with historical sources.
- [Canonical timeline repository file](${junData.timelineUrl}): Community-maintained source of the public timeline.

## National archives and research

- [Countries and territories](${new URL(junCountriesRoute, siteData.site.url).href}): Documented local archives and entries awaiting evidence.
- [Key Figures](${new URL(junFiguresRoute, siteData.site.url).href}): A community-curated index of dancers, artists and organizers.
- [Sources](${new URL(junSourcesRoute, siteData.site.url).href}): Source links and the records that cite them.
- [Editorial and evidence policy](${junEditorialPolicyUrl}): Evidence statuses, date rules and source handling.
- [Public source registry](${junSourceRegistryUrl}): Source metadata and evidence assessments.
- [Research status](${junData.repositoryUrl}/blob/main/docs/RESEARCH_STATUS.md): Completed investigations and remaining gaps.
`;
}

function renderJunHistoryMarkdown() {
  function imageCitation(id) {
    const { source, credit, license, licenseUrl, en } = archiveMedia.images[id];
    return `[${en.caption}](${source}) ${credit}${licenseUrl ? `, [${license}](${licenseUrl})` : ""}.`;
  }
  const sections = junHistory.sections.map(({ title, paragraphs, note, image, video, sources }) => {
    const links = sources.map(({ label, url, record }) => {
      const source = url ? `[${label}](${url})` : label;
      return `- ${source}${record ? ` · [JUN record #${record}](${new URL(junRecordPath(record), junUrl).href})` : ""}`;
    });
    return [
      `## ${title}`,
      ...paragraphs,
      note ? `**Editorial note.** ${note}` : "",
      image ? imageCitation(image) : "",
      video ? `[${video.caption}](${youtubeUrl(video.id)})` : "",
      links.join("\n")
    ].filter(Boolean).join("\n\n");
  });
  return [
    "# Jumpstyle History",
    `Jumpstyle United Nations · Updated ${junHistory.updated} · [Public article](${junHistoryUrl})`,
    junHistory.intro,
    imageCitation("koefnoen"),
    ...sections,
    "## Editorial notes",
    junHistory.editorialNotes.map((note) => `- ${note}`).join("\n"),
    `[Editorial and evidence policy](${junEditorialPolicyUrl}) · [Jumpstyle Archive & Timeline](${junUrl})`
  ].join("\n\n") + "\n";
}

function jsonLd(route) {
  const organization = {
    "@type": "Organization",
    "@id": `${junUrl}#organization`,
    name: "Jumpstyle United Nations",
    alternateName: "JUN",
    url: junUrl,
    logo: new URL("assets/jun-logo.png", siteData.site.url).href,
    sameAs: [junData.repositoryUrl, junData.instagramUrl]
  };
  if (route === junHistoryRoute) {
    const page = siteData.pages.find((page) => page.route === route);
    return {
      "@context": "https://schema.org",
      "@type": "Article",
      "@id": `${junHistoryUrl}#article`,
      url: junHistoryUrl,
      mainEntityOfPage: junHistoryUrl,
      headline: page.title,
      description: page.lead,
      dateModified: junHistory.updated,
      inLanguage: "en",
      image: new URL(`assets/archive/${archiveMedia.images.koefnoen.file}`, siteData.site.url).href,
      author: organization,
      publisher: { "@id": organization["@id"] },
      about: { "@type": "Thing", name: "Jumpstyle" },
      citation: junHistory.sections.flatMap(({ sources }) => sources.map(({ url }) => url).filter(Boolean))
    };
  }
  if (route === standardsRoute || route === volunteersRoute || junIndexPages.has(route)) {
    const page = siteData.pages.find((page) => page.route === route);
    return {
      "@context": "https://schema.org",
      "@type": "WebPage",
      name: page.title,
      description: page.lead,
      url: new URL(route.slice(1), siteData.site.url).href,
      inLanguage: "en",
      isPartOf: { "@type": "CollectionPage", "@id": `${junUrl}#museum`, name: junData.archiveTitle, url: junUrl }
    };
  }
  if (route === junRoute) {
    return {
      "@context": "https://schema.org",
      "@graph": [
        organization,
        {
          "@type": "CollectionPage",
          "@id": `${junUrl}#museum`,
          url: junUrl,
          name: `${junData.archiveTitle} | Jumpstyle United Nations`,
          description: junData.lead,
          inLanguage: "en",
          isPartOf: { "@type": "WebSite", name: "Jumpstyle Brasil", url: siteData.site.url },
          about: ["Jumpstyle", "Hardjump", "Ownstyle", "Sidejump", "Tekstyle", "Jump dance history"],
          mainEntity: { "@id": `${junUrl}#complete-archive` },
          relatedLink: junHistoryUrl,
          publisher: { "@id": organization["@id"] }
        },
        {
          "@type": "ItemList",
          "@id": `${junUrl}#complete-archive`,
          name: "Jumpstyle Archive and Global Timeline",
          numberOfItems: globalTimeline.events.length,
          itemListOrder: "https://schema.org/ItemListOrderAscending",
          itemListElement: globalTimeline.events.map((event, index) => {
            const citation = timelineCitation(event.markdown);
            const recordUrl = new URL(junRecordPath(event.id), junUrl).href;
            const text = timelineText(event.markdown);
            return {
              "@type": "ListItem",
              position: index + 1,
              item: {
                "@type": "CreativeWork",
                url: recordUrl,
                name: `${event.year} ${event.month}: ${text.split(/(?<=[.!?])\s/)[0]}`,
                description: text,
                temporalCoverage: event.year === event.end ? event.year : `${event.year}/${event.end}`,
                ...(citation ? { citation } : {})
              }
            };
          })
        }
      ]
    };
  }
  if (route === "/historia/") {
    return {
      "@context": "https://schema.org",
      "@type": "Article",
      headline: historyData.title,
      description: historyData.description,
      dateModified: historyData.updated,
      inLanguage: "pt-BR",
      mainEntityOfPage: new URL("historia/", siteData.site.url).href,
      publisher: { "@type": "Organization", name: "Jumpstyle Brasil", url: siteData.site.url },
    };
  }
  return {
    "@context": "https://schema.org",
    "@type": "Organization",
    name: "Jumpstyle Brasil",
    url: siteData.site.url,
    sameAs: [
      siteData.externalLinks.instagram.url,
      siteData.externalLinks.jun.url
    ]
  };
}

function escapeHtml(value) {
  return String(value)
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;")
    .replaceAll('"', "&quot;")
    .replaceAll("'", "&#39;");
}

function slug(value) {
  return String(value).normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/(^-|-$)/g, "");
}

function roman(value) {
  const numerals = [[10, "X"], [9, "IX"], [5, "V"], [4, "IV"], [1, "I"]];
  let number = value;
  let result = "";
  for (const [amount, symbol] of numerals) {
    while (number >= amount) {
      result += symbol;
      number -= amount;
    }
  }
  return result;
}
