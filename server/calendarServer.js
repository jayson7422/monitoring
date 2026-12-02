import http from 'node:http';
import { calendarApiMiddleware } from './calendarApi.js';

const PORT = Number(process.env.CALENDAR_API_PORT || 4174);

const server = http.createServer((req, res) => {
  calendarApiMiddleware(req, res, () => {
    res.statusCode = 404;
    res.setHeader('Content-Type', 'application/json; charset=utf-8');
    res.end(JSON.stringify({ ok: false, error: 'Not found' }));
  });
});

server.listen(PORT, () => {
  console.log(`Calendar API server listening on http://localhost:${PORT}`);
});
