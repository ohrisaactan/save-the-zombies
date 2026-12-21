// Cover for video 13 "10,000 steps": the burnt robot in his party hat, "4 / 10,000" in his bubble, and his New Year's
// resolution in words at the top. The cover frame is taken just after he burns.   node tools/video/make.js cover-13-steps
const base = require('./newyear-steps21');
module.exports = { ...base, coverMode: true, seconds: 13, cover: 11.3 };
