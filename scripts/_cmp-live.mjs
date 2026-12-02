import fs from 'fs';
const live=JSON.parse(fs.readFileSync('/tmp/live.json','utf8'));
const { CARDS } = await import('../dist-cmp/data.mjs').catch(()=>({}));
console.log(CARDS?.length);
