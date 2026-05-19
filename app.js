/*
  Koh-Lanta / Survivor Social Simulator
  -------------------------------------
  Jeu volontairement simple (HTML/CSS/JS vanilla) mais centré sur une simulation sociale riche :
  relations individuelles, alliances instables, votes contextualisés, twists, jury final et sauvegarde locale.
*/
const STORAGE_KEY = 'koh-lanta-social-simulator-v2';
const TEAM_ONE = 'team1';
const TEAM_TWO = 'team2';

const statDefs = [
  ['strength', 'Force physique'], ['endurance', 'Endurance'], ['intelligence', 'Intelligence'], ['social', 'Sociabilité'],
  ['strategy', 'Stratégie'], ['loyalty', 'Loyauté'], ['aggression', 'Agressivité'], ['courage', 'Courage'],
  ['mental', 'Mental'], ['discretion', 'Discrétion'], ['hypocrisy', 'Hypocrisie'], ['humor', 'Humour'],
  ['patience', 'Patience'], ['leadership', 'Leadership'], ['laziness', 'Flemme'], ['susceptibility', 'Susceptibilité'],
  ['lying', 'Capacité à mentir'], ['manipulation', 'Capacité à manipuler'], ['stress', 'Gestion du stress'], ['naturalPopularity', 'Popularité naturelle']
];
const traits = ['manipulateur', 'leader naturel', 'paresseux', 'explosif', 'faux gentil', 'stratège', 'très honnête', 'solitaire', 'dragueur', 'paranoïaque', 'courageux', 'hypocrite', 'grande gueule', 'calme', 'imprévisible', 'sensible', 'compétiteur', 'suiveur', 'rancunier', 'arrogant', 'sociable', 'discret'];
const personalities = ['solaire', 'calculateur', 'râleur', 'leader naturel', 'hyper discret', 'drama queen', 'protecteur', 'farceur', 'susceptible', 'zen mais dangereux', 'stratège froid', 'cœur sur la main'];
const jobs = ['coach sportif', 'infirmière', 'professeur', 'commercial', 'pêcheur', 'étudiante', 'restauratrice', 'ingénieur', 'agricultrice', 'pompier', 'comédienne', 'artisan'];
const firstNames = ['Maël', 'Inès', 'Bastien', 'Lina', 'Nora', 'Hugo', 'Samira', 'Eliott', 'Chloé', 'Romain', 'Jade', 'Noé', 'Camille', 'Yanis', 'Lou', 'Axel', 'Maya', 'Sacha', 'Iris', 'Tom', 'Leïla', 'Nino', 'Aya', 'Maxime'];
const lastNames = ['Moreau', 'Diallo', 'Bernard', 'Lemoine', 'Rossi', 'Nguyen', 'Petit', 'Garcia', 'Leroy', 'Boucher', 'Lopez', 'Fontaine'];
const quotes = ['Je suis venu pour gagner, pas pour bronzer.', 'La faim révèle les vrais visages.', 'Je pardonne, mais je note tout.', 'Un totem, ça se mérite.', 'Je suis discret, pas naïf.', 'Sur l’île, le sourire est une arme.'];

const dom = {
  setupScreen: document.querySelector('#setupScreen'), gameScreen: document.querySelector('#gameScreen'), saveState: document.querySelector('#saveState'), resumeBtn: document.querySelector('#resumeBtn'), resetSaveBtn: document.querySelector('#resetSaveBtn'),
  candidateCount: document.querySelector('#candidateCount'), teamOneName: document.querySelector('#teamOneName'), teamOneColor: document.querySelector('#teamOneColor'), teamTwoName: document.querySelector('#teamTwoName'), teamTwoColor: document.querySelector('#teamTwoColor'), survivalDifficulty: document.querySelector('#survivalDifficulty'), eventFrequency: document.querySelector('#eventFrequency'), disputeFrequency: document.querySelector('#disputeFrequency'), twistFrequency: document.querySelector('#twistFrequency'),
  randomRosterBtn: document.querySelector('#randomRosterBtn'), addCandidateBtn: document.querySelector('#addCandidateBtn'), balanceTeamsBtn: document.querySelector('#balanceTeamsBtn'), startSeasonBtn: document.querySelector('#startSeasonBtn'), saveCastingBtn: document.querySelector('#saveCastingBtn'), restartSeasonBtn: document.querySelector('#restartSeasonBtn'), rosterEditor: document.querySelector('#rosterEditor'), rosterCount: document.querySelector('#rosterCount'),
  dayCount: document.querySelector('#dayCount'), phaseName: document.querySelector('#phaseName'), aliveCount: document.querySelector('#aliveCount'), juryCount: document.querySelector('#juryCount'), lastOut: document.querySelector('#lastOut'),
  teamOnePanel: document.querySelector('#teamOnePanel'), teamTwoPanel: document.querySelector('#teamTwoPanel'), teamOneTitle: document.querySelector('#teamOneTitle'), teamTwoTitle: document.querySelector('#teamTwoTitle'), teamOnePower: document.querySelector('#teamOnePower'), teamTwoPower: document.querySelector('#teamTwoPower'), teamOneList: document.querySelector('#teamOneList'), teamTwoList: document.querySelector('#teamTwoList'),
  eventTitle: document.querySelector('#eventTitle'), nextBtn: document.querySelector('#nextBtn'), nextDayBtn: document.querySelector('#nextDayBtn'), backSetupBtn: document.querySelector('#backSetupBtn'), eventsTab: document.querySelector('#eventsTab'), alliancesTab: document.querySelector('#alliancesTab'), relationsTab: document.querySelector('#relationsTab'), statsTab: document.querySelector('#statsTab'), cardTemplate: document.querySelector('#candidateCardTemplate')
};

let state = defaultState();

function defaultState() {
  return {
    screen: 'setup', day: 1, step: 0, phase: 'setup', merged: false, pendingCouncilTeam: null, immuneId: null, hiddenIdolId: null, lastOut: '—', recentTypes: [],
    daily: { injuries: 0 },
    dayPlan: [],
    config: { teamOneName: 'Rouges', teamTwoName: 'Jaunes', teamOneColor: '#ff4d5d', teamTwoColor: '#ffd166', survivalDifficulty: 1, eventFrequency: 1, disputeFrequency: 1, twistFrequency: 1 },
    roster: [], candidates: [], alliances: [], eliminated: [], jury: [], eventLog: [], voteHistory: [], allianceHistory: [], episodes: [], moments: [], stats: { blindsides: 0, betrayals: 0, challenges: 0, twists: 0 }
  };
}
const rand = (min, max) => Math.floor(Math.random() * (max - min + 1)) + min;
const sample = items => items[Math.floor(Math.random() * items.length)];
const clamp = (value, min = 1, max = 10) => Math.max(min, Math.min(max, Math.round(value)));
const uid = () => `${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 9)}`;
const esc = value => String(value ?? '').replace(/[&<>'"]/g, char => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', "'": '&#39;', '"': '&quot;' }[char]));
const shuffle = items => [...items].sort(() => Math.random() - 0.5);
const statLabel = key => statDefs.find(([id]) => id === key)?.[1] || key;

function randomStats() {
  return Object.fromEntries(statDefs.map(([key]) => [key, rand(3, 9)]));
}
function makeRosterCandidate(index = state.roster.length) {
  const sex = Math.random() > 0.5 ? 'Femme' : 'Homme';
  const firstName = firstNames[index % firstNames.length];
  return { id: uid(), firstName, lastName: sample(lastNames), age: rand(19, 58), sex, photo: '', job: sample(jobs), description: `${firstName} promet une aventure intense et jure qu'il ou elle “ne fera pas de stratégie trop tôt”.`, personality: sample(personalities), quote: sample(quotes), team: index % 2 ? TEAM_TWO : TEAM_ONE, stats: randomStats(), traits: shuffle(traits).slice(0, rand(2, 4)) };
}
function candidateName(candidate) { return `${candidate.firstName} ${candidate.lastName}`.trim(); }
function alive(team = null) { return state.candidates.filter(c => c.status === 'active' && (!team || c.team === team)); }
function activeOrJury() { return [...state.candidates, ...state.eliminated]; }
function getCandidate(id) { return [...state.candidates, ...state.eliminated].find(c => c.id === id); }
function teamName(team) { return team === TEAM_ONE ? state.config.teamOneName : state.config.teamTwoName; }
function teamColor(team) { return team === TEAM_ONE ? state.config.teamOneColor : state.config.teamTwoColor; }
function relation(a, b) { return a.relations?.[b.id] || { trust: 5, hate: 0, admiration: 5, fear: 0, jealousy: 0, suspicion: 2 }; }
function changeRelation(a, b, delta) {
  if (!a || !b || a.id === b.id) return;
  a.relations[b.id] ||= { trust: 5, hate: 0, admiration: 5, fear: 0, jealousy: 0, suspicion: 2 };
  Object.entries(delta).forEach(([key, value]) => { a.relations[b.id][key] = clamp((a.relations[b.id][key] || 0) + value, 0, 10); });
}
function stat(candidate, key) { return candidate.stats[key] || 5; }
function hasTrait(candidate, trait) { return candidate.traits.includes(trait); }
function socialScore(candidate) { return stat(candidate, 'social') + stat(candidate, 'naturalPopularity') + stat(candidate, 'humor') - stat(candidate, 'aggression') * 0.35 - stat(candidate, 'susceptibility') * 0.2; }
function strategyScore(candidate) { return stat(candidate, 'strategy') + stat(candidate, 'manipulation') + stat(candidate, 'lying') + stat(candidate, 'intelligence') + (hasTrait(candidate, 'stratège') ? 3 : 0); }
function physicalScore(candidate) { return stat(candidate, 'strength') + stat(candidate, 'endurance') + stat(candidate, 'courage') + stat(candidate, 'mental') - stat(candidate, 'laziness') * 0.6 - candidate.fatigue * 0.35 - candidate.hunger * 0.35; }
function updateDerived(candidate) {
  candidate.mood = clamp(candidate.mood, 0, 10);
  candidate.fatigue = clamp(candidate.fatigue, 0, 10);
  candidate.hunger = clamp(candidate.hunger, 0, 10);
  candidate.popularity = clamp((socialScore(candidate) + candidate.mood - candidate.hunger * .35) / 2, 0, 10);
  candidate.threat = clamp((physicalScore(candidate) * .35 + strategyScore(candidate) * .38 + candidate.popularity * .9 + stat(candidate, 'leadership')) / 2.5, 0, 10);
}
function normalizeAll() { state.candidates.forEach(updateDerived); }

function save() {
  try { localStorage.setItem(STORAGE_KEY, JSON.stringify(state)); dom.saveState.textContent = `Sauvegardé à ${new Date().toLocaleTimeString('fr-FR', { hour: '2-digit', minute: '2-digit' })}`; } catch { dom.saveState.textContent = 'Sauvegarde impossible'; }
}
function load() {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return false;
    state = { ...defaultState(), ...JSON.parse(raw) };
    state.daily ||= { injuries: 0 };
    state.dayPlan ||= [];
    dom.saveState.textContent = 'Sauvegarde chargée';
    return true;
  } catch { return false; }
}

function syncConfigFromInputs() {
  state.config = { teamOneName: dom.teamOneName.value || 'Rouges', teamTwoName: dom.teamTwoName.value || 'Jaunes', teamOneColor: dom.teamOneColor.value, teamTwoColor: dom.teamTwoColor.value, survivalDifficulty: Number(dom.survivalDifficulty.value), eventFrequency: Number(dom.eventFrequency.value), disputeFrequency: Number(dom.disputeFrequency.value), twistFrequency: Number(dom.twistFrequency.value) };
}
function syncInputsFromConfig() {
  dom.candidateCount.value = Math.max(6, state.roster.length || 14);
  dom.teamOneName.value = state.config.teamOneName; dom.teamTwoName.value = state.config.teamTwoName;
  dom.teamOneColor.value = state.config.teamOneColor; dom.teamTwoColor.value = state.config.teamTwoColor;
  dom.survivalDifficulty.value = String(state.config.survivalDifficulty); dom.eventFrequency.value = String(state.config.eventFrequency); dom.disputeFrequency.value = String(state.config.disputeFrequency); dom.twistFrequency.value = String(state.config.twistFrequency);
}

function ensureRosterSize(size = Number(dom.candidateCount.value) || 14) {
  while (state.roster.length < size) state.roster.push(makeRosterCandidate(state.roster.length));
  while (state.roster.length > size && state.roster.length > 6) state.roster.pop();
}
function renderRoster() {
  syncInputsFromConfig();
  dom.rosterCount.textContent = `${state.roster.length} candidat${state.roster.length > 1 ? 's' : ''}`;
  dom.rosterEditor.innerHTML = state.roster.map((c, index) => `
    <article class="editor-card" data-id="${c.id}">
      <div class="editor-head"><strong>#${index + 1} ${esc(candidateName(c))}</strong><button class="ghost remove-candidate" type="button">Supprimer</button></div>
      <div class="editor-grid">
        <label>Prénom<input data-field="firstName" value="${esc(c.firstName)}"></label>
        <label>Nom<input data-field="lastName" value="${esc(c.lastName)}"></label>
        <label>Âge<input data-field="age" type="number" min="18" max="80" value="${c.age}"></label>
        <label>Sexe<select data-field="sex"><option ${c.sex === 'Femme' ? 'selected' : ''}>Femme</option><option ${c.sex === 'Homme' ? 'selected' : ''}>Homme</option><option ${c.sex === 'Non-binaire' ? 'selected' : ''}>Non-binaire</option></select></label>
        <label>Métier<input data-field="job" value="${esc(c.job)}"></label>
        <label>Personnalité<input data-field="personality" value="${esc(c.personality)}"></label>
        <label>Équipe<select data-field="team"><option value="${TEAM_ONE}" ${c.team === TEAM_ONE ? 'selected' : ''}>${esc(state.config.teamOneName)}</option><option value="${TEAM_TWO}" ${c.team === TEAM_TWO ? 'selected' : ''}>${esc(state.config.teamTwoName)}</option></select></label>
        <label>Photo URL<input data-field="photo" placeholder="optionnel" value="${esc(c.photo)}"></label>
        <label class="wide">Phrase culte<input data-field="quote" value="${esc(c.quote)}"></label>
        <label class="wide">Description<textarea data-field="description">${esc(c.description)}</textarea></label>
      </div>
      <div class="stat-editor">${statDefs.map(([key, label]) => `<label>${label} <strong>${c.stats[key]}</strong><input type="range" min="1" max="10" value="${c.stats[key]}" data-stat="${key}"></label>`).join('')}</div>
      <div class="trait-picker">${traits.map(trait => `<label><input type="checkbox" data-trait="${trait}" ${c.traits.includes(trait) ? 'checked' : ''}>${trait}</label>`).join('')}</div>
    </article>`).join('');
}
function updateRosterFromEditor(event) {
  const card = event.target.closest('.editor-card');
  if (!card) return;
  const candidate = state.roster.find(c => c.id === card.dataset.id);
  if (!candidate) return;
  if (event.target.dataset.field) candidate[event.target.dataset.field] = event.target.type === 'number' ? Number(event.target.value) : event.target.value;
  if (event.target.dataset.stat) {
    candidate.stats[event.target.dataset.stat] = Number(event.target.value);
    event.target.previousElementSibling.textContent = event.target.value;
  }
  if (event.target.dataset.trait) candidate.traits = [...card.querySelectorAll('[data-trait]:checked')].map(input => input.dataset.trait);
  syncConfigFromInputs(); save();
}
function balanceTeams() { state.roster.forEach((c, index) => { c.team = index % 2 ? TEAM_TWO : TEAM_ONE; }); renderRoster(); save(); }

function startSeason() {
  syncConfigFromInputs();
  if (state.roster.length < 6) ensureRosterSize(6);
  state.screen = 'game'; state.day = 1; state.step = 0; state.phase = 'camp'; state.merged = false; state.pendingCouncilTeam = null; state.immuneId = null; state.hiddenIdolId = null; state.lastOut = '—'; state.recentTypes = [];
  state.daily = { injuries: 0 };
  state.dayPlan = [];
  state.alliances = []; state.eliminated = []; state.jury = []; state.eventLog = []; state.voteHistory = []; state.allianceHistory = []; state.episodes = []; state.moments = []; state.stats = { blindsides: 0, betrayals: 0, challenges: 0, twists: 0 };
  state.candidates = state.roster.map(r => ({ ...structuredClone(r), status: 'active', placement: null, mood: rand(5, 8), fatigue: rand(1, 3), hunger: rand(1, 3), injured: 0, threat: 5, popularity: 5, idols: 0, votesAgainst: 0, votesCast: 0, relations: {}, confessionals: [] }));
  state.candidates.forEach(a => state.candidates.forEach(b => { if (a.id !== b.id) a.relations[b.id] = initialRelation(a, b); }));
  normalizeAll();
  logEvent('Départ de la saison', 'social', `${state.candidates.length} aventuriers arrivent sur la plage. Les caméras sentent déjà la faim, les promesses intenables et les alliances “pas stratégiques”.`, [`Équipes : ${state.config.teamOneName} contre ${state.config.teamTwoName}.`, 'Sauvegarde automatique activée.']);
  renderAll(); save();
}
function initialRelation(a, b) {
  const sameTeam = a.team === b.team;
  return { trust: clamp(4 + (sameTeam ? 1 : 0) + (stat(a, 'social') + stat(b, 'social')) / 8 - Math.abs(stat(a, 'aggression') - stat(b, 'patience')) / 6, 0, 10), hate: clamp((stat(a, 'susceptibility') + stat(b, 'aggression')) / 6 - (sameTeam ? 1 : 0), 0, 10), admiration: clamp((stat(b, 'leadership') + stat(b, 'courage') + stat(b, 'humor')) / 4, 0, 10), fear: clamp((stat(b, 'aggression') + stat(b, 'manipulation')) / 5, 0, 10), jealousy: clamp((stat(b, 'naturalPopularity') + stat(b, 'strength')) / 6, 0, 10), suspicion: clamp((stat(b, 'strategy') + stat(b, 'lying') + stat(b, 'hypocrisy')) / 5, 0, 10) };
}

function logEvent(title, type, body, details = [], important = false) {
  const entry = { id: uid(), day: state.day, step: state.step, title, type, body, details, important };
  state.eventLog.unshift(entry);
  if (important) state.moments.unshift(entry);
  dom.eventTitle.textContent = title;
}
function pickParticipants(count = 2, pool = alive()) { return shuffle(pool).slice(0, Math.min(count, pool.length)); }

function sameTribe(a, b) {
  if (!a || !b) return false;
  return a.team === b.team;
}
function socialPhaseIntensity() {
  if (state.day <= 2) return 0.45;
  if (state.day <= 5) return 0.72;
  return 1;
}
function localPool(preferredTeam = null) {
  if (state.merged) return alive();
  if (preferredTeam) return alive(preferredTeam);
  return alive(sample([TEAM_ONE, TEAM_TWO]));
}
function rememberType(type) { state.recentTypes.unshift(type); state.recentTypes = state.recentTypes.slice(0, 5); }

const socialEvents = [
  { key: 'discussion calme', title: 'Discussion calme au bord de l’eau', text: (a,b)=>`${candidateName(a)} et ${candidateName(b)} parlent famille et fatigue. Rien d’explosif, mais la confiance monte doucement.`, effect: (a,b)=>{ changeRelation(a,b,{trust:1,admiration:1,suspicion:-1}); changeRelation(b,a,{trust:1,admiration:1,suspicion:-1}); a.mood++; b.mood++; } },
  { key: 'amitié', title: 'Amitié inattendue', text: (a,b)=>`${candidateName(a)} et ${candidateName(b)} se découvrent un humour compatible. Le camp trouve ça mignon, donc stratégiquement dangereux.`, effect: (a,b)=>{ changeRelation(a,b,{trust:2,admiration:1}); changeRelation(b,a,{trust:2,admiration:1}); a.popularity++; b.popularity++; } },
  { key: 'énorme dispute', minDay: 3, title: 'Énorme dispute sur le camp', text: (a,b)=>`${candidateName(a)} accuse ${candidateName(b)} de parler trop fort, trop longtemps, trop près du riz. L’île entière respire moins fort.`, effect: (a,b)=>{ changeRelation(a,b,{hate:3,trust:-2,suspicion:1}); changeRelation(b,a,{hate:3,trust:-2,fear:1}); a.mood-=2; b.mood-=2; } },
  { key: 'insulte', minDay: 2, title: 'Un candidat se sent insulté', text: (a,b)=>`${candidateName(b)} prend une blague de ${candidateName(a)} comme une attaque personnelle. La susceptibilité vient d’entrer dans le chat.`, effect: (a,b)=>{ changeRelation(b,a,{hate:2,trust:-2}); b.mood-=2; } },
  { key: 'isolement', title: 'Isolement inquiétant', text: a=>`${candidateName(a)} s’isole et regarde la mer comme si elle avait voté contre lui. Le groupe commence à se poser des questions.`, effect: a=>{ a.mood-=2; a.threat--; alive(a.team).forEach(o=>changeRelation(o,a,{suspicion:1,trust:-1})); } },
  { key: 'fou rire', title: 'Fou rire collectif', text: a=>`${candidateName(a)} rate totalement une imitation du présentateur. C’est mauvais, donc hilarant.`, effect: a=>{ alive(a.team).forEach(o=>{ o.mood++; changeRelation(o,a,{admiration:1,hate:-1}); }); } },
  { key: 'nourriture', minDay: 2, title: 'Embrouille pour la nourriture', text: (a,b)=>`${candidateName(a)} pense que ${candidateName(b)} a pris “un grain de riz de trop”. La production zoome sur les regards.`, effect: (a,b)=>{ changeRelation(a,b,{hate:2,trust:-1}); changeRelation(b,a,{hate:1}); a.hunger++; b.hunger++; } },
  { key: 'crise émotionnelle', title: 'Crise émotionnelle', text: a=>`${candidateName(a)} craque devant le feu. Même les stratèges baissent la voix pendant vingt secondes.`, effect: a=>{ a.mood-=2; alive(a.team).forEach(o=>changeRelation(o,a,{admiration:1,suspicion:-1})); } },
  { key: 'jalousie', title: 'Jalousie sociale', text: (a,b)=>`${candidateName(a)} supporte mal que ${candidateName(b)} soit apprécié sans rien faire. C’est injuste, donc très Koh-Lanta.`, effect: (a,b)=>{ changeRelation(a,b,{jealousy:3,suspicion:1,trust:-1}); } },
  { key: 'faux pardon', title: 'Faux pardon parfaitement joué', text: (a,b)=>`${candidateName(a)} pardonne à ${candidateName(b)} avec une voix douce et des yeux de tribunal. Personne n’y croit vraiment.`, effect: (a,b)=>{ const rel = relation(a,b); if (rel.hate < 2) { changeRelation(a,b,{trust:1,suspicion:-1}); changeRelation(b,a,{trust:1}); a.mood++; b.mood++; return; } changeRelation(a,b,{trust:-1,suspicion:2,hate:-1}); changeRelation(b,a,{suspicion:1}); } }
];
const survivalEvents = [
  { key: 'feu éteint', title: 'Le feu s’éteint', text: a=>`${candidateName(a)} devait surveiller le feu. Le feu a choisi l’élimination volontaire.`, effect: a=>{ alive(a.team).forEach(c=>{ c.hunger++; c.fatigue++; c.mood--; changeRelation(c,a,{hate:1,trust:-1}); }); } },
  { key: 'pêche réussie', title: 'Pêche réussie', text: a=>`${candidateName(a)} ramène du poisson et devient instantanément “indispensable” selon trois personnes affamées.`, effect: a=>{ alive(a.team).forEach(c=>{ c.hunger-=2; c.mood++; changeRelation(c,a,{admiration:2,trust:1}); }); a.threat++; } },
  { key: 'tempête', title: 'Tempête nocturne', text: ()=>`Une tempête retourne le camp. Les cabanes tiennent à peu près autant que les promesses d’alliance.`, effect: ()=>{ alive().forEach(c=>{ c.fatigue+=2*state.config.survivalDifficulty; c.mood--; }); } },
  { key: 'blessure légère', title: 'Blessure légère', text: a=>`${candidateName(a)} se blesse légèrement en voulant prouver qu’un bambou se négocie avec autorité.`, effect: a=>{ if ((state.daily?.injuries||0) >= 1 || Math.random() < 0.55) { a.fatigue++; a.mood--; return; } state.daily.injuries = (state.daily?.injuries||0)+1; a.injured=1; a.fatigue+=2; a.mood--; } },
  { key: 'blessure grave', minDay: 4, title: 'Blessure grave', text: a=>`${candidateName(a)} prend un vrai coup dur. Le médecin parle, le camp calcule, la musique devient dramatique.`, effect: a=>{ if ((state.daily?.injuries||0) >= 1 || Math.random() < 0.75) { a.fatigue+=2; a.mood--; return; } state.daily.injuries = (state.daily?.injuries||0)+1; a.injured=2; a.fatigue+=4; a.mood-=2; a.threat-=2; } },
  { key: 'faim extrême', title: 'Faim extrême', text: ()=>`La faim rend tout le monde philosophe, c’est-à-dire insupportable.`, effect: ()=>{ alive().forEach(c=>{ c.hunger+=2*state.config.survivalDifficulty; c.stats.patience = clamp(stat(c,'patience') - 1); c.mood--; }); } },
  { key: 'abandon possible', title: 'Abandon possible', text: a=>`${candidateName(a)} évoque l’abandon. Certains consolent, d’autres voient une place en plus au conseil.`, effect: a=>{ a.mood-=3; a.fatigue+=2; alive(a.team).forEach(o=>changeRelation(o,a,{admiration:-1,suspicion:1})); if (a.mood <= 1 && stat(a,'mental') < 4 && Math.random()<.25) eliminate(a, 'abandon médical/mental'); } },
  { key: 'pluie', title: 'Pluie interminable', text: ()=>`Il pleut tellement que même les alliances cherchent un abri.`, effect: ()=>{ alive().forEach(c=>{ c.fatigue++; c.mood--; }); } }
];
const strategyEvents = [
  { key: 'plan leader', title: 'Plan contre un leader', text: (a,b)=>`${candidateName(a)} lance discrètement un plan contre ${candidateName(b)}, jugé trop leader, trop visible, trop “présentateur compatible”.`, effect: (a,b)=>{ changeRelation(a,b,{suspicion:2,trust:-1}); b.threat+=2; } },
  { key: 'faux plan', title: 'Faux plan stratégique', text: (a,b)=>`${candidateName(a)} vend un faux plan à ${candidateName(b)} pour tester sa discrétion. C’est mesquin, donc efficace.`, effect: (a,b)=>{ changeRelation(a,b,{suspicion:1}); changeRelation(b,a,{trust: stat(a,'lying')>6?1:-2,suspicion:2}); a.threat++; } },
  { key: 'paranoïa', title: 'Paranoïa au camp', text: a=>`${candidateName(a)} voit des plans partout, y compris dans la disposition des noix de coco.`, effect: a=>{ Object.keys(a.relations).forEach(id=>changeRelation(a,getCandidate(id),{suspicion:1,trust:-1})); a.mood--; } },
  { key: 'manipulation réussie', title: 'Manipulation réussie', text: (a,b)=>`${candidateName(a)} réussit à convaincre ${candidateName(b)} que son idée venait de lui. C’est du théâtre social de qualité.`, effect: (a,b)=>{ changeRelation(b,a,{trust:1,admiration:1}); changeRelation(a,b,{trust:1}); a.threat+=2; } },
  { key: 'manipulation ratée', title: 'Manipulation ratée', text: (a,b)=>`${candidateName(a)} tente de manipuler ${candidateName(b)}, mais oublie deux versions de son mensonge en route.`, effect: (a,b)=>{ changeRelation(b,a,{suspicion:3,trust:-2}); a.threat++; } },
  { key: 'menace détectée', title: 'Menace détectée', text: a=>`${candidateName(a)} est désormais cité comme “gros client”. Traduction : cible commune avec compliments.`, effect: a=>{ a.threat+=2; alive().forEach(o=>{ if(o.id!==a.id) changeRelation(o,a,{fear:1,jealousy:1}); }); } },
  { key: 'alliance secrète', title: 'Alliance secrète', text: (a,b)=>`${candidateName(a)} et ${candidateName(b)} créent un pacte caché “jusqu’à la réunification”, donc probablement jusqu’à demain.`, effect: (a,b)=>createAlliance([a,b], true) },
  { key: 'stratégie révélée', title: 'Stratégie révélée', text: a=>`Une phrase de ${candidateName(a)} sort du mauvais buisson au mauvais moment. Son jeu devient soudain très visible.`, effect: a=>{ a.threat+=2; alive().forEach(o=>changeRelation(o,a,{suspicion:2,trust:-1})); } }
];

function proceduralEvent() {
  normalizeAll();
  const twistChance = 0.055 * state.config.twistFrequency;
  if (Math.random() < twistChance && alive().length > 6) return twistEvent();
  const challengeInterval = Math.max(5, Math.round(8 / state.config.eventFrequency));
  const challengeDue = state.step > 0 && state.step % challengeInterval === 0;
  if (challengeDue) return challengeEvent(state.step % 14 === 0 ? 'immunity' : 'comfort');
  const roll = Math.random();
  const disputeBias = 0.2 * state.config.disputeFrequency * socialPhaseIntensity();
  const localTeam = state.merged ? null : sample([TEAM_ONE, TEAM_TWO]);
  if (roll < disputeBias) return runTemplate(sample(socialEvents.filter(e => ['énorme dispute','insulte','nourriture','jalousie','faux pardon'].includes(e.key))), 'social', localPool(localTeam));
  if (roll < 0.42) return runTemplate(sample(strategyEvents), 'strategy', localPool(localTeam));
  if (roll < 0.68) return runTemplate(sample(survivalEvents), 'survival', localPool(localTeam));
  return runTemplate(sample(socialEvents), 'social', localPool(localTeam));
}
function runTemplate(template, type, pool = null) {
  if (state.recentTypes.includes(template.key) && Math.random() < .55) return proceduralEvent();
  if (template.minDay && state.day < template.minDay) return proceduralEvent();
  rememberType(template.key);
  const count = template.text.length >= 2 ? 2 : 1;
  const participants = pickParticipants(count, pool || localPool());
  if (!participants.length) return;
  if (!state.merged && participants.length >= 2 && !sameTribe(participants[0], participants[1])) return proceduralEvent();
  template.effect(...participants);
  normalizeAll();
  const detail = participants.map(p => `${candidateName(p)} : humeur ${p.mood}/10, fatigue ${p.fatigue}/10, faim ${p.hunger}/10, menace ${p.threat}/10.`);
  const flavor = sample(['Les regards changent immédiatement.', 'Le camp réagit en silence.', 'La tension monte d\'un cran.', 'Tout le monde fait semblant que tout va bien.']);
  logEvent(template.title, type, `${template.text(...participants)} ${flavor}`, detail, ['énorme dispute','trahison','blessure grave','abandon possible','menace détectée'].includes(template.key));
}
function createAlliance(members = pickParticipants(rand(2, 4), alive(state.merged ? null : sample([TEAM_ONE, TEAM_TWO]))), secret = false) {
  members = members.filter(Boolean);
  if (members.length < 2) return;
  const trust = clamp(members.reduce((sum, m) => sum + stat(m, 'loyalty') + stat(m, 'social'), 0) / (members.length * 2), 0, 10);
  const alliance = { id: uid(), name: `${secret ? 'Pacte secret' : 'Alliance'} ${sample(['Coco', 'Bambou', 'Requins', 'Totem', 'Machette', 'Sourires', 'Chaos'])}`, members: members.map(m => m.id), trust, secret, fake: members.some(m => stat(m,'hypocrisy') + stat(m,'lying') > 15) && Math.random() < .35, active: true, createdDay: state.day };
  state.alliances.push(alliance);
  state.allianceHistory.unshift({ day: state.day, text: `${alliance.name} créée avec ${members.map(candidateName).join(', ')}` });
  members.forEach(a => members.forEach(b => { if (a.id !== b.id) changeRelation(a,b,{trust:2,admiration:1,suspicion: alliance.fake ? 1 : -1}); }));
  logEvent(`${alliance.name} se forme`, 'strategy', `${members.map(candidateName).join(', ')} jurent une fidélité ${alliance.fake ? 'qui sonne étonnamment fausse' : 'presque crédible'}.`, [`Confiance : ${trust}/10.`, secret ? 'Alliance secrète.' : 'Alliance visible dans le panneau Alliances.'], true);
}
function allianceOf(candidate) { return state.alliances.find(a => a.active && a.members.includes(candidate.id)); }
function allianceNameFor(candidate) { return allianceOf(candidate)?.name || 'aucune alliance'; }

function challengeEvent(kind) {
  state.stats.challenges++;
  const challenge = sample([
    ['parcours physique', ['strength','endurance','courage']], ['équilibre', ['patience','mental','endurance']], ['puzzle', ['intelligence','strategy','stress']], ['mémoire', ['intelligence','mental','patience']], ['coopération', ['social','leadership','patience']], ['endurance pure', ['endurance','mental','courage']]
  ]);
  if (state.merged || alive(TEAM_ONE).length < 2 || alive(TEAM_TWO).length < 2) return individualChallenge(kind, challenge);
  const scoreTeam = team => alive(team).reduce((sum, c) => sum + challenge[1].reduce((s, key) => s + stat(c,key), 0) + c.mood - c.fatigue - c.hunger + rand(-3, 3), 0) / Math.max(1, alive(team).length);
  const s1 = scoreTeam(TEAM_ONE), s2 = scoreTeam(TEAM_TWO), winnerTeam = s1 >= s2 ? TEAM_ONE : TEAM_TWO, loserTeam = winnerTeam === TEAM_ONE ? TEAM_TWO : TEAM_ONE;
  alive(winnerTeam).forEach(c=>{ c.mood+=2; c.fatigue++; }); alive(loserTeam).forEach(c=>{ c.mood-=2; c.fatigue+=2; });
  if (kind === 'immunity') state.pendingCouncilTeam = loserTeam;
  logEvent(`Épreuve ${kind === 'immunity' ? 'd’immunité' : 'de confort'} : ${teamName(winnerTeam)} gagnent`, 'challenge', `${teamName(winnerTeam)} remportent l’épreuve de ${challenge[0]} (${Math.round(s1)} contre ${Math.round(s2)}). ${kind === 'immunity' ? `${teamName(loserTeam)} iront au conseil.` : 'La récompense apaise brièvement les estomacs et gonfle les ego.'}`, [`Réactions : célébrations côté ${teamName(winnerTeam)}, frustration côté ${teamName(loserTeam)}.`, kind === 'immunity' ? 'Conseil au prochain événement.' : 'Pas de conseil cette fois.'], true);
}
function individualChallenge(kind, challenge) {
  const ranked = alive().map(c => ({ c, score: challenge[1].reduce((s, key) => s + stat(c,key), 0) + c.mood - c.fatigue + rand(-4, 5) })).sort((a,b)=>b.score-a.score);
  const winner = ranked[0].c;
  winner.mood += 2; winner.threat += 1;
  if (kind === 'immunity') { state.immuneId = winner.id; state.pendingCouncilTeam = 'merged'; }
  logEvent(`Épreuve individuelle : ${candidateName(winner)} brille`, 'challenge', `${candidateName(winner)} gagne l’épreuve de ${challenge[0]}. ${kind === 'immunity' ? 'Il/elle obtient l’immunité et regarde les autres paniquer.' : 'Sa popularité monte, sa menace aussi.'}`, [`Score : ${Math.round(ranked[0].score)}.`, `Deuxième : ${candidateName(ranked[1]?.c || winner)}.`], true);
}

function preCouncilChaos(voters) {
  const schemers = voters.filter(c => stat(c,'strategy') + stat(c,'manipulation') > 12);
  if (schemers.length && Math.random() < .75) {
    const schemer = sample(schemers), target = sample(voters.filter(c => c.id !== schemer.id && c.id !== state.immuneId));
    if (target) { target.threat += 1; voters.forEach(v => changeRelation(v, target, { suspicion: 1 })); logEvent('Panique avant conseil', 'strategy', `${candidateName(schemer)} souffle un plan contre ${candidateName(target)}. Certains acquiescent, d’autres répètent l’information trois minutes plus tard.`, [`Plan secret avant vote.`, `${candidateName(target)} devient une cible plus plausible.`]); }
  }
  if (Math.random() < .28) createAlliance(pickParticipants(3, voters), true);
}
function voteScore(voter, target) {
  const rel = relation(voter, target), ownAlliance = allianceOf(voter), sameAlliance = ownAlliance?.members.includes(target.id);
  let score = target.threat * 1.8 + rel.hate * 2 + rel.suspicion * 1.6 + rel.jealousy - rel.trust * 1.4 - rel.admiration * .7;
  score += (10 - target.mood) * .3 + target.hunger * .2 + (target.injured ? 1.1 : 0);
  score += sameAlliance ? -20 + (stat(voter,'hypocrisy') * .6) + (relation(voter,target).hate > 6 ? 6 : 0) : 0;
  score += stat(voter,'strategy') > 7 ? target.threat : 0;
  score += rand(-3, 3);
  return score;
}
function councilEvent(double = false) {
  const voters = state.pendingCouncilTeam === 'merged' ? alive() : alive(state.pendingCouncilTeam);
  if (voters.length <= 3 && state.merged) return finalCouncil();
  if (voters.length < 2) { state.pendingCouncilTeam = null; state.immuneId = null; return; }
  preCouncilChaos(voters);
  const votes = voters.map(voter => {
    const options = voters.filter(t => t.id !== voter.id && t.id !== state.immuneId);
    const target = options.map(t => ({ t, score: voteScore(voter,t) })).sort((a,b)=>b.score-a.score)[0]?.t;
    if (!target) return null;
    const rel = relation(voter, target), betrayed = allianceOf(voter)?.members.includes(target.id);
    voter.votesCast++;
    return { voterId: voter.id, targetId: target.id, betrayed, reason: voteReason(voter, target, rel) };
  }).filter(Boolean);
  const eliminated = resolveVotes(votes, voters);
  const second = double ? resolveVotes(votes.filter(v => v.targetId !== eliminated?.id), voters.filter(v => v.id !== eliminated?.id)) : null;
  const details = votes.map(v => `${candidateName(getCandidate(v.voterId))} vote contre ${candidateName(getCandidate(v.targetId))} : ${v.reason}${v.betrayed ? ' (trahison d’alliance)' : ''}.`);
  if (eliminated) details.push(...eliminationReactions(eliminated, voters));
  logEvent(`Conseil tribal : ${candidateName(eliminated)} sort`, 'council', `${candidateName(eliminated)} est éliminé${second ? `, puis ${candidateName(second)} le/la suit dans un double choc` : ''}. Les regards après le vote valent plus que les discours.`, details, true);
  state.voteHistory.unshift({ day: state.day, tribe: state.pendingCouncilTeam, votes, eliminatedId: eliminated?.id, secondId: second?.id });
  state.pendingCouncilTeam = null; state.immuneId = null; normalizeAll();
}
function voteReason(voter, target, rel) {
  if (rel.hate > 6) return 'la rancune est trop forte';
  if (target.threat > 7) return 'la menace devient énorme';
  if (rel.suspicion > 6) return 'le mensonge se voit trop';
  if (target.injured) return 'le camp doute de sa forme';
  if (allianceOf(voter)?.members.includes(target.id)) return 'c’est froid, stratégique et difficile à assumer';
  return sample(['il/elle n’est pas dans le bon plan', 'le vote semble “logique” ce soir', 'le groupe veut éviter un blindside contre lui-même', 'la popularité inquiète']);
}
function resolveVotes(votes, voters) {
  const tally = votes.reduce((acc, v) => { acc[v.targetId] = (acc[v.targetId] || 0) + 1; return acc; }, {});
  const targetId = Object.entries(tally).sort((a,b)=>b[1]-a[1] || voteScore(sample(voters), getCandidate(b[0])) - voteScore(sample(voters), getCandidate(a[0])))[0]?.[0];
  const target = getCandidate(targetId);
  if (target) {
    target.votesAgainst = (target.votesAgainst || 0) + (tally[targetId] || 0);
    if (target.idols > 0 && Math.random() < .75) {
      target.idols--;
      const fallbackId = Object.entries(tally).filter(([id]) => id !== targetId).sort((a,b)=>b[1]-a[1])[0]?.[0];
      if (fallbackId) {
        const savedName = candidateName(target);
        const fallback = getCandidate(fallbackId);
        logEvent('Immunité cachée jouée', 'twist', `${savedName} annule les votes contre lui/elle. Le conseil bascule brutalement vers ${candidateName(fallback)}.`, ['Vote annulé par collier caché.'], true);
        eliminate(fallback, state.merged ? 'jury' : 'éliminé');
        return fallback;
      }
    }
    eliminate(target, state.merged ? 'jury' : 'éliminé');
  }
  votes.filter(v=>v.targetId===targetId && v.betrayed).forEach(()=>state.stats.betrayals++);
  if (target && Math.max(...Object.values(tally)) <= Math.ceil(voters.length / 2)) state.stats.blindsides++;
  return target;
}
function eliminate(candidate, reason) {
  candidate.status = 'eliminated'; candidate.placement = alive().length + 1; candidate.eliminationReason = reason; candidate.mood = 0;
  state.lastOut = candidateName(candidate);
  state.candidates = state.candidates.filter(c => c.id !== candidate.id);
  state.eliminated.unshift(candidate);
  if (state.merged || reason === 'jury') state.jury.unshift(candidate.id);
  state.alliances.forEach(a => { a.members = a.members.filter(id => id !== candidate.id); if (a.members.length < 2) a.active = false; });
}
function eliminationReactions(eliminated, voters) {
  return voters.filter(v=>v.id!==eliminated.id).slice(0,4).map(v => {
    const rel = relation(v, eliminated);
    if (rel.trust > 7) return `${candidateName(v)} accuse le coup et parle de “trahison humaine”.`;
    if (rel.hate > 6) return `${candidateName(v)} cache très mal sa satisfaction.`;
    if (v.threat > 7) return `${candidateName(v)} comprend que son tour peut arriver vite.`;
    return `${candidateName(v)} promet de se remettre en question, puis recompte déjà les votes.`;
  });
}

function twistEvent() {
  state.stats.twists++;
  const options = ['swap','idol','surprise','cancel','return'];
  const twist = sample(options);
  if (twist === 'swap' && !state.merged) {
    shuffle(alive()).forEach((c,i)=>{ c.team = i % 2 ? TEAM_TWO : TEAM_ONE; c.mood += hasTrait(c,'sociable') ? 1 : -1; });
    logEvent('Twist : équipes mélangées', 'twist', 'La production redistribue les équipes. Les anciennes alliances prennent un coup de machette.', ['Relations chamboulées, anciennes promesses fragilisées.'], true);
  } else if (twist === 'idol') {
    const finder = sample(alive()); finder.idols++; state.hiddenIdolId = finder.id;
    logEvent('Twist : immunité cachée trouvée', 'twist', `${candidateName(finder)} trouve une immunité cachée et sourit comme quelqu’un qui va mentir toute la journée.`, ['Cette immunité pourra annuler une cible au conseil de manière narrative.'], true);
  } else if (twist === 'surprise') {
    state.pendingCouncilTeam = state.merged ? 'merged' : sample([TEAM_ONE, TEAM_TWO]);
    logEvent('Twist : conseil surprise', 'twist', `Conseil surprise pour ${state.pendingCouncilTeam === 'merged' ? 'tous les aventuriers' : teamName(state.pendingCouncilTeam)}. Les sacs ne sont même pas prêts.`, ['Le prochain événement sera un vote.'], true);
  } else if (twist === 'return' && state.eliminated.length && alive().length > 5) {
    const returned = state.eliminated.shift(); state.jury = state.jury.filter(id => id !== returned.id); returned.status = 'active'; returned.team = state.merged ? TEAM_ONE : sample([TEAM_ONE, TEAM_TWO]); returned.mood = 6; state.candidates.push(returned);
    logEvent('Twist : retour d’un candidat', 'twist', `${candidateName(returned)} revient dans le jeu. Tout le monde applaudit avec les dents serrées.`, ['Les relations passées reviennent aussi.'], true);
  } else {
    alive().forEach(c=>{ if (Math.random()<.35) c.mood++; });
    logEvent('Twist : vote annulé annoncé', 'twist', 'La production annonce qu’un prochain vote pourrait être annulé. Les stratèges détestent cette phrase.', ['La paranoïa générale augmente.'], true);
  }
}
function maybeMerge() {
  if (!state.merged && alive().length <= Math.ceil(state.roster.length * .55)) {
    state.merged = true; state.pendingCouncilTeam = null; state.immuneId = null;
    alive().forEach(c => { c.team = TEAM_ONE; c.mood++; c.threat += stat(c,'strategy') > 7 ? 1 : 0; });
    state.alliances.forEach(a => { a.trust = clamp(a.trust - 2, 0, 10); });
    logEvent('Fusion : les cartes explosent', 'twist', 'La réunification transforme les anciennes équipes en souvenirs gênants. La popularité et la menace individuelle deviennent centrales.', ['Les éliminés suivants alimenteront le jury final.', 'Les anciennes alliances perdent de la confiance.'], true);
  }
}

function runTribeBlock(team, count = 2, contextLabel = '') {
  for (let i = 0; i < count; i++) {
    const roll = Math.random();
    if (roll < 0.25) runTemplate(sample(strategyEvents), 'strategy', localPool(team));
    else if (roll < 0.5) runTemplate(sample(socialEvents), 'social', localPool(team));
    else runTemplate(sample(survivalEvents), 'survival', localPool(team));
  }
}

function dayType(day) {
  const mod = ((day - 1) % 3) + 1;
  if (mod === 1) return 'comfort';
  if (mod === 2) return 'immunity';
  return 'council';
}

function runFullDay() {
  if (state.phase === 'finished') return;
  state.daily = { injuries: 0 };
  state.step++;
  const today = dayType(state.day);
  logEvent(`Jour ${state.day} : vie de camp`, 'survival', `Début de journée. ${teamName(TEAM_ONE)} puis ${teamName(TEAM_TWO)} passent en focus.`, [`Programme : 2 événements ${teamName(TEAM_ONE)}, 2 événements ${teamName(TEAM_TWO)}, ${today === 'council' ? 'conseil' : `épreuve ${today}`}.`]);
  runTribeBlock(TEAM_ONE, 2, 'avant');
  runTribeBlock(TEAM_TWO, 2, 'avant');
  if (today === 'comfort') challengeEvent('comfort');
  if (today === 'immunity') challengeEvent('immunity');
  runTribeBlock(TEAM_ONE, 2, 'après');
  runTribeBlock(TEAM_TWO, 2, 'après');
  if (today === 'council') {
    if (!state.pendingCouncilTeam) state.pendingCouncilTeam = state.merged ? 'merged' : (teamPower(TEAM_ONE) <= teamPower(TEAM_TWO) ? TEAM_ONE : TEAM_TWO);
    councilEvent(Math.random() < .05 * state.config.twistFrequency);
  }
  maybeMerge();
  normalizeAll();
  const episode = { day: state.day, title: `Épisode ${state.day}`, summary: state.eventLog.slice(0, 6).map(e => e.title).join(' · ') };
  state.episodes.unshift(episode);
  state.day++;
  alive().forEach(c => { c.hunger += state.config.survivalDifficulty; c.fatigue += .7 * state.config.survivalDifficulty; c.mood += stat(c,'mental') > 7 ? 0 : -1; });
  renderAll();
  save();
}
function buildDayPlan() {
  const today = dayType(state.day);
  return [
    { kind: 'log', title: `Jour ${state.day} : vie de camp`, type: 'survival', body: `Début de journée. ${teamName(TEAM_ONE)} puis ${teamName(TEAM_TWO)} passent en focus.` },
    { kind: 'tribe', team: TEAM_ONE, count: 2 },
    { kind: 'tribe', team: TEAM_TWO, count: 2 },
    { kind: 'challenge', challenge: today },
    { kind: 'tribe', team: TEAM_ONE, count: 2 },
    { kind: 'tribe', team: TEAM_TWO, count: 2 },
    { kind: 'council', council: today === 'council' }
  ];
}

function runNextDayStep() {
  if (state.phase === 'finished') return;
  if (!state.dayPlan.length) {
    state.daily = { injuries: 0 };
    state.dayPlan = buildDayPlan();
  }
  const step = state.dayPlan.shift();
  if (!step) return;
  if (step.kind === 'log') logEvent(step.title, step.type, step.body, ['Cycle: J1 confort, J2 immunité, J3 conseil.']);
  if (step.kind === 'tribe') runTribeBlock(step.team, step.count);
  if (step.kind === 'challenge') {
    if (alive().length === 4) {
      individualChallenge('immunity', ['orientation', ['endurance','mental','strategy']]);
    } else if (alive().length === 3 && state.phase !== 'poteaux_done') {
      const ranked = alive().map(c => ({ c, score: stat(c,'endurance') + stat(c,'mental') + stat(c,'courage') + rand(-3,3)})).sort((a,b)=>b.score-a.score);
      const winner = ranked[0].c;
      const pick = ranked.slice(1).sort((a,b)=>relation(winner,b.c).trust - relation(winner,a.c).trust)[0].c;
      const out = ranked.find(r=>r.c.id!==winner.id && r.c.id!==pick.id).c;
      logEvent('Les poteaux', 'challenge', `${candidateName(winner)} gagne les poteaux et choisit ${candidateName(pick)} pour la finale. ${candidateName(out)} est éliminé avant le vote final.`, [], true);
      eliminate(out, 'jury');
      state.phase = 'poteaux_done';
    } else if (step.challenge === 'comfort') challengeEvent('comfort');
    else if (step.challenge === 'immunity') challengeEvent('immunity');
  }
  if (step.kind === 'council' && step.council) {
    if (!state.pendingCouncilTeam) state.pendingCouncilTeam = state.merged ? 'merged' : (teamPower(TEAM_ONE) <= teamPower(TEAM_TWO) ? TEAM_ONE : TEAM_TWO);
    councilEvent(Math.random() < .05 * state.config.twistFrequency);
  }
  maybeMerge(); normalizeAll();
  if (!state.dayPlan.length) {
    state.episodes.unshift({ day: state.day, title: `Épisode ${state.day}`, summary: state.eventLog.slice(0,6).map(e=>e.title).join(' · ') });
    state.day++;
    alive().forEach(c => { c.hunger += state.config.survivalDifficulty; c.fatigue += .7 * state.config.survivalDifficulty; c.mood += stat(c,'mental') > 7 ? 0 : -1; });
  }
  if (alive().length <= 2) finalCouncil();
  renderAll(); save();
}

function dayEvent() {
  const start = state.day;
  while (state.day === start && state.phase !== 'finished') runNextDayStep();
}
function nextTurn() {
  runNextDayStep();
}
function finalCouncil() {
  const finalists = alive();
  if (finalists.length < 2) return;
  state.phase = 'finished';
  const jurors = state.eliminated.slice(0, Math.max(3, state.eliminated.length));
  const juryVotes = jurors.map(juror => {
    const pick = finalists.map(f => ({ f, score: relation(juror, f).trust + relation(juror, f).admiration - relation(juror, f).hate + strategyScore(f)*.32 + f.popularity*.8 - (f.votesAgainst || 0)*.1 + rand(-2,2) })).sort((a,b)=>b.score-a.score)[0].f;
    return { jurorId: juror.id, finalistId: pick.id, reason: finalReason(juror, pick) };
  });
  const tally = juryVotes.reduce((acc,v)=>{ acc[v.finalistId]=(acc[v.finalistId]||0)+1; return acc; }, {});
  const winnerId = Object.entries(tally).sort((a,b)=>b[1]-a[1])[0]?.[0] || finalists[0].id;
  const winner = getCandidate(winnerId);
  finalists.forEach(f=>{ if(f.id!==winnerId) f.status='finaliste'; }); winner.status='winner';
  logEvent(`Finale : ${candidateName(winner)} gagne la saison`, 'final', `${candidateName(winner)} convainc le jury grâce à un mélange de stratégie, relations et survie.`, juryVotes.map((v,i)=>`Vote ${i+1} : ${candidateName(getCandidate(v.jurorId))} -> ${candidateName(getCandidate(v.finalistId))} (${v.reason}).`), true);
  renderAll(); save();
}
function finalReason(juror, finalist) {
  const rel = relation(juror, finalist);
  if (rel.trust > 7) return 'respecte la loyauté montrée';
  if (strategyScore(finalist) > 28) return 'récompense le jeu stratégique';
  if (rel.hate > 6) return 'vote malgré une rancune, par respect';
  if (finalist.popularity > 7) return 'valorise le lien social';
  return 'voit un parcours complet et cohérent';
}

function renderAll() {
  document.body.style.setProperty('--team-one', state.config.teamOneColor); document.body.style.setProperty('--team-two', state.config.teamTwoColor);
  dom.setupScreen.classList.toggle('hidden', state.screen !== 'setup'); dom.gameScreen.classList.toggle('hidden', state.screen !== 'game');
  renderRoster(); renderGame();
}
function renderGame() {
  dom.teamOnePanel.style.setProperty('--team-color', state.config.teamOneColor); dom.teamTwoPanel.style.setProperty('--team-color', state.config.teamTwoColor);
  dom.teamOneTitle.textContent = state.merged ? 'Fusion' : state.config.teamOneName; dom.teamTwoTitle.textContent = state.merged ? 'Éliminés / banc' : state.config.teamTwoName;
  dom.dayCount.textContent = state.day; dom.phaseName.textContent = state.phase === 'finished' ? 'Finale terminée' : state.pendingCouncilTeam ? 'Conseil' : state.merged ? 'Fusion' : 'Camp'; dom.aliveCount.textContent = alive().length; dom.juryCount.textContent = state.jury.length; dom.lastOut.textContent = state.lastOut;
  dom.teamOnePower.textContent = `${Math.round(teamPower(TEAM_ONE))} pts`; dom.teamTwoPower.textContent = `${Math.round(teamPower(TEAM_TWO))} pts`;
  renderTeam(TEAM_ONE, dom.teamOneList); renderTeam(TEAM_TWO, dom.teamTwoList);
  renderEvents(); renderAlliances(); renderRelations(); renderStats();
  dom.nextBtn.disabled = state.phase === 'finished'; dom.nextDayBtn.disabled = state.phase === 'finished';
}
function teamPower(team) { const members = alive(team); return members.length ? members.reduce((s,c)=>s+physicalScore(c)+socialScore(c)*.35,0)/members.length : 0; }
function renderTeam(team, container) {
  const list = state.merged && team === TEAM_TWO ? state.eliminated.slice(0, 8) : [...alive(team), ...state.eliminated.filter(c=>c.team===team && !state.merged).slice(0,4)];
  container.innerHTML = list.sort((a,b)=>(a.status==='active'?0:1)-(b.status==='active'?0:1) || b.threat-a.threat).map(renderCandidateCard).join('') || '<p class="small">Aucun candidat.</p>';
}
function renderCandidateCard(c) {
  const color = teamColor(c.team);
  const portrait = c.photo ? `<img src="${esc(c.photo)}" alt="Portrait de ${esc(candidateName(c))}">` : esc((c.firstName[0] || '?') + (c.lastName[0] || ''));
  return `<article class="candidate-card ${c.status !== 'active' ? 'eliminated' : ''}" style="--team-color:${color}">
    <div class="portrait">${portrait}</div><div class="candidate-body">
      <div class="candidate-topline"><strong class="candidate-name">${esc(candidateName(c))}</strong><span class="candidate-age">${c.age} ans · ${esc(c.sex)}</span></div>
      <p class="candidate-profile">${esc(c.job)} · ${esc(c.personality)} · ${esc(allianceNameFor(c))}</p>
      <p class="quote">“${esc(c.quote)}”</p>
      <div class="mini-stats">${[['mood','Humeur',c.mood],['threat','Menace',c.threat],['popularity','Popularité',c.popularity],['fatigue','Fatigue',c.fatigue],['hunger','Faim',c.hunger],['strategy','Strat',stat(c,'strategy')]].map(([k,l,v])=>`<span class="meter">${l}<span class="bar"><span style="width:${clamp(v,0,10)*10}%"></span></span></span>`).join('')}</div>
      <div class="trait-line">${c.traits.slice(0,4).map(t=>`<span>${esc(t)}</span>`).join('')}</div>
    </div></article>`;
}
function renderEvents() {
  dom.eventsTab.innerHTML = state.eventLog.slice(0, 80).map(e => `<article class="log-entry ${e.type}"><div class="log-meta"><span>Jour ${e.day}</span><span>${esc(e.type)}</span></div><h3>${esc(e.title)}</h3><p>${esc(e.body)}</p>${e.details?.length ? `<ul>${e.details.map(d=>`<li>${esc(d)}</li>`).join('')}</ul>` : ''}</article>`).join('');
}
function renderAlliances() {
  const active = state.alliances.filter(a=>a.active);
  dom.alliancesTab.innerHTML = `<div class="info-list">${active.map(a=>`<article class="info-card"><h3>${esc(a.name)} ${a.secret ? '<span class="badge">secret</span>' : ''} ${a.fake ? '<span class="badge">fausse?</span>' : ''}</h3><p>Membres : ${a.members.map(id=>esc(candidateName(getCandidate(id) || {firstName:'?',lastName:''}))).join(', ')}</p><p class="small">Confiance interne : ${a.trust}/10 · créée jour ${a.createdDay}</p></article>`).join('') || '<p class="small">Aucune alliance active.</p>'}</div>`;
}
function renderRelations() {
  const top = alive().flatMap(a => alive().filter(b=>a.id<b.id).map(b=>({ a,b, r1: relation(a,b), r2: relation(b,a), score: relation(a,b).trust + relation(b,a).trust - relation(a,b).hate - relation(b,a).hate }))).sort((x,y)=>Math.abs(y.score)-Math.abs(x.score)).slice(0,12);
  dom.relationsTab.innerHTML = `<div class="relation-grid">${top.map(item=>`<article class="info-card"><h3>${esc(candidateName(item.a))} ↔ ${esc(candidateName(item.b))}</h3><p>Confiance ${Math.round((item.r1.trust+item.r2.trust)/2)}/10 · Haine ${Math.round((item.r1.hate+item.r2.hate)/2)}/10 · Suspicion ${Math.round((item.r1.suspicion+item.r2.suspicion)/2)}/10</p></article>`).join('')}</div>`;
}
function renderStats() {
  const strategists = [...alive(), ...state.eliminated].sort((a,b)=>strategyScore(b)-strategyScore(a)).slice(0,6);
  dom.statsTab.innerHTML = `<div class="info-list"><article class="info-card"><h3>Classement stratèges</h3><ol>${strategists.map(c=>`<li>${esc(candidateName(c))} — ${Math.round(strategyScore(c))} pts</li>`).join('')}</ol></article><article class="info-card"><h3>Moments marquants</h3><ul>${state.moments.slice(0,8).map(m=>`<li>J${m.day} · ${esc(m.title)}</li>`).join('') || '<li>Aucun pour l’instant.</li>'}</ul></article><article class="info-card"><h3>Historique votes</h3><ul>${state.voteHistory.slice(0,8).map(v=>`<li>J${v.day} · éliminé : ${esc(candidateName(getCandidate(v.eliminatedId) || {firstName:'?',lastName:''}))}</li>`).join('') || '<li>Aucun conseil.</li>'}</ul></article><article class="info-card"><h3>Compteurs</h3><p>Épreuves : ${state.stats.challenges} · Twists : ${state.stats.twists} · Trahisons : ${state.stats.betrayals} · Blindsides : ${state.stats.blindsides}</p></article></div>`;
}

function wireEvents() {
  [dom.teamOneName, dom.teamOneColor, dom.teamTwoName, dom.teamTwoColor, dom.survivalDifficulty, dom.eventFrequency, dom.disputeFrequency, dom.twistFrequency].forEach(input => input.addEventListener('input', () => { syncConfigFromInputs(); renderRoster(); save(); }));
  dom.candidateCount.addEventListener('change', () => { ensureRosterSize(); renderRoster(); save(); });
  dom.randomRosterBtn.addEventListener('click', () => { state.roster = []; ensureRosterSize(); balanceTeams(); });
  dom.addCandidateBtn.addEventListener('click', () => { state.roster.push(makeRosterCandidate()); renderRoster(); save(); });
  dom.balanceTeamsBtn.addEventListener('click', balanceTeams);
  dom.startSeasonBtn.addEventListener('click', startSeason);
  dom.saveCastingBtn.addEventListener('click', () => { localStorage.setItem('koh-lanta-casting-v1', JSON.stringify({ roster: state.roster, config: state.config })); dom.saveState.textContent = 'Casting sauvegardé'; });
  dom.restartSeasonBtn.addEventListener('click', () => { if (state.roster.length) startSeason(); });
  dom.rosterEditor.addEventListener('input', updateRosterFromEditor);
  dom.rosterEditor.addEventListener('change', updateRosterFromEditor);
  dom.rosterEditor.addEventListener('click', event => { if (event.target.classList.contains('remove-candidate')) { state.roster = state.roster.filter(c => c.id !== event.target.closest('.editor-card').dataset.id); renderRoster(); save(); } });
  dom.nextBtn.addEventListener('click', nextTurn); dom.nextDayBtn.addEventListener('click', dayEvent);
  dom.backSetupBtn.addEventListener('click', () => { state.screen = 'setup'; renderAll(); save(); });
  dom.resumeBtn.addEventListener('click', () => { load(); renderAll(); });
  dom.resetSaveBtn.addEventListener('click', () => { localStorage.removeItem(STORAGE_KEY); state = defaultState(); ensureRosterSize(14); renderAll(); save(); });
  document.querySelectorAll('.tab').forEach(tab => tab.addEventListener('click', () => { document.querySelectorAll('.tab').forEach(t=>t.classList.remove('active')); tab.classList.add('active'); ['events','alliances','relations','stats'].forEach(name => document.querySelector(`#${name}Tab`).classList.toggle('hidden', tab.dataset.tab !== name)); }));
}

wireEvents();
if (!load()) ensureRosterSize(14);
renderAll(); save();
