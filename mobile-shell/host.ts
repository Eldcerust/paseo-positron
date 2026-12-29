import { Elysia } from "elysia";
import { resolve, extname } from "node:path";
import { readdirSync } from "node:fs";
const root=resolve('web');
const files = new Map(readdirSync(root,{recursive:true,withFileTypes:true})
  .filter(file=>file.isFile()).map(file=>{
    const path=resolve(file.parentPath,file.name);
    return [path.slice(root.length), Bun.file(path)] as const;
  }));
const index=files.get('/index.html');
if(!index) throw Error('Run build-web first');
new Elysia().get('/*',({request})=>{
  const path=decodeURIComponent(new URL(request.url).pathname);
  const file=files.get(path) ?? (!extname(path) ? index : undefined);
  if(!file) return new Response('Missing asset',{status:404});
  const immutable=/-[0-9a-f]{32}\.(js|css)$/.test(path);
  return new Response(file,{headers:{'Cache-Control':immutable?'public,max-age=31536000,immutable':'no-cache'}});
}).listen({hostname:'127.0.0.1',port:17871});
