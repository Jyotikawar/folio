// Segmentation case study: animated hero demo.
// Story (about 12s, loops): the marketer adds a Browser property to the
// "Add to cart" rule, picks Chrome and Safari, and the qualified user count
// arrives. The markup ships in that final state, which is the poster frame.
(() => {
  const st = document.querySelector('[data-component="seg-hero-demo"]');
  if (!st || matchMedia('(prefers-reduced-motion: reduce)').matches) return;

  const cur = st.querySelector('.hd__cursor');
  const win = st.querySelector('.hd__win');
  const menu = st.querySelector('.hd__menu');
  const num = st.querySelector('.hd__n');
  const FINAL = 12480;
  const STATES = ['is-prop', 'is-menu', 'is-chrome', 'is-safari', 'is-result'];
  const TRAVEL = 'cubic-bezier(.45,0,.1,1)';
  const ENTER = 'cubic-bezier(.1,.8,.3,.95)';
  const fmt = (n) => n.toLocaleString('en-US');

  let token = 0;
  let raf = 0;

  // Design-space rect of an element, relative to a base (stage by default).
  // Dividing by the stage's drawn width cancels any page zoom.
  const rect = (el, base = st) => {
    const s = st.getBoundingClientRect();
    const k = s.width / 800;
    const b = base.getBoundingClientRect();
    const r = el.getBoundingClientRect();
    return { x: (r.left - b.left) / k, y: (r.top - b.top) / k, w: r.width / k, h: r.height / k };
  };
  const pt = (sel, fx = 0.5, fy = 0.5) => {
    const r = rect(st.querySelector(sel));
    return [r.x + r.w * fx, r.y + r.h * fy];
  };

  const snap = (fn) => {
    st.classList.add('hd--snap');
    fn();
    void st.offsetWidth;
    st.classList.remove('hd--snap');
  };
  const set = (on, ...cls) => cls.forEach((c) => st.classList.toggle(c, on));
  const move = (to, ms, ease = TRAVEL) => {
    cur.style.transition = ms ? `transform ${ms}ms ${ease}` : 'none';
    cur.style.transform = `translate(${to[0]}px, ${to[1]}px)`;
  };
  const wait = (ms, my) => new Promise((r) => setTimeout(() => r(my === token), ms));
  const press = async (my, el) => {
    cur.classList.add('is-down');
    if (el) el.classList.add('is-press');
    const ok = await wait(110, my);
    cur.classList.remove('is-down');
    if (el) el.classList.remove('is-press');
    return ok;
  };
  const count = () => {
    cancelAnimationFrame(raf);
    const t0 = performance.now();
    const D = 1200;
    const tick = (t) => {
      const p = Math.min(1, (t - t0) / D);
      num.textContent = fmt(Math.round(FINAL * (1 - Math.pow(1 - p, 3))));
      if (p < 1) raf = requestAnimationFrame(tick);
    };
    raf = requestAnimationFrame(tick);
  };
  const placeMenu = () => {
    const f = rect(st.querySelector('[data-t="field"]'), win);
    menu.style.left = `${f.x}px`;
    menu.style.top = `${f.y + f.h + 6}px`;
  };

  const opening = () => snap(() => {
    set(false, ...STATES);
    cancelAnimationFrame(raf);
    num.textContent = '0';
  });
  const poster = () => snap(() => {
    set(true, 'is-prop', 'is-chrome', 'is-safari', 'is-result');
    set(false, 'is-menu');
    cancelAnimationFrame(raf);
    num.textContent = fmt(FINAL);
    move([840, 300], 0);
  });

  async function beat(my, first) {
    if (first) {
      opening();
      move([840, 300], 0);
      if (!await wait(700, my)) return false;
    }

    // 1. Add a property to the rule
    const add = st.querySelector('[data-t="add"]');
    const a = pt('[data-t="add"]', 0.18, 0.55);
    move(a, first ? 1300 : 1000, first ? ENTER : TRAVEL);
    if (!await wait(first ? 1400 : 1100, my)) return false;
    if (!await press(my, add)) return false;
    set(true, 'is-prop');
    if (!await wait(800, my)) return false;

    // 2. Open the values field
    const field = st.querySelector('[data-t="field"]');
    move(pt('[data-t="field"]', 0.42, 0.62), 900);
    if (!await wait(1000, my)) return false;
    if (!await press(my, field)) return false;
    placeMenu();
    set(true, 'is-menu');
    if (!await wait(450, my)) return false;

    // 3. Pick Chrome, then Safari
    const chrome = st.querySelector('[data-o="chrome"]');
    move(pt('[data-o="chrome"]', 0.34, 0.6), 650);
    if (!await wait(750, my)) return false;
    if (!await press(my, chrome)) return false;
    set(true, 'is-chrome');
    if (!await wait(420, my)) return false;

    const safari = st.querySelector('[data-o="safari"]');
    move(pt('[data-o="safari"]', 0.34, 0.6), 420);
    if (!await wait(520, my)) return false;
    if (!await press(my, safari)) return false;
    set(true, 'is-safari');
    if (!await wait(520, my)) return false;

    // 4. Close the menu on empty surface; who qualifies arrives
    move(pt('[data-t="blank"]'), 800);
    if (!await wait(880, my)) return false;
    if (!await press(my)) return false;
    set(false, 'is-menu');
    if (!await wait(220, my)) return false;
    set(true, 'is-result');
    count();
    if (!await wait(3400, my)) return false; // count lands, then the payoff holds

    // Reset in one reverse stagger: the card leaves, then the property folds away
    set(false, 'is-result');
    if (!await wait(80, my)) return false;
    set(false, 'is-prop');
    if (!await wait(700, my)) return false;
    snap(() => { set(false, 'is-chrome', 'is-safari'); cancelAnimationFrame(raf); num.textContent = '0'; });
    return wait(200, my);
  }

  async function run(my) {
    let first = true;
    while (await beat(my, first)) first = false;
  }

  let visible = false;
  const start = () => { if (!visible) { visible = true; run(++token); } };
  const stop = () => { if (visible) { visible = false; token++; poster(); } };

  new IntersectionObserver(([e]) => (e.isIntersecting && !document.hidden ? start() : stop()), { threshold: 0.35 }).observe(st);
  document.addEventListener('visibilitychange', () => {
    if (document.hidden) stop();
    else {
      const r = st.getBoundingClientRect();
      if (r.bottom > 0 && r.top < innerHeight) start();
    }
  });
})();
