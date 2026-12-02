/* PhoneProof website behaviour. No cookies, no analytics, no third-party code.
   localStorage only remembers a dismissed language suggestion. */
(() => {
  const $ = (s, r = document) => r.querySelector(s);
  const $$ = (s, r = document) => [...r.querySelectorAll(s)];
  const reduced = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const store = {
    get(k) { try { return localStorage.getItem(k); } catch { return null; } },
    set(k, v) { try { localStorage.setItem(k, v); } catch { /* private mode */ } },
  };

  // Entrance: hero devices and chips animate in once the page has painted.
  requestAnimationFrame(() => requestAnimationFrame(() => document.body.classList.add('loaded')));

  // Header background after scrolling, and active section in the nav.
  const header = $('[data-header]');
  const onScroll = () => header && header.classList.toggle('scrolled', scrollY > 10);
  addEventListener('scroll', onScroll, { passive: true });
  onScroll();

  // Mobile menu.
  const toggle = $('[data-menu]');
  const nav = $('[data-nav]');
  const setMenu = (open) => {
    if (!toggle) return;
    toggle.setAttribute('aria-expanded', String(open));
    toggle.setAttribute('aria-label', open ? toggle.dataset.labelClose : toggle.dataset.labelOpen);
    nav.classList.toggle('open', open);
    document.body.classList.toggle('menu-open', open);
  };
  toggle && toggle.addEventListener('click', () => setMenu(toggle.getAttribute('aria-expanded') !== 'true'));
  nav && nav.addEventListener('click', (e) => { if (e.target.closest('a')) setMenu(false); });
  addEventListener('keydown', (e) => {
    if (e.key !== 'Escape') return;
    setMenu(false);
    $$('details.lang[open]').forEach((d) => d.removeAttribute('open'));
  });
  // Close the language menu when clicking elsewhere.
  document.addEventListener('click', (e) => {
    $$('details.lang[open]').forEach((d) => { if (!d.contains(e.target)) d.removeAttribute('open'); });
  });

  // Scroll reveal.
  const reveal = $$('[data-reveal]');
  $$('.hero [data-reveal]').forEach((el, i) => el.style.setProperty('--d', String(120 + i * 110)));
  if (reduced || !('IntersectionObserver' in window)) {
    reveal.forEach((el) => el.classList.add('in'));
  } else {
    const io = new IntersectionObserver((entries) => entries.forEach((en) => {
      if (en.isIntersecting) { en.target.classList.add('in'); io.unobserve(en.target); }
    }), { rootMargin: '0px 0px -8% 0px', threshold: 0.12 });
    reveal.forEach((el) => io.observe(el));
  }

  // Count-up numbers.
  const counters = $$('[data-count]');
  const countUp = (el) => {
    const end = Number(el.dataset.count);
    if (reduced || end === 0) { el.textContent = String(end); return; }
    const t0 = performance.now(), dur = 1400;
    const tick = (t) => {
      const p = Math.min(1, (t - t0) / dur);
      el.textContent = String(Math.round(end * (1 - Math.pow(1 - p, 3))));
      if (p < 1) requestAnimationFrame(tick);
    };
    requestAnimationFrame(tick);
  };
  if ('IntersectionObserver' in window) {
    const cio = new IntersectionObserver((entries) => entries.forEach((en) => {
      if (en.isIntersecting) { countUp(en.target); cio.unobserve(en.target); }
    }), { threshold: 0.6 });
    counters.forEach((el) => { if (!reduced) el.textContent = '0'; cio.observe(el); });
  }

  // Spotlight that follows the pointer on cards.
  $$('.spot').forEach((card) => card.addEventListener('pointermove', (e) => {
    const r = card.getBoundingClientRect();
    card.style.setProperty('--mx', `${e.clientX - r.left}px`);
    card.style.setProperty('--my', `${e.clientY - r.top}px`);
  }));

  // Hero devices tilt with the pointer (fine pointers only).
  const tilt = $('[data-tilt]');
  if (tilt && !reduced && matchMedia('(pointer: fine)').matches) {
    const hero = tilt.closest('.hero');
    hero.addEventListener('pointermove', (e) => {
      const r = hero.getBoundingClientRect();
      const x = (e.clientX - r.left) / r.width - 0.5, y = (e.clientY - r.top) / r.height - 0.5;
      tilt.style.setProperty('--tx', `${(x * 18).toFixed(1)}px`);
      tilt.style.setProperty('--ty', `${(y * 18).toFixed(1)}px`);
    });
    hero.addEventListener('pointerleave', () => { tilt.style.setProperty('--tx', '0px'); tilt.style.setProperty('--ty', '0px'); });
  }

  // How it works: the step in view lights up, the phone shows its screen, the line fills.
  const steps = $$('[data-step]');
  const stepScreens = $$('[data-step-screen]');
  const line = $('.steps-line span');
  if (steps.length) {
    const setStep = (i) => {
      steps.forEach((s, j) => s.classList.toggle('current', j === i));
      stepScreens.forEach((s) => s.classList.toggle('active', Number(s.dataset.stepScreen) === i));
    };
    setStep(0);
    const update = () => {
      const mid = innerHeight * 0.5;
      let current = 0;
      steps.forEach((s, i) => { if (s.getBoundingClientRect().top < mid) current = i; });
      setStep(current);
      if (line) {
        const list = line.parentElement.getBoundingClientRect();
        const p = Math.min(1, Math.max(0, (mid - list.top) / list.height));
        line.style.setProperty('--progress', p.toFixed(3));
      }
    };
    addEventListener('scroll', update, { passive: true });
    update();
  }

  // Gallery arrows.
  const track = $('[data-gallery]');
  if (track) {
    const prev = $('[data-gallery-prev]'), next = $('[data-gallery-next]');
    const rtl = getComputedStyle(track).direction === 'rtl';
    const step = () => (track.querySelector('li')?.getBoundingClientRect().width || 300) + 20;
    prev.addEventListener('click', () => track.scrollBy({ left: (rtl ? 1 : -1) * step() * 2, behavior: reduced ? 'auto' : 'smooth' }));
    next.addEventListener('click', () => track.scrollBy({ left: (rtl ? -1 : 1) * step() * 2, behavior: reduced ? 'auto' : 'smooth' }));
    const sync = () => {
      const max = track.scrollWidth - track.clientWidth - 2;
      const x = Math.abs(track.scrollLeft);
      prev.disabled = x <= 2; next.disabled = x >= max;
    };
    track.addEventListener('scroll', sync, { passive: true });
    addEventListener('resize', sync);
    sync();
  }

  // Signed-report demo: a real SHA-256 of the report values, compared with the "signed" one.
  const demo = $('[data-demo]');
  if (demo) {
    const card = $('[data-card]', demo);
    const fields = $$('[data-field]', demo);
    const verdict = $('[data-verdict] span', demo);
    const nowEl = $('[data-hash-now]', demo), signedEl = $('[data-hash-signed]', demo);
    const reset = $('[data-demo-reset]', demo);
    const ring = $('[data-ring]', demo), ringText = $('[data-field-out="grade"]', demo);
    const label = (v) => (v === 'failed' ? demo.dataset.failed : v === 'passed' ? demo.dataset.passed : v);
    const original = fields.map((f) => f.dataset.values.split('|')[0]);
    const state = [...original];
    const hex = async (s) => {
      if (!crypto.subtle) return s.split('').reduce((h, c) => ((h << 5) - h + c.charCodeAt(0)) | 0, 7).toString(16).padStart(8, '0').repeat(8);
      const buf = await crypto.subtle.digest('SHA-256', new TextEncoder().encode(s));
      return [...new Uint8Array(buf)].map((b) => b.toString(16).padStart(2, '0')).join('');
    };
    const payload = (vals) => JSON.stringify({ device: 'iPhone 16 Pro', code: '7F3A-91C2-E04B', grade: vals[0], battery: vals[1], screen: vals[2] });
    let signed = '';
    const render = async () => {
      fields.forEach((f, i) => {
        f.textContent = label(state[i]);
        f.dataset.state = state[i];
        f.classList.toggle('changed', state[i] !== original[i]);
      });
      ringText.textContent = state[0];
      ring.style.setProperty('--p', { 'A+': 100, A: 97, B: 84, C: 72 }[state[0]] || 97);
      const now = await hex(payload(state));
      nowEl.textContent = now;
      const tampered = now !== signed;
      if (tampered && !card.classList.contains('tampered')) { card.classList.remove('tampered'); void card.offsetWidth; }
      card.classList.toggle('tampered', tampered);
      verdict.textContent = tampered ? demo.dataset.invalid : demo.dataset.valid;
      reset.hidden = !tampered;
    };
    hex(payload(original)).then((h) => { signed = h; signedEl.textContent = h; render(); });
    fields.forEach((f, i) => f.addEventListener('click', () => {
      const vals = f.dataset.values.split('|');
      state[i] = vals[(vals.indexOf(state[i]) + 1) % vals.length];
      render();
    }));
    reset.addEventListener('click', () => { original.forEach((v, i) => { state[i] = v; }); render(); fields[0].focus(); });
  }

  // Verify page: the report fingerprint arrives in the URL fragment (#<sha256>) and never leaves the browser.
  const verify = $('[data-verify]');
  if (verify) {
    const show = () => {
      const sha = decodeURIComponent(location.hash.slice(1)).trim().toLowerCase();
      const ok = /^[0-9a-f]{64}$/.test(sha);
      verify.classList.toggle('empty', !ok);
      $('[data-verify-code]', verify).textContent = ok ? sha.slice(0, 12).toUpperCase().match(/.{4}/g).join('-') : verify.dataset.none;
      $('[data-verify-sha]', verify).textContent = ok ? sha : '';
      $$('.lang a, .footer-langs a').forEach((link) => { if (ok && /verify\.html$/.test(link.pathname)) link.hash = sha; });
    };
    addEventListener('hashchange', show);
    show();
  }

  // Offer the visitor's own language once (no automatic redirect).
  const toast = $('[data-toast]');
  const data = JSON.parse(document.body.dataset.suggest || '{}');
  const pageLang = document.body.dataset.lang;
  if (toast && !store.get('pp-lang-dismissed')) {
    const wanted = (navigator.languages || [navigator.language]).map((l) => (l || '').slice(0, 2).toLowerCase()).find((l) => data[l]);
    if (wanted && wanted !== pageLang) {
      const s = data[wanted];
      const current = $(`.lang a[hreflang="${wanted}"]`);
      const p = document.createElement('p'); p.lang = wanted; p.textContent = s.text;
      const actions = document.createElement('div'); actions.className = 'actions';
      const go = document.createElement('a'); go.className = 'btn btn-primary btn-small'; go.lang = wanted;
      go.href = current ? current.href + location.hash : document.body.dataset.root + s.home; go.textContent = s.switch;
      const no = document.createElement('button'); no.type = 'button'; no.className = 'btn btn-ghost btn-small'; no.lang = wanted; no.textContent = s.dismiss;
      no.addEventListener('click', () => { store.set('pp-lang-dismissed', '1'); toast.hidden = true; });
      go.addEventListener('click', () => store.set('pp-lang-dismissed', '1'));
      actions.append(go, no); toast.append(p, actions);
      setTimeout(() => { toast.hidden = false; }, 1200);
    }
  }
  // "How PhoneProof works" video: a big play button over the poster, hidden while playing and back at the end.
  $$('[data-howto]').forEach((frame) => {
    const v = frame.querySelector('video');
    const btn = frame.querySelector('.howto-play');
    if (!v || !btn) return;
    btn.addEventListener('click', () => { v.play(); v.focus(); });
    v.addEventListener('play', () => frame.classList.add('playing'));
    v.addEventListener('ended', () => frame.classList.remove('playing'));
  });
  // Choosing a language from the menu also counts as an answer.
  $$('.lang a, .footer-langs a').forEach((a) => a.addEventListener('click', () => store.set('pp-lang-dismissed', '1')));
})();
