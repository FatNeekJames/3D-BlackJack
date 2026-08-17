/** Builds a compact Cloudflare Worker that serves the generated game bundle. */
import { mkdir, readFile, readdir, writeFile } from 'node:fs/promises';
import { extname, join, relative, resolve } from 'node:path';

const root = resolve('dist');
const files = new Map();

async function collect(directory) {
  for (const entry of await readdir(directory, { withFileTypes: true })) {
    const absolute = join(directory, entry.name);
    if (entry.isDirectory()) await collect(absolute);
    else if (!absolute.includes(`${join('dist', 'server')}`)) {
      const route = `/${relative(root, absolute).replaceAll('\\', '/')}`;
      files.set(route, (await readFile(absolute)).toString('base64'));
    }
  }
}

await collect(root);
const mime = {
  '.html': 'text/html; charset=utf-8',
  '.js': 'text/javascript; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.json': 'application/json; charset=utf-8',
  '.png': 'image/png',
  '.svg': 'image/svg+xml',
};
const typeMap = Object.fromEntries([...files.keys()].map((path) => [path, mime[extname(path)] ?? 'application/octet-stream']));
const source = `const FILES=${JSON.stringify(Object.fromEntries(files))};
const TYPES=${JSON.stringify(typeMap)};
const decode=(value)=>Uint8Array.from(atob(value),char=>char.charCodeAt(0));
export default {async fetch(request){
  const url=new URL(request.url);
  const path=url.pathname==='/'?'/index.html':url.pathname;
  const body=FILES[path];
  if(!body)return new Response('Not found',{status:404});
  const immutable=path.startsWith('/assets/');
  return new Response(decode(body),{headers:{'content-type':TYPES[path],'cache-control':immutable?'public, max-age=31536000, immutable':'no-cache','x-content-type-options':'nosniff'}});
}};\n`;
await mkdir(join(root, 'server'), { recursive: true });
await writeFile(join(root, 'server', 'index.js'), source);
