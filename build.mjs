import { access, readFile, mkdir, writeFile } from 'node:fs/promises';
import { fileURLToPath } from 'node:url';
import path from 'node:path';

const root = path.dirname(fileURLToPath(import.meta.url));
const projects = JSON.parse(await readFile(path.join(root, 'projects.json'), 'utf8'));
const base = 'https://github.com/rubocopter/';
const nexusProfile = 'https://www.nexusmods.com/profile/onitaku/mods';
const configuredUrl = process.env.SITE_URL;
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
  return areas.map(area => `<a href="${prefix + areaPath(area)}"${active === area.slug ? ' aria-current="page"' : ''}>${areaCopy[lang][area.slug].title}</a>`).join('');
}
const copy = {
  es: {
    description: 'Portfolio de Onitaku: mods de realidad virtual, traducciones al castellano e investigación técnica.',
    nav: ['Mods VR', 'Traducciones', 'Investigación', 'WIP', 'Traducciones en desarrollo'],
    intro: 'Otra forma de jugar.',
    subtitle: 'Realidad virtual, traducciones al castellano e investigación técnica. Proyectos independientes para explorar nuevas formas de disfrutar de los videojuegos.',
    explore: 'Explorar proyectos', about: 'Sobre el proyecto',
    aboutText: 'Onitaku / rubocopter. Desarrollo independiente de mods, localización de videojuegos y herramientas experimentales. El código, las instrucciones, los créditos y el soporte se mantienen en el repositorio de cada proyecto.',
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
    explore: 'Explore projects', about: 'About the projects',
    aboutText: 'Onitaku / rubocopter. Independent development of game mods, localizations and experimental tools. Code, instructions, credits and support are maintained in each project repository.',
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
const projectCopy = {
  es: { back: 'Todos los proyectos', features: 'Qué incluye', requirements: 'Requisitos', install: 'Instalación', status: 'Compatibilidad y estado', docs: 'Documentación y soporte', issues: 'Informar de un problema', releases: 'Todas las versiones', releaseNotes: 'Notas de la versión', research: 'Consultar el proyecto', github: 'Repositorio en GitHub' },
  en: { back: 'All projects', features: 'Features', requirements: 'Requirements', install: 'Installation', status: 'Compatibility and status', docs: 'Documentation and support', issues: 'Report an issue', releases: 'All releases', releaseNotes: 'Release notes', research: 'Explore the project', github: 'GitHub repository' }
};
const rightsPaths = {"call_of_juarez_vr":"COPYRIGHT_AND_REUSE.md","penumbra_vr_framework":"COPYING","crisol-vr":"THIRD_PARTY_NOTICES.md","boltgun-vr":"COPYRIGHT_AND_REUSE.md","LTR-Bridge":"LICENSE","chaos-head-noah-es":"DERECHOS_Y_REUTILIZACION.md","chaos-child-steam-es":"DERECHOS_Y_REUTILIZACION.md","robotics-notes-elite-es":"DERECHOS_Y_REUTILIZACION.md","fatal-frame-mol-es-release":"DERECHOS_Y_REUTILIZACION.md","fatal-frame-mobw-es-release":"DERECHOS_Y_REUTILIZACION.md","i-am-your-beast-vr-es":"README.md"};
const projectSlug = p => p.slug ?? p.repo;
const projectPath = p => 'projects/' + projectSlug(p) + '/index.html';
const coverPath = p => 'assets/' + p.repo + '.webp';
const localizedPath = (lang, route) => (lang === 'en' ? 'en/' : '') + route;
const publicUrl = route => safeUrl(new URL(route.replace(/index\.html$/, ''), siteUrl).href);
function metadata(lang, route, title, description, prefix, image) {
  const other = lang === 'es' ? 'en' : 'es';
  const href = language => siteUrl ? publicUrl(localizedPath(language, route)) : prefix + localizedPath(language, route);
  return `<meta name="description" content="${escape(description)}"><meta name="theme-color" content="#111317">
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
const releaseUrl = p => base + p.repo + '/releases/tag/' + p.version;
const downloadUrl = p => base + p.repo + '/releases/download/' + p.version + '/' + p.detail.asset;
const status = (p, c) => p.paused ? c.paused : isWip(p) ? c.wip : p.version ? escape(p.version) + (p.beta ? ' · ' + c.beta : '') : c.research;
for (const p of projects) {
  const slug = projectSlug(p);
  if (!/^[\w-][\w.-]*$/.test(p.repo) || !/^[\w-][\w.-]*$/.test(slug) || ids.has(slug) || !groups.includes(p.group) || !p.title || !p.es || !p.en || !p.tech) {
    throw new Error('Invalid project: ' + JSON.stringify(p));
  }
  ids.add(slug);
  if (projectArea(p).slug === 'translations' && !Object.hasOwn(translationSeries, p.series)) {
    throw new Error('Invalid translation series: ' + p.repo);
  }
  if (p.version && !/^v\d[\w.-]*$/.test(p.version)) throw new Error('Invalid release: ' + p.version);
  if (p.private && (p.version || p.homepage || !isWip(p))) throw new Error('Private WIP cannot expose releases or homepage: ' + p.repo);
  if (p.nexus && (p.private || !/^https:\/\/www\.nexusmods\.com\/[a-z0-9]+\/mods\/\d+$/.test(p.nexus))) throw new Error('Invalid public Nexus Mods URL: ' + p.repo);
  if (p.image && !/^[\w./-]+$/.test(p.image)) throw new Error('Invalid image path: ' + p.image);
  if (p.image) await access(path.join(root, coverPath(p)));
  if (!p.detail || (p.version && !/^[\w.-]+$/.test(p.detail.asset || ''))) throw new Error('Missing project details or release asset: ' + p.repo);
  for (const lang of ['es', 'en']) {
    const d = p.detail[lang];
    if (!d || !d.features?.length || !d.requirements || !d.note || !Array.isArray(d.steps) || (p.version && !d.steps.length)) throw new Error('Incomplete project page: ' + p.repo + ' / ' + lang);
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
function card(p, lang, prefix, pagePrefix = '') {
  const c = copy[lang], repo = base + p.repo;
  const cover = p.image ? `<img src="${prefix}${coverPath(p)}" alt="" loading="lazy" decoding="async">` : '';
  const version = status(p, c);
  const release = p.version ? `<a class="button primary" href="${safeUrl(repo + '/releases/tag/' + p.version)}">${c.download}</a>` : '';
  return `<article class="card ${p.image ? 'has-cover' : 'no-cover'}">
    <a class="cover" href="${pagePrefix + projectPath(p)}" aria-label="${escape(p.title)}">${cover}<span class="cover-title">${escape(p.title)}</span></a>
    <div class="card-body"><div class="meta"><span>${escape(p.tech)}</span><span class="version ${p.beta || isWip(p) ? 'beta' : ''}">${version}</span></div>
    <h3><a href="${pagePrefix + projectPath(p)}">${escape(p.title)}</a></h3><p>${escape(p[lang])}</p>
    <div class="actions">${release}<a class="button" href="${pagePrefix + projectPath(p)}">${c.details}</a>${p.nexus ? `<a class="button" href="${safeUrl(p.nexus)}">Nexus Mods</a>` : ''}</div></div>
  </article>`;
}
function catalogSections(area, lang) {
  if (area.slug === 'translations') {
    const translations = projects.filter(p => area.groups.includes(p.group));
    return Object.entries(translationSeries).map(([id, series]) => ({
      id, title: series[lang] ?? series.title, projects: translations.filter(p => p.series === id)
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
    return `<section class="section" id="${id}" aria-labelledby="${id}-title">
    <div class="section-head"><h2 id="${id}-title">${title}</h2>${description ? `<p>${description}</p>` : guide}</div>
    <div class="grid ${id}">${section.projects.map(p => card(p, lang, prefix, level)).join('\n')}</div>
  </section>`;
  }).join('\n');
  const title = area ? a[area.slug].title : (lang === 'es' ? 'Proyectos' : 'Projects');
  const route = area ? areaPath(area) : 'index.html';
  const fullTitle = area ? 'Onitaku — ' + title : (lang === 'es' ? 'Onitaku — Mods VR, traducciones y herramientas' : 'Onitaku — VR mods, translations and tools');
  const gateways = areas.map(item => `<a class="area-card" href="${areaPath(item)}">
  <div class="area-card-body"><span class="area-count">${projects.filter(p => item.groups.includes(p.group)).length} ${a.count}</span><h3>${a[item.slug].title}</h3><p>${a[item.slug].description}</p><span class="area-link">${a.browse} <span aria-hidden="true">↗</span></span></div></a>`).join('\n');
  return `<!doctype html>
<html lang="${lang}">
<head><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1">
<title>${escape(fullTitle)}</title>
${metadata(lang, route, fullTitle, area ? a[area.slug].description : c.description, prefix, area ? 'assets/' + area.image : coverPath(lead))}
<link rel="stylesheet" href="${prefix}style.css"></head>
<body>
<a class="skip" href="#main">${c.skip}</a>
<header><div class="container header-inner"><a class="brand" href="${level}index.html"><span class="mark" aria-hidden="true">O</span>ONITAKU</a>
<nav aria-label="${lang === 'es' ? 'Navegación principal' : 'Main navigation'}">${nav}</nav>
<a class="language" href="${alternate}" hreflang="${lang === 'es' ? 'en' : 'es'}" lang="${lang === 'es' ? 'en' : 'es'}">${c.lang}</a></div></header>
<main id="main" class="container">
${area ? `<section class="area-hero"${area.slug === 'translations' ? ' id="translations"' : ''}><a class="text-link" href="${level}index.html">${a.back}</a><h1>${title}</h1><p class="intro">${a[area.slug].description}</p>${catalog.length > 1 ? `<div class="actions">${catalog.map(section => `<a class="button" href="#${section.id}">${section.title}</a>`).join('')}</div>` : ''}</section>
${sections}` : `<section class="area-hero home-hero"><div class="home-copy"><p class="eyebrow">ONITAKU / RUBOCOPTER</p><h1>${c.intro}</h1><p class="intro">${c.subtitle}</p><div class="actions"><a class="button primary" href="#catalog">${c.explore}</a><a class="button" href="https://github.com/rubocopter">GitHub</a><a class="button" href="${safeUrl(nexusProfile)}">Nexus Mods</a></div></div>
<a class="home-feature" href="${projectPath(lead)}"><img src="${prefix}${coverPath(lead)}" alt="" fetchpriority="high"><div class="home-feature-body"><div class="meta"><span class="feature-label">${a.lead}</span><span class="version">${status(lead, c)}</span></div><h2>${escape(lead.title)}</h2><p>${escape(lead[lang])}</p><span class="area-link">${c.details} <span aria-hidden="true">↗</span></span></div></a></section>
<section class="section featured-section" aria-labelledby="featured-title"><div class="section-head"><h2 id="featured-title">${a.featured}</h2></div><div class="grid featured-grid">${featured.slice(1).map(p => card(p, lang, prefix)).join('\n')}</div></section>
<section class="section catalog-section" id="catalog" aria-labelledby="catalog-title"><div class="section-head"><h2 id="catalog-title">${a.catalog}</h2></div><div class="area-grid">${gateways}</div></section>`}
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
  const version = status(p, c);
  const download = p.private ? `<span class="project-unavailable">${c.unavailable}</span>` : p.version ? `<a class="button primary" href="${safeUrl(downloadUrl(p))}">${c.download} ${escape(p.version)}</a><a class="button" href="${safeUrl(releaseUrl(p))}">${labels.releaseNotes}</a>` : `<a class="button primary" href="${safeUrl(repo)}">${labels.research}</a>`;
  const installation = d.steps.length ? `<section class="project-section"><h2>${labels.install}</h2><ol class="project-steps">${d.steps.map(step => `<li>${escape(step)}</li>`).join('')}</ol></section>` : '';
  const gallery = p.gallery?.length ? `<section class="project-section project-gallery" aria-labelledby="gallery-title"><h2 id="gallery-title">${areaCopy[lang].gallery}</h2><div class="project-gallery-grid">${p.gallery.map(item => `<figure><a href="${prefix}assets/${escape(item.file)}"><img src="${prefix}assets/${escape(item.file)}" alt="${escape(item[lang])}" loading="lazy" decoding="async"></a><figcaption>${escape(item[lang])}</figcaption></figure>`).join('')}</div></section>` : '';
  return `<!doctype html>
<html lang="${lang}">
<head><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1">
<title>${escape(p.title)} · Onitaku</title>
${metadata(lang, projectPath(p), p.title + ' · Onitaku', p[lang], prefix, p.image ? coverPath(p) : p.gallery?.[0] ? 'assets/' + p.gallery[0].file : null)}
<link rel="stylesheet" href="${prefix}style.css"></head>
<body>
<a class="skip" href="#main">${c.skip}</a>
<header><div class="container header-inner"><a class="brand" href="${home}"><span class="mark" aria-hidden="true">O</span>ONITAKU</a>
<nav aria-label="${lang === 'es' ? 'Navegación principal' : 'Main navigation'}">${nav}</nav>
<a class="language" href="${alternate}" hreflang="${other}" lang="${other}">${c.lang}</a></div></header>
<main id="main" class="container project-page">
<a class="text-link project-back" href="${areaLink}">${labels.back} / ${areaCopy[lang][area.slug].title}</a>
<section class="project-hero ${p.image ? 'project-has-cover' : ''}">
<div class="project-hero-copy"><p class="eyebrow">${c.nav[groups.indexOf(p.group)]} · ${version}</p>
<h1>${escape(p.title)}</h1><p class="intro">${escape(p[lang])}</p>
<div class="actions">${download}${p.private || !p.version ? '' : `<a class="button" href="${safeUrl(repo)}">GitHub</a>`}${p.nexus ? `<a class="button" href="${safeUrl(p.nexus)}">Nexus Mods</a>` : ''}</div>
<p class="project-meta">${escape(p.tech)}${p.version ? ' · ' + escape(p.detail.asset) : ''}</p></div>
${p.image ? `<div class="project-cover"><img src="${prefix}assets/${escape(p.repo)}.webp" alt="" fetchpriority="high"></div>` : ''}
</section>
<section class="project-section project-overview"><div><h2>${isWip(p) ? (lang === 'es' ? 'Alcance del proyecto' : 'Project scope') : labels.features}</h2><ul class="project-features">${d.features.map(f => `<li>${escape(f)}</li>`).join('')}</ul></div><aside class="project-requirements"><h2>${p.group === 'wip' ? (lang === 'es' ? 'Entorno de desarrollo' : 'Development environment') : labels.requirements}</h2><p>${escape(d.requirements)}</p></aside></section>
${installation}
${gallery}
<section class="project-section"><h2>${labels.status}</h2><p>${escape(d.note)}</p></section>
${p.private ? '' : `<section class="project-section"><h2>${labels.docs}</h2><div class="actions">
<a class="button" href="${safeUrl(repo)}">${labels.github}</a>
${rightsPaths[p.repo] ? `<a class="button" href="${safeUrl(repo + '/blob/HEAD/' + rightsPaths[p.repo])}">${lang === 'es' ? 'Derechos y licencias' : 'Rights and licenses'}</a>` : ''}
${p.version ? `<a class="button" href="${safeUrl(repo + '/releases')}">${labels.releases}</a>` : ''}
<a class="button" href="${safeUrl(repo + '/issues')}">${labels.issues}</a>
${p.homepage ? `<a class="button" href="${safeUrl(p.homepage)}">${c.website}</a>` : ''}
${p.nexus ? `<a class="button" href="${safeUrl(p.nexus)}">Nexus Mods</a>` : ''}
<a class="button" href="https://ko-fi.com/onitaku">${c.support}</a></div></section>`}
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
console.log('Generated 2 portfolio pages, 4 area pages and ' + projects.length * 2 + ' project pages.');
