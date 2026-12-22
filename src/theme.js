/* Theme preference, preserving the site's original system palettes. */
(function () {
  'use strict';
  if (window.__siteThemeSwitcher) return;
  window.__siteThemeSwitcher = true;
  var key = devPreview ? 'cv-dev-theme' : 'site-theme';
  var allowed = ['auto', 'light', 'dark'];
  var mode = 'auto';
  var rules = new Map();
  var media = window.matchMedia('(prefers-color-scheme: dark)');
  var choice, autoChoice;
  try { mode = localStorage.getItem(key) || 'auto'; } catch (_) {}
  if (allowed.indexOf(mode) < 0) mode = 'auto';
  function dark() { return mode === 'auto' ? media.matches : mode === 'dark'; }
  function collect(list) {
    Array.from(list || []).forEach(function (rule) {
      try {
        if (rule.type === 4 && rule.media && rule.media.mediaText.replace(/\s/g, '') === '(prefers-color-scheme:dark)') {
          if (!rules.has(rule)) rules.set(rule, rule.media.mediaText);
        }
        if (rule.cssRules) collect(rule.cssRules);
      } catch (_) {}
    });
  }
  function apply() {
    Array.from(document.styleSheets).forEach(function (sheet) {
      try { collect(sheet.cssRules); } catch (_) {}
    });
    rules.forEach(function (original, rule) {
      rule.media.mediaText = mode === 'auto' ? original : mode === 'dark' ? 'all' : 'not all';
    });
    if (mode === 'auto') document.documentElement.style.removeProperty('color-scheme');
    else document.documentElement.style.colorScheme = mode;
    if (choice) {
      choice.setAttribute('aria-checked', String(dark()));
      choice.title = dark() ? 'Включить светлую тему' : 'Включить темную тему';
      autoChoice.setAttribute('aria-pressed', String(mode === 'auto'));
    }
  }
  function save() { try { localStorage.setItem(key, mode); } catch (_) {} }
  apply();
  function mount() {
    if (document.getElementById('site-theme-choice')) return;
    var style = document.createElement('style');
    style.textContent = '.site-theme-control{display:flex;justify-content:center;align-items:center;gap:10px;flex:0 0 100%;margin-top:12px;font-size:12px;line-height:1.4}.site-theme-switch{appearance:none;position:relative;display:inline-block;flex:0 0 60px;width:60px;height:32px;padding:0;border:1px solid #6b7d95;border-radius:999px;background:#e2e8f3;cursor:pointer;vertical-align:middle;touch-action:manipulation}.site-theme-switch svg{display:block;width:14px;height:14px;fill:none;stroke:currentColor;stroke-width:1.8;stroke-linecap:round;stroke-linejoin:round;pointer-events:none}.site-theme-glyph{position:absolute;top:8px;color:#677a94}.site-theme-glyph.sun{left:8px}.site-theme-glyph.moon{right:8px}.site-theme-thumb{box-sizing:border-box;position:absolute;left:3px;top:3px;width:24px;height:24px;border:1px solid #6b7d95;border-radius:50%;background:#fff;box-shadow:0 1px 3px #10203730;transition:transform 160ms ease;pointer-events:none}.site-theme-thumb>span{position:absolute;inset:0;display:grid;place-items:center;transition:opacity 120ms ease}.site-theme-thumb .thumb-sun{color:#805b16}.site-theme-thumb .thumb-moon{color:#253248;opacity:0}.site-theme-switch[aria-checked=true]{background:#253248;border-color:#8399bc}.site-theme-switch[aria-checked=true] .site-theme-glyph{color:#b4c3da}.site-theme-switch[aria-checked=true] .site-theme-thumb{transform:translateX(28px);background:#e5edff;border-color:#c1cee4}.site-theme-switch[aria-checked=true] .thumb-sun{opacity:0}.site-theme-switch[aria-checked=true] .thumb-moon{opacity:1}.site-theme-auto{appearance:none;background:none;border:0;border-radius:3px;padding:6px 3px;min-height:32px;min-width:38px;font:inherit;color:inherit;cursor:pointer;text-decoration:none}.site-theme-auto[aria-pressed=true]{color:var(--cobalt,var(--blue,currentColor));text-decoration:underline;text-underline-offset:3px}.site-theme-switch:focus-visible,.site-theme-auto:focus-visible{outline:2px solid currentColor;outline-offset:3px}.site-theme-footer{padding:0 0 16px;text-align:center}@media(prefers-reduced-motion:reduce){.site-theme-thumb,.site-theme-thumb>span{transition:none}}';
    document.head.appendChild(style);
    var host = document.querySelector('.site-foot .wrap, footer.sitefoot, footer.site-foot');
    if (!host) {
      host = document.createElement('footer'); host.className = 'site-theme-footer';
      (document.querySelector('.wrap') || document.querySelector('main, .card') || document.body).appendChild(host);
    }
    var control = document.createElement('div'); control.className = 'site-theme-control';
    control.setAttribute('role', 'group'); control.setAttribute('aria-label', 'Тема оформления');
    var label = document.createElement('span'); label.textContent = 'Тема'; control.appendChild(label);
    var sun = '<svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="12" cy="12" r="4"/><path d="M12 2v2m0 16v2M2 12h2m16 0h2M5 5l1.5 1.5m11 11L19 19M5 19l1.5-1.5m11-11L19 5"/></svg>';
    var moon = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M20.5 13A8.5 8.5 0 0 1 11 3.5 8.5 8.5 0 1 0 20.5 13Z"/></svg>';
    choice = document.createElement('button'); choice.type = 'button'; choice.id = 'site-theme-choice';
    choice.className = 'site-theme-switch'; choice.setAttribute('role', 'switch'); choice.setAttribute('aria-label', 'Темная тема');
    choice.innerHTML = '<span class="site-theme-glyph sun" aria-hidden="true">' + sun + '</span><span class="site-theme-glyph moon" aria-hidden="true">' + moon + '</span><span class="site-theme-thumb" aria-hidden="true"><span class="thumb-sun">' + sun + '</span><span class="thumb-moon">' + moon + '</span></span>';
    choice.addEventListener('click', function () { mode = dark() ? 'light' : 'dark'; save(); apply(); });
    autoChoice = document.createElement('button'); autoChoice.type = 'button'; autoChoice.className = 'site-theme-auto';
    autoChoice.textContent = 'Авто'; autoChoice.title = 'Следовать настройкам браузера';
    autoChoice.setAttribute('aria-label', 'Использовать системную тему');
    autoChoice.addEventListener('click', function () { mode = 'auto'; save(); apply(); });
    control.appendChild(choice); control.appendChild(autoChoice); host.appendChild(control); apply();
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', mount, { once: true });
  else mount();
  function changed() { if (mode === 'auto') apply(); }
  if (media.addEventListener) media.addEventListener('change', changed);
  else if (media.addListener) media.addListener(changed);
  window.addEventListener('pageshow', function () {
    try { var saved = localStorage.getItem(key) || 'auto'; mode = allowed.indexOf(saved) >= 0 ? saved : 'auto'; } catch (_) {}
    apply();
  });
  window.addEventListener('storage', function (event) {
    if (event.key !== key && event.key !== null) return;
    mode = allowed.indexOf(event.newValue) >= 0 ? event.newValue : 'auto'; apply();
  });
}());

