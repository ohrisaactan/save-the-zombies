// Video 06 "Dear Santa", fewer words (21 Dec 2026, designer: "too many texts"): the same as santa-level13-robot, but the
// robot only says "Dear Santa, I've been VERY good this year." Then the lights, ZAP, NAUGHTY LIST!, the question.
//   node tools/video/make.js santa-level13-few
module.exports = { ...require('./santa-level13-robot'), few: true };
