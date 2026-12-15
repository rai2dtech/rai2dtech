const fs = require('node:fs');
const vm = require('node:vm');
const backend='https://rai2dtech.onrender.com';
const site=new URL(process.env.RENDER_EXTERNAL_URL || 'https://raicode-ai.onrender.com');
if(site.protocol!=='https:'||!site.hostname.endsWith('.onrender.com')||site.origin===backend) throw Error('Unexpected static URL');
const source=fs.readFileSync('app.py','utf8');
const match=source.match(/^IDE_HTML = (.+)$/m);
if(!match) throw Error('IDE_HTML missing');
let html=JSON.parse(match[1]);
function replaceOnce(a,b){if(html.split(a).length!==2)throw Error('Source mismatch: '+a.slice(0,80));html=html.replace(a,b);}
replaceOnce('https://rai2dtech.onrender.com/ide/"',site.origin+'/"');
replaceOnce('let SERVER=true, ADMIN=false, backendURL=location.origin','let SERVER=true, ADMIN=false, backendURL='+JSON.stringify(backend));
replaceOnce("try{sessionToken=sessionStorage.getItem(SESSION_KEY)||'';SERVER=true;ADMIN=!!sessionToken}catch{};","SERVER=true;ADMIN=false;");
const start=html.indexOf('function settings(){'),end=html.indexOf('\n',start);
if(start<0||end<0||!html.slice(start,end).includes('Administrator password'))throw Error('Settings mismatch');
html=html.slice(0,start)+
"function settings(){let d=document.createElement('div'),theme=document.createElement('select'),font=document.createElement('select');for(let [k,v] of [['dark','Ocean Dark'],['light','Arctic Light'],['midnight','Midnight Blue']])theme.add(new Option(v,k));for(let i=12;i<=22;i+=2)font.add(new Option(i+' px',i));theme.value=state.theme;font.value=state.font;theme.onchange=()=>{state.theme=theme.value;render();persist()};font.onchange=()=>{state.font=Number(font.value);render();highlight();persist()};addField(d,'Color theme',theme);addField(d,'Editor font size',font);let info=document.createElement('p');info.textContent='Public guest mode. Browser languages work without the cloud. Cloud compilation may take time to connect and is subject to the shared credit limit. Admin access remains on the original site.';d.append(info);showModal('Settings',d,[['Reconnect cloud',async()=>{if(busy)return;hideModal();await connect();toast($('connection').textContent)}],['Close',()=>hideModal()]])}"+html.slice(end);
const js=html.match(/<script>([\s\S]*?)<\/script>/);
if(!js)throw Error('Inline script missing');
new vm.Script(js[1]);
fs.mkdirSync('static-public',{recursive:true});
fs.writeFileSync('static-public/index.html',html);
fs.writeFileSync('static-public/robots.txt','User-agent: *\nAllow: /\nSitemap: '+site.origin+'/sitemap.xml\n');
fs.writeFileSync('static-public/sitemap.xml','<?xml version="1.0" encoding="UTF-8"?><urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9"><url><loc>'+site.origin+'/</loc></url></urlset>');
fs.writeFileSync('static-public/googleaff4fbb335cf0c75.html','google-site-verification: googleaff4fbb335cf0c75.html');
console.log('Built raiCODE static frontend for '+site.origin);
