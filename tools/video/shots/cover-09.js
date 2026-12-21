// Cover for video 09 "Iron fences ZAP too?!" (robot-iron15-hook): the robot zapped by the iron fence on Level 15, close up,
// with no padlock and the robot facing right, as in the video.   node tools/video/make.js cover-09
const { zap } = require('./_cover');
const look = v => v.run(() => {
  const st = document.createElement('style');
  st.textContent = '.padlock{display:none!important}.actor.robot .face{transform:scaleX(-1)!important}' +
    '.actor.robot .alarm{transform:scaleX(-1)!important;transform-box:fill-box;transform-origin:130.4% 50%}';
  document.head.appendChild(st);
});
const shot = zap(15, 'Iron fences<br><b>ZAP</b> too?!', 64, [2.8, 0, -25, 350]);
const before = shot.before;
shot.before = async function (v) { await look(v); return before.call(this, v); };
module.exports = shot;
