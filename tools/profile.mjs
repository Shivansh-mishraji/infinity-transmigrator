import {create,command} from '../packages/simulation/index.ts';
import {exportSave} from '../packages/persistence/index.ts';
import {stat} from 'node:fs/promises';
import os from 'node:os';
const before=create(),start=performance.now(),after=command(before,{type:'advance',days:3650}),elapsed=performance.now()-start;
const measure=async state=>{const t=performance.now(),data=await exportSave(state);return {bytes:Buffer.byteLength(data),exportMs:performance.now()-t};};
const forkStart=performance.now(),fork=command(after,{type:'fork'}),forkMs=performance.now()-forkStart;
const longStart=performance.now();let long=after;for(let i=0;i<4;i++)long=command(long,{type:'advance',days:3650});const longMs=performance.now()-longStart;
console.log(JSON.stringify({forkMs,forkSave:await measure(fork),fiftyYearTotalDays:long.branches[long.active].day,additionalFortyYearsMs:longMs,longSave:await measure(long),node:process.version,platform:process.platform,logicalCpus:os.cpus().length,environment:'Hosted CI, single synthetic ten-year advancement, not mobile hardware',elapsedMs:elapsed,daysPerSecond:3650/(elapsed/1000),memoryRssBytes:process.memoryUsage().rss,heapUsedBytes:process.memoryUsage().heapUsed,before:await measure(before),after:await measure(after)},null,2));
