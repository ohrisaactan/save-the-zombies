// Cover of video 06 "Dear Santa" (version 3): Level 13 with the Christmas lights, close on the robot just zapped, burnt and
// smoking, still saying he has been good.   node tools/video/make.js cover-06
module.exports = require('./_cover').zap(13, 'Dear Santa…', 64, [2.3, 12, -16, 470], {
  before: v => v.ui('christmas'),
  burnt: v => v.ui('bubble', 'I’ve been <b>VERY</b><br>good this year.', 'robot', true),
});
