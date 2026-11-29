// Copy events.json into events-data.js (the app's built-in fallback list).
import { readFile, writeFile } from 'node:fs/promises';
const d = JSON.parse(await readFile(new URL('../events.json', import.meta.url), 'utf8'));
const head = (await readFile(new URL('../events-data.js', import.meta.url), 'utf8')).split('let EVENTS_UPDATED')[0];
await writeFile(new URL('../events-data.js', import.meta.url), head + 'let EVENTS_UPDATED = ' + JSON.stringify(d.updated) + ';\nlet HL_EVENTS = ' + JSON.stringify(d.events, null, 1) + ';\n');
console.log('events-data.js updated:', d.events.length, 'events');
