import assert from 'node:assert/strict';
import { setTimeout as wait } from 'node:timers/promises';
import { localApi } from './local-api.mjs';
import { AdmissionService } from '../dist/core/admission/admission.service.js';

const app = await localApi();
try {
  await app.listen(0, '127.0.0.1');
  const url = (await app.getUrl()) + '/api/v1/plans';
  const admission = app.get(AdmissionService);
  const slots = Array.from({ length: 25 }, (_,i) =>
    admission.tryAdmit({key:'fixture-' + i,priority:'essential'}));
  assert.ok(slots.every((s) => s.allowed));
  const denied = await fetch(url);
  assert.equal(denied.status, 503);
  assert.ok(denied.headers.get('retry-after'));
  await denied.text();
  for (const slot of slots) slot.release();
  assert.equal(admission.getMetrics().inFlight, 0);
  console.log('PASS: 25 held essential permits, excess HTTP 503, all released');
  async function read() {
    const now = performance.now();
    const r = await fetch(url);
    assert.equal(r.status, 200);
    await r.arrayBuffer();
    return performance.now()-now;
  }
  await Promise.all(Array.from({length:10}, read));
  await wait(1050);
  const latency = [];
  const samples = [];
  const snapshot = () => {
    global.gc?.();
    const {heapUsed,rss} = process.memoryUsage();
    samples.push({heapMiB:+(heapUsed/1048576).toFixed(2), rssMiB:+(rss/1048576).toFixed(2)});
  };
  snapshot();
  const batches = process.argv.includes('--minute') ? 240 : 40;
  const started = performance.now();
  for(let batch=0;batch<batches;batch++){
    const startBatch = performance.now();
    latency.push(...await Promise.all(Array.from({length:5},read)));
    if((batch+1)%(batches/4)===0) snapshot();
    // Do not replay missed intervals in a burst if the host was paused.
    await wait(Math.max(0,startBatch+250-performance.now()));
  }
  const seconds=(performance.now()-started)/1000;
  latency.sort((a,b)=>a-b);
  const quantile = (p) => +latency[Math.ceil(latency.length*p)-1].toFixed(2);
  const {inFlight, activeRateLimitKeys}=admission.getMetrics();
  assert.equal(inFlight,0);
  console.log(JSON.stringify({requests:latency.length,seconds:+seconds.toFixed(2),rps:+(latency.length/seconds).toFixed(2),p50Ms:quantile(.5),p95Ms:quantile(.95),p99Ms:quantile(.99),inFlight,activeRateLimitKeys,samples}));
} finally {
  await app.close();
}
