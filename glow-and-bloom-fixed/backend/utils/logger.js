const levels = { info: 'INFO', warn: 'WARN', error: 'ERROR' };
function ts() { return new Date().toISOString(); }
module.exports = {
  info: (...a) => console.log(`[${ts()}] [${levels.info}]`, ...a),
  warn: (...a) => console.warn(`[${ts()}] [${levels.warn}]`, ...a),
  error: (...a) => console.error(`[${ts()}] [${levels.error}]`, ...a),
};