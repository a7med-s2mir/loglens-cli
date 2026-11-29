# loglens

Reads a web server access log (common log format) and prints a clear report: request count, traffic, error rate, status classes, top pages, top visitors, most common errors and the busiest hour. Node.js, no dependencies.

![Screenshot](screenshot.svg)

> Demo / personal project by Ahmad Samir. `sample.log` is generated fake data with made-up addresses. Not client work.

```
node loglens.js sample.log
node loglens.js sample.log --top 3
npm test
```

Lines that do not match the format are counted as unreadable instead of crashing the run.
