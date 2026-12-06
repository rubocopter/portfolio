/* Public release metadata only. All static buttons have a working GitHub fallback. */
(() => {
  'use strict';
  const es = document.documentElement.lang === 'es';
  const groups = new Map();
  for (const el of document.querySelectorAll('[data-release-repo]')) {
    const repo = el.dataset.releaseRepo;
    if (!/^[\w-][\w.-]*$/.test(repo)) continue;
    if (!groups.has(repo)) groups.set(repo, []);
    groups.get(repo).push(el);
  }
  const ttl = 10 * 60 * 1000;
  const normalize = (name, tag) => {
    const version = tag.replace(/^v/i, '');
    if (!version || !/^[\w.-]+$/.test(version)) return name;
    return name.replaceAll('v'+version,'{version}').replaceAll(version,'{version}');
  };
  function chooseAsset(release, expected, oldTag) {
    if (!expected || !oldTag) return null;
    const available = release.assets.filter(a => a && a.state === 'uploaded' && typeof a.name === 'string' &&
      a.browser_download_url === 'https://github.com/rubocopter/' + release.repo + '/releases/download/' + encodeURIComponent(release.tag) + '/' + encodeURIComponent(a.name));
    const exact = available.filter(a => a.name === expected);
    if (exact.length === 1) return exact[0];
    const compatible = available.filter(a => normalize(a.name, release.tag) === normalize(expected, oldTag));
    return compatible.length === 1 ? compatible[0] : null;
  }
  function clean(raw, repo) {
    if (!raw || raw.draft || typeof raw.tag_name !== 'string' || !raw.tag_name || !Array.isArray(raw.assets)) return null;
    return {repo, tag:raw.tag_name, beta:!!raw.prerelease, assets:raw.assets};
  }
  async function getRelease(repo, beta) {
    const key = 'onitaku-release-v1:' + repo + ':' + beta;
    try {
      const cached = JSON.parse(sessionStorage.getItem(key) || 'null');
      if (cached && Date.now() - cached.at < ttl && cached.release?.repo === repo) return cached.release;
    } catch {}
    const api = 'https://api.github.com/repos/rubocopter/' + encodeURIComponent(repo) + '/releases';
    const options = {headers:{Accept:'application/vnd.github+json'},credentials:'omit',referrerPolicy:'no-referrer'};
    const response = await fetch(api + '/latest',options);
    let release = null;
    if (response.ok) release = clean(await response.json(),repo);
    else if (response.status === 404 && beta) {
      const list = await fetch(api + '?per_page=30',options);
      if (list.ok) {
        const rows = await list.json();
        if (Array.isArray(rows)) {
          const published = rows.filter(r=>!r.draft && r.published_at).sort((a,b)=>Date.parse(b.published_at)-Date.parse(a.published_at));
          release = clean(published[0],repo);
        }
      }
    }
    if (!release) return null;
    try {sessionStorage.setItem(key,JSON.stringify({at:Date.now(),release}));} catch {}
    return release;
  }
  async function update(repo, nodes) {
    const beta = nodes[0].dataset.releaseBeta === '1';
    const release = await getRelease(repo,beta);
    if (!release) return;
    const releaseURL = 'https://github.com/rubocopter/' + repo + '/releases/tag/' + encodeURIComponent(release.tag);
    const isBeta = release.beta || (beta && release.tag === nodes[0].dataset.releaseTag);
    for (const el of nodes) {
      const {releaseKind:kind,releaseAsset:expected,releaseTag:oldTag} = el.dataset;
      if (kind === 'version') el.textContent = release.tag + (isBeta ? ' · Beta' : '');
      if (kind === 'state') {
        el.textContent = isBeta ? 'Beta' : es ? 'Publicado' : 'Released';
        el.parentElement?.classList.toggle('released',!isBeta);
      }
      if (kind === 'link') el.href = releaseURL;
      if (kind === 'download' || kind === 'asset') {
        const asset = chooseAsset(release,expected,oldTag);
        if (kind === 'asset') el.textContent = asset?.name || (es ? 'Consultar archivos de la release' : 'See release assets');
        else {
          el.href = asset?.browser_download_url || releaseURL;
          el.textContent = (es ? 'Descargar ' : 'Download ') + release.tag;
        }
      }
    }
  }
  // Limit concurrent requests; failed or rate-limited requests leave the static fallback intact.
  const queue = [...groups];
  async function worker() {
    while (queue.length) {
      const [repo,nodes] = queue.shift();
      try { await update(repo,nodes); } catch {}
    }
  }
  for (let n=0;n<Math.min(3,queue.length);n++) void worker();
})();
