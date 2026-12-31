const $ = (s, el = document) => el.querySelector(s);
const calm = matchMedia('(prefers-reduced-motion: reduce)').matches;

// Mobile menu
const nav = $('#nav'), menuBtn = $('.menu-btn');
menuBtn.addEventListener('click', () =>
  menuBtn.setAttribute('aria-expanded', nav.classList.toggle('open')));

// Banner scrolls at half speed
const hero = $('.hero'), slides = $('.slides');
if (!calm) addEventListener('scroll', () => {
  if (scrollY > innerHeight) return;
  if (slides) slides.style.transform = `translateY(${scrollY / 2}px)`;
  else hero.style.backgroundPosition = `center calc(50% + ${scrollY / 2}px)`;
}, { passive: true });

// Sections float in as you scroll to them
if (!calm && 'IntersectionObserver' in window) {
  const seen = new IntersectionObserver(entries => {
    entries.filter(e => e.isIntersecting).forEach((e, i) => {
      e.target.style.setProperty('--wait', `${i * 0.12}s`);
      e.target.classList.add('in');
      seen.unobserve(e.target);
    });
  }, { rootMargin: '0px 0px -6% 0px' });
  document.querySelectorAll('.tagline,.columns>*,.roles,.youtube,.mod,.help>*,.legacy,.policy,.faq').forEach(el => {
    if (location.hash && el.matches('.faq')) return; // direct link to an answer: no movement
    el.classList.add('float');
    seen.observe(el);
  });
}

// FAQ links such as /faq#dashboard open that answer
function openAnswer() {
  const answer = location.hash.length > 1 && document.getElementById(location.hash.slice(1));
  if (answer && answer.tagName === 'DETAILS') { answer.open = true; answer.scrollIntoView(); }
}
addEventListener('hashchange', openAnswer);
openAnswer();

// Homepage slideshow
if (slides) {
  const SECONDS = 6;
  const imgs = [...slides.children], controls = $('.slide-controls'), pause = $('.pause', controls);
  let current = 0, timer;
  const load = i => { const m = imgs[i % imgs.length]; if (m.dataset.src) { m.src = m.dataset.src; delete m.dataset.src; } };
  const dots = imgs.map((_, i) => {
    const b = document.createElement('button');
    b.setAttribute('aria-label', `Picture ${i + 1} of ${imgs.length}`);
    b.addEventListener('click', () => { show(i); if (timer) play(); });
    return b;
  });
  $('.dots', controls).append(...dots);
  function show(i) {
    current = (i + imgs.length) % imgs.length;
    load(current);
    imgs.forEach((m, n) => m.classList.toggle('on', n === current));
    dots.forEach((d, n) => n === current ? d.setAttribute('aria-current', 'true') : d.removeAttribute('aria-current'));
    if (document.readyState === 'complete') load(current + 1);
  }
  function stop() { clearInterval(timer); timer = 0; controls.classList.add('paused'); pause.setAttribute('aria-label', 'Play slideshow'); }
  function play() {
    clearInterval(timer);
    timer = setInterval(() => show(current + 1), SECONDS * 1000);
    controls.classList.remove('paused');
    pause.setAttribute('aria-label', 'Pause slideshow');
  }
  $('.prev', controls).addEventListener('click', () => { show(current - 1); if (timer) play(); });
  $('.next', controls).addEventListener('click', () => { show(current + 1); if (timer) play(); });
  pause.addEventListener('click', () => timer ? stop() : play());
  addEventListener('load', () => load(current + 1));
  controls.hidden = false;
  show(0);
  calm ? stop() : play();
}

// Live Discord card (if Discord can't be reached, the plain card and link still work)
const API = 'https://discord.com/api/v10';
const getJSON = url => fetch(url).then(r => r.ok ? r.json() : Promise.reject(r.status));
const num = n => n.toLocaleString('en-GB');
const card = $('.discord');
if (card) loadDiscord().catch(() => {});
async function loadDiscord() {
  const server = await getJSON(`${API}/guilds/${card.dataset.server}/widget.json`);
  $('h3', card).textContent = server.name;
  $('.online', card).textContent = num(server.presence_count);
  $('.discord-stats', card).hidden = false;

  const shown = server.members.slice(0, 12), more = server.presence_count - shown.length;
  const items = shown.map(m => {
    const li = document.createElement('li'), avatar = document.createElement('span'),
      img = new Image(38, 38), name = document.createElement('span');
    avatar.className = `avatar ${m.status}`;
    img.alt = '';
    img.src = m.avatar_url;
    name.className = 'name';
    name.textContent = m.username;
    avatar.append(img);
    li.append(avatar, name);
    return li;
  });
  if (more > 0) {
    const li = document.createElement('li');
    li.className = 'more';
    li.textContent = `+ ${num(more)} more online`;
    items.push(li);
  }
  $('.discord-members', card).replaceChildren(...items);

  // The invite also tells us the total member count and server icon
  if (!server.instant_invite) return;
  $('.discord-join', card).href = server.instant_invite;
  const invite = await getJSON(`${API}/invites/${server.instant_invite.split('/').pop()}?with_counts=true`);
  $('.total', card).textContent = num(invite.approximate_member_count);
  $('.total', card).parentElement.hidden = false;
  if (invite.guild?.icon) {
    const icon = new Image(52, 52);
    icon.alt = '';
    icon.onload = () => $('.discord-icon', card).replaceChildren(icon);
    icon.src = `https://cdn.discordapp.com/icons/${card.dataset.server}/${invite.guild.icon}.png?size=128`;
  }
}

// Role counts, written by .github/workflows/discord-roles.yml (hidden until that is set up)
const roles = $('.roles');
if (roles) getJSON(roles.dataset.src).then(list => {
  if (!list.length) return;
  $('ul', roles).replaceChildren(...list.map(r => {
    const li = document.createElement('li'), n = document.createElement('strong');
    if (r.color) li.style.setProperty('--role', r.color);
    n.textContent = num(r.count);
    li.append(n, r.name);
    return li;
  }));
  roles.hidden = false;
}).catch(() => {});
