const H = window.Hex;
const STORAGE_KEY = "hexhelper";
const NEXT_STONE = { ".": "r", r: "b", b: "." };
const COLOR_CLASS = { r: "ps-dot--red", b: "ps-dot--blue" };
/** Each size's hex width, so the board fills the 352px column. */
const WIDTH = { 5: 44, 7: 34, 9: 26, 11: 21 };
const PAD = 6;
const SQRT3 = Math.sqrt(3);

const boardEl = document.getElementById("board");
const statusEl = document.getElementById("status");
const hintEl = document.getElementById("hint");
const sizesEl = document.getElementById("sizes");
const swapRuleEl = document.getElementById("swap-rule");
const swapEl = document.getElementById("swap");
const undoEl = document.getElementById("undo");
const turnEl = document.getElementById("switch-turn");
const editEl = document.getElementById("edit");
const clearEl = document.getElementById("clear");

let scores = null;   // every move with its score, best first, for the position shown
let cells = [];
let builtFor = 0;

/* ---------- the position ---------- */

const current = (minnie) => {
  const { state, player } = minnie.getState();
  return { state: H.normalize(state), player: player === 2 ? 2 : 1 };
};

/** What the board shows: the game, or the board being edited. */
const shown = (minnie) => {
  if (!minnie.editing) return current(minnie);
  const { state } = current(minnie);
  return { state: H.stateFor(minnie.editing.state.b, state.n, state.swap), player: minnie.editing.player };
};

/** New Game starts the size and rule being played, kept in step with the board shown. */
function matchVariant(minnie) {
  const { state } = current(minnie);
  const start = minnie.initialState;
  if (start.n === state.n && start.swap === state.swap) return;
  minnie.initialState = H.initialState(state.n, state.swap);
}

/* ---------- the keyboard ---------- */

// Arrow keys go to the next place that can be used, and the keyboard keeps its place when one turns off.
const keys = Playset.grid.keys(boardEl, { cells: () => cells, cols: () => builtFor });

/* ---------- drawing ---------- */

/** A diamond of hexes, each row half a hex right of the one above, with each side's edges in its color. */
function buildBoard(n) {
  if (builtFor === n) return;
  builtFor = n;
  const w = WIDTH[n];
  const h = (w * 2) / SQRT3;
  const step = (w * SQRT3) / 2;
  const width = (n + (n - 1) / 2) * w + PAD * 2;
  const height = (n - 1) * step + h + PAD * 2;
  boardEl.innerHTML = "";
  boardEl.style.setProperty("--hex", w + "px");
  boardEl.style.width = width + "px";
  boardEl.style.height = height + "px";

  // The corners of hex (r, c): top, upper right, lower right, bottom, lower left, upper left.
  const at = (r, c) => {
    const x = PAD + (c + r / 2) * w, y = PAD + r * step;
    return { T: [x + w / 2, y], UR: [x + w, y + h / 4], LR: [x + w, y + (3 * h) / 4], B: [x + w / 2, y + h], LL: [x, y + (3 * h) / 4], UL: [x, y + h / 4] };
  };
  const pts = (list) => list.map((p) => p.map((v) => v.toFixed(1)).join(",")).join(" ");
  const top = [], bottom = [], left = [], right = [];
  for (let k = 0; k < n; k++) {
    const t = at(0, k), b = at(n - 1, k), l = at(k, 0), r = at(k, n - 1);
    top.push(t.UL, t.T);
    bottom.push(b.LL, b.B);
    left.push(l.UL, l.LL);
    if (k > 0) right.push(r.T);
    right.push(r.UR, r.LR);
  }
  top.push(at(0, n - 1).UR);
  bottom.push(at(n - 1, n - 1).LR);
  boardEl.insertAdjacentHTML("beforeend",
    `<svg class="edges" viewBox="0 0 ${width} ${height}" width="${width}" height="${height}" aria-hidden="true">` +
    `<polyline class="edge red" points="${pts(top)}"/><polyline class="edge red" points="${pts(bottom)}"/>` +
    `<polyline class="edge blue" points="${pts(left)}"/><polyline class="edge blue" points="${pts(right)}"/></svg>`);

  cells = Array.from({ length: n * n }, (_, i) => {
    const r = Math.floor(i / n), c = i % n;
    const el = document.createElement("button");
    el.type = "button";
    el.className = "ps-plain hexcell";
    el.dataset.i = i;
    el.style.left = PAD + (c + r / 2) * w + "px";
    el.style.top = PAD + r * step + "px";
    el.innerHTML = '<span class="face"><span class="ps-dot"></span></span>';
    boardEl.appendChild(el);
    return el;
  });
}

function render(minnie) {
  const { state, player } = shown(minnie);
  buildBoard(state.n);
  const symbol = H.symbolOf(player);
  const over = H.isOver(state);
  const path = new Set(state.w ? H.winningPath(state.n, state.b, state.w) : []);
  const aiTurn = minnie.isAiTurn(); // MinnieMax is choosing its own move
  const live = !minnie.editing && !over && scores;
  const best = live ? scores[0].move : null;

  const last = minnie.editing ? -1 : H.lastMove(minnie.history);

  cells.forEach((el, i) => {
    const stone = state.b[i];
    const playable = !minnie.editing && !over && !aiTurn && stone === ".";
    const suggested = i === best;
    const dot = el.querySelector(".ps-dot");
    dot.className = "ps-dot" + (stone !== "." ? " " + COLOR_CLASS[stone] : suggested ? " ps-dot--ghost " + COLOR_CLASS[symbol] + " is-suggested" : "");
    dot.classList.toggle("is-won", path.has(i));
    el.classList.toggle("empty", stone === ".");
    el.classList.toggle("last", i === last);
    el.classList.toggle("playable", playable);
    el.classList.toggle("suggested", suggested);
    el.classList.toggle("dim", over && !path.has(i));
    el.disabled = !playable && !minnie.editing;
    const r = Math.floor(i / state.n) + 1, c = (i % state.n) + 1;
    let label = `Row ${r}, hex ${c}: ` + (stone === "." ? "empty" : H.NAMES[stone]);
    if (minnie.editing) label += ", tap to change";
    else if (suggested) label += ", best move";
    else if (i === last) label += ", last move";
    el.setAttribute("aria-label", label);
  });

  boardEl.classList.toggle("over", over);
  boardEl.classList.toggle("editing", !!minnie.editing);

  statusEl.classList.toggle("is-over", over);
  if (state.w) statusEl.textContent = `${H.NAMES[state.w]} wins!`;
  else statusEl.innerHTML = `<span class="ps-dot ${COLOR_CLASS[symbol]}"></span>${H.NAMES[symbol]} to move`;

  const canSwap = !minnie.editing && !aiTurn && H.canSwap(state, player);
  swapEl.hidden = !canSwap;
  swapEl.classList.toggle("ps-btn--primary", canSwap && best === H.SWAP);
  swapEl.setAttribute("aria-label", best === H.SWAP && canSwap ? "Swap, best move" : "Swap");

  hintEl.textContent = hintText(minnie, state, player, over, !minnie.shouldShowBestMove(), aiTurn);
  sizesEl.querySelectorAll("button").forEach((b) => b.setAttribute("aria-checked", String(Number(b.dataset.size) === state.n)));
  swapRuleEl.checked = state.swap;
  undoEl.disabled = !minnie.canUndo();
  turnEl.textContent = H.NAMES[H.symbolOf(H.other(player))] + "'s turn instead";
  turnEl.disabled = aiTurn;
  editEl.textContent = minnie.editing ? "Done" : "Edit board";
  editEl.disabled = aiTurn;
  editEl.classList.toggle("ps-btn--primary", !!minnie.editing);
  clearEl.hidden = !minnie.editing;
  keys.keep();
}

function hintText(minnie, state, player, over, playing, aiTurn) {
  if (minnie.editing) return "Tap a hex to change it: red, blue, empty. Tap Done when the board matches yours.";
  if (over) return "Undo a move, edit the board or start a new game.";
  if (aiTurn) return `MinnieMax is choosing ${H.NAMES[H.symbolOf(player)]}'s move…`;
  const edges = player === 1 ? "top and bottom" : "left and right";
  if (playing) return `Your move: join the ${edges} edges.` + (H.canSwap(state, player) ? " Or swap." : "");
  if (!scores) return "Thinking…";
  const me = H.NAMES[H.symbolOf(player)];
  const them = H.NAMES[H.symbolOf(H.other(player))];
  const where = scores[0].move === H.SWAP ? "swap" : "the ringed hex";
  const { outcome, moves } = MinnieMax.readScore(scores[0], H.WIN);
  const mine = Math.ceil(moves / 2);
  if (outcome === "win") return mine === 1 ? `${me} wins with ${where}.` : `Best move: ${where}. ${me} can force a win in ${mine} moves.`;
  if (outcome === "lose") return `${them} can force a win from here. Best try: ${where}.`;
  return `Best move, looking ${scores[0].depth === 1 ? "1 move" : `${scores[0].depth} moves`} ahead: ${where}.`;
}

/* ---------- thinking ---------- */

function think(minnie) {
  scores = null;
  render(minnie);
  minnie.getSuggestions().then((moves) => {
    if (!moves) return; // nothing to show, or the board has changed since
    scores = moves;
    render(minnie);
  });
}

/* ---------- moves and tools ---------- */

function play(minnie, move) {
  if (minnie.editing || minnie.isAiTurn()) return;
  const { state, player } = current(minnie);
  if (H.isOver(state)) return;
  if (move === H.SWAP ? !H.canSwap(state, player) : state.b[move] !== ".") return;
  const next = H.getNextState(state, player, move);
  minnie.pushState(next.state, next.player); // onChange thinks about the new board
}

/** A new game with another size or rule, kept as a step so Undo brings the old game back. */
function setVariant(minnie, n, swap) {
  const { state } = current(minnie);
  if (state.n === n && state.swap === swap) return;
  minnie.pushState(H.initialState(n, swap), 1);
}

/** Keep the edited board as a new step, so Undo brings back the old one. */
function stopEditing(minnie) {
  minnie.stopEditing(shown(minnie).state);
}

new MinnieMax({
  el: document.querySelector(".minniemax"),
  localStorageKey: STORAGE_KEY,
  initialState: H.initialState(),
  getMoves: ({ state, player }) => H.getMoves(state, player),
  getNextState: ({ state, player, move }) => H.getNextState(state, player, move),
  getStateScore: ({ state, player, movesRemaining }) => H.getStateScore(state, player, movesRemaining),
  isGameOver: ({ state }) => H.isOver(state),
  getStateKey: ({ state, player }) => state.b + player + (state.swap ? "s" : ""),
  isValidState: ({ state }) => {
    const ok = H.normalize(state);
    return ok.b === (state && state.b) && ok.n === state.n;
  },
  onChange: ({ minnie }) => {
    matchVariant(minnie);
    think(minnie);
  },
  onReady: ({ minnie }) => {
    boardEl.addEventListener("click", (e) => {
      const cell = e.target.closest(".hexcell");
      if (!cell) return;
      const i = Number(cell.dataset.i);
      if (minnie.editing) {
        minnie.editing.state.b = minnie.editing.state.b.slice(0, i) + NEXT_STONE[minnie.editing.state.b[i]] + minnie.editing.state.b.slice(i + 1);
        return render(minnie);
      }
      play(minnie, i);
    });
    sizesEl.addEventListener("click", (e) => {
      const b = e.target.closest("button");
      if (b) setVariant(minnie, Number(b.dataset.size), current(minnie).state.swap);
    });
    swapRuleEl.addEventListener("change", () => setVariant(minnie, current(minnie).state.n, swapRuleEl.checked));
    swapEl.addEventListener("click", () => play(minnie, H.SWAP));
    undoEl.addEventListener("click", () => minnie.undo());
    turnEl.addEventListener("click", () => minnie.switchTurn());
    editEl.addEventListener("click", () => (minnie.editing ? stopEditing(minnie) : minnie.startEditing()));
    clearEl.addEventListener("click", () => {
      if (!minnie.editing) return;
      minnie.editing.state.b = ".".repeat(minnie.editing.state.b.length);
      render(minnie);
    });
    window.HexApp = {
      minnie, play, setVariant,
      get scores() { return scores; },
      get editing() { return !!minnie.editing; },
    };
  },
});
