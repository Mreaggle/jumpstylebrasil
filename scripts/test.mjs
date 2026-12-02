import fs from "node:fs";
import path from "node:path";
import { execFileSync } from "node:child_process";
import { markdownLinks, parseGlobalTimeline, timelineText } from "../src/generated/jun-timeline.mjs";
import { compileQuery, countrySearchNames, indexFields, searchScore, sourceKey, youtubeId } from "../src/generated/jun-search.mjs";
import { evaluateAssessment } from "../src/scripts/jun-assessment.js";

const siteData = JSON.parse(fs.readFileSync("src/data/site-data.json", "utf8"));
const junData = JSON.parse(fs.readFileSync("src/data/jun-data.json", "utf8"));
const globalTimeline = fs.readFileSync("src/data/global-timeline.md", "utf8");
const fullTimelineEvents = parseGlobalTimeline(globalTimeline).events;
const junResearch = JSON.parse(fs.readFileSync("src/data/jun-research.json", "utf8"));

execFileSync(process.execPath, ["scripts/build.mjs"], { stdio: "inherit" });

const errors = [];
for (const page of siteData.pages) {
  const file = page.route === "/" ? "dist/index.html" : path.join("dist", page.route, "index.html");
  if (!fs.existsSync(file)) errors.push(`HTML ausente: ${page.route}`);
  const html = fs.readFileSync(file, "utf8");
  if (!html.includes('name="viewport"')) errors.push(`Viewport ausente: ${page.route}`);
  if (!html.includes("data-menu-button")) errors.push(`Menu mobile ausente: ${page.route}`);
  if (html.includes("Texto original preservado") || html.includes("Registro original")) errors.push(`Texto de bastidor exposto: ${page.route}`);
  const expectedCredit = page.route.startsWith("/JUN/") ? "Developed &amp; Powered-By" : "Desenvolvido e sustentado por";
  const expectedHandle = "@Mreaggle";
  if (!html.includes(expectedCredit) || !html.includes(`>${expectedHandle}</a>`) || !html.includes('href="https://instagram.com/mreaggle"')) errors.push(`Credito de desenvolvimento ausente ou incorreto: ${page.route}`);
  if (html.indexOf('class="site-credit"') < html.lastIndexOf("</footer>")) errors.push(`Credito deve ficar abaixo do rodape: ${page.route}`);
}

const css = fs.readFileSync("dist/assets/site.css", "utf8");
const jsbCss = fs.readFileSync("dist/assets/jsb.css", "utf8");
if (!css.includes("prefers-reduced-motion")) errors.push("CSS sem prefers-reduced-motion");
if (!css.includes("overflow-x: hidden")) errors.push("CSS sem protecao contra overflow horizontal");
if (!css.includes('font-family: "Handjet"')) errors.push("CSS sem tipografia de identidade");
if (!jsbCss.includes("Brasil 2026") || !jsbCss.includes("#FFDF00") || !jsbCss.includes("#009C3B") || !jsbCss.includes("#002776")) errors.push("Camada visual brasileira isolada ausente");
if (!fs.existsSync("dist/assets/credit.css")) errors.push("CSS isolado do credito de desenvolvimento ausente");

const home = fs.readFileSync("dist/index.html", "utf8");
if (!home.includes('/assets/site.css')) errors.push("Build sem base path de dominio customizado");
if (!/\/assets\/site\.css\?v=[a-f0-9]{12}/.test(home) || !/\/assets\/main\.js\?v=[a-f0-9]{12}/.test(home)) errors.push("Assets principais sem cache busting por conteudo");
if (!/\/assets\/jsb\.css\?v=[a-f0-9]{12}/.test(home)) errors.push("Home sem camada visual brasileira versionada");
if (home.includes('/jumpstylebrasil/')) errors.push("Build ainda referencia o antigo project path /jumpstylebrasil/");
if (!home.includes('data-beat-stage') || !home.includes('data-bpm="180"')) errors.push("Hero sem controle reativo de BPM");
if (!home.includes("data-bpm-readout") || (home.match(/<i>[1-4]<\/i>/g) || []).length !== 4) errors.push("Hero sem contador de compasso 4/4");
if (!home.includes('assets/jumper-logo.png')) errors.push("Logo oficial ausente no HTML");
if (!home.includes('class="mobile-dock"')) errors.push("Dock mobile ausente");
if (!home.includes('class="social-rail"') || !home.includes("social-whatsapp") || !home.includes("social-discord")) errors.push("Atalhos sociais fixos ausentes");
if ((home.match(/class="signal-sequence"/g) || []).length !== 2) errors.push("Ticker superior sem sequencia duplicada para loop continuo");
if (!fs.existsSync("dist/assets/jumper-logo.png") || !fs.existsSync("dist/favicon.png")) errors.push("Logo nao copiado para o build");
if (home.includes("contrato de migracao") || home.includes("evidencia visual")) errors.push("Home contem linguagem tecnica de migracao");

const mainJs = fs.readFileSync("dist/assets/main.js", "utf8");
if (!mainJs.includes("const measureSeconds = beatSeconds * 4")) errors.push("Controle de BPM sem compasso 4/4");
if (!css.includes("logo-kick-beat var(--beat-speed)") || css.includes("logo-kick-4")) errors.push("Logo nao executa um salto completo por beat");

const fbs = fs.readFileSync("dist/fireborn-squad/index.html", "utf8");
if (!fbs.includes('class="fbs-page"')) errors.push("Tema exclusivo FBS ausente");
if (fbs.includes("assets/jsb.css") || fbs.includes('class="ui-icon"') || fbs.includes("brand-diamond")) errors.push("Refatoracao visual JSB vazou para a FBS");
if (!fbs.includes("assets/fbs.css?v=") || !fbs.includes("assets/main.js?v=")) errors.push("Recursos da FBS sem versionamento");
if (!fbs.includes("data-fbs-ignite") || !fbs.includes("data-fbs-filter") || !fbs.includes("data-fbs-search")) errors.push("Interacoes FBS ausentes");
if (!/<figcaption>[\s\S]*?data-fbs-ignite-message[\s\S]*?<\/figcaption>/.test(fbs)) errors.push("Mensagem do brasão fora da legenda");
if ((fbs.match(/data-fbs-card/g) || []).length !== siteData.fbsTeam.members.length) errors.push("Roster FBS incompleto no HTML");
if (!fbs.includes('<details class="fbs-roster-archive" data-fbs-archive>')) errors.push("Arquivo FBS deve iniciar recolhido");
if (!fs.existsSync("dist/assets/fireborn-squad.png")) errors.push("Brasao FBS nao copiado para o build");
if (!fbs.includes("A Fênix deixa rastro")) errors.push("Mascote Fenix ausente da narrativa FBS");
if (!fbs.includes('id="fbs-blackzin" class="fbs-member is-desertor"')) {
  errors.push("Blackzin deve aparecer com status visual de desertor no registro FBS");
}
if (!fbs.includes('id="fbs-nakpov" class="fbs-member is-active"')) {
  errors.push("Nakpov deve aparecer como membro ativo no registro FBS");
}
if (!/id="fbs-ehu" class="fbs-member is-active"[^>]*data-fbs-order="29"[^>]*data-fbs-roman="XXIX"[^>]*data-fbs-tags="neophytus"/.test(fbs)) errors.push("EHU deve aparecer na formação como Neophytus XXIX");
if (!fbs.includes('href="https://www.youtube.com/watch?v=AxL1BJcTx00"') || (junResearch.videos.AxL1BJcTx00 && !fbs.includes('data-archive-video="AxL1BJcTx00"'))) errors.push("Clipe oficial ausente da página FBS");

const jun = fs.readFileSync("dist/JUN/index.html", "utf8");
if (!jun.includes('<html lang="en">') || !jun.includes('class="jun-page"')) errors.push("Tema exclusivo em ingles da JUN ausente");
if (jun.includes("assets/jsb.css") || !jun.includes("assets/jun.css?v=") || !jun.includes('<meta name="theme-color" content="#08101f">')) errors.push("Tema isolado e versionado da JUN ausente");
if (jun.includes("jun-world-lines") || jun.includes("jun-signal") || jun.includes("jun-figure-order")) errors.push("Elementos decorativos removidos reapareceram na JUN");
if (!jun.includes("THE GLOBAL JUMPSTYLE ARCHIVE")) errors.push("Posicionamento principal da JUN ausente");
if (!jun.includes('assets/jun-logo.png') || !fs.existsSync("dist/assets/jun-logo.png")) errors.push("Logo JUN nao copiada para o build");
if (!fs.existsSync("dist/assets/fonts/PixelOperator.woff") || !fs.existsSync("dist/assets/fonts/PixelOperator-Bold.woff")) errors.push("Pixel Operator nao copiada para o build");
if ((jun.match(/data-jun-record="curated"/g) || []).length !== junData.timeline.length) errors.push("Timeline JUN incompleta no HTML");
if ((jun.match(/data-jun-record="complete"/g) || []).length !== fullTimelineEvents.length) errors.push("Global Timeline integral incompleta no HTML");
if (!jun.includes('data-jun-view="complete"') || !jun.includes('id="complete-archive"') || !jun.includes("data-jun-search-form")) errors.push("Busca unificada da Global Timeline ausente");
if (!/>Complete Archive <small>/.test(jun) || /Complete record/i.test(jun)) errors.push("Nome da guia Complete Archive incorreto");
const junCountries = fs.readFileSync("dist/JUN/countries/index.html", "utf8");
const junFigures = fs.readFileSync("dist/JUN/key-figures/index.html", "utf8");
const junSources = fs.readFileSync("dist/JUN/sources/index.html", "utf8");
const junGuides = [
  ["nations", "/JUN/countries/", junCountries],
  ["figures", "/JUN/key-figures/", junFigures],
  ["sources", "/JUN/sources/", junSources]
];
for (const [legacyId, route, html] of junGuides) {
  if (!jun.includes(`id="${legacyId}" data-jun-section-link href="${route}"`) || !html.includes(`href="${route}" aria-current="page"`)) errors.push(`Navegação da JUN incorreta para ${route}`);
}
if (/data-jun-(nation-search|figure-search)|class="jun-cited-sources"/.test(jun)) errors.push("Índices movidos devem carregar em guias próprias");
if ((junCountries.match(/data-jun-nation="[A-Z]{2}"/g) || []).length !== junData.countries.length) errors.push("Arquivos nacionais JUN incompletos no HTML");
const documented = Object.values(junResearch.countryStatus).filter((status) => status === "research-in-progress").length;
if ((junCountries.match(/class="jun-country"/g) || []).length !== documented || !junCountries.includes('<details class="jun-research-queue" data-jun-research-queue>')) errors.push("Fila de pesquisa de países deve iniciar recolhida");
if (!jun.includes("data-jun-translate-toggle") || !jun.includes("data-jun-translate-language")) errors.push("Tradutor automatico JUN ausente");
if (!junCountries.includes("data-jun-nation-search") || !junFigures.includes("data-jun-figure-search")) errors.push("Busca de países e figuras JUN ausente");
if (!/<select[^>]+data-jun-nation-filter>[\s\S]*?value="all"[\s\S]*?value="documented"[\s\S]*?value="pending"[\s\S]*?<\/select>/.test(junCountries)) {
  errors.push("Filtro de documentação ausente em Countries");
}
const countryRecordCounts = new Map();
for (const { id } of fullTimelineEvents) {
  for (const code of junResearch.recordCountries[id]) countryRecordCounts.set(code, (countryRecordCounts.get(code) ?? 0) + 1);
}
const renderedCountryCounts = new Map([...junCountries.matchAll(/data-jun-nation="([A-Z]{2})"[^>]*>[\s\S]*?data-jun-country-record-count="(\d+)"/g)]
  .map(([, code, count]) => [code, Number(count)]));
if ((junFigures.match(/class="jun-figure"/g) || []).length !== junData.figures.length) errors.push("Figuras historicas JUN incompletas no HTML");
if (!junFigures.includes("Mr. Covin") || !junFigures.includes("🇫🇷 France")) errors.push("Mr. Covin e a bandeira francesa devem aparecer em Key Figures");
if (junFigures.includes("Community-indexed figure whose work contributed")) errors.push("Frontend JUN ainda contem comentarios genericos em Key Figures");
if (!jun.includes(`<small>${junData.timeline.length} highlights</small>`) || !jun.includes(`<strong>${junData.figures.length}</strong><span>Key Figures</span>`)) errors.push("Contadores editoriais JUN divergentes");
if ((jun.match(/class="jun-event-impact"/g) || []).length !== junData.timeline.length) errors.push("Todo marco em destaque deve explicar seu impacto cultural");
const countriesText = htmlToText(junCountries);
for (const country of junData.countries) {
  const flag = flagEmoji(country.code);
  if (flag && !countriesText.includes(`${flag} ${country.name}`)) errors.push(`Bandeira ausente para ${country.name}`);
  if (renderedCountryCounts.get(country.code) !== (countryRecordCounts.get(country.code) ?? 0)) errors.push(`Contagem de registros incorreta para ${country.name}`);
}
for (const filter of ["search", "country", "era", "source-filter", "media-filter"]) {
  if (!jun.includes(`data-jun-${filter}`)) errors.push(`Filtro da timeline JUN ausente: ${filter}`);
}
const junExhibition = jun.slice(jun.indexOf('id="jun-curated-timeline"'), jun.indexOf('id="complete-archive"'));
if (!junExhibition.includes('class="jun-record-media jun-record-image" data-jun-media open') || /class="jun-record-media jun-record-(image|video)" data-jun-media>/.test(junExhibition)) errors.push("Imagens e vídeos dos destaques da JUN devem iniciar abertos");
if (!junExhibition.includes('src="https://www.youtube-nocookie.com/embed/AxL1BJcTx00') || jun.includes('/embed/B4FP-ACzWks') || junExhibition.includes("Watch video")) errors.push("Vídeos da exposição JUN devem corresponder à fonte");
const renderedJunRecords = new Map([...jun.matchAll(/<li class="jun-full-record" id="jun-record-(\d+)"([^>]*>[\s\S]*?)<\/li>/g)].map(([, id, markup]) => [id, markup]));
const citedSourceRecords = new Map();
for (const [id, record] of renderedJunRecords) {
  const links = record.match(/<div class="jun-record-links">([^]*?)<\/div>/)?.[1] ?? "";
  for (const [, href] of links.matchAll(/href="(https?:\/\/[^"]+)"/g)) {
    if (!citedSourceRecords.has(href)) citedSourceRecords.set(href, new Set());
    citedSourceRecords.get(href).add(id);
  }
}
const indexedSourceRecords = new Map([...junSources.matchAll(/class="jun-source-citation" href="([^"]+)"[^]*?<div class="jun-source-records">([^]*?)<\/div>/g)]
  .map(([, href, links]) => [href, new Set([...links.matchAll(/href="\/JUN\/#jun-record-(\d+)"/g)].map(([, id]) => id))]));
if (indexedSourceRecords.size !== citedSourceRecords.size ||
    [...citedSourceRecords].some(([href, ids]) => {
      const indexed = indexedSourceRecords.get(href);
      return indexed?.size !== ids.size || [...ids].some((id) => !indexed.has(id));
    })) errors.push("Índice Sources não corresponde às citações do Complete Archive");
for (const [id, video] of [["019", "/embed/iO1oLIOS-kY"], ["087", "video=x5utfv"], ["197", "/embed/otrfSJ7DMVI"], ["292", "/embed/NgykUNCFTI0"]]) {
  const record = renderedJunRecords.get(id);
  if (!record?.includes(video) || !record.includes('data-record-media="true"') || record.includes("Show image")) errors.push(`Registro JUN ${id} deve mostrar o vídeo sem uma imagem duplicada`);
}
const single = renderedJunRecords.get("249");
if (!single?.includes("Jumpstyle Never Dies, single cover") || !single.includes("/embed/AxL1BJcTx00") || !single.includes("Show image")) errors.push("Capa do single deve acompanhar o clipe no registro JUN 249");
if (!renderedJunRecords.get("290")?.includes("Jumpstyle Revolution, EP cover")) errors.push("Capa do EP ausente no registro completo JUN 290");
const britAwards = renderedJunRecords.get("460");
if (!britAwards?.includes("/embed/7fyufPkXLbs?rel=0&amp;start=206") || !britAwards.includes("7fyufPkXLbs&amp;t=206s")) errors.push("Registro JUN 460 deve preservar o início do trecho aos 206 segundos");
if ([...renderedJunRecords.values()].some((record) => record.includes("data-jun-media open"))) errors.push("Mídia do registro completo deve iniciar recolhida");
for (const event of fullTimelineEvents) {
  const videos = [...markdownLinks(event.markdown)].map(({ url }) => youtubeId(url)).filter((id) => Object.hasOwn(junResearch.videos, id));
  const record = renderedJunRecords.get(event.id);
  if (videos.some((id) => !record?.includes(`/embed/${id}?rel=0`)) || (videos.length && !record?.includes("Show video"))) errors.push(`Vídeo citado ausente no registro completo JUN ${event.id}`);
}
if (!jun.includes('assets/archive/koefnoen-2007.webp') || !jun.includes('creativecommons.org/licenses/by/2.0/')) errors.push("Fotografia de arquivo da JUN sem crédito ou licença");
if (!jun.includes('"@type":"CollectionPage"') || !jun.includes('"@type":"ItemList"')) errors.push("Dados estruturados da JUN ausentes");
if (!jun.includes('<link rel="canonical" href="https://jumpstyle.com.br/JUN/">')) errors.push("Canonical da JUN incorreto");
const junHistory = fs.readFileSync("dist/JUN/history/index.html", "utf8");
const junHistoryText = fs.readFileSync("dist/JUN/history.md", "utf8");
const { sections: historySections } = JSON.parse(fs.readFileSync("src/data/jun-history.json", "utf8"));
const junHistoryUrl = new URL("JUN/history/", siteData.site.url).href;
const sitemap = fs.readFileSync("dist/sitemap.xml", "utf8");
for (const [html, url] of [
  [jun, new URL("JUN/", siteData.site.url).href], [junHistory, junHistoryUrl],
  ...junGuides.map(([, route, html]) => [html, new URL(route, siteData.site.url).href])
]) {
  if (!html.includes(`<link rel="canonical" href="${url}">`) || !sitemap.includes(`<loc>${url}</loc>`)) errors.push(`Página de descoberta da JUN ausente: ${url}`);
}
if (!jun.includes("<title>Jumpstyle Archive &amp; Timeline | Jumpstyle United Nations</title>") ||
    !junHistory.includes('id="editorial-notes"') || !junHistoryText.includes("## Editorial notes") ||
    !junHistory.includes('rel="alternate" type="text/markdown"') || !jun.includes('href="/JUN/history/"')) {
  errors.push("História e acervo da JUN devem ter títulos, links e notas editoriais próprios");
}
const archiveJsonLd = JSON.parse(jun.match(/<script type="application\/ld\+json">([^<]*)<\/script>/)[1]);
const archiveItems = archiveJsonLd["@graph"].find((item) => item["@type"] === "ItemList").itemListElement;
if (archiveItems.length !== renderedJunRecords.size || archiveItems.some(({ item }) => !renderedJunRecords.has(new URL(item.url).hash.replace("#jun-record-", "")))) {
  errors.push("Registros nos dados estruturados da JUN devem apontar para URLs públicas válidas");
}
for (const [, id] of junHistory.matchAll(/href="\/JUN\/#jun-record-(\d+)"/g)) {
  if (!renderedJunRecords.has(id) || !junHistoryText.includes(`/JUN/#jun-record-${id}`)) errors.push(`Referência faltante na história da JUN: ${id}`);
}
const historyVideos = new Map([...junHistory.matchAll(/<figure class="archive-media archive-video">([\s\S]*?)<\/figure>/g)]
  .map(([, figure]) => [figure.match(/data-archive-video="([^"]+)"/)?.[1], htmlToText(figure.match(/<figcaption><strong>(.*?)<\/strong>/)?.[1] ?? "")]));
for (const { video } of historySections) {
  if (!video) continue;
  if (historyVideos.get(video.id) !== video.caption ||
      !junHistoryText.includes(`[${video.caption}](https://www.youtube.com/watch?v=${video.id})`)) {
    errors.push(`Legenda do vídeo ${video.id} incorreta na história da JUN`);
  }
}
if ([...historyVideos].some(([id, caption]) => id !== "QNNUDS_hgUk" && caption.includes("Patrick and Dion demonstrate the basic steps"))) {
  errors.push("A legenda do tutorial de Patrick e Dion deve aparecer apenas no vídeo correspondente");
}
const standards = fs.readFileSync("dist/JUN/standards/index.html", "utf8");
if (!jun.includes('<a href="/JUN/standards/">Standards</a>') || !standards.includes('href="/JUN/standards/" aria-current="page"') || !standards.includes('href="/JUN/#timeline"')) errors.push("Guia Standards ausente da navegação da JUN");
const volunteerPage = fs.readFileSync("dist/JUN/volunteers/index.html", "utf8");
const { groups } = JSON.parse(fs.readFileSync("src/data/jun-volunteers.json", "utf8"));
const listings = groups.flatMap(({ people }) => people);
const volunteers = listings.filter(({ name, url }, index) => !url || listings.findIndex((person) => person.name === name && person.url === url) === index);
if (!volunteerPage.includes(`<dt>Volunteers</dt><dd>${volunteers.length}</dd>`) ||
    !volunteerPage.includes(`<dt>Countries</dt><dd>${groups.length}</dd>`)) errors.push("Contadores da guia Volunteers devem contar cada pessoa uma vez e incluir todos os países exibidos");
if (![jun, standards].every((html) => html.includes('<a href="/JUN/volunteers/">Volunteers</a>')) ||
    !volunteerPage.includes('href="/JUN/volunteers/" aria-current="page"') ||
    !volunteerPage.includes('href="/JUN/#timeline"')) errors.push("Guia Volunteers ausente da navegação da JUN");
for (const { code, people } of groups) {
  const anchor = `volunteers-${code.toLowerCase()}`;
  const sectionStart = volunteerPage.indexOf(`id="${anchor}"`);
  if (sectionStart < 0 || !volunteerPage.includes(`href="#${anchor}"`)) {
    errors.push(`País ausente da guia Volunteers: ${code}`);
    continue;
  }
  const section = htmlToText(volunteerPage.slice(sectionStart, volunteerPage.indexOf("</section>", sectionStart)));
  for (const { name, note } of people) {
    if (!section.includes(name) || (note && !section.includes(note))) errors.push(`Nome ou nota ausente da guia Volunteers: ${name}`);
  }
}
for (const id of ["organization", "judging-criteria", "competition", "scoring", "assessment-calculator", "integrity"]) {
  if (!standards.includes(`id="${id}"`)) errors.push(`Seção ausente na guia Standards: ${id}`);
}
if (!standards.includes("Editorial draft") || (standards.match(/type="range" min="0" max="10" step="0.1"/g) ?? []).length !== 4 || !standards.includes("data-final-score>8.25") || !standards.includes("data-overall-performance>82.5%")) errors.push("A calculadora deve reproduzir o exemplo de avaliação da proposta JUN");
const standardsPdf = "assets/standards/official-jun-league-standards.pdf";
if (!standards.includes(`href="/${standardsPdf}" download=`) || !fs.readFileSync(`dist/${standardsPdf}`).equals(fs.readFileSync(`src/${standardsPdf}`)) || /<(iframe|object|embed)\b/i.test(standards)) errors.push("Guia Standards deve ser HTML e oferecer o PDF original para download");
for (const [scores, score, performance] of [
  [[8, 9, 7.5, 8.5], "8.25", "82.5%"],
  [[0, 0, 0, 0], "0.00", "0%"],
  [[10, 10, 10, 10], "10.00", "100%"],
  [[0.1, 0, 0, 0], "0.025", "0.25%"]
]) {
  const result = evaluateAssessment(scores);
  if (result.score !== score || result.performance !== performance) errors.push(`Resultado de avaliação JUN incorreto: ${scores.join(", ")}`);
}
if (!fs.existsSync("dist/JUN/llms.txt") || !fs.readFileSync("dist/JUN/llms.txt", "utf8").includes("## Complete Global Timeline source")) errors.push("Guia integral legivel por agentes da JUN ausente");
if (!fs.existsSync("dist/JUN/global-timeline.md") || fs.readFileSync("dist/JUN/global-timeline.md", "utf8") !== globalTimeline) errors.push("Markdown integral da Global Timeline nao foi preservado no build");
const junVisibleText = normalizeTimelineText(htmlToText(jun));
for (const event of fullTimelineEvents) {
  if (!jun.includes(`id="jun-record-${event.id}"`)) errors.push(`Link permanente ausente do registro ${event.id}`);
  const expected = normalizeTimelineText(timelineText(event.markdown));
  if (expected && !junVisibleText.includes(expected)) errors.push(`Registro integral ausente do HTML: ${expected.slice(0, 90)}`);
}
for (const { url } of markdownLinks(globalTimeline)) {
  if (/^https?:\/\//.test(url) && !jun.includes(url.replaceAll("&", "&amp;"))) errors.push(`URL da Global Timeline ausente do HTML: ${url}`);
}
if (jun.includes("JUN-whatsapp-chat") || fs.existsSync("dist/JUN-whatsapp-chat.txt") || fs.existsSync("dist/JUN/JUN-whatsapp-chat.txt")) errors.push("Export privado da JUN exposto no build");
if (!home.includes('href="/JUN/"')) errors.push("Home sem acesso local para a JUN");
if (siteData.externalLinks.jun.url !== "https://jumpstyle.com.br/JUN/" || !home.includes('href="https://jumpstyle.com.br/JUN/"')) errors.push("Link para o acervo da JUN não aponta para a rota oficial");
if (!home.includes('href="/STL/"')) errors.push("Home sem acesso local para a STL");
if (!home.includes('href="/JUN/#timeline"') || !home.includes('href="/JUN/key-figures/"') || home.indexOf('id="comunidade"') > home.indexOf('class="home-routes"') || !home.includes('class="home-start"')) errors.push("Acessos de comunidade, dança ou museu ausentes na home");

const historyPage = fs.readFileSync("dist/historia/index.html", "utf8");
if (!historyPage.includes('"@type":"Article"') || !historyPage.includes('aria-label="Sumário do artigo"') || !historyPage.includes('id="referencias"')) errors.push("Artigo histórico sem sumário, referências ou metadados");
if (!historyPage.includes('oldid=73543178') || !historyPage.includes('assets/archive/jumpstyle-2006.webp') || !historyPage.includes('data-archive-video="AxL1BJcTx00"')) errors.push("Artigo histórico sem atribuição ou mídia de arquivo");
for (const [, anchor] of historyPage.matchAll(/href="#((?:referencia|citacao)-\d+)"/g)) {
  if (!historyPage.includes(`id="${anchor}"`)) errors.push(`Âncora bibliográfica inválida: ${anchor}`);
}

const searchIndex = indexFields([["Meeting in Poznań", 6], [countrySearchNames("PL", "Poland"), 4], ["2012", 3]]);
if (!searchScore(searchIndex, compileQuery("encontro Poznan Polonia 2012")) || searchScore(searchIndex, compileQuery('"Poznan meeting"'))) errors.push("A busca deve normalizar acentos, reconhecer termos locais e respeitar frases exatas");
if (sourceKey("https://youtu.be/U7S8venJ6B0?si=foo") !== sourceKey("https://www.youtube.com/watch?v=U7S8venJ6B0")) errors.push("Deduplicação de fontes YouTube incompleta");

const stl = fs.existsSync("dist/STL/index.html") ? fs.readFileSync("dist/STL/index.html", "utf8") : "";
if (!stl) errors.push("STL nao foi montada no build publico");
if (stl && !stl.includes('<link rel="canonical" href="https://jumpstyle.com.br/STL/">')) errors.push("Canonical da STL incorreto");
if (stl && !stl.includes('href="assets/site.css"')) errors.push("STL deve usar CSS relativo para funcionar no dominio e no preview");
if (stl && stl.includes('href="/STL/assets/site.css"')) errors.push("STL ainda referencia CSS absoluto quebravel no preview");
if (stl && !stl.includes("G-930BMPYP28")) errors.push("Google tag ausente na STL montada");
if (stl && !stl.includes("97 dated records in 14 chapters")) errors.push("STL montada ainda nao usa registros datados individualmente");
if (!fs.existsSync("dist/STL/assets/site.css") || !fs.existsSync("dist/STL/assets/shuffle_logo.png")) errors.push("Assets publicos da STL ausentes");
if (!fs.existsSync("dist/STL/assets/credit.css") || !stl.includes("Developed &amp; Powered-By") || !stl.includes(">@Mreaggle</a>") || !stl.includes('href="https://instagram.com/mreaggle"')) errors.push("Credito de desenvolvimento em ingles ausente da STL");
if (stl.indexOf('class="site-credit"') < stl.lastIndexOf("</footer>")) errors.push("Credito da STL deve ficar abaixo do rodape existente");
if (!fs.existsSync("dist/STL/assets/source/shuffle-timeline-8k.jpg")) errors.push("Arte visual canonica da STL ausente");

const creators = fs.readFileSync("dist/criadores/index.html", "utf8");
if (!creators.includes("Creators brasileiros") || creators.includes("@nakpovs")) errors.push("Pagina Creators com titulo ou lista incorreta");
if ((creators.match(/class="creator-card"/g) || []).length !== 6) errors.push("Pagina Creators deve exibir seis perfis");

const dance = fs.readFileSync("dist/como-dancar/index.html", "utf8");
if (!dance.includes(siteData.externalLinks.youtubePlaylists.url)) errors.push("Tutoriais avancados sem playlist");
if (dance.includes(siteData.externalLinks.advancedTiktok.url) || dance.includes(siteData.externalLinks.mreaggleTiktok.url)) errors.push("Links individuais avancados ainda expostos");

const faq = fs.readFileSync("dist/faq/index.html", "utf8");
if (!faq.includes("data-faq-filter") || !faq.includes("data-faq-item")) errors.push("FAQ sem filtro/accordions");

const roadmap = fs.readFileSync("dist/roadmap/index.html", "utf8");
if (!roadmap.includes("data-roadmap-check")) errors.push("Roadmap sem checklist reativo");
if (!roadmap.includes("data-roadmap-save") || !roadmap.includes("data-roadmap-share") || !roadmap.includes("data-roadmap-ring")) errors.push("Roadmap sem painel visual de progresso e exportacao");
if (!mainJs.includes("createRoadmapImage") || !mainJs.includes('meu-roadmap-jumpstyle-brasil.png') || !mainJs.includes("navigator.share")) errors.push("Roadmap sem geracao PNG e compartilhamento nativo");

if (!fs.existsSync("dist/404.html")) errors.push("404.html ausente");
const notFound = fs.existsSync("dist/404.html") ? fs.readFileSync("dist/404.html", "utf8") : "";
if (!notFound.includes("Desenvolvido e sustentado por") || !notFound.includes(">@Mreaggle</a>") || notFound.indexOf('class="site-credit"') < notFound.lastIndexOf("</footer>")) errors.push("Credito de desenvolvimento ausente ou fora do lugar na pagina 404");
if (fs.existsSync("dist/reference-renders")) errors.push("Evidencias internas copiadas para o site publico");

if (errors.length) {
  console.error(errors.join("\n"));
  process.exit(1);
}

console.log("test: ok");

function htmlToText(html) {
  return html
    .replace(/<[^>]+>/g, "")
    .replaceAll("&amp;", "&")
    .replaceAll("&quot;", '"')
    .replaceAll("&#39;", "'")
    .replaceAll("&lt;", "<")
    .replaceAll("&gt;", ">")
    .replaceAll("↗", " ");
}

function normalizeTimelineText(text) {
  return text.replace(/(?:\p{Regional_Indicator}{2}|[🌍🌎🌏])\s*/gu, "").replace(/\s+/g, " ").replace(/\s+([,.;:!?])/g, "$1").trim();
}

function flagEmoji(code) {
  if (!/^[A-Z]{2}$/.test(code)) return "";
  return [...code].map((letter) => String.fromCodePoint(127397 + letter.charCodeAt(0))).join("");
}
