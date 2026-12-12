// Optional build step for the site's fixed-size brand exports.
// Run with node tools/brand.mjs from the project root.
import { readFileSync, writeFileSync, copyFileSync } from 'node:fs';
import { execFileSync } from 'node:child_process';

const read = file => readFileSync(file,'utf8');
const page = read('index.html');
const mark = page.match(/class="brand"[\s\S]*?<path fill="currentColor" d="([^"]+)"/)[1];
const pulse = page.match(/class="role"[\s\S]*?<path d="([^"]+)"/)[1];
const dark = '#030507', white = '#f5f7fc', blue = '#6cabff';
const logo = (x,y,scale) => '<path fill="'+white+'" transform="translate('+x+' '+y+') scale('+scale+')" d="'+mark+'"/>';
function vector(width,height,content){
  return '<svg xmlns="http://www.w3.org/2000/svg" width="'+width+'" height="'+height+'" viewBox="0 0 '+width+' '+height+'">\n'+content+'\n</svg>\n';
}
function png(svg,out,size){
  execFileSync('inkscape',[svg,'--export-width='+size,'--export-filename='+out,'--export-png-color-mode=RGBA_8']);
}
function icon(name,radius,width){
  const scale=width/62;
  writeFileSync('assets/'+name+'.svg',vector(128,128,
    '<rect width="128" height="128" rx="'+radius+'" fill="'+dark+'"/>\n'+logo((128-width)/2,64-18*scale,scale)));
}
icon('favicon',24,110);
icon('app-icon',0,96);
for(const size of [16,32,48,64,96,128,192,256,512]){
  const input=size>=192?'app-icon':'favicon';
  png('assets/'+input+'.svg','assets/favicon-'+size+'.png',size);
}
png('assets/app-icon.svg','assets/apple-touch-icon.png',180);
execFileSync('magick',[...[16,32,48,64,128,256].map(size=>'assets/favicon-'+size+'.png'),'assets/favicon.ico']);
copyFileSync('assets/favicon.ico','favicon.ico');

// Use the same projected cortical coordinates as the no-script view.
// Give each binary glyph its own position for consistent vector exports.
const brain=read('assets/brain.svg');
const rows=[];
for(const [,color,xlist,ylist,bits] of brain.matchAll(/<text fill="([^"]+)" x="([^"]+)" y="([^"]+)">([01]+)<\/text>/g)){
  const xs=xlist.split(' '),ys=ylist.split(' ');
  if(xs.length!==bits.length||ys.length!==bits.length)throw Error('Invalid binary projection');
  const shapes=[[],[]];
  for(let i=0;i<bits.length;i++){
    const x=(862+Number(xs[i])*3.07).toFixed(1), y=(320+Number(ys[i])*3.07).toFixed(1);
    shapes[bits[i]].push('M'+x+' '+y+(bits[i]==='0'?'m-1.55 -1.2v-2.2a1.55 1.55 0 0 1 3.1 0v2.2a1.55 1.55 0 0 1 -3.1 0z':'m-1.3 -4l1.4 -1v5m-1.5 0h3'));
  }
  rows.push('<path stroke="'+color+'" d="'+shapes.flat().join('')+'"/>');
}
if(!rows.length)throw Error('No cortical data');
const card=vector(1200,630,[
  '<defs><radialGradient id="halo"><stop stop-color="#092449"/><stop offset="1" stop-color="'+dark+'"/></radialGradient></defs>',
  '<rect width="1200" height="630" fill="'+dark+'"/>',
  '<ellipse cx="862" cy="315" rx="380" ry="315" fill="url(#halo)"/>',
  logo(68,52,1.15),
  '<g font-family="Inter, sans-serif" fill="'+white+'">',
  '<g font-size="118" font-weight="700" letter-spacing="-8"><text x="61" y="270">Abhin</text><text x="61" y="383">Krishna<tspan fill="'+blue+'">.</tspan></text></g>',
  '<path transform="translate(68 423)" stroke="'+blue+'" stroke-width="2.1" fill="none" stroke-linejoin="round" d="'+pulse+'"/>',
  '<text x="134" y="443" font-size="22" fill="'+blue+'" letter-spacing="-.5">Researcher · Developer · Engineer</text>',
  '<text x="68" y="568" font-size="22" fill="#a4abb8" letter-spacing="-.4">abhinkrishna.com</text>',
  '</g>',
  '<g stroke-width="1.04" fill="none" stroke-linejoin="round" stroke-linecap="round">'+rows.join('\n')+'</g>'
].join('\n'));
writeFileSync('assets/og-image.svg',card);
png('assets/og-image.svg','assets/og-image.png',1200);
