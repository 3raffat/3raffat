import {readFileSync, writeFileSync} from 'node:fs';
import {fileURLToPath} from 'node:url';
import {resolve} from 'node:path';

const site = 'https://mhmd3rafat.dev';
const api = new URL('/api/v1/portfolio', site);
const clean = value => String(value ?? '').trim().replace(/\s+/g, ' ');
const html = value => clean(value).replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;').replaceAll('"','&quot;');
const md = value => html(value).replace(/[\\`*_\[\]|~]/g, '\\$&');
const asset = file => readFileSync(new URL(file, import.meta.url)).toString('base64');
const ordered = rows => [...rows].sort((a,b) => a.displayOrder - b.displayOrder);

function techStack(skills, blocks) {
  const groups = new Map();
  for (const skill of ordered(skills)) {
    if (skill.showOnGitHub === false) continue;
    const category = clean(skill.categoryName) || 'Other';
    if (!groups.has(category)) groups.set(category, []);
    groups.get(category).push(html(skill.name).replace(/\s+,/g, ','));
  }
  if (!groups.size) return;
  blocks.push('## Tech Stack');
  for (const [category, names] of groups) {
    blocks.push(
      '<p><img src="./assets/prompt.svg" alt="" width="16" height="16" /> &nbsp;<strong>' +
      html(category) + '</strong><br />\n' + names.join(' &nbsp;·&nbsp; ') + '</p>'
    );
  }
}

function link(value) {
  if (!value) return '';
  try {
    const url = new URL(value);
    return ['https:', 'http:'].includes(url.protocol) ? url.href : '';
  } catch { return ''; }
}

function header(profile) {
  const label = (text,x,y,size,width,color,font,anchor='start') =>
    '<text x="'+x+'" y="'+y+'" fill="'+color+'" font-family="'+font+', monospace" font-size="'+
    Math.min(size,width / Math.max(clean(text).length * .61,1))+'" text-anchor="'+anchor+'">'+html(text)+'</text>';
  return `<svg xmlns="http://www.w3.org/2000/svg" xmlns:xlink="http://www.w3.org/1999/xlink" width="880" height="322" viewBox="0 0 880 322">
<style>
@font-face{font-family:Pixel;src:url(data:font/woff2;base64,${asset('GeistPixel-Square.woff2')})}
@font-face{font-family:Display;src:url(data:font/woff2;base64,${asset('pixelify-sans-latin-400-normal.woff2')})}
</style>
<rect width="880" height="322" fill="#18181b" rx="14"/>
<clipPath id="sky"><rect width="880" height="322" rx="14"/></clipPath>
<image width="880" height="193" preserveAspectRatio="xMidYMid slice" clip-path="url(#sky)" xlink:href="data:image/gif;base64,${asset('lake.gif')}"/>
<rect x="22" y="148" width="94" height="94" rx="20" fill="#18181b"/>
<image x="29" y="155" width="80" height="80" xlink:href="data:image/svg+xml;base64,${asset('favicon.svg')}"/>
${label(profile.fullName,138,249,46,705,'#fafafa','Display')}
${label(profile.professionalTitle,140,291,23,440,'#93c5fd','Pixel')}
${label(profile.location,850,291,22,235,'#bbc2cf','Pixel','end')}
</svg>\n`;
}

export function render(data) {
  const {profile:p,skills,socialLinks} = data ?? {};
  if (!clean(p?.fullName) || !clean(p?.bio) || ![skills,socialLinks].every(Array.isArray)
      || skills.some(row=>!clean(row?.name))) {
    throw new Error('Incomplete portfolio response. Keeping the previous profile.');
  }
  const bio = p.bio.trim().split(/\r?\n/);
  if (bio.at(-1).trim().startsWith('>')) bio.pop();
  const button = (name,href,title) => '<a href="'+html(href)+'"><img src="./assets/'+name+'.svg" width="148" alt="'+title+'" /></a>';
  const contacts = [button('portfolio',site,'Portfolio')];
  if (/^[^\s@?]+@[^\s@?]+$/.test(p.email)) contacts.push(button('email','mailto:'+p.email,'Email'));
  const linkedin = link(socialLinks.find(row=>clean(row.platform).toLowerCase()==='linkedin')?.url);
  if (linkedin) contacts.push(button('linkedin',linkedin,'LinkedIn'));
  const blocks = [
    '<!-- Generated from the public portfolio API. Edit content in the portfolio admin. -->',
    '<img src="./assets/header.svg" width="100%" alt="'+html([p.fullName,p.professionalTitle,p.location].filter(Boolean).join(' · '))+'" />',
    md(bio.join(' ')),contacts.join('\n')
  ];
  techStack(skills, blocks);
  return {readme:blocks.join('\n\n')+'\n',banner:header(p)};
}

if(process.argv[1] && resolve(process.argv[1]) === fileURLToPath(import.meta.url)){
  const response = await fetch(api,{signal:AbortSignal.timeout(30000),headers:{Accept:'application/json'}});
  if(!response.ok) throw new Error('Portfolio API returned '+response.status);
  const {readme,banner} = render(await response.json());
  writeFileSync(new URL('../../assets/header.svg',import.meta.url),banner);
  writeFileSync(new URL('../../README.md',import.meta.url),readme);
}
