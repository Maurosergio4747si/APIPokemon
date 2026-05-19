const pokemonGrid = document.querySelector('#pokemon-grid');
const statusMessage = document.querySelector('#status-message');
const searchForm = document.querySelector('#pokemon-search-form');
const searchInput = document.querySelector('#pokemon-search-input');
const resetSearchButton = document.querySelector('#reset-search-button');

const INITIAL_LIMIT = 12;
const fallbackImage =
  'https://raw.githubusercontent.com/PokeAPI/sprites/master/sprites/items/poke-ball.png';

const gameColors = new Map([
  ['firered', '#d43c32'],
  ['leafgreen', '#4f9b45'],
  ['emerald', '#2f9d75'],
  ['ruby', '#c73d56'],
  ['sapphire', '#3669c9'],
  ['diamond', '#6b8fcf'],
  ['pearl', '#d29ac2'],
  ['platinum', '#68707d'],
  ['heartgold', '#c39a2b'],
  ['soulsilver', '#7b8fa8'],
  ['black', '#20242c'],
  ['white', '#87919f'],
  ['x', '#3f73d8'],
  ['y', '#d84362']
]);

async function fetchJson(url) {
  const response = await fetch(url);

  if (!response.ok) {
    throw new Error(`Request failed with status ${response.status}`);
  }

  return response.json();
}

async function fetchPokemonDetails(idOrName) {
  return fetchJson(`/api/pokemon/${encodeURIComponent(idOrName)}`);
}

async function loadInitialPokemon() {
  setStatus('Carregando os primeiros Pokémon...');
  clearGrid();
  pokemonGrid.classList.remove('detail-mode');

  try {
    const list = await fetchJson(`/api/pokemon?limit=${INITIAL_LIMIT}`);
    const pokemonDetails = await Promise.all(
      list.results.map((pokemon) => fetchPokemonDetails(pokemon.name))
    );

    renderPokemonGrid(pokemonDetails);
    setStatus(`${pokemonDetails.length} Pokémon carregados.`);
  } catch (error) {
    showError('Não foi possível carregar a Pokédex agora.');
  }
}

async function searchPokemon(event) {
  event.preventDefault();

  const query = searchInput.value.trim().toLowerCase();

  if (!query) {
    loadInitialPokemon();
    return;
  }

  setStatus(`Buscando "${query}"...`);
  clearGrid();
  pokemonGrid.classList.add('detail-mode');

  try {
    const pokemon = await fetchPokemonDetails(query);
    renderPokemonGrid([pokemon], { detailed: true });

    const encounters = getArray(pokemon.encounters);
    const trivia = getArray(pokemon.trivia);
    const enrichmentLabel =
      encounters.length > 0 || trivia.length > 0
        ? ` ${encounters.length} location(s) e ${trivia.length} curiosidade(s) encontradas.`
        : ' Nenhum enriquecimento salvo ainda.';

    setStatus(`Resultado encontrado para "${query}".${enrichmentLabel}`);
  } catch (error) {
    pokemonGrid.classList.remove('detail-mode');
    showError(`Nenhum Pokémon encontrado para "${query}".`);
  }
}

function renderPokemonGrid(pokemonList, options = {}) {
  clearGrid();
  pokemonGrid.classList.toggle('detail-mode', Boolean(options.detailed));

  const fragment = document.createDocumentFragment();

  pokemonList.forEach((pokemon) => {
    fragment.appendChild(createPokemonCard(pokemon, options.detailed));
  });

  pokemonGrid.appendChild(fragment);
}

function createPokemonCard(pokemon, detailed = false) {
  const card = document.createElement('article');
  card.className = detailed
    ? 'pokemon-card pokemon-card-detail'
    : 'pokemon-card';

  const artworkColumn = document.createElement('div');
  artworkColumn.className = 'pokemon-artwork-column';

  const number = document.createElement('span');
  number.className = 'pokemon-number';
  number.textContent = `#${String(pokemon.id).padStart(4, '0')}`;

  const imageWrap = document.createElement('div');
  imageWrap.className = 'pokemon-image-wrap';

  const image = document.createElement('img');
  image.className = 'pokemon-image';
  image.src = pokemon.imageUrl || fallbackImage;
  image.alt = `${capitalize(pokemon.name)} official artwork`;
  image.loading = 'lazy';
  image.width = detailed ? 320 : 220;
  image.height = detailed ? 320 : 220;

  imageWrap.appendChild(image);
  artworkColumn.append(number, imageWrap);

  const contentColumn = document.createElement('div');
  contentColumn.className = detailed
    ? 'pokemon-detail-main'
    : 'pokemon-card-main';

  const name = document.createElement('h3');
  name.className = 'pokemon-name';
  name.textContent = formatPokemonName(pokemon.name);

  const typeList = createTypeList(pokemon);

  contentColumn.append(name, typeList);

  if (detailed) {
    const detailCopy = document.createElement('p');
    detailCopy.className = 'pokemon-detail-copy';
    detailCopy.textContent =
      'Dados oficiais da PokéAPI combinados com encontros e curiosidades salvos no MongoDB.';

    contentColumn.append(
      detailCopy,
      createStatsStrip(pokemon),
      createLocationsSection(getArray(pokemon.encounters)),
      createTriviaSection(getArray(pokemon.trivia))
    );
  }

  card.append(artworkColumn, contentColumn);

  return card;
}

function createTypeList(pokemon) {
  const typeList = document.createElement('ul');
  typeList.className = 'type-list';
  typeList.setAttribute('aria-label', `${pokemon.name} types`);

  getArray(pokemon.types).forEach((pokemonType) => {
    const typeItem = document.createElement('li');
    typeItem.className = `type-pill type-${pokemonType.name}`;
    typeItem.textContent = pokemonType.name;
    typeList.appendChild(typeItem);
  });

  return typeList;
}

function createStatsStrip(pokemon) {
  const stats = getArray(pokemon.stats).filter((stat) =>
    ['hp', 'attack', 'speed'].includes(stat.name)
  );
  const statStrip = document.createElement('dl');
  statStrip.className = 'stat-strip';

  stats.forEach((stat) => {
    const statChip = document.createElement('div');
    statChip.className = 'stat-chip';

    const statName = document.createElement('dt');
    statName.textContent = formatPokemonName(stat.name);

    const statValue = document.createElement('dd');
    statValue.textContent = stat.baseStat;

    statChip.append(statName, statValue);
    statStrip.appendChild(statChip);
  });

  return statStrip;
}

function createLocationsSection(encounters) {
  const section = createDetailSection(
    'Onde Encontrar (Locations)',
    encounters.length
  );

  if (encounters.length === 0) {
    section.appendChild(
      createEmptyMessage('Nenhuma location enriquecida foi cadastrada ainda.')
    );
    return section;
  }

  const list = document.createElement('ul');
  list.className = 'encounter-list';

  encounters.forEach((encounter) => {
    list.appendChild(createEncounterItem(encounter));
  });

  section.appendChild(list);
  return section;
}

function createEncounterItem(encounter) {
  const item = document.createElement('li');
  item.className = 'encounter-item';

  item.append(createRouteImage(encounter), createEncounterContent(encounter));

  return item;
}

function createRouteImage(encounter) {
  const wrap = document.createElement('div');
  wrap.className = 'route-image-wrap';

  if (!encounter.routeImage) {
    wrap.appendChild(createRouteImagePlaceholder());
    return wrap;
  }

  const image = document.createElement('img');
  image.className = 'route-image';
  image.src = encounter.routeImage;
  image.alt = `${encounter.locationName} route preview`;
  image.loading = 'lazy';
  image.addEventListener('error', () => {
    wrap.replaceChildren(createRouteImagePlaceholder());
  });

  wrap.appendChild(image);
  return wrap;
}

function createRouteImagePlaceholder() {
  const placeholder = document.createElement('span');
  placeholder.className = 'route-image-placeholder';
  placeholder.textContent = 'Imagem da rota não cadastrada';

  return placeholder;
}

function createEncounterContent(encounter) {
  const content = document.createElement('div');
  content.className = 'encounter-content';

  const heading = document.createElement('div');
  heading.className = 'encounter-heading';

  const gameTag = document.createElement('span');
  gameTag.className = 'game-tag';
  gameTag.textContent = encounter.game;
  gameTag.style.setProperty('--game-color', getGameColor(encounter.game));

  const chance = clampChance(encounter.chance);
  const chanceBadge = document.createElement('span');
  chanceBadge.className = 'chance-badge';
  chanceBadge.textContent = `${formatChance(chance)}% chance`;

  heading.append(gameTag, chanceBadge);

  const locationName = document.createElement('p');
  locationName.className = 'location-name';
  locationName.textContent = encounter.locationName;

  const method = document.createElement('p');
  method.className = 'encounter-method';
  method.textContent = encounter.encounterMethod;

  const chanceTrack = document.createElement('div');
  chanceTrack.className = 'chance-track';
  chanceTrack.setAttribute(
    'aria-label',
    `${formatChance(chance)}% encounter chance`
  );

  const chanceFill = document.createElement('div');
  chanceFill.className = 'chance-fill';
  chanceFill.style.width = `${chance}%`;

  chanceTrack.appendChild(chanceFill);
  content.append(heading, locationName, method, chanceTrack);

  return content;
}

function createTriviaSection(trivia) {
  const section = createDetailSection('Curiosidades (Trivia)', trivia.length);

  if (trivia.length === 0) {
    section.appendChild(
      createEmptyMessage('Nenhuma curiosidade enriquecida foi cadastrada ainda.')
    );
    return section;
  }

  const list = document.createElement('ul');
  list.className = 'trivia-list';

  trivia.forEach((text) => {
    const item = document.createElement('li');
    item.className = 'trivia-note';
    item.textContent = text;
    list.appendChild(item);
  });

  section.appendChild(list);
  return section;
}

function createDetailSection(title, count) {
  const section = document.createElement('section');
  section.className = 'detail-section';

  const heading = document.createElement('div');
  heading.className = 'detail-section-title';

  const headingText = document.createElement('h4');
  headingText.textContent = title;

  const countBadge = document.createElement('span');
  countBadge.className = 'detail-count';
  countBadge.textContent = String(count);

  heading.append(headingText, countBadge);
  section.appendChild(heading);

  return section;
}

function createEmptyMessage(message) {
  const paragraph = document.createElement('p');
  paragraph.className = 'detail-empty';
  paragraph.textContent = message;

  return paragraph;
}

function clearGrid() {
  pokemonGrid.replaceChildren();
}

function setStatus(message) {
  statusMessage.textContent = message;
  statusMessage.classList.remove('error');
}

function showError(message) {
  statusMessage.textContent = message;
  statusMessage.classList.add('error');
}

function formatPokemonName(name) {
  return name
    .split('-')
    .map((part) => capitalize(part))
    .join(' ');
}

function capitalize(value) {
  return value.charAt(0).toUpperCase() + value.slice(1);
}

function getArray(value) {
  return Array.isArray(value) ? value : [];
}

function clampChance(value) {
  const chance = Number(value);

  if (!Number.isFinite(chance)) {
    return 0;
  }

  return Math.min(100, Math.max(0, chance));
}

function formatChance(value) {
  return Number.isInteger(value) ? String(value) : value.toFixed(1);
}

function getGameColor(game) {
  const normalizedGame = String(game).toLowerCase().replace(/[^a-z0-9]/g, '');

  return gameColors.get(normalizedGame) ?? '#2a75bb';
}

searchForm.addEventListener('submit', searchPokemon);

resetSearchButton.addEventListener('click', () => {
  searchInput.value = '';
  searchInput.focus();
  loadInitialPokemon();
});

loadInitialPokemon();
