// Sketch for video 08 "Santa Dr. Brainstein": where he and his bubble sit on Level 7, his Santa hat, and the home page
// as a Christmas card. Only for checking the look.   node tools/video/make.js sketch-santa7
const quiet = require('./_quiet');
module.exports = {
  level: 7, seconds: 5, cover: 1,
  async before(v) {
    await v.ui('warm'); await quiet(v); await v.ui('christmas');
    await v.run(() => {
      document.body.classList.add('nohud');
      // a Santa hat (the one the babies wear in the videos) on an HTML picture: fx, fy where its band sits (0-1 of the
      // picture), w its width as a share of the picture's width, rot its tilt
      window.hatOn = (el, fx, fy, w, rot) => {
        const s = document.createElementNS('http://www.w3.org/2000/svg', 'svg');
        s.setAttribute('viewBox', '-26 -32 60 42'); s.setAttribute('class', 'vhat');
        s.innerHTML = '<g transform="rotate(' + rot + ')"><path d="M-19 0 C-16 -20 -2 -30 10 -26 C22 -22 27 -10 27 -3 C21 -10 17 -11 15 -9 C18 -5 19 -3 19 1 Z" fill="#E8343F" stroke="#4A1D3D" stroke-width="2.2" stroke-linejoin="round"/><rect x="-23" y="-4" width="45" height="10" rx="5" fill="#fff" stroke="#4A1D3D" stroke-width="2.2"/><circle cx="27" cy="0" r="5.6" fill="#fff" stroke="#4A1D3D" stroke-width="2.2"/></g>';
        s.style.cssText = 'position:fixed;z-index:30;pointer-events:none;overflow:visible';
        document.body.appendChild(s);
        const go = () => {
          if (!s.isConnected) return;
          const b = el.getBoundingClientRect(), W = b.width * w;
          s.style.width = W + 'px'; s.style.left = (b.left + b.width * fx - W * 26 / 60) + 'px'; s.style.top = (b.top + b.height * fy - W * 32 / 60) + 'px';
          s.style.opacity = b.width > 2 ? 1 : 0;
          requestAnimationFrame(go);
        };
        go(); return s;
      };
      const talk = document.getElementById('talk'), doc = document.getElementById('doc'), b = document.getElementById('bubble');
      const tiles = document.querySelector('#board .tiles');
      b.style.width = Math.max(240, tiles.getBoundingClientRect().width) + 'px';
      document.getElementById('bubbleText').innerHTML = 'HO HO HO! I’ve got a <b>present</b> for you!';
      talk.classList.add('talking'); doc.classList.add('show'); b.classList.add('show');
      window.hatOn(doc, .44, .16, .5, -8);
    });
  },
  async play(v) {
    await v.at(1800);
    await v.run(() => {
      document.getElementById('talk').classList.remove('talking');
      window.openOv('titleOv');
      document.querySelector('#titleOv .home-menu').style.visibility = 'hidden';
      document.getElementById('resetGo').style.visibility = 'hidden';
    });
    await v.at(2600);
    await v.run(() => {
      window.hatOn(document.querySelector('.home-cast .hd img'), .44, .16, .5, -8);
      window.hatOn(document.querySelector('.home-cast .hz'), .5, .1, .55, -8);
    });
    return 4800;
  },
};
