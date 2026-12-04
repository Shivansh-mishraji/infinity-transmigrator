import {create,command} from '../packages/simulation/index.ts';
import {exportSave} from '../packages/persistence/index.ts';
import {stat} from 'node:fs/promises';
import os from 'node:os';
const before=create(),start=performance.now(),after=command(before,{type:'advance',days:3650}),elapsed=performance.now()-start;
const measure=async state=>{const t=performance.now(),data=await exportSave(state);return {bytes:Buffer.byteLength(data),exportMs:performance.now()-t};};
console.log(JSON.stringify({node:process.version,platform:process.platform,logicalCpus:os.cpus().length,environment:'Hosted CI, single synthetic ten-year advancement, not mobile hardware',elapsedMs:elapsed,daysPerSecond:3650/(elapsed/1000),memoryRssBytes:process.memoryUsage().rss,heapUsedBytes:process.memoryUsage().heapUsed,before:await measure(before),after:await measure(after)},null,2));
