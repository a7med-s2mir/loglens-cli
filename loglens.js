#!/usr/bin/env node
'use strict';
const fs = require('fs');
const RE = /^(\S+) \S+ \S+ \[([^\]]+)\] "(\S+) (\S+)[^"]*" (\d{3}) (\d+|-)/;
function parseLine(line) {
  const m = RE.exec(line); if (!m) return null;
  return { ip: m[1], time: m[2], method: m[3], path: m[4].split('?')[0], status: Number(m[5]), bytes: m[6] === '-' ? 0 : Number(m[6]) };
}
function top(map, n) { return Object.entries(map).sort((a, b) => b[1] - a[1] || a[0].localeCompare(b[0])).slice(0, n); }
function analyze(text) {
  const s = { total: 0, bad: 0, bytes: 0, ips: {}, paths: {}, classes: { '2xx': 0, '3xx': 0, '4xx': 0, '5xx': 0 }, errors: {}, hours: {} };
  text.split('\n').forEach((l) => {
    if (!l.trim()) return;
    const r = parseLine(l); if (!r) { s.bad++; return; }
    s.total++; s.bytes += r.bytes; s.ips[r.ip] = (s.ips[r.ip] || 0) + 1; s.paths[r.path] = (s.paths[r.path] || 0) + 1;
    const c = Math.floor(r.status / 100) + 'xx'; if (s.classes[c] !== undefined) s.classes[c]++;
    if (r.status >= 400) s.errors[r.path + ' ' + r.status] = (s.errors[r.path + ' ' + r.status] || 0) + 1;
    const hr = r.time.split(':')[1]; if (hr) s.hours[hr] = (s.hours[hr] || 0) + 1;
  });
  return s;
}
function bar(v, max) { return '#'.repeat(max ? Math.max(1, Math.round(v / max * 24)) : 0); }
function report(s, n = 5) {
  if (!s.total) return 'No valid log lines found.' + (s.bad ? ' (' + s.bad + ' unreadable)' : '');
  const out = ['Requests: ' + s.total + '   Unreadable lines: ' + s.bad + '   Traffic: ' + (s.bytes / 1024).toFixed(1) + ' KB',
    'Error rate: ' + (((s.classes['4xx'] + s.classes['5xx']) / s.total) * 100).toFixed(1) + '%', '', 'Status classes'];
  Object.keys(s.classes).forEach((k) => out.push('  ' + k + '  ' + String(s.classes[k]).padStart(4) + '  ' + bar(s.classes[k], s.total)));
  out.push('', 'Top paths'); const tp = top(s.paths, n); tp.forEach(([k, v]) => out.push('  ' + String(v).padStart(4) + '  ' + k));
  out.push('', 'Top visitors'); top(s.ips, n).forEach(([k, v]) => out.push('  ' + String(v).padStart(4) + '  ' + k));
  const er = top(s.errors, n); if (er.length) { out.push('', 'Most common errors'); er.forEach(([k, v]) => out.push('  ' + String(v).padStart(4) + '  ' + k)); }
  const hrs = top(s.hours, 1)[0]; if (hrs) out.push('', 'Busiest hour: ' + hrs[0] + ':00 (' + hrs[1] + ' requests)');
  return out.join('\n');
}
function main(argv) {
  const file = argv.find((a) => !a.startsWith('-')); const i = argv.indexOf('--top'); const n = i > -1 ? Number(argv[i + 1]) : 5;
  if (!file) return 'loglens - web server log analyzer (demo project by Ahmad Samir)\nUsage: loglens <access.log> [--top 5]';
  if (!Number.isInteger(n) || n < 1) throw new Error('--top must be a positive whole number');
  if (!fs.existsSync(file)) throw new Error('File not found: ' + file);
  return report(analyze(fs.readFileSync(file, 'utf8')), n);
}
if (require.main === module) { try { console.log(main(process.argv.slice(2))); } catch (e) { console.error('Error: ' + e.message); process.exit(1); } }
module.exports = { parseLine, analyze, report, main };
