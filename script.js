const $ = s => document.querySelector(s);

// Mobile menu
const nav = $('#nav'), menuBtn = $('.menu-btn');
menuBtn.addEventListener('click', () =>
  menuBtn.setAttribute('aria-expanded', nav.classList.toggle('open')));

// Banner scrolls at half speed
const hero = $('.hero');
if (!matchMedia('(prefers-reduced-motion: reduce)').matches)
  addEventListener('scroll', () => {
    if (scrollY < innerHeight) hero.style.backgroundPosition = `center calc(50% + ${scrollY / 2}px)`;
  }, { passive: true });

// Search across the three pages
const pages = ['index.html', 'downloads.html', 'privacy-policy.html'];
const panel = $('.search'), input = $('#q'), results = $('#results'), searchBtn = $('.search-btn');
let index;
function loadIndex() {
  return index ??= Promise.all(pages.map(async url => {
    const doc = new DOMParser().parseFromString(await (await fetch(url)).text(), 'text/html');
    return { url, title: doc.querySelector('h1').textContent.trim(),
      lines: [...doc.querySelectorAll('main h1,main h2,main h3,main p,main li')]
        .map(e => e.textContent.replace(/\s+/g, ' ').trim()) };
  }));
}
function toggleSearch(open) {
  panel.hidden = !open;
  searchBtn.setAttribute('aria-expanded', open);
  (open ? input : searchBtn).focus();
}
searchBtn.addEventListener('click', () => toggleSearch(panel.hidden));
addEventListener('keydown', e => { if (e.key === 'Escape' && !panel.hidden) toggleSearch(false); });
input.addEventListener('input', async () => {
  const q = input.value.trim().toLowerCase();
  const data = q ? await loadIndex() : [];
  if (q !== input.value.trim().toLowerCase()) return;
  results.replaceChildren(...data.flatMap(p => {
    const line = p.lines.find(l => l.toLowerCase().includes(q));
    if (!line) return [];
    const li = document.createElement('li'), a = document.createElement('a'), b = document.createElement('strong');
    a.href = p.url; b.textContent = p.title;
    const at = Math.max(0, line.toLowerCase().indexOf(q) - 40);
    a.append(b, (at ? '…' : '') + line.slice(at, at + 120));
    li.append(a);
    return [li];
  }));
  if (q && !results.children.length) results.textContent = 'No results found';
});

// Live Discord card (if Discord can't be reached, the plain card and link still work)
const card = $('.discord');
if (card) fetch(`https://discord.com/api/v10/guilds/${card.dataset.server}/widget.json`)
  .then(r => r.ok ? r.json() : Promise.reject(r.status))
  .then(server => {
    const shown = server.members.slice(0, 8), more = server.presence_count - shown.length;
    card.querySelector('h3').textContent = server.name;
    card.querySelector('.discord-count').textContent = `${server.presence_count} online now`;
    if (server.instant_invite) card.querySelector('.discord-join').href = server.instant_invite;
    const list = card.querySelector('.discord-members');
    for (const m of shown) {
      const li = document.createElement('li'), avatar = document.createElement('span'),
        img = new Image(34, 34), name = document.createElement('span');
      avatar.className = `avatar ${m.status}`;
      img.alt = '';
      img.src = m.avatar_url;
      name.className = 'name';
      name.textContent = m.username;
      avatar.append(img);
      li.append(avatar, name);
      list.append(li);
    }
    if (more > 0) {
      const li = document.createElement('li');
      li.className = 'more';
      li.textContent = `+ ${more} more online`;
      list.append(li);
    }
  })
  .catch(() => {});
