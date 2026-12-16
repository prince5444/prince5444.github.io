(() => {
  const endpoint = 'https://script.google.com/macros/s/AKfycbyuhEmgJhA2GGhp1gH_olQFZDO9C39P2PT5LWc14HhPvcrpzm2VBCRDd2Gh9mk8DSbs/exec';
  if (!endpoint || navigator.globalPrivacyControl || navigator.doNotTrack === '1') return;

  const key = 'portfolio.analytics.v1';
  let preference;
  try { preference = localStorage.getItem(key); } catch { /* Storage unavailable. */ }
  const settings = document.createElement('button');
  settings.className = 'btn btn-link text-reset btn-sm';
  settings.textContent = 'Analytics settings';
  document.querySelector('.footer .container').append(settings);
  const panel = document.createElement('aside');
  panel.className = 'position-fixed bottom-0 start-0 m-3 p-3 bg-white text-dark rounded shadow';
  panel.style.cssText = 'max-width:min(400px, 90vw);z-index:1050';
  panel.innerHTML = `
    <strong>Portfolio analytics</strong>
    <p class="small my-2">I use Google Sheets to count visits, project and resume clicks,
    visible time, device, browser, OS and referral domain. Your choice is saved on this
    browser to recognize repeat visits. You can change it in the footer.</p>
    <label class="small d-block mb-3"><input type="checkbox"> Also share approximate city and country
    via ipapi.co, which receives your IP address.</label>
    <button class="btn btn-dark btn-sm">Enable analytics</button>
    <button class="btn btn-outline-dark btn-sm">Disable analytics</button>`;
  document.body.append(panel);
  panel.hidden = true;
  const geo = panel.querySelector('input');
  geo.checked = preference === 'geo';
  settings.onclick = () => {
    panel.hidden = !panel.hidden;
    if (panel.hidden) return;
    geo.checked = preference === 'geo';
    allow.textContent = active ? 'Save settings' : 'Enable analytics';
    geo.focus();
  };
  const [allow, decline] = panel.querySelectorAll('button');
  allow.onclick = () => choose(geo.checked ? 'geo' : 'yes');
  decline.onclick = () => choose('no');
  let active = false;
  function choose(value) {
    panel.hidden = true;
    try { localStorage.setItem(key, value); } catch { /* current page only */ }
    if (active) {
      active = value !== 'no';
      preference = value;
      if (active && value === 'geo') locate();
    } else {
      preference = value;
      if (value !== 'no') start('New');
    }
  }

  const ua = navigator.userAgent;
  const detect = rules => rules.find(([pattern]) => pattern.test(ua))?.[1] || 'Other';
  let source = 'Direct or unknown';
  try { source = new URL(document.referrer).hostname || source; } catch {}
  let id, since;
  function send(event, project = '', extra = {}) {
    if (!active) return;
    const body = JSON.stringify({id, event, project, ...extra});
    fetch(endpoint, {method:'POST', mode:'no-cors', credentials:'omit',
      referrerPolicy:'no-referrer', keepalive:true, body}).catch(() => {});
  }
  async function locate() {
    const visit = id;
    try {
      const response = await fetch('https://ipapi.co/json/', {
        credentials:'omit', referrerPolicy:'no-referrer'
      });
      const {country_name, city} = await response.json();
      if (visit === id && preference === 'geo' && country_name)
        send('Location', '', {country:country_name, city});
    } catch { /* Location is optional. */ }
  }
  function start(visitor) {
    active = true;
    id = crypto.randomUUID();
    since = document.hidden ? null : performance.now();
    send('Visit', '', {visitor, source,
      device:/Mobile|Android|iPad/i.test(ua) ? 'Mobile or tablet' : 'Desktop',
      browser:detect([[/Edg/,'Edge'],[/OPR/,'Opera'],[/Firefox|FxiOS/,'Firefox'],
        [/Chrome|CriOS/,'Chrome'],[/Safari/,'Safari']]),
      os:detect([[/Android/,'Android'],[/iPhone|iPad/,'iOS'],[/Windows/,'Windows'],
        [/Macintosh/,'macOS'],[/Linux/,'Linux']])});
    if (preference === 'geo') locate();
  }
  function visibility() {
    if (!active) return;
    if (document.hidden && since !== null) {
      send('Time', '', {seconds:Math.round((performance.now() - since)/1000)});
      since = null;
    } else if (!document.hidden && since === null) since = performance.now();
  }
  document.addEventListener('visibilitychange', visibility);
  document.addEventListener('project-preview', e => send('Preview', e.detail));
  document.addEventListener('click', e => {
    const link = e.target.closest('a');
    if (!link) return;
    if (link.matches('.btn-resume')) send('Resume preview');
    if (link.matches('#resume a')) send(link.hasAttribute('download') ? 'Download' : 'Open PDF');
    const card = link.closest('.project-card, #preview');
    if (card) send('Project link', card.querySelector('h3').textContent.trim());
  }, true);
  window.addEventListener('storage', e => {
    if (e.key === null || e.key === key) {
      preference = e.newValue;
      if (!['yes','geo'].includes(preference)) active = false;
    }
  });
  if (preference == null) {
    preference = 'default';
    try { localStorage.setItem(key, preference); } catch { /* Current page only. */ }
    start('New');
  } else if (['default','yes','geo'].includes(preference)) start('Returning');
})();
