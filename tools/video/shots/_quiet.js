// For videos with their own words on top: the game's warning card, small messages, Dr. Brainstein and the hint hand stay away.
module.exports = v => v.run(() => {
  const st = document.createElement('style'); st.textContent = '#tip{visibility:hidden!important}'; document.head.appendChild(st);
  window.toast = () => {}; window.villainSay = () => {};
  window.__S = S; // the board scale, for things drawn on the board
  setInterval(() => { lastInputAt = performance.now(); }, 400); // "the player is busy": no hint hand
  clearHint();
});
