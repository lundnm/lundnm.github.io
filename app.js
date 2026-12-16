{
  // Clock in the lens status bar
  const clock = document.getElementById('clock');
  const tick = () => { if (clock) clock.textContent = new Date().toLocaleTimeString([], {hour: 'numeric', minute: '2-digit'}); };
  tick(); setInterval(tick, 20000);

  // Launcher: arrow keys act like Neural Band swipes, Enter like a pinch
  const launcher = document.querySelector('.launcher');
  const dataEl = document.getElementById('apps-data');
  if (launcher && dataEl) {
    let apps = [];
    try { apps = JSON.parse(dataEl.textContent); } catch (err) { apps = []; }
    const tiles = [...launcher.querySelectorAll('.tile')];
    const glance = document.getElementById('glance');
    const back = document.getElementById('g-back');
    let last = 0;
    const cols = () => getComputedStyle(launcher).gridTemplateColumns.split(' ').length;
    const move = (from, key) => {
      const c = cols(), n = tiles.length;
      const d = {ArrowRight: 1, ArrowLeft: -1, ArrowDown: c, ArrowUp: -c}[key];
      const to = from + d;
      return to >= 0 && to < n ? to : from;
    };
    const open = (i) => {
      const a = apps[i]; if (!a) return;
      last = i;
      const src = tiles[i].querySelector('svg');
      const ico = document.getElementById('g-ico');
      ico.replaceChildren(src.cloneNode(true));
      document.getElementById('g-name').textContent = a.name;
      document.getElementById('g-line').textContent = a.tagline;
      document.getElementById('g-stat').textContent = a.status;
      document.getElementById('g-open').href = a.href;
      glance.hidden = false;
      document.getElementById('g-open').focus();
    };
    const close = () => { glance.hidden = true; tiles[last]?.focus(); };
    tiles.forEach((t, i) => {
      if (t.tagName === 'BUTTON') t.addEventListener('click', () => open(i));
      t.addEventListener('keydown', (ev) => {
        if (ev.key.startsWith('Arrow')) { ev.preventDefault(); tiles[move(i, ev.key)].focus(); }
      });
    });
    back.addEventListener('click', close);
    glance.addEventListener('keydown', (ev) => {
      if (ev.key === 'Escape' || ev.key === 'Backspace') { ev.preventDefault(); close(); }
      if (ev.key === 'ArrowLeft' || ev.key === 'ArrowRight') {
        ev.preventDefault();
        const b = [document.getElementById('g-open'), back];
        b[(b.indexOf(document.activeElement) + 1) % 2].focus();
      }
    });
  }
}
