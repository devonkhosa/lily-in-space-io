const form = document.getElementById('score-form');
const username = document.getElementById('username');
const saveButton = document.getElementById('save-score');
const saveStatus = document.getElementById('save-status');
const rosterStatus = document.getElementById('roster-status');
const table = document.getElementById('roster-table');
const rows = document.getElementById('roster-players');
const rosterKey = 'lily-in-space-io-roster';
const usernameKey = 'lily-in-space-io-username';
let players = new Map();
let run;

function loadRoster() {
  try {
    const saved = JSON.parse(localStorage.getItem(rosterKey) ?? '[]');
    if (!Array.isArray(saved)) return;
    players = new Map(saved.filter(player => typeof player?.username === 'string' &&
      [player.bestTotal, player.bestScore, player.bestTreats].every(Number.isSafeInteger))
      .map(player => [player.username.toLowerCase(), player]));
  } catch {
    // Keep the in-memory leaderboard when browser storage is unavailable.
  }
}

try {
  username.value = localStorage.getItem(usernameKey) ?? '';
} catch {
  // The player can still enter a name for this tab.
}

export function offerRun(score, treats) {
  run = { score, treats };
  saveStatus.textContent = '';
  saveButton.disabled = false;
  form.hidden = false;
}

export function hideRunForm() {
  form.hidden = true;
  run = undefined;
}

function renderRoster() {
  const ranked = [...players.values()].sort((a, b) =>
    b.bestTotal - a.bestTotal || b.bestScore - a.bestScore || a.username.localeCompare(b.username));
  const updated = document.createDocumentFragment();
  ranked.forEach(({ username, bestTotal, bestScore, bestTreats }, index) => {
    const row = document.createElement('tr');
    for (const value of [index + 1, username, bestTotal, bestScore, bestTreats]) {
      row.insertCell().textContent = value;
    }
    updated.append(row);
  });
  rows.replaceChildren(updated);
  table.hidden = ranked.length === 0;
  rosterStatus.hidden = ranked.length > 0;
}

form.addEventListener('submit', event => {
  event.preventDefault();
  if (!run || saveButton.disabled) return;
  const name = username.value.trim().normalize('NFC');
  if (name.length < 2 || name.length > 24 || !/^[\p{L}\p{N}][\p{L}\p{N} ._-]*$/u.test(name)) {
    saveStatus.textContent = 'Use 2–24 letters, numbers, spaces, periods, underscores or hyphens. Start with a letter or number.';
    return;
  }

  loadRoster();
  const key = name.toLowerCase();
  const previous = players.get(key);
  const player = {
    username: previous?.username ?? name,
    bestScore: Math.max(previous?.bestScore ?? 0, run.score),
    bestTreats: Math.max(previous?.bestTreats ?? 0, run.treats),
    bestTotal: Math.max(previous?.bestTotal ?? 0, run.score + run.treats),
  };
  players.set(key, player);
  username.value = player.username;
  saveButton.disabled = true;
  try {
    localStorage.setItem(rosterKey, JSON.stringify([...players.values()]));
    localStorage.setItem(usernameKey, player.username);
    saveStatus.textContent = 'Run saved to this browser’s leaderboard.';
  } catch {
    saveStatus.textContent = 'Run saved for this tab.';
  }
  renderRoster();
});

loadRoster();
renderRoster();
window.addEventListener('storage', event => {
  if (event.key === rosterKey || event.key === null) {
    loadRoster();
    renderRoster();
  }
});
