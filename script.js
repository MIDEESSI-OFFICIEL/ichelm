/* Michel lève l'appareil, vise le visiteur, déclenche. */
const studio = document.getElementById('accueil');
const michel = document.getElementById('michel');
const poses = [...michel.querySelectorAll('img')];
const calme = matchMedia('(prefers-reduced-motion: reduce)');
const attendre = ms => new Promise(r => setTimeout(r, ms));

/* Le titre prend toute la largeur, sans jamais manger la hauteur */
const titre = document.querySelector('h1'), lignes = [...titre.children];
const ajuster = () => {
  const large = studio.clientWidth > studio.clientHeight;
  const L = titre.clientWidth * (large ? .45 : 1), Hmax = studio.clientHeight * (large ? .24 : .155);
  lignes.forEach(l => {
    l.style.fontSize = '100px';
    l.style.fontSize = Math.min(100 * L / l.offsetWidth, Hmax / .8) + 'px';
  });
  // les clichés commencent sous le titre, quelle que soit sa taille
  studio.style.setProperty('--t', titre.offsetTop + titre.offsetHeight + 'px');
};
new ResizeObserver(ajuster).observe(studio);
document.fonts?.ready.then(ajuster);

const poser = n => poses.forEach((p, i) => p.classList.toggle('la', i === n));
const heure = () => 'Vous, ' + new Date().toLocaleTimeString('fr', { hour: 'numeric', minute: '2-digit' }).replace(':', ' h ');

let occupe = false;
async function photo() {
  if (occupe) return;
  occupe = true;
  studio.classList.remove('tir', 'vise');
  if (!calme.matches) {
    // peu d'images, bien séparées : on lit le geste photo par photo
    for (const [n, ms] of [[0, 560], [1, 240], [2, 260], [3, 280]]) { poser(n); await attendre(ms); }
    poser(4);
    studio.classList.add('vise');
    await attendre(720);
  }
  poser(5);                       // il appuie
  await attendre(90);
  const m = michel.getBoundingClientRect(), s = studio.getBoundingClientRect();
  studio.style.setProperty('--ox', m.left - s.left + m.width * .492 + 'px');
  studio.style.setProperty('--oy', m.top - s.top + m.height * .2 + 'px');
  studio.classList.remove('vise');
  document.getElementById('legende').textContent = heure();
  studio.classList.add('tir', 'vu');
  await attendre(1750);
  studio.classList.remove('tir');
  if (!calme.matches) for (const [n, ms] of [[3, 0]]) { poser(n); await attendre(ms); }  // il baisse l'appareil et vous regarde
  occupe = false;
}
Promise.all([...poses, ...document.querySelectorAll('.mur img')].map(i => i.decode?.().catch(() => {}))).then(() => setTimeout(photo, 500));
studio.addEventListener('click', e => { if (!e.target.closest('a')) photo(); });

/* On remonte en haut : il vous reprend en photo */
let parti = false;
new IntersectionObserver(([e]) => {
  if (e.intersectionRatio < .1) parti = true;
  else if (parti && e.intersectionRatio > .8) { parti = false; photo(); }
}, { threshold: [0, .1, .8, 1] }).observe(studio);

/* ---------- La planche ---------- */
const vues = [...document.querySelectorAll('.vues li')], choix = [...document.querySelectorAll('[data-voir]')];
const entourer = genre => {
  let i = 0;
  choix.forEach(b => b.setAttribute('aria-pressed', b.dataset.voir === genre));
  vues.forEach(v => { const oui = v.dataset.genre.split(' ').includes(genre); if (oui) v.style.setProperty('--i', i++); v.classList.toggle('oui', oui); });
};
choix.forEach(b => b.addEventListener('click', () => entourer(b.dataset.voir)));
new IntersectionObserver(([e], o) => { if (e.isIntersecting) { entourer('mariage'); o.disconnect(); } }, { threshold: .25 }).observe(document.querySelector('.vues'));

const grand = document.getElementById('grand'); let ici = 0;
const montrer = n => {
  ici = (n + vues.length) % vues.length;
  const im = vues[ici].querySelector('img'), g = grand.querySelector('img');
  g.src = im.src; g.alt = im.alt; grand.querySelector('p').textContent = vues[ici].querySelector('span').textContent;
};
vues.forEach((v, i) => v.querySelector('button').addEventListener('click', () => { montrer(i); grand.showModal(); }));
grand.addEventListener('click', e => {
  if (e.target.dataset.va) montrer(ici + +e.target.dataset.va);
  else if (e.target.tagName !== 'IMG') grand.close();
});
grand.addEventListener('keydown', e => { if (e.key === 'ArrowRight') montrer(ici + 1); if (e.key === 'ArrowLeft') montrer(ici - 1); });

/* ---------- La journée ---------- */
const bande = document.querySelector('.bande');
document.querySelectorAll('[data-pas]').forEach(b => b.addEventListener('click', () =>
  bande.scrollBy({ left: b.dataset.pas * (bande.children[1].offsetLeft - bande.children[0].offsetLeft), behavior: calme.matches ? 'auto' : 'smooth' })));

/* ---------- La demande ---------- */
const WHATSAPP = ''; // numéro de Michel, au format 229XXXXXXXX. Vide : WhatsApp demande à qui envoyer.
document.getElementById('demande').addEventListener('submit', e => {
  e.preventDefault();
  const d = new FormData(e.target), date = d.get('date'), lieu = d.get('lieu').trim();
  const jour = date && new Date(date + 'T12:00').toLocaleDateString('fr', { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric' });
  const texte = 'Bonjour Michel, je voudrais des photos pour ' + d.get('quoi') + (jour ? ', le ' + jour : '') + (lieu ? ', à ' + lieu : '') + '.';
  window.open('https://wa.me/' + WHATSAPP + '?text=' + encodeURIComponent(texte), '_blank', 'noopener');
});

/* ---------- Apparitions au défilement ---------- */
document.querySelectorAll('.bande li').forEach((l, i) => l.style.setProperty('--i', Math.min(i, 3)));
vues.forEach((v, i) => v.style.setProperty('--d', (i % 3) * .12 + 's'));
const voir = new IntersectionObserver(es => es.forEach(e => {
  if (e.isIntersecting) { e.target.classList.add('apparu'); voir.unobserve(e.target); }
}), { threshold: .12, rootMargin: '0px 0px -8% 0px' });
// on observe la boîte du titre, pas le titre : lui est masqué au départ
document.querySelectorAll('section:not(.studio) h2').forEach(h => { const b = document.createElement('div'); b.className = 'boite'; h.before(b); b.append(h); voir.observe(b); });
document.querySelectorAll('.vues li, .bande, .choix, .fleches, .lui p, .lettre, #demande .action').forEach(x => voir.observe(x));
const portrait = document.querySelector('.lui img');
new IntersectionObserver(([e], o) => { if (e.isIntersecting) { portrait.classList.add('apparu'); o.disconnect(); } }, { rootMargin: '0px 0px -30% 0px' }).observe(portrait.parentElement.querySelector('div') && innerWidth < 800 ? portrait.parentElement.querySelector('.lui > div p:last-child') : portrait.parentElement);
