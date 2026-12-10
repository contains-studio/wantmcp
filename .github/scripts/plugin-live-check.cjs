const { chromium, expect } = require('../../apps/web/node_modules/@playwright/test');
const assert=require('node:assert/strict');
const fs=require('node:fs');
const top='https://chatgpt.com', web='https://workspace.wantmcp.com', mcp='https://mcp.wantmcp.com/mcp';
const widget='https://mcp-endpoint-5d78971a03c5c79bb60b5e5d924dd45e.web-sandbox.oaiusercontent.com';
(async()=>{
 async function rpc(method,params) {
  const version='2026-07-28';
  params={...params,_meta:{'io.modelcontextprotocol/protocolVersion':version,'io.modelcontextprotocol/clientInfo':{name:'sharelist-workspace-check',version:'1'},'io.modelcontextprotocol/clientCapabilities':{extensions:{'io.modelcontextprotocol/ui':{}}}}};
  const res=await fetch(mcp,{method:'POST',headers:{'mcp-protocol-version':version,'mcp-method':method,...((params.name||params.uri)?{'mcp-name':params.name||params.uri}:{}),'content-type':'application/json',accept:'application/json, text/event-stream'},body:JSON.stringify({jsonrpc:'2.0',id:1,method,params})});
  const raw=await res.text();assert(res.ok,'MCP '+method+' status '+res.status+' '+raw.slice(0,300));
  const message=JSON.parse(raw.trim().startsWith('{')?raw:raw.split('\n').find(l=>l.startsWith('data:')).slice(5));
  assert(!message.error, JSON.stringify(message.error));assert(!message.result.isError,JSON.stringify(message.result.content));return message.result;
 }
 const opened=await rpc('tools/call',{name:'open_workspace',arguments:{destination:'new'}});
 assert.equal(opened.structuredContent.workspace_path,'/app/new');
 let cursor,tool;do {const catalog=await rpc('tools/list',cursor?{cursor}:{});tool=catalog.tools.find(t=>t.name==='open_workspace');cursor=catalog.nextCursor;}while(!tool&&cursor);assert(tool);
 const resource=(await rpc('resources/read',{uri:tool._meta.ui.resourceUri})).contents[0];
 assert(resource._meta.ui.csp.frameDomains.includes(web));
 assert(resource.text.includes('/plugin/open'));
 const browser=await chromium.launch({channel:'chrome'});try {
  const ctx=await browser.newContext({viewport:{width:1200,height:820}});
  const outer='<!doctype html><meta charset="utf-8"><style>iframe{width:100%;height:760px;border:0}</style><iframe src="'+widget+'/widget" sandbox="allow-forms allow-scripts allow-same-origin allow-modals"></iframe><script>addEventListener("message",e=>{if(e.origin!=="'+widget+'")return;const m=e.data,send=x=>e.source.postMessage({jsonrpc:"2.0",...x},e.origin);if(m.method==="ui/initialize")send({id:m.id,result:{protocolVersion:"2026-01-26",hostContext:{displayMode:"fullscreen"}}});if(m.method==="ui/notifications/initialized")send({method:"ui/notifications/tool-result",params:'+JSON.stringify(opened)+'});});</script>';
  await ctx.route(top+'/sharelist-release-smoke',r=>r.fulfill({contentType:'text/html',body:outer}));
  await ctx.route(widget+'/widget',r=>r.fulfill({contentType:'text/html',headers:{'content-security-policy':'frame-src '+web},body:resource.text}));
  const page=await ctx.newPage();await page.goto(top+'/sharelist-release-smoke');const inner=page.frameLocator('iframe').frameLocator('#workspace-frame');
  await expect(inner.getByRole('textbox',{name:'Email',exact:true})).toBeVisible({timeout:20000});
  const frame=page.frames().find(f=>f.url().startsWith(web+'/login'));assert(frame);assert.equal(new URL(frame.url()).searchParams.get('next'),'/app/new');assert.equal(ctx.pages().length,1);
  console.log(JSON.stringify({productionWidget:resource.uri,workspace:web,signInReached:true,target:'/app/new',topLevelTabs:ctx.pages().length,host:'simulated ChatGPT shell, live ShareList widget and workspace'}));
 }finally{await browser.close();}
})().catch(e=>{console.error(e);process.exitCode=1});
