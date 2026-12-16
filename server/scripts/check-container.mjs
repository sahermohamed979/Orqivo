import assert from 'node:assert/strict';
import { execFileSync, spawnSync } from 'node:child_process';
import { randomUUID } from 'node:crypto';
import { setTimeout as wait } from 'node:timers/promises';
import { fileURLToPath } from 'node:url';

// Local verification only. Use a unique Compose namespace, ephemeral loopback
// port, synthetic settings and a local image ID check before any HTTP request.
const [arch, image, mode = 'smoke'] = process.argv.slice(2);
assert.ok(['amd64', 'arm64'].includes(arch));
assert.match(image, /^synvora-verify:p011-(amd64|arm64)-[a-z0-9-]+$/);
assert.ok(['smoke', 'load', 'outage'].includes(mode));
const root = fileURLToPath(new URL('../../', import.meta.url));
const id = randomUUID().replaceAll('-', '');
const project = 'synvora011-' + id;
const marker = 'synthetic-' + id;
const outage = mode === 'outage';
const env = {
  ...process.env,
  COMPOSE_DISABLE_ENV_FILE: 'true',
  NODE_ENV: outage ? 'production' : 'test',
  CORS_ORIGIN: 'https://synvora.invalid',
  DATABASE_REQUIRED: String(outage),
  DATABASE_URL: outage
    ? 'postgresql://fixture:' + marker + '@127.0.0.1:9/test?sslmode=verify-full'
    : '',
  TRUST_PROXY: 'false',
  OTEL_ENABLED: 'false',
  OTEL_EXPORTER_OTLP_ENDPOINT: '',
  API_DOCS_ENABLED: 'false',
  LOG_LEVEL: 'info',
  MAX_HTTP_RPS: '50',
  MAX_IN_FLIGHT_HTTP: '25',
  HTTP_BODY_LIMIT_BYTES: '1048576',
  HTTP_TIMEOUT_MS: '15000',
  SHUTDOWN_TIMEOUT_MS: '15000',
  GLOBAL_MAX_CONCURRENT_TASKS: '2',
  DB_POOL_MAX: '3',
  GLOBAL_LIVE_STORAGE_BUDGET_MIB: '5722',
};
const override = [
  'services:',
  '  server:',
  '    image: ' + image,
  '    platform: linux/' + arch,
  '    restart: "no"',
  '    ports: !override',
  '      - "127.0.0.1::4000"',
].join('\n');
function docker(args, input) {
  return execFileSync('docker', args, {
    cwd: root,
    env,
    input,
    encoding: 'utf8',
    windowsHide: true,
    stdio: ['pipe', 'pipe', 'pipe'],
    // Compose may unpack a foreign architecture before starting the
    // health wait. Keep the Docker health policy and stop deadline intact.
    timeout: arch === 'arm64' && args.includes('up') ? 210000 : 100000,
    maxBuffer: 8 * 1024 * 1024,
  }).trim();
}
const compose = (...args) =>
  docker(
    ['compose', '-p', project, '-f', 'docker-compose.yml', '-f', '-', ...args],
    override,
  );
const meta = JSON.parse(
  docker(['image', 'inspect', '--platform', 'linux/' + arch, image]),
)[0];
const imageId = docker(['image', 'inspect', '--format', '{{.Id}}', image]);
assert.equal(meta.Architecture, arch);
assert.equal(meta.Config.Env.includes('NODE_ENV=production'), true);
assert.equal(meta.Config.User, '65532:65532');
assert.equal(meta.Config.Healthcheck.Test[0], 'CMD');
assert.equal(meta.Config.StopSignal, 'SIGTERM');
assert.ok(
  !meta.Config.Env.some((item) =>
    /^(DATABASE_URL|DIRECT_URL|.*TOKEN|.*PASSWORD|.*SECRET|.*KEY)=/.test(item),
  ),
);
console.log('image', image, meta.Id, meta.Size, 'bytes', arch);
if (outage) {
  const missing = spawnSync(
    'docker',
    [
      'run',
      '--rm',
      '--pull',
      'never',
      '--network',
      'none',
      '--read-only',
      '--platform',
      'linux/' + arch,
      '--cpus',
      '1.5',
      '--memory',
      '600m',
      '--memory-swap',
      '600m',
      '--cap-drop',
      'ALL',
      '--security-opt',
      'no-new-privileges',
      '-e',
      'CORS_ORIGIN=https://synvora.invalid',
      image,
    ],
    { cwd: root, encoding: 'utf8', windowsHide: true, timeout: 60000 },
  );
  assert.equal(missing.status, 1);
  assert.ok(missing.stderr.includes('Synvora API startup failed'));
  assert.ok(
    !/Invalid environment configuration|at validateEnv/.test(missing.stderr),
  );
  console.log('Production without database configuration rejected, exit 1');
}
const check = `
  import { existsSync, readFileSync, readdirSync } from 'node:fs';
  import { createRequire } from 'node:module';
  import assert from 'node:assert/strict';
  import { PrismaClient } from './dist/generated/prisma/client.js';
  import { PrismaPg } from '@prisma/adapter-pg';
  const client = new PrismaClient({ adapter: new PrismaPg({}) });
  await client.$disconnect();
  const require = createRequire(import.meta.resolve('pdfjs-dist'));
  const { createCanvas } = require('@napi-rs/canvas');
  assert.equal(createCanvas(1,1).width,1);
  const store = '/app/node_modules/.pnpm/';
  const sharpVersions = readdirSync(store).filter(name=>name.startsWith('sharp@'));
  for (const packageDir of sharpVersions) {
    const sharp = require(store+packageDir+'/node_modules/sharp');
    const png = await sharp({create:{width:1,height:1,channels:3,background:'white'}}).png().toBuffer();
    assert.equal(png.readUInt32BE(),0x89504e47);
  }
  assert.ok(process.getuid() > 0);
  assert.ok(existsSync('/etc/ssl/certs/ca-certificates.crt'));
  for (const path of ['.env','.npmrc','src','node_modules/typescript','node_modules/vitest','node_modules/@nestjs/cli','node_modules/prisma']) {
    assert.equal(existsSync(path),false, path);
  }
  console.log(JSON.stringify({node:process.version,arch:process.arch,uid:process.getuid(),limit:process.constrainedMemory(),prisma:'ok',nativeCanvas:'ok',sharpVersions,
    cpu:readFileSync('/sys/fs/cgroup/cpu.max','utf8').trim(),memory:readFileSync('/sys/fs/cgroup/memory.max','utf8').trim()}));
`;
let cid;
try {
  compose('config', '--quiet');
  compose(
    'up',
    '-d',
    '--no-build',
    '--pull',
    'never',
    '--wait',
    '--wait-timeout',
    '85',
  );
  cid = compose('ps', '-q', 'server');
  assert.match(cid, /^[a-f0-9]{12,64}$/);
  const inspect = () => JSON.parse(docker(['inspect', cid]))[0];
  const info = inspect();
  assert.equal(info.Config.Labels['com.docker.compose.project'], project);
  assert.equal(info.Config.Image, image);
  // Engine 29 reports the index ID on the container and the selected
  // platform digest on the manifest descriptor.
  assert.equal(info.Image, imageId);
  assert.equal(info.ImageManifestDescriptor.digest, meta.Id);
  assert.equal(info.State.Health.Status, 'healthy');
  const {
    Memory,
    MemorySwap,
    NanoCpus,
    PidsLimit,
    ReadonlyRootfs,
    LogConfig,
    CapDrop,
  } = info.HostConfig;
  assert.equal(Memory, 600 * 1024 * 1024);
  assert.equal(MemorySwap, Memory);
  assert.equal(NanoCpus, 1500000000);
  assert.equal(PidsLimit, 128);
  assert.ok(ReadonlyRootfs && CapDrop.includes('ALL'));
  assert.equal(info.HostConfig.Init, true);
  assert.ok(
    info.HostConfig.SecurityOpt.some((opt) =>
      opt.startsWith('no-new-privileges'),
    ),
  );
  assert.equal(info.Config.StopTimeout, 65);
  assert.equal(info.Config.Healthcheck.Interval, 30000000000);
  assert.equal(LogConfig.Config['max-file'], '3');
  assert.equal(LogConfig.Config['max-size'], '5m');
  const port = info.NetworkSettings.Ports['4000/tcp'][0];
  assert.equal(port.HostIp, '127.0.0.1');
  const base = 'http://127.0.0.1:' + port.HostPort;
  console.log(
    'Compose healthy, read-only, caps dropped, resource limits and log rotation verified',
  );
  const result = JSON.parse(
    docker(['exec', cid, 'node', '--input-type=module', '-e', check]),
  );
  console.log(result);
  assert.equal(result.arch, arch === 'amd64' ? 'x64' : 'arm64');
  assert.equal(Number(result.memory), Memory);
  assert.equal(result.limit, Memory);
  assert.equal(result.uid, 65532);
  const [quota, period] = result.cpu.split(' ').map(Number);
  assert.equal(quota / period, 1.5);
  const get = async (path, options = {}) => {
    const start = performance.now();
    const response = await fetch(base + path, {
      signal: AbortSignal.timeout(12000),
      ...options,
    });
    const body = await response.text();
    return {
      ms: performance.now() - start,
      status: response.status,
      headers: response.headers,
      body,
    };
  };
  assert.equal((await get('/health/live')).status, 200);
  const ready = await get('/health/ready');
  console.log('live 200, ready', ready.status);
  assert.equal(ready.status, outage ? 503 : 200);
  if (outage) {
    assert.equal(JSON.parse(ready.body).status, 'unhealthy');
    assert.ok(!/database|127\.0\.0\.1|pressure|fixture/i.test(ready.body));
    assert.equal((await get('/health/live')).status, 200);
  }
  for (const path of ['/openapi.json', '/api-docs', '/reference/'])
    assert.equal((await get(path)).status, 404);
  const probe = await get('/api/v1/plans?q=' + marker, {
    headers: {
      authorization: 'Bearer ' + marker,
      cookie: 'sid=' + marker,
      'x-request-id': 'x'.repeat(70),
      origin: 'https://untrusted.invalid',
      'x-forwarded-for': '192.0.2.42',
    },
  });
  assert.equal(probe.status, 200);
  assert.equal(JSON.parse(probe.body).livePaymentsEnabled, false);
  assert.equal(probe.headers.get('access-control-allow-origin'), null);
  assert.equal(probe.headers.get('cache-control'), 'private, no-store');
  assert.match(probe.headers.get('x-request-id'), /^[a-f0-9-]{36}$/);
  assert.match(
    probe.headers.get('content-security-policy'),
    /default-src 'none'/,
  );
  const invalid = await get('/missing/' + marker, {
    method: 'POST',
    headers: { 'content-type': 'application/json' },
    body: JSON.stringify({ message: marker, prompt: marker }),
  });
  assert.equal(invalid.status, 404);
  assert.ok(!invalid.body.includes(marker));
  assert.equal(
    JSON.parse(invalid.body).error.requestId,
    invalid.headers.get('x-request-id'),
  );
  if (mode === 'load') await profile(get);
  compose('stop', 'server');
  const { State, RestartCount } = inspect();
  assert.equal(RestartCount, 0);
  assert.equal(State.ExitCode, 0);
  assert.equal(State.OOMKilled, false);
  const logs = compose('logs', '--no-color', '--tail=10000', 'server');
  assert.ok(logs.length > 0 && !logs.includes(marker));
  console.log('PASS: log canary absent, SIGTERM exit 0, no restart or OOM');
} finally {
  compose('down', '--timeout', '20');
}

function sample() {
  return JSON.parse(
    docker([
      'exec',
      cid,
      'node',
      '-e',
      String.raw`
    const read = file => require('node:fs').readFileSync('/sys/fs/cgroup/'+file,'utf8');
    console.log(JSON.stringify({
      micros: Number(read('cpu.stat').match(/usage_usec (\d+)/)[1]),
      peak: Number(read('memory.peak')), current: Number(read('memory.current'))
    }));
  `,
    ]),
  );
}

async function profile(get) {
  const request = () => get('/api/v1/plans');
  // Five parallel requests per tick. Never catch up by replaying missed ticks.
  for (const target of [25, 50]) {
    await wait(1200);
    const start = sample();
    const durations = [];
    const statuses = {};
    const interval = 5000 / target;
    const since = performance.now();
    let next = since;
    for (let tick = 0; tick < (target * 60) / 5; tick++) {
      // Anchor to a monotonic clock so Windows timer rounding does not
      // accumulate. Discard excessive lag instead of queuing extra batches.
      next = Math.max(next + interval, performance.now() + interval * 0.8);
      const results = await Promise.all(Array.from({ length: 5 }, request));
      for (const { ms, status } of results) {
        durations.push(ms);
        statuses[status] = (statuses[status] ?? 0) + 1;
      }
      await wait(Math.max(0, next - performance.now()));
    }
    const secs = (performance.now() - since) / 1000;
    const end = sample();
    const cpuPercent = (end.micros - start.micros) / 10000 / secs / 1.5;
    durations.sort((a, b) => a - b);
    const percentile = (q) =>
      Number(durations[Math.ceil(durations.length * q) - 1].toFixed(2));
    console.log(
      JSON.stringify({
        target,
        statuses,
        seconds: +secs.toFixed(2),
        rps: +(durations.length / secs).toFixed(2),
        p50: percentile(0.5),
        p95: percentile(0.95),
        p99: percentile(0.99),
        cpuPercent: +cpuPercent.toFixed(2),
        peakMiB: +(end.peak / 1048576).toFixed(2),
        currentMiB: +(end.current / 1048576).toFixed(2),
      }),
    );
    assert.equal(statuses[200], durations.length);
    assert.ok(
      percentile(0.95) <= 100 &&
        cpuPercent < 75 &&
        end.peak < 600 * 1048576 * 0.8,
    );
  }
  await wait(1200);
  const statuses = {};
  for (let i = 0; i < 4; i++) {
    for (const { status, headers } of await Promise.all(
      Array.from({ length: 20 }, request),
    )) {
      statuses[status] = (statuses[status] ?? 0) + 1;
      assert.ok([200, 429, 503].includes(status));
      if (status !== 200) assert.ok(Number(headers.get('retry-after')) > 0);
    }
  }
  console.log('burst, 4 x 20', statuses);
  assert.ok((statuses[429] ?? 0) + (statuses[503] ?? 0) > 0);
  assert.equal((await get('/health/live')).status, 200);
  await wait(1250);
  assert.equal((await request()).status, 200);
  console.log('PASS: overload bounded with Retry-After and recovery');
}
