import { t } from './i18n.js';
import { books } from '../data/landmarks.js';
import { bilingual, findPlaces, regions, titleOf } from './destinations.js';

export function installDirectory(locate) {
  const $ = id => document.getElementById(id);
  const panel = $('panel'), results = $('results'), search = $('query');
  const area = $('area'), book = $('book');
  const tabs = panel.querySelectorAll('[data-filter]');
  let landmarks;

  // Retain access to handwritten notes without ever resuming or updating a walk.
  try {
    const notes = JSON.parse(localStorage.getItem('hogwarts.walk.1'))?.notes;
    for (const [index, text] of Object.entries(notes && typeof notes === 'object' ? notes : {})) {
      if (!/^\d+$/.test(index) || typeof text !== 'string' || !text.trim()) continue;
      const line = document.createElement('p');
      line.textContent = text;
      $('saved-notes').append(line);
      $('saved-notes').hidden = false;
    }
  } catch { /* Map use doesn't depend on storage. */ }

  function row({ stop, index }) {
    const event = stop.items[index];
    const button = document.createElement('button');
    button.className = 'destination';
    button.dataset.place = stop.id;
    button.innerHTML = `<img loading="lazy" alt="" width="86" height="54">
      <span><strong></strong><small></small></span><span class="dest-region"></span>`;
    const image = button.querySelector('img');
    image.src = stop.image(event).thumb;
    image.classList.toggle('wash', !event?.art);
    button.querySelector('strong').textContent = stop.name;
    button.querySelector('small').textContent = event ? titleOf(event) : t('地点介绍');
    button.querySelector('.dest-region').textContent = stop.floor;
    button.onclick = () => {
      panel.close();
      locate(stop.key, index);
    };
    return button;
  }

  function render() {
    const matches = findPlaces({ query: search.value, region: area.value, book: book.value, landmarks });
    $('result-total').textContent = matches.length === 1 ? t('共 1 处') : t('共 {0} 处', matches.length);
    results.replaceChildren(...matches.map(row));
    if (!matches.length) {
      const empty = document.createElement('p');
      empty.textContent = t('这里没有符合条件的地点。');
      const reset = document.createElement('button');
      reset.textContent = t('显示全部地点');
      reset.onclick = () => {
        search.value = area.value = book.value = '';
        filter(false);
        search.focus();
      };
      empty.append(reset);
      results.append(empty);
    }
    results.scrollTop = 0;
  }

  function filter(onlyBooks) {
    landmarks = onlyBooks;
    for (const tab of tabs) tab.setAttribute('aria-pressed', (tab.dataset.filter === 'books') === landmarks);
    book.hidden = !landmarks;
    if (!landmarks) book.value = '';
    if (landmarks && area.value === 'film') area.value = '';
    area.querySelector('[value=film]').hidden = landmarks;
    render();
  }

  function open(onlyBooks) {
    area.replaceChildren(new Option(t('全部区域'), ''),
      ...Object.entries(regions).map(([id, name]) => new Option(t(name), id)));
    book.replaceChildren(new Option(t('全部七部'), ''),
      ...Object.entries(books).map(([id, name]) => new Option(bilingual(name), id)));
    search.value = '';
    filter(onlyBooks);
    panel.showModal();
    if (!onlyBooks) search.focus();
    else panel.querySelector('[aria-pressed=true]').focus();
  }

  $('find').onclick = () => open(false);
  $('landmarks').onclick = () => open(true);
  $('close').onclick = () => panel.close();
  panel.onclick = event => {
    if (event.target !== panel) return;
    const box = panel.getBoundingClientRect();
    if (event.clientX < box.left || event.clientX > box.right ||
        event.clientY < box.top || event.clientY > box.bottom) panel.close();
  };
  for (const tab of tabs) tab.onclick = () => filter(tab.dataset.filter === 'books');
  area.onchange = book.onchange = search.oninput = render;
  search.onkeydown = event => {
    if (event.key === 'Enter' && !event.isComposing) {
      event.preventDefault();
      results.querySelector('.destination')?.click();
    }
  };
}
