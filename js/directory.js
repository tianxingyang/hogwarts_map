import { t } from './i18n.js';
import { arrival, countVisited, destinations, normalize, regions } from './destinations.js';
import { approaches } from '../data/walk.js';

// A location listed before discovery leads to its approach. The two corridors
// are revisitable from Footsteps but never add points to the atlas total.
export function openDirectory({ openPanel, contents, icon, places, visited, here, fromStory }) {
  const count = countVisited(visited);
  const filters = [['all', '全部地点'], ['new', '未到访'], ['visited', '我的足迹']];
  const groups = [['', '全部区域'], ...Object.entries(regions)];
  const groupButtons = groups.map(([group, label]) =>
    `<button data-region="${group}" aria-pressed="${!group}">${t(label)}<span></span></button>`).join('');
  const options = groups.map(([group, label]) =>
    `<option value="${group}">${t(label)}</option>`).join('');
  const tabs = filters.map(([id, label]) =>
    `<button data-filter="${id}" aria-pressed="${id === 'all'}">${t(label)}</button>`).join('');
  openPanel('map directory', t('漫游地图'), `
    <div class="directory-body">
      <aside class="region-list" aria-label="${t('全部区域')}">
        <a class="map-link" href="atlas.html">
          <img src="assets/thumbnails/atlas.webp" alt="">
          <span>${t('展开全境图谱')}${icon('next')}</span>
        </a>
        ${groupButtons}
      </aside>
      <div class="directory-main">
        <div class="directory-tabs">
          ${tabs}
          <span class="travel-total">${t('已到访 {0} / {1}', count, destinations.length)}</span>
        </div>
        <div class="directory-tools">
          <input type="search" aria-label="${t('搜索地点')}" placeholder="${t('搜索地点或楼层')}" autocomplete="off">
          <select aria-label="${t('全部区域')}">${options}</select>
          <span role="status" class="result-total"></span>
          <a class="atlas-mobile" href="atlas.html">${icon('map')}${t('图谱')}</a>
        </div>
        ${fromStory ? `<div class="mode-hint">${t('选择地点进入自由探索，家书会保留在当前页。')}</div>` : ''}
        <div class="directory-results"></div>
      </div>
    </div>`);
  const search = contents.querySelector('input');
  const region = contents.querySelector('select');
  const results = contents.querySelector('.directory-results');
  const total = contents.querySelector('.result-total');
  const list = destinations.map(({ id, key, name, floor, region, aliases }) => ({
    id, key, name, floor, region, seen: visited.has(key),
    target: arrival(key, visited),
    aliases: [...aliases, normalize(places[key].name)],
  }));
  let filter = 'all';

  function row(stop) {
    const { name, key, seen, target } = stop;
    const current = here === key && !fromStory;
    const status = current ? t('当前位置') : seen ? t('已到访') : t('未到访');
    const hint = target === key ? stop.floor
      : t(target === 'pear' ? '在地下走廊挠一挠绿梨' : '在八楼走廊沿墙走三趟');
    return `<button data-go="${target}" data-place="${stop.id}" class="destination"
        ${current ? 'aria-current="location"' : ''}>
      <img loading="lazy" decoding="async" width="96" height="60"
           src="assets/thumbnails/${target}.webp" alt="">
      <span class="dest-info"><strong>${name}</strong><span>${hint}</span></span>
      <span class="dest-state">${seen ? icon(current ? 'star' : 'log') : ''}${status}</span>
    </button>`;
  }

  function render() {
    const query = normalize(search.value);
    const matches = list.filter(stop =>
      (filter === 'all' || stop.seen === (filter === 'visited')) &&
      (!query || stop.aliases.some(alias => alias.includes(query))));
    const shown = matches.filter(stop => !region.value || stop.region === region.value);
    contents.querySelectorAll('[data-region]').forEach(button => {
      const group = button.dataset.region;
      button.setAttribute('aria-pressed', group === region.value);
      button.querySelector('span').textContent = matches.filter(s => !group || s.region === group).length;
    });
    total.textContent = shown.length === 1 ? t('共 1 处') : t('共 {0} 处', shown.length);
    const extras = Object.values(approaches).filter(key => filter === 'visited' && visited.has(key) &&
      !region.value && normalize(places[key].name).includes(query));
    const extraLinks = extras.map(key =>
      `<button data-go="${key}" ${here === key && !fromStory ? 'aria-current="location"' : ''}>${places[key].name}${icon('next')}</button>`).join('');
    results.innerHTML = shown.map(row).join('') + (extras.length ?
      `<div class="approach-list">${t('沿途走廊')}${extraLinks}</div>` : '');
    if (!shown.length && !extras.length) {
      const message = !query && !region.value && filter === 'new' ? t('全部地点都已到访。') : t('这里没有符合条件的地点。');
      results.innerHTML = `<div class="directory-empty">${message}<button data-reset>${t('显示全部地点')}</button></div>`;
    }
    results.scrollTop = 0;
  }

  function chooseFilter(value) {
    filter = value;
    contents.querySelectorAll('[data-filter]').forEach(btn =>
      btn.setAttribute('aria-pressed', btn.dataset.filter === value));
  }

  search.oninput = render;
  search.onkeydown = event => {
    if (event.key === 'Enter' && !event.isComposing && results.children.length === 1) {
      // Closing the dialog restores focus to the map button. Don't let this
      // same Enter key activate it and cancel the pending illustration.
      event.preventDefault();
      results.querySelector('button.destination')?.click();
    }
  };
  region.onchange = render;
  contents.querySelector('.directory-body').onclick = event => {
    const button = event.target.closest('button');
    if (!button || button.dataset.go) return;
    event.stopPropagation();
    if (button.hasAttribute('data-reset')) {
      region.value = search.value = '';
      chooseFilter('all');
      search.focus();
    } else if (button.dataset.filter) chooseFilter(button.dataset.filter);
    else region.value = button.dataset.region;
    render();
  };
  render();
  results.querySelector('[aria-current]')?.scrollIntoView({ block: 'nearest' });
}
