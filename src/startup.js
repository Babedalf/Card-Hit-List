function load(alt) {
  let ls = null; try { ls = JSON.parse(localStorage.getItem(KEY)); } catch (e) {}
  const ok = x => x && Array.isArray(x.lists) && x.lists.length;
  S = ok(alt) && (!ok(ls) || (alt.changedAt || 0) > (ls.changedAt || 0)) ? alt : ls;
  if (!S || !Array.isArray(S.lists) || !S.lists.length) {
    // a new phone starts with one empty hit list and nothing else
    S = {lists: [{id: uid(), name: 'My hit list', kind: 'list', cards: []}], cur: null, langs: ['en','ja','zh-cn']};
    S.cur = S.lists[0].id; save();
  }
  if (!S.langs) S.langs = ['en','ja','zh-cn'];
  if (!S.pct) S.pct = {NM: 100, LP: 85, MP: 65, HP: 45, DMG: 30};
  if (S.cap == null) S.cap = 100;
  // flags from the old built-in binders; nothing is added from them any more
  if ('seedGengar' in S || 'seeds' in S) { delete S.seedGengar; delete S.seeds; save(); }
}
/* TCG Pocket cards are digital only; take out any that were added from search before they were filtered */
function dropPocket() {
  let n = 0;
  for (const l of S.lists) { const keep = l.cards.filter(c => !(c.id && (isPocket(c.set || setOf(c.id)) || pocketCard(c)))); n += l.cards.length - keep.length; l.cards = keep; }
  if (n) save();
  return n;
}
