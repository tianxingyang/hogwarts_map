import { register, installLanguages, t } from './i18n.js';
import { ui } from '../data/locales/en-ui.js';
import { byId, byKey, sourceOf, textOf, titleOf } from './destinations.js';
import { stairPairs } from './castle-plan.js';
import { createMap } from './map.js';
import { installDirectory } from './directory.js';

register(ui);
const $ = id => document.getElementById(id);
const card = $('map-place'), art = $('stop-art'), picker = $('episode');
const picture = $('picture'), full = $('full');
let place, index = 0;

// A shared URL names a location and, optionally, a chapter. Changing what
// is open on the same map should not create a stack of navigation steps.
function updateLink(stop, event) {
  const url = new URL(location.href);
  const {room,view,light}=stop ? {} : map.framing();
  if (room) url.searchParams.set('room',room.id);
  else url.searchParams.delete('room');
  if (view) url.searchParams.set('view',view);
  else url.searchParams.delete('view');
  if (light && light!=='day') url.searchParams.set('light',light);
  else url.searchParams.delete('light');
  if (stop) url.searchParams.set('place', stop.id);
  else url.searchParams.delete('place');
  if (event && index) {
    url.searchParams.set('book', event.book);
    url.searchParams.set('chapter', event.chapter);
  } else {
    url.searchParams.delete('book');
    url.searchParams.delete('chapter');
  }
  if (location.href !== url.href) history.replaceState(history.state, '', url);
}

function showEvent(selected) {
  index = selected;
  const event = place.items[index];
  const image = place.image(event);
  picker.value = index;
  art.alt = image.alt;
  art.classList.toggle('wash', !event?.art);
  if (art.getAttribute('src') !== image.src) art.src = image.src;
  $('stop-source').textContent = event ? sourceOf(event) : t('地点介绍');
  $('stop-title').hidden = !event;
  $('stop-title').textContent = event ? titleOf(event) : '';
  $('stop-summary').textContent = event ? textOf(event) : place.summary;
  card.querySelector('.place-content').scrollTop = 0;
  updateLink(place, event);
}

function showPlace(stop, selected = 0) {
  place = stop;
  card.hidden = !stop;
  document.title = stop ? stop.name + ' · ' + t('霍格沃茨地图') : t('霍格沃茨地图');
  if (!stop) return updateLink();
  $('stop-name').textContent = stop.name;
  $('stop-floor').textContent = stop.floor;
  $('research').href = 'atlas.html?place=' + encodeURIComponent(stop.id);
  // Room-to-room links are explicit. The kitchens share the hall's
  // footprint but have no stairs through the floor of the hall.
  const stairs=stairPairs.find(pair=>pair.from===stop.key || pair.to===stop.key);
  const other=byKey.get(stairs ? (stairs.from===stop.key ? stairs.to : stairs.from) :
    ({hall:'kitchen',kitchen:'hall'})[stop.key]);
  const link=$('linked-floor');
  link.hidden=!other;
  if (other) {
    link.querySelector('span').textContent=stairs?.mark ? t('楼梯 {0}（推演）',stairs.mark) :
      stairs ? t('楼梯通往') : t('上下层对照');
    link.querySelector('strong').textContent=other.floor+' · '+other.name;
    link.onclick=()=>map.locate(other.key);
  } else {
    link.querySelector('span').textContent='';
    link.querySelector('strong').textContent='';
    link.onclick=null;
  }
  $('other-events').hidden = stop.items.length < 2;
  $('other-events').querySelector('span').textContent = t('此处有 {0} 个情节', stop.items.length);
  picker.replaceChildren(...stop.items.map((event, i) =>
    new Option(titleOf(event) + ' · ' + sourceOf(event), i)));
  showEvent(selected);
}

picker.onchange = () => {
  showEvent(Number(picker.value));
  map.refreshCard();
};
$('enlarge').onclick = () => {
  const image = picture.querySelector('img');
  image.src = art.getAttribute('src');
  image.alt = art.alt;
  image.className = art.className;
  picture.showModal();
};
picture.onclick = () => picture.close();

function syncFullScreen() {
  const active = !!document.fullscreenElement;
  full.title = t(active ? '退出全屏' : '全屏');
  full.setAttribute('aria-label', full.title);
  full.querySelector('use').setAttribute('href', active ? '#i-shrink' : '#i-full');
}
full.hidden = !document.fullscreenEnabled;
full.onclick = async () => {
  try {
    if (document.fullscreenElement) await document.exitFullscreen();
    else await document.documentElement.requestFullscreen();
  } catch {
    $('notice').textContent = t('当前窗口无法切换全屏');
    setTimeout(() => { $('notice').textContent = ''; }, 3200);
  }
};
document.addEventListener('fullscreenchange', syncFullScreen);

installLanguages(() => {
  showPlace(place, index);
  syncFullScreen();
  map.translate();
});
const map = createMap(showPlace,updateLink);
installDirectory(map.locate);
const params = new URL(location.href).searchParams;
const requested = byId.get(params.get('place'));
const chapterIndex = requested?.items.findIndex(event =>
  event.book === Number(params.get('book')) && event.chapter === Number(params.get('chapter')));
map.show(requested, Math.max(0, chapterIndex ?? 0), byId.get(params.get('room')),
  params.get('view'),params.get('light'));

document.addEventListener('keydown', event => {
  if (event.defaultPrevented || document.querySelector('dialog[open]') ||
      event.altKey || event.ctrlKey || event.metaKey ||
      (event.key !== 'Escape' && event.target.matches('input, select'))) return;
  if (event.key === '/') {
    event.preventDefault();
    $('find').click();
  } else map.keydown(event);
});
