import { access, readFile, mkdir, writeFile } from 'node:fs/promises';
import { fileURLToPath } from 'node:url';
import path from 'node:path';

const root = path.dirname(fileURLToPath(import.meta.url));
const projects = JSON.parse(await readFile(path.join(root, 'projects.json'), 'utf8'));
const base = 'https://github.com/rubocopter/';
const nexusProfile = 'https://www.nexusmods.com/profile/onitaku/mods';
const configuredUrl = process.env.SITE_URL ?? 'https://rubocopter.github.io/';
const siteUrl = configuredUrl ? new URL(configuredUrl.endsWith('/') ? configuredUrl : configuredUrl + '/') : null;
if (siteUrl && (siteUrl.protocol !== 'https:' || siteUrl.search || siteUrl.hash || siteUrl.username || siteUrl.password)) {
  throw new Error('SITE_URL must be an HTTPS site root without credentials, query or fragment.');
}
const groups = ['vr', 'translations', 'research', 'wip', 'translations-wip'];
const isWip = p => p.group === 'wip' || p.group === 'translations-wip';
const areas = [
  { slug: 'vr', groups: ['vr', 'research', 'wip'], image: 'call_of_juarez_vr.webp' },
  { slug: 'translations', groups: ['translations', 'translations-wip'], image: 'fatal-frame-mol-es-release.webp' }
];
const translationSeries = {
  'science-adventure': { title: 'Science Adventure' },
  'fatal-frame': { title: 'Fatal Frame / Project Zero' },
  'ace-attorney': { title: 'Ace Attorney' },
  'like-a-dragon': { title: 'Yakuza / Like a Dragon' },
  independent: { es: 'Juegos independientes', en: 'Standalone games' }
};
const areaCopy = {
  es: {
    vr: { title: 'Mods VR y herramientas', description: 'Adaptaciones de juegos a realidad virtual, herramientas de desarrollo, investigación y proyectos en curso.' },
    translations: { title: 'Traducciones', description: 'Parches de localización al castellano, con descargas e instrucciones de instalación, y proyectos de traducción en desarrollo.' },
    home: 'Inicio', browse: 'Ver proyectos', back: 'Volver al inicio',
    featured: 'Proyectos destacados', lead: 'Mod destacado', catalog: 'Explora el catálogo', count: 'proyectos',
    gallery: 'Capturas del proyecto'
  },
  en: {
    vr: { title: 'VR mods and tools', description: 'Virtual reality adaptations, development tools, research and works in progress.' },
    translations: { title: 'Translations', description: 'Spanish localization patches with downloads and installation instructions, and translation projects in development.' },
    home: 'Home', browse: 'View projects', back: 'Back to home',
    featured: 'Featured projects', lead: 'Featured mod', catalog: 'Explore the catalog', count: 'projects',
    gallery: 'Project screenshots'
  }
};
const areaPath = area => area.slug + '/index.html';
const projectArea = p => areas.find(area => area.groups.includes(p.group));
function areaNav(lang, prefix, active = '') {
  return areas.map(area => `<a href="${prefix + areaPath(area)}"${active === area.slug ? ' aria-current="page"' : ''}>${area.slug === 'vr' ? (lang === 'es' ? 'Realidad virtual' : 'Virtual reality') : areaCopy[lang][area.slug].title}</a>`).join('') + `<a href="${prefix}vr/index.html#research">Lab</a>`;
}
const copy = {
  es: {
    description: 'Portfolio de Onitaku: mods de realidad virtual, traducciones al castellano e investigación técnica.',
    nav: ['Mods VR', 'Traducciones', 'Investigación', 'WIP', 'Traducciones en desarrollo'],
    intro: 'Otra forma de jugar.',
    subtitle: 'Realidad virtual, traducciones al castellano e investigación técnica. Proyectos independientes para explorar nuevas formas de disfrutar de los videojuegos.',
    explore: 'Explorar proyectos', about: 'Detrás de los proyectos',
    aboutText: 'Soy Onitaku (rubocopter). Desarrollo mods de realidad virtual, localizo videojuegos al castellano y experimento con nuevas formas de jugar. El código, las instrucciones, los créditos y el soporte se mantienen en el repositorio de cada proyecto.',
    section: ['Juegos clásicos y modernos adaptados a PC VR.', 'Parches de localización al castellano para juegos de PC.', 'Experimentos de renderizado y herramientas para futuros mods.', 'Prototipos y proyectos sin publicación pública. Su alcance y disponibilidad pueden cambiar.', 'Proyectos de localización en curso, todavía sin descarga pública.'],
    wip: 'En desarrollo', paused: 'Investigación pausada', unavailable: 'Sin descarga pública',
    download: 'Descargar', details: 'Detalles', website: 'Web del proyecto', research: 'En investigación', beta: 'Beta', footer: 'Proyectos no oficiales. Se requiere una copia legítima de cada juego. Las marcas y los derechos de los juegos pertenecen a sus respectivos titulares.',
    skip: 'Saltar al contenido', support: 'Apoyar en Ko-fi', lang: 'English'
  },
  en: {
    description: 'Onitaku portfolio: virtual reality mods, Spanish localizations and technical research.',
    nav: ['VR mods', 'Translations', 'Research', 'WIP', 'Translations in development'],
    intro: 'A different way to play.',
    subtitle: 'Virtual reality, Spanish localizations and technical research. Independent projects exploring new ways to experience video games.',
    explore: 'Explore projects', about: 'Behind the projects',
    aboutText: 'I am Onitaku (rubocopter). I develop virtual reality mods, localize games into Spanish and experiment with new ways to play. Code, instructions, credits and support are maintained in each project repository.',
    section: ['Classic and modern games adapted for PC VR.', 'Spanish localization patches for PC games.', 'Rendering experiments and tools for future mods.', 'Unreleased prototypes and projects. Scope and availability may change.', 'Ongoing localization projects with no public download yet.'],
    wip: 'In development', paused: 'Research paused', unavailable: 'No public download',
    download: 'Download', details: 'Details', website: 'Project website', research: 'Research', beta: 'Beta', footer: 'Unofficial projects. A legitimate copy of each game is required. Game trademarks and rights belong to their respective owners.',
    skip: 'Skip to content', support: 'Support on Ko-fi', lang: 'Español'
  }
};
const escape = value => String(value).replace(/[&<>"']/g, char => ({ '&':'&amp;', '<':'&lt;', '>':'&gt;', '"':'&quot;', "'":'&#39;' }[char]));
const safeUrl = value => {
  const url = new URL(value);
  if (url.protocol !== 'https:') throw new Error('Expected HTTPS URL: ' + value);
  return escape(url.href);
};
const ids = new Set();
const sciAdvOrders = new Set();
const projectCopy = {
  es: { back: 'Todos los proyectos', features: 'Qué incluye', requirements: 'Requisitos', install: 'Instalación', status: 'Compatibilidad y estado', docs: 'Documentación y soporte', issues: 'Informar de un problema', releases: 'Todas las versiones', releaseNotes: 'Notas de la versión', research: 'Consultar el proyecto', github: 'Repositorio en GitHub' },
  en: { back: 'All projects', features: 'Features', requirements: 'Requirements', install: 'Installation', status: 'Compatibility and status', docs: 'Documentation and support', issues: 'Report an issue', releases: 'All releases', releaseNotes: 'Release notes', research: 'Explore the project', github: 'GitHub repository' }
};
const rightsPaths = {"call_of_juarez_vr":"COPYRIGHT_AND_REUSE.md","penumbra_vr_framework":"COPYING","crisol-vr":"THIRD_PARTY_NOTICES.md","boltgun-vr":"COPYRIGHT_AND_REUSE.md","LTR-Bridge":"LICENSE","chaos-head-noah-es":"DERECHOS_Y_REUTILIZACION.md","chaos-child-steam-es":"DERECHOS_Y_REUTILIZACION.md","robotics-notes-elite-es":"DERECHOS_Y_REUTILIZACION.md","fatal-frame-mol-es-release":"DERECHOS_Y_REUTILIZACION.md","fatal-frame-mobw-es-release":"DERECHOS_Y_REUTILIZACION.md","i-am-your-beast-vr-es":"README.md","gunman-contracts-stand-alone-es":"DERECHOS_Y_REUTILIZACION.md"};
const projectSlug = p => p.slug ?? p.repo;
const projectPath = p => 'projects/' + projectSlug(p) + '/index.html';
const coverPath = p => 'assets/' + p.repo + '.webp';
function tone(p){return p.group==='vr'?'vr':p.group.startsWith('translations')?'translations':'lab'}
function visual(p){return p.localCover || (p.officialCover ? p.officialCover : p.image?coverPath(p):p.gallery?.find(item=>item.file.endsWith('/dialogo-kurusu.jpg'))?'assets/'+p.gallery.find(item=>item.file.endsWith('/dialogo-kurusu.jpg')).file:p.gallery?.[0]?'assets/'+p.gallery[0].file:null)}
function homeContent(lang,prefix){
 const es=lang==='es',c=copy[lang],url=projectPath(lead);
 const disciplines=[
 {id:'vr',num:'01',title:es?'Realidad virtual':'Virtual reality',desc:es?'Mods de juegos completos, frameworks y perfiles para PCVR.':'Full game mods, frameworks and profiles for PCVR.',url:'vr/index.html'},
 {id:'translations',num:'02',title:es?'Traducciones':'Translations',desc:es?'Parches al castellano, recursos gráficos y localización.':'Spanish patches, graphics and localization.',url:'translations/index.html'},
 {id:'lab',num:'03',title:es?'Laboratorio':'Laboratory',desc:es?'Ingeniería, renderizado y proyectos experimentales.':'Engineering, rendering and experimental projects.',url:'vr/index.html#research'}];
 const recent=['kenzan-es-release','chaos-child-steam-es','robotics-notes-elite-es','call_of_juarez_vr'].map(id=>projects.find(p=>p.repo===id&&p.version&&!p.private)).filter(Boolean);
 const selected=featured.slice(1);
 return `<section class="masthead"><div class="masthead-main"><p class="eyebrow"><span class="signal" aria-hidden="true"></span>${es?'MODDING INDEPENDIENTE':'INDEPENDENT GAME MODDING'}</p><h1>${es?'Otra forma de <em>jugar.</em>':'A different way to <em>play.</em>'}</h1><p class="intro">${c.subtitle}</p><div class="actions"><a class="button primary" href="#catalog">${c.explore} <span aria-hidden="true">↓</span></a><a class="text-link" href="https://github.com/rubocopter">GitHub <span aria-hidden="true">↗</span></a></div></div><div class="masthead-side"><div class="oni-type" aria-hidden="true"><span lang="ja">鬼</span></div><div class="stats"><div><strong>${String(projects.length).padStart(2,'0')}</strong><span>${es?'proyectos':'projects'}</span></div><div><strong>${String(projects.filter(p=>p.version).length).padStart(2,'0')}</strong><span>${es?'publicados':'released'}</span></div></div></div></section>
 <section class="section spotlight-section" aria-labelledby="spotlight-title"><div class="section-head"><p class="eyebrow section-kicker">${es?'01 / PROYECTO DESTACADO':'01 / FEATURED PROJECT'}</p><span class="section-index">${es?'MODS VR':'VR MODS'} / ${status(lead,c,lang)}</span></div><div class="spotlight tone-vr"><a class="spotlight-art" href="${url}" aria-label="${escape(lead.title)}"><img src="${imageHref(prefix, visual(lead))}" referrerpolicy="no-referrer" alt="" fetchpriority="high"><span class="spotlight-frame" aria-hidden="true"></span></a><div class="spotlight-copy"><p class="eyebrow">${es?'EN PRIMER PLANO':'IN THE SPOTLIGHT'}</p><h2 id="spotlight-title">${escape(lead.title)}</h2><p>${escape(lead[lang])}</p><div class="spotlight-meta"><span>${escape(lead.tech)}</span><span>${status(lead,c,lang)}</span></div><div class="actions"><a class="button primary" href="${url}">${es?'Descubrir el mod':'Explore the mod'} <span aria-hidden="true">↗</span></a>${releaseLink(lead,c.download,'text-link')}</div></div></div></section>
 <section class="section disciplines-section" id="catalog" aria-labelledby="catalog-title"><div class="section-head"><div><p class="eyebrow section-kicker">${es?'02 / DISCIPLINAS':'02 / DISCIPLINES'}</p><h2 id="catalog-title">${es?'Explora los proyectos.':'Explore the projects.'}</h2></div></div><div class="discipline-grid">${disciplines.map(a=>`<a class="discipline tone-${a.id}" href="${a.url}"><div class="discipline-top"><span class="discipline-number">${a.num}</span><span class="discipline-count">${String(projects.filter(p=>tone(p)===a.id).length).padStart(2,'0')} ${es?'PROYECTOS':'PROJECTS'}</span></div><div class="discipline-symbol" aria-hidden="true">${a.id==='vr'?'<svg viewBox="0 0 96 64" fill="none" stroke="currentColor" stroke-width="2"><path d="M12 19h72l8 13-8 13H59L48 35 37 45H12L4 32Z"/><rect x="17" y="25" width="20" height="14" rx="4"/><rect x="59" y="25" width="20" height="14" rx="4"/></svg>':a.id==='translations'?'<svg viewBox="0 0 96 64" fill="none" stroke="currentColor" stroke-width="2"><rect x="8" y="10" width="53" height="34" rx="3"/><path d="M17 44v9l12-9M35 21h18m-9-5v5m-6 2c2 8 6 13 14 17m0-17c-3 8-7 13-15 17M63 22h25v32H47V46"/></svg>':'<svg viewBox="0 0 96 64" fill="none" stroke="currentColor" stroke-width="2"><path d="m48 4 38 20v17L48 61 10 41V24Zm0 0v57M10 24l38 20 38-20M10 41l38-20 38 20"/><circle cx="48" cy="33" r="7" fill="currentColor"/></svg>'}</div><div class="discipline-copy"><h3>${a.title}</h3><p>${a.desc}</p><span class="area-link">${es?'Explorar':'Explore'} <span aria-hidden="true">↗</span></span></div></a>`).join('')}</div></section>
 <section class="section selected-section" aria-labelledby="featured-title"><div class="section-head"><div><p class="eyebrow section-kicker">${es?'03 / SELECCIÓN':'03 / SELECTED WORK'}</p><h2 id="featured-title">${es?'Más proyectos destacados.':'More featured projects.'}</h2></div></div><div class="grid featured-grid">${selected.map(p=>card(p,lang,prefix)).join('\n')}</div></section>
 <section class="section recent-section" aria-labelledby="release-title"><div class="section-head"><div><p class="eyebrow section-kicker">${es?'04 / PUBLICACIONES':'04 / RELEASES'}</p><h2 id="release-title">${es?'Recién publicados.':'Recent releases.'}</h2></div><p>${es?'Selección de las últimas incorporaciones al catálogo.':'A selection of recent additions to the catalog.'}</p></div><div class="release-list">${recent.map((p,i)=>`<a class="release-row tone-${tone(p)}" href="${projectPath(p)}"><span class="release-num">${String(i+1).padStart(2,'0')}</span><span class="release-thumb ${visual(p)?'':'release-placeholder'}">${visual(p)?`<img src="${imageHref(prefix, visual(p))}" referrerpolicy="no-referrer" alt="" loading="lazy" decoding="async">`:'<span aria-hidden="true">ES</span>'}</span><div class="release-name"><span class="release-kind">${tone(p)==='vr'?'VR':es?'TRADUCCIÓN':'TRANSLATION'}</span><strong>${escape(p.title)}</strong></div><span class="version">${releaseVersion(p,lang)}</span><span class="release-arrow" aria-hidden="true">↗</span></a>`).join('')}</div></section>`;
}
const imageHref = (prefix, image) => image.startsWith('https://') ? safeUrl(image) : escape(prefix + image);
const localizedPath = (lang, route) => (lang === 'en' ? 'en/' : '') + route;
const publicUrl = route => safeUrl(new URL(route.replace(/index\.html$/, ''), siteUrl).href);
function metadata(lang, route, title, description, prefix, image) {
  const other = lang === 'es' ? 'en' : 'es';
  const href = language => siteUrl ? publicUrl(localizedPath(language, route)) : prefix + localizedPath(language, route);
  return `<meta name="description" content="${escape(description)}"><meta name="theme-color" content="#101216">
<link rel="icon" href="${prefix}assets/favicon.svg" type="image/svg+xml">
<link rel="alternate" hreflang="${lang}" href="${href(lang)}">
<link rel="alternate" hreflang="${other}" href="${href(other)}">
<link rel="alternate" hreflang="x-default" href="${href('es')}">
<meta property="og:type" content="website">
<meta property="og:site_name" content="Onitaku">
<meta property="og:title" content="${escape(title)}">
<meta property="og:description" content="${escape(description)}">
<meta property="og:locale" content="${lang === 'es' ? 'es_ES' : 'en_US'}">
<meta property="og:locale:alternate" content="${lang === 'es' ? 'en_US' : 'es_ES'}">
<meta name="twitter:card" content="${siteUrl && image ? 'summary_large_image' : 'summary'}">
<meta name="twitter:title" content="${escape(title)}">
<meta name="twitter:description" content="${escape(description)}">
${siteUrl ? `<link rel="canonical" href="${href(lang)}">
<meta property="og:url" content="${href(lang)}">
${image ? `<meta property="og:image" content="${publicUrl(image)}"><meta name="twitter:image" content="${publicUrl(image)}">` : ''}` : ''}`;
}
// Stable links resolve on GitHub even if the visitor blocks JavaScript.
const releaseUrl = p => base + p.repo + (p.beta ? '/releases' : '/releases/latest');
const releaseAttrs = (p, kind) => `data-release-repo="${escape(p.repo)}" data-release-kind="${kind}" data-release-beta="${p.beta ? '1' : '0'}" data-release-tag="${escape(p.version)}"`;
const releaseLabel = (p, lang) => lang === 'es' ? (p.beta ? 'Versiones' : 'Última versión') : (p.beta ? 'Releases' : 'Latest release');
const releaseVersion = (p, lang) => `<span ${releaseAttrs(p,'version')}>${releaseLabel(p,lang)}</span>`;
const releaseState = (p, lang) => `<span ${releaseAttrs(p,'state')}>${p.beta ? 'Beta' : lang === 'es' ? 'Publicado' : 'Released'}</span>`;
const releaseLink = (p, label, cls, kind='link') => `<a class="${cls}" href="${safeUrl(releaseUrl(p))}" ${releaseAttrs(p,kind)}${kind === 'download' ? ` data-release-asset="${escape(p.detail.asset)}"` : ''}>${label}</a>`;
const status = (p, c, lang) => p.statusLabel?.[lang] ? escape(p.statusLabel[lang]) : p.paused ? c.paused : isWip(p) ? c.wip : p.version ? releaseVersion(p,lang) : c.research;
for (const p of projects) {
  const slug = projectSlug(p);
  if (!/^[\w-][\w.-]*$/.test(p.repo) || !/^[\w-][\w.-]*$/.test(slug) || ids.has(slug) || !groups.includes(p.group) || !p.title || !p.es || !p.en || !p.tech) {
    throw new Error('Invalid project: ' + JSON.stringify(p));
  }
  ids.add(slug);
  if (p.series === 'science-adventure') {
    if (!Number.isSafeInteger(p.seriesOrder) || p.seriesOrder < 1 || sciAdvOrders.has(p.seriesOrder)) throw new Error('Invalid or duplicate Science Adventure reading order: ' + p.repo);
    sciAdvOrders.add(p.seriesOrder);
  }
  if (projectArea(p).slug === 'translations' && !Object.hasOwn(translationSeries, p.series)) {
    throw new Error('Invalid translation series: ' + p.repo);
  }
  if (p.version && !/^v\d[\w.-]*$/.test(p.version)) throw new Error('Invalid release: ' + p.version);
  if (p.private && (p.version || p.homepage || !isWip(p))) throw new Error('Private WIP cannot expose releases or homepage: ' + p.repo);
  if (p.nexus && (p.private || !/^https:\/\/www\.nexusmods\.com\/[a-z0-9]+\/mods\/\d+$/.test(p.nexus))) throw new Error('Invalid public Nexus Mods URL: ' + p.repo);
  if (p.officialCover && !(
    (/^https:\/\/shared\.(?:fastly|akamai)\.steamstatic\.com\/store_item_assets\/steam\/apps\/\d+\/(?:[a-f0-9]{40}\/)?capsule_616x353\.jpg\?t=\d+$/.test(p.officialCover) && /^https:\/\/store\.steampowered\.com\/app\/\d+\/$/.test(p.coverSource)) ||
    (slug === 'yakuza-kenzan-es' && p.officialCover === 'https://cdn2.steamgriddb.com/thumb/3b8bd20e50aea15ded3bf5f1d36e3565.jpg' && p.coverSource === 'https://cdn2.steamgriddb.com/thumb/3b8bd20e50aea15ded3bf5f1d36e3565.jpg') ||
    (p.repo === 're2-shared-world' && /^https:\/\/m\.media-amazon\.com\/images\/M\/[A-Za-z0-9%._-]+\.jpg$/.test(p.officialCover) && p.coverSource === 'https://www.imdb.com/title/tt7826034/')
  )) throw new Error('Invalid official cover: ' + p.repo);
  if (p.localCover) {
    if (!/^assets\/[a-z0-9-]+\.svg$/.test(p.localCover)) throw new Error('Invalid local cover: ' + p.repo);
    await access(path.join(root,p.localCover));
  }
  if (p.image && !/^[\w./-]+$/.test(p.image)) throw new Error('Invalid image path: ' + p.image);
  if (p.image) await access(path.join(root, coverPath(p)));
  if (!p.detail || (p.version && !/^[\w.-]+$/.test(p.detail.asset || ''))) throw new Error('Missing project details or release asset: ' + p.repo);
  for (const lang of ['es', 'en']) {
    const d = p.detail[lang];
    if (!d || !d.features?.length || !d.requirements || !d.note || !Array.isArray(d.steps) || (p.version && !d.steps.length)) throw new Error('Incomplete project page: ' + p.repo + ' / ' + lang);
  }
  if (p.video && (p.private || !/^[A-Za-z0-9_-]{11}$/.test(p.video.youtubeId) || !p.video.es || !p.video.en)) {
    throw new Error('Invalid project video: ' + p.repo);
  }
  for (const item of p.gallery || []) {
    if (!/^[\w-]+(?:\/[\w-]+)*\.(?:jpg|jpeg|png|webp)$/.test(item.file) || !item.es || !item.en) {
      throw new Error('Invalid gallery image: ' + p.repo);
    }
    await access(path.join(root, 'assets', item.file));
  }
}
const featured = projects.filter(p => p.featured);
const lead = featured[0];
if (!lead || featured.some(p => !p.image || !p.version || p.private)) {
  throw new Error('Featured projects must have a public release and cover.');
}
function card(p,lang,prefix,pagePrefix=''){
 const es=lang==='es',c=copy[lang],art=visual(p),url=pagePrefix+projectPath(p),kind=tone(p);
 const state=p.version?releaseState(p,lang):status(p,c,lang);
 return `<article class="card tone-${kind} ${art?'has-cover':'no-cover'}">
 <a class="cover" href="${url}" aria-label="${escape(p.title)}">${art?`<img src="${imageHref(prefix, art)}" referrerpolicy="no-referrer" alt="" loading="lazy" decoding="async">`:`<div class="cover-fallback"><span aria-hidden="true">${kind==='translations'?'ES.':'LAB.'}</span><span class="cover-title">${escape(p.title)}</span></div>`}<span class="cover-arrow" aria-hidden="true">↗</span></a>
 <div class="card-body"><div class="meta"><span class="state ${p.version&&!p.beta?'released':''}">${state}</span>${p.version?`<span class="version">${releaseVersion(p,lang)}</span>`:''}</div>${p.series==='science-adventure'?`<p class="series-position">${es?'Orden de lectura':'Reading order'} · ${String(p.seriesOrder).padStart(2,'0')}</p>`:''}<h3><a href="${url}">${escape(p.title)}</a></h3><p class="card-description">${escape(p[lang])}</p><p class="card-tech">${escape(p.tech)}</p><div class="actions"><a class="button primary" href="${url}">${es?'Ver proyecto':'View project'} <span aria-hidden="true">↗</span></a>${p.version?releaseLink(p,c.download,'text-link'):''}${p.nexus?`<a class="text-link" href="${safeUrl(p.nexus)}">Nexus</a>`:''}</div></div></article>`;
}
function catalogSections(area, lang) {
  if (area.slug === 'translations') {
    const translations = projects.filter(p => area.groups.includes(p.group));
    return Object.entries(translationSeries).map(([id, series]) => ({
      id, title: series[lang] ?? series.title, projects: translations.filter(p => p.series === id).sort((a, b) => id === 'science-adventure' ? a.seriesOrder - b.seriesOrder : 0)
    })).filter(section => section.projects.length);
  }
  return area.groups.map(id => {
    const index = groups.indexOf(id);
    return {
      id, title: copy[lang].nav[index], description: copy[lang].section[index],
      projects: projects.filter(p => p.group === id)
    };
  });
}
function page(lang, area = null) {
  const c = copy[lang], a = areaCopy[lang], level = area ? '../' : './';
  const prefix = lang === 'en' ? (area ? '../../' : '../') : level;
  const alternate = prefix + (lang === 'es' ? 'en/' : '') + (area ? areaPath(area) : 'index.html');
  const nav = areaNav(lang, level, area?.slug);
  const catalog = area ? catalogSections(area, lang) : [];
  const sections = catalog.map(section => {
    const { id, title, description } = section;
    const guide = id === 'science-adventure' ? (lang === 'es'
      ? '<a class="text-link" href="https://sciadvseri.es/es/entries/">Guía de la saga</a>'
      : '<a class="text-link" href="https://sciadvseri.es/entries/">Series guide</a>') : '';
    return `<section class="section catalog-group ${id === 'research' || id === 'wip' ? 'tone-lab' : area.slug === 'translations' ? 'tone-translations' : 'tone-vr'}" id="${id}" aria-labelledby="${id}-title">
    <div class="section-head"><div><p class="eyebrow section-kicker">${String(section.projects.length).padStart(2, '0')} ${a.count.toUpperCase()}</p><h2 id="${id}-title">${title}</h2></div>${description ? `<p>${description}</p>` : guide}</div>
    ${id === 'science-adventure' ? `<p class="series-note">${lang === 'es' ? 'Traducciones disponibles en el orden de lectura recomendado de la saga. Para la secuencia completa, incluida STEINS;GATE, consulta la guía.' : 'Available translations in the recommended series reading order. For the complete sequence, including STEINS;GATE, see the series guide.'}</p>` : ''}
    <div class="grid ${id}">${section.projects.map(p => card(p, lang, prefix, level)).join('\n')}</div>
  </section>`;
  }).join('\n');
  const title = area ? a[area.slug].title : (lang === 'es' ? 'Proyectos' : 'Projects');
  const route = area ? areaPath(area) : 'index.html';
  const fullTitle = area ? 'Onitaku — ' + title : (lang === 'es' ? 'Onitaku — Mods VR, traducciones y herramientas' : 'Onitaku — VR mods, translations and tools');
  return `<!doctype html>
<html lang="${lang}">
<head><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1">
<title>${escape(fullTitle)}</title>
${metadata(lang, route, fullTitle, area ? a[area.slug].description : c.description, prefix, area?.slug === 'translations' ? visual(projects.find(p=>p.repo==='chaos-head-noah-es')) : area ? 'assets/' + area.image : visual(lead))}
<link rel="stylesheet" href="https://fonts.googleapis.com/css2?family=Shippori+Mincho:wght@600;700;800&amp;display=swap" referrerpolicy="no-referrer">
<link rel="stylesheet" href="${prefix}style.css"><script defer src="${prefix}release-live.js"></script></head>
<body class="${area ? 'page-catalog tone-' + area.slug : 'page-home'}">
<a class="skip" href="#main">${c.skip}</a>
<header><div class="container header-inner"><a class="brand" href="${level}index.html"><span class="brand-mark" lang="ja" aria-hidden="true">鬼</span><span class="brand-word">ONITAKU<span class="brand-dot">.</span></span></a>
<nav aria-label="${lang === 'es' ? 'Navegación principal' : 'Main navigation'}">${nav}</nav>
<a class="language" href="${alternate}" hreflang="${lang === 'es' ? 'en' : 'es'}" lang="${lang === 'es' ? 'en' : 'es'}">${c.lang}</a></div></header>
<main id="main" class="container">
${area ? `<section class="area-hero"${area.slug === 'translations' ? ' id="translations"' : ''}><a class="text-link" href="${level}index.html">← ${a.back}</a><div class="area-heading"><div><p class="eyebrow">${area.slug === 'vr' ? '01 / VR + LAB' : '02 / LOCALIZATION'}</p><h1>${title}</h1><p class="intro">${a[area.slug].description}</p></div><div class="area-total"><strong>${String(catalog.reduce((sum,s)=>sum+s.projects.length,0)).padStart(2,'0')}</strong><span>${a.count}</span></div></div>${catalog.length > 1 ? `<nav class="section-nav" aria-label="${lang === 'es' ? 'Secciones del catálogo' : 'Catalog sections'}">${catalog.map(section => `<a href="#${section.id}">${section.title} <span>${String(section.projects.length).padStart(2,'0')}</span></a>`).join('')}</nav>` : ''}</section>
${sections}` : homeContent(lang, prefix)}
<section class="about" aria-labelledby="about-title"><div><h2 id="about-title">${c.about}</h2><p>${c.aboutText}</p></div><div class="actions"><a class="button primary" href="https://ko-fi.com/onitaku">${c.support}</a><a class="button" href="https://github.com/rubocopter">GitHub</a><a class="button" href="${safeUrl(nexusProfile)}">Nexus Mods</a></div></section>
</main><footer class="container"><p>${c.footer}</p><p>Onitaku · rubocopter · <a href="${prefix}derechos.html#${lang}">${lang === 'es' ? 'Derechos y créditos' : 'Rights and credits'}</a></p></footer>
</body></html>\n`;
}
function projectPage(p, lang) {
  const c = copy[lang], labels = projectCopy[lang], d = p.detail[lang];
  const prefix = lang === 'en' ? '../../../' : '../../';
  const home = '../../index.html';
  const other = lang === 'en' ? 'es' : 'en';
  const alternate = prefix + (other === 'en' ? 'en/' : '') + projectPath(p);
  const repo = base + p.repo;
  const area = projectArea(p);
  const nav = areaNav(lang, '../../');
  const areaLink = '../../' + areaPath(area) + '#' + (p.series ?? p.group);
  const version = status(p, c, lang);
  const download = p.private ? `<span class="project-unavailable">${c.unavailable}</span>` : p.version ? `${releaseLink(p,c.download,'button primary','download')}${releaseLink(p,labels.releaseNotes,'button')}` : `<a class="button primary" href="${safeUrl(repo)}">${labels.research}</a>`;
  const installation = d.steps.length ? `<section class="project-section" id="installation"><h2>${labels.install}</h2><ol class="project-steps">${d.steps.map(step => `<li>${escape(step)}</li>`).join('')}</ol></section>` : '';
  const art = visual(p);
  const related = projects.filter(q => q !== p && (p.series ? q.series === p.series : q.group === p.group)).sort((a,b) => p.series === 'science-adventure' ? a.seriesOrder-b.seriesOrder : 0).slice(0,3);
  const gallery = p.gallery?.length ? `<section class="project-section project-gallery" id="gallery" aria-labelledby="gallery-title"><h2 id="gallery-title">${areaCopy[lang].gallery}</h2><div class="project-gallery-grid">${p.gallery.map(item => `<figure><a href="${prefix}assets/${escape(item.file)}"><img src="${prefix}assets/${escape(item.file)}" alt="${escape(item[lang])}" loading="lazy" decoding="async"></a><figcaption>${escape(item[lang])}</figcaption></figure>`).join('')}</div></section>` : '';
  const videoLabel = lang === 'es' ? 'Vídeo' : 'Video';
  const video = p.video ? `<section class="project-section project-video" id="video" aria-labelledby="video-title"><h2 id="video-title">${videoLabel}</h2><iframe src="https://www.youtube-nocookie.com/embed/${p.video.youtubeId}" title="${escape(p.video[lang])}" loading="lazy" referrerpolicy="strict-origin-when-cross-origin" allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture; web-share" allowfullscreen></iframe><div class="actions"><a class="button" href="https://www.youtube.com/watch?v=${p.video.youtubeId}">${lang === 'es' ? 'Ver en YouTube' : 'Watch on YouTube'} ↗</a></div></section>` : '';
  return `<!doctype html>
<html lang="${lang}">
<head><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1">
<title>${escape(p.title)} · Onitaku</title>
${metadata(lang, projectPath(p), p.title + ' · Onitaku', p[lang], prefix, art)}
<link rel="stylesheet" href="https://fonts.googleapis.com/css2?family=Shippori+Mincho:wght@600;700;800&amp;display=swap" referrerpolicy="no-referrer">
<link rel="stylesheet" href="${prefix}style.css"><script defer src="${prefix}release-live.js"></script></head>
<body class="page-project tone-${tone(p)}">
<a class="skip" href="#main">${c.skip}</a>
<header><div class="container header-inner"><a class="brand" href="${home}"><span class="brand-mark" lang="ja" aria-hidden="true">鬼</span><span class="brand-word">ONITAKU<span class="brand-dot">.</span></span></a>
<nav aria-label="${lang === 'es' ? 'Navegación principal' : 'Main navigation'}">${nav}</nav>
<a class="language" href="${alternate}" hreflang="${other}" lang="${other}">${c.lang}</a></div></header>
<main id="main" class="container project-page">
<a class="text-link project-back" href="${areaLink}">${labels.back} / ${areaCopy[lang][area.slug].title}</a>
<section class="project-hero ${art ? 'project-has-cover' : 'project-no-cover'}">
<div class="project-hero-copy"><p class="eyebrow">${c.nav[groups.indexOf(p.group)]} · ${version}</p>
<h1>${escape(p.title)}</h1><p class="intro">${escape(p[lang])}</p>
<div class="actions">${download}${p.private || !p.version ? '' : `<a class="button" href="${safeUrl(repo)}">GitHub</a>`}${p.nexus ? `<a class="button" href="${safeUrl(p.nexus)}">Nexus Mods</a>` : ''}</div>
<div class="project-facts"><div><span>${lang === 'es' ? 'PLATAFORMA / TECNOLOGÍA' : 'PLATFORM / TECHNOLOGY'}</span><strong>${escape(p.tech)}</strong></div><div><span>${lang === 'es' ? 'ESTADO' : 'STATUS'}</span><strong>${version}</strong></div>${p.version?`<div class="project-file"><span>${lang === 'es' ? 'ARCHIVO' : 'FILE'}</span><strong ${releaseAttrs(p,'asset')} data-release-asset="${escape(p.detail.asset)}">${lang === 'es' ? 'Consultar la release' : 'See release'}</strong></div>`:''}</div></div>
${art ? `<div class="project-cover"><img src="${imageHref(prefix, art)}" referrerpolicy="no-referrer" alt="" fetchpriority="high">${p.coverSource ? `<a class="art-credit" href="${safeUrl(p.coverSource)}">${projectSlug(p) === 'yakuza-kenzan-es' ? 'SteamGridDB ↗' : lang === 'es' ? 'Arte del juego original ↗' : 'Original game artwork ↗'}</a>` : ''}</div>` : `<div class="project-cover project-placeholder" aria-hidden="true"><span>${tone(p) === 'translations' ? 'ES.' : 'LAB.'}</span><strong>${escape(p.title)}</strong></div>`}
</section>
<nav class="section-nav project-nav" aria-label="${lang === 'es' ? 'Contenido del proyecto' : 'Project contents'}"><a href="#overview">${isWip(p) ? (lang === 'es' ? 'Alcance' : 'Scope') : labels.features}</a>${d.steps.length ? `<a href="#installation">${labels.install}</a>` : ''}${p.gallery?.length ? `<a href="#gallery">${areaCopy[lang].gallery}</a>` : ''}${p.video ? `<a href="#video">${videoLabel}</a>` : ''}<a href="#compatibility">${labels.status}</a>${p.private ? '' : `<a href="#support">${labels.docs}</a>`}</nav>
<section class="project-section project-overview" id="overview"><div><h2>${isWip(p) ? (lang === 'es' ? 'Alcance del proyecto' : 'Project scope') : labels.features}</h2><ul class="project-features">${d.features.map(f => `<li>${escape(f)}</li>`).join('')}</ul></div><aside class="project-requirements"><h2>${p.group === 'wip' ? (lang === 'es' ? 'Entorno de desarrollo' : 'Development environment') : labels.requirements}</h2><p>${escape(d.requirements)}</p></aside></section>
${installation}
${gallery}${video ? `\n${video}` : ''}
${p.repo === 'penumbra_vr_framework' ? `<section class="project-section"><h2>${lang === 'es' ? 'El mod en movimiento' : 'The mod in action'}</h2><p>${lang === 'es' ? 'Primeros 18 minutos de Overture en VR.' : 'The first 18 minutes of Overture in VR.'}</p><div class="actions"><a class="button" href="https://www.youtube.com/watch?v=dc90jlH-tp0">${lang === 'es' ? 'Ver gameplay en YouTube' : 'Watch gameplay on YouTube'} ↗</a></div></section>` : ''}
<section class="project-section" id="compatibility"><h2>${labels.status}</h2><p>${escape(d.note)}</p></section>
${p.private ? '' : `<section class="project-section" id="support"><h2>${labels.docs}</h2><div class="actions">
<a class="button" href="${safeUrl(repo)}">${labels.github}</a>
${rightsPaths[p.repo] ? `<a class="button" href="${safeUrl(repo + '/blob/HEAD/' + rightsPaths[p.repo])}">${lang === 'es' ? 'Derechos y licencias' : 'Rights and licenses'}</a>` : ''}
${p.version ? `<a class="button" href="${safeUrl(repo + '/releases')}">${labels.releases}</a>` : ''}

<a class="button" href="${safeUrl(repo + '/issues')}">${labels.issues}</a>
${p.homepage ? `<a class="button" href="${safeUrl(p.homepage)}">${c.website}</a>` : ''}
${p.nexus ? `<a class="button" href="${safeUrl(p.nexus)}">Nexus Mods</a>` : ''}
<a class="button" href="https://ko-fi.com/onitaku">${c.support}</a></div></section>`}
${related.length ? `<section class="project-section related-section"><div class="section-head"><h2>${lang === 'es' ? 'Otros proyectos' : 'Related projects'}</h2><a class="text-link" href="${areaLink}">${lang === 'es' ? 'Ver catálogo' : 'View catalog'} ↗</a></div><div class="related-grid">${related.map(q=>`<a class="related-item tone-${tone(q)}" href="../../${projectPath(q)}">${visual(q)?`<img src="${imageHref(prefix, visual(q))}" referrerpolicy="no-referrer" alt="" loading="lazy" decoding="async">`:`<span class="related-placeholder" aria-hidden="true">${tone(q)==='translations'?'ES.':'LAB.'}</span>`}<span class="related-copy"><span class="version">${q.series==='science-adventure'?String(q.seriesOrder).padStart(2,'0')+' / ':''}${status(q,c,lang)}</span><strong>${escape(q.title)}</strong></span><span class="related-arrow" aria-hidden="true">↗</span></a>`).join('')}</div></section>` : ''}
</main><footer class="container"><p>${c.footer}</p><p>Onitaku · rubocopter · <a href="${prefix}derechos.html#${lang}">${lang === 'es' ? 'Derechos y créditos' : 'Rights and credits'}</a></p></footer>
</body></html>\n`;
}
await mkdir(path.join(root, 'en'), { recursive: true });
await writeFile(path.join(root, 'index.html'), page('es'));
await writeFile(path.join(root, 'en', 'index.html'), page('en'));
for (const lang of ['es', 'en']) {
  for (const area of areas) {
    const output = path.join(root, lang === 'en' ? 'en' : '', areaPath(area));
    await mkdir(path.dirname(output), { recursive: true });
    await writeFile(output, page(lang, area));
  }
  for (const p of projects) {
    const output = path.join(root, lang === 'en' ? 'en' : '', projectPath(p));
    await mkdir(path.dirname(output), { recursive: true });
    await writeFile(output, projectPage(p, lang));
  }
}
if (siteUrl) {
 const routes = ['index.html', ...areas.map(areaPath), ...projects.map(projectPath)];
 const urls = ['es', 'en'].flatMap(lang => routes.map(route => publicUrl(localizedPath(lang, route))));
 urls.push(publicUrl('derechos.html'));
 await writeFile(path.join(root, 'sitemap.xml'), '<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n' + urls.map(url => '  <url><loc>' + url + '</loc></url>').join('\n') + '\n</urlset>\n');
}
// GitHub does not redirect renamed project-site URLs. Keep the former public
// HTML routes as lightweight migration redirects when publishing at the user root.
if (siteUrl?.href === 'https://rubocopter.github.io/') {
  const routes = ['index.html', ...areas.map(areaPath), ...projects.map(projectPath)];
  const legacyRoutes = ['es', 'en'].flatMap(lang => routes.map(route => ({lang, route:localizedPath(lang, route)})));
  legacyRoutes.push({lang:'es',route:'derechos.html'});
  for (const {lang, route} of legacyRoutes) {
    const target = publicUrl(route);
    const file = path.join(root, 'portfolio', route);
    const label = lang === 'en' ? 'This page has moved. Continue to the new address.' : 'Esta página se ha trasladado. Continúa a la nueva dirección.';
    await mkdir(path.dirname(file), {recursive:true});
    await writeFile(file, `<!doctype html>
<html lang="${lang}"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1"><title>Onitaku — ${lang === 'en' ? 'Page moved' : 'Página trasladada'}</title><link rel="canonical" href="${target}"><meta name="robots" content="noindex,follow"><meta http-equiv="refresh" content="0;url=${target}"><script>location.replace(${JSON.stringify(target)} + location.search + location.hash);</script></head><body><p><a href="${target}">${label}</a></p></body></html>\n`);
  }
}
console.log('Generated 2 portfolio pages, 4 area pages and ' + projects.length * 2 + ' project pages.');
