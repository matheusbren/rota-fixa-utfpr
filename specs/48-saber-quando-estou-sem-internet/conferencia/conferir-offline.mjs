// Conferência do CA9 da US20: o app do build de produção abre sem internet?
//
// Uso: node conferir-offline.mjs <pasta do build> <pasta de saída> [environment.ts]
//   ex.: node conferir-offline.mjs apps/web/dist/web/browser ./saida apps/web/src/environments/environment.ts
//
// O que ele faz, na ordem:
//   1. serve a pasta do build em http://localhost:4300 (com a regra de SPA: caminho sem
//      extensão devolve o index.html, igual ao rewrite da hospedagem);
//   2. abre o Chrome sem janela, em tamanho de celular, com um perfil novo. Toda a internet do
//      Chrome passa por um proxy deste script, que ele liga e desliga: assim o "sem internet"
//      vale para a página E para o service worker (o Offline pedido só à página não alcança os
//      pedidos que o service worker refaz);
//   3. visita /entrar COM internet e espera o service worker guardar os arquivos;
//   4. DESLIGA o servidor, corta o proxy e põe a página em offline (é o que faz o
//      `navigator.onLine` virar falso); anota o que aparece, recarrega e anota de novo;
//   5. volta a internet, sem recarregar, e anota;
//   6. se recebeu o environment.ts: corta de novo a internet e abre o app como quem JÁ ENTROU,
//      com uma sessão fictícia gravada no armazenamento do navegador (nenhuma conta de verdade,
//      nenhum token de verdade), primeiro com o token válido e depois com o token vencido.
//      A sessão fictícia é apagada antes de o script terminar, e a internet não volta com ela.
// Tudo que aparece depois do passo 4 só pode ter vindo do que o navegador guardou.

import { spawn } from 'node:child_process';
import { mkdir, mkdtemp, readFile, rm, stat, writeFile } from 'node:fs/promises';
import http from 'node:http';
import net from 'node:net';
import os from 'node:os';
import path from 'node:path';

const [distArg, outArg, envArg] = process.argv.slice(2);
if (!distArg || !outArg) {
  console.error(
    'Uso: node conferir-offline.mjs <pasta do build> <pasta de saída> [environment.ts]',
  );
  process.exit(2);
}
const distDir = path.resolve(distArg);
const outDir = path.resolve(outArg);
const PORT = 4300;
const PROXY_PORT = 4301;
const DEBUG_PORT = 9333;
const ORIGIN = `http://localhost:${PORT}`;

const MIME = {
  '.html': 'text/html; charset=utf-8',
  '.js': 'text/javascript; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.json': 'application/json; charset=utf-8',
  '.webmanifest': 'application/manifest+json; charset=utf-8',
  '.ico': 'image/x-icon',
  '.png': 'image/png',
  '.svg': 'image/svg+xml',
  '.woff2': 'font/woff2',
};

const sleep = (ms) => new Promise((resolve) => setTimeout(resolve, ms));

// A chave em que o SDK do Supabase guarda a sessão: `sb-<projeto>-auth-token`. O nome do projeto
// sai do environment.ts e nunca é impresso.
let sessionKey = null;
if (envArg) {
  const project = (await readFile(path.resolve(envArg), 'utf8')).match(
    /https:\/\/([a-z0-9]+)\.supabase\.co/,
  );
  if (!project) {
    console.error('Não achei o endereço do Supabase no environment.ts.');
    process.exit(2);
  }
  sessionKey = `sb-${project[1]}-auth-token`;
}

// 1. O servidor de arquivos, com a regra de SPA.
const server = http.createServer(async (request, response) => {
  const pathname = decodeURIComponent(new URL(request.url, ORIGIN).pathname);
  let file = path.join(distDir, pathname);
  if (!file.startsWith(distDir)) {
    response.writeHead(403).end();
    return;
  }
  const isFile = await stat(file).then(
    (info) => info.isFile(),
    () => false,
  );
  if (!isFile) {
    if (path.extname(pathname)) {
      response.writeHead(404).end();
      return;
    }
    file = path.join(distDir, 'index.html');
  }
  response.writeHead(200, {
    'content-type': MIME[path.extname(file)] ?? 'application/octet-stream',
    'cache-control': 'no-cache',
  });
  response.end(await readFile(file));
});
await new Promise((resolve) => server.listen(PORT, '127.0.0.1', resolve));

// 2. O proxy: a internet do Chrome. Com `internet` falso, ele recusa todo pedido, e as conexões
// abertas caem. O localhost não passa por ele (o Chrome nunca manda o localhost ao proxy).
let internet = true;
let phase = 'com internet';
const tunnels = new Set();
const traffic = {};
function count(kind, host) {
  // O nome do projeto do Supabase não vai para o relatório.
  const name = host.endsWith('.supabase.co') ? '<projeto>.supabase.co' : host;
  traffic[phase] ??= { atendidos: {}, recusados: {} };
  traffic[phase][kind][name] = (traffic[phase][kind][name] ?? 0) + 1;
}
const proxy = http.createServer((request, response) => {
  count('recusados', new URL(request.url, 'http://desconhecido').hostname);
  response.writeHead(502).end();
});
proxy.on('connect', (request, client, head) => {
  const [host, port] = request.url.split(':');
  if (!internet) {
    count('recusados', host);
    client.destroy();
    return;
  }
  count('atendidos', host);
  const upstream = net.connect(Number(port) || 443, host, () => {
    client.write('HTTP/1.1 200 Connection Established\r\n\r\n');
    upstream.write(head);
    upstream.pipe(client);
    client.pipe(upstream);
  });
  const drop = () => {
    client.destroy();
    upstream.destroy();
    tunnels.delete(client);
    tunnels.delete(upstream);
  };
  tunnels.add(client).add(upstream);
  for (const socket of [client, upstream]) {
    socket.on('error', drop);
    socket.on('close', drop);
  }
});
await new Promise((resolve) => proxy.listen(PROXY_PORT, '127.0.0.1', resolve));

// O Chrome sem janela, com um perfil novo e descartável.
const profile = await mkdtemp(path.join(os.tmpdir(), 'conferir-offline-'));
const chrome = spawn(
  'google-chrome',
  [
    '--headless=new',
    `--remote-debugging-port=${DEBUG_PORT}`,
    `--user-data-dir=${profile}`,
    `--proxy-server=http://127.0.0.1:${PROXY_PORT}`,
    '--no-first-run',
    '--no-default-browser-check',
    '--disable-background-networking',
    '--disable-component-update',
    '--disable-sync',
    '--disable-gpu',
    'about:blank',
  ],
  { stdio: 'ignore' },
);

async function debuggerUrl() {
  for (let attempt = 0; attempt < 50; attempt += 1) {
    try {
      const targets = await (await fetch(`http://127.0.0.1:${DEBUG_PORT}/json/list`)).json();
      const page = targets.find((target) => target.type === 'page');
      if (page) return page.webSocketDebuggerUrl;
    } catch {
      // O Chrome ainda está abrindo.
    }
    await sleep(200);
  }
  throw new Error('O Chrome não abriu a porta de depuração.');
}

const socket = new WebSocket(await debuggerUrl());
await new Promise((resolve, reject) => {
  socket.addEventListener('open', resolve, { once: true });
  socket.addEventListener('error', reject, { once: true });
});

let nextId = 0;
const waiting = new Map();
const listeners = new Set();
socket.addEventListener('message', (event) => {
  const message = JSON.parse(event.data);
  if (message.id && waiting.has(message.id)) {
    const { resolve, reject } = waiting.get(message.id);
    waiting.delete(message.id);
    if (message.error) reject(new Error(message.error.message));
    else resolve(message.result);
    return;
  }
  for (const listener of listeners) listener(message);
});

function send(method, params = {}) {
  nextId += 1;
  const id = nextId;
  socket.send(JSON.stringify({ id, method, params }));
  return new Promise((resolve, reject) => waiting.set(id, { resolve, reject }));
}

function once(method, timeout = 20000) {
  return new Promise((resolve, reject) => {
    const timer = setTimeout(() => {
      listeners.delete(listener);
      reject(new Error(`Esperei ${method} por ${timeout} ms e ele não veio.`));
    }, timeout);
    const listener = (message) => {
      if (message.method !== method) return;
      clearTimeout(timer);
      listeners.delete(listener);
      resolve(message.params);
    };
    listeners.add(listener);
  });
}

async function evaluate(expression) {
  const { result, exceptionDetails } = await send('Runtime.evaluate', {
    expression,
    awaitPromise: true,
    returnByValue: true,
  });
  if (exceptionDetails)
    throw new Error(exceptionDetails.exception?.description ?? 'erro na página');
  return result.value;
}

// O que a pessoa vê: o aviso da casca, os botões da tela e a frase ligada a cada um.
const SNAPSHOT = `(() => {
  const banner = document.querySelector('app-offline-banner');
  const describe = (button) =>
    (button.getAttribute('aria-describedby')?.split(' ') ?? [])
      .map((id) => document.getElementById(id)?.textContent.trim() ?? '')
      .filter((text) => text !== '');
  return {
    endereco: location.pathname,
    navegadorDizOnline: navigator.onLine,
    titulo: document.querySelector('h1')?.textContent.trim() ?? null,
    aviso: banner ? banner.textContent.trim() : null,
    avisoRole: banner ? banner.getAttribute('role') : null,
    botoes: Array.from(document.querySelectorAll('main button')).map((button) => ({
      rotulo: button.textContent.trim(),
      estado: button.disabled ? 'desligado' : 'ligado',
      frase: describe(button),
    })),
    camposPreenchidos: Array.from(document.querySelectorAll('main input')).filter(
      (input) => input.type !== 'radio' && input.type !== 'checkbox' && input.value !== '',
    ).length,
    fonteDoTitulo: document.querySelector('h1')
      ? getComputedStyle(document.querySelector('h1')).fontFamily.split(',')[0].trim()
      : null,
    fonteOverpassCarregada: document.fonts.check('16px Overpass'),
    textoDaPagina: document.body.innerText.trim().length,
  };
})()`;

// Digita num campo como a pessoa digitaria (o formulário do Angular ouve o evento `input`).
// Nada é enviado: o script nunca toca num botão.
async function typeInto(selector, text) {
  await evaluate(`document.querySelector(${JSON.stringify(selector)})?.focus()`);
  await send('Input.insertText', { text });
}

async function shot(name) {
  await mkdir(outDir, { recursive: true });
  const { data } = await send('Page.captureScreenshot', { format: 'png' });
  await writeFile(path.join(outDir, name), Buffer.from(data, 'base64'));
}

const pageOffline = (offline) =>
  send('Network.emulateNetworkConditions', {
    offline,
    latency: 0,
    downloadThroughput: -1,
    uploadThroughput: -1,
  });

function cutInternet(name) {
  internet = false;
  phase = name;
  for (const tunnel of tunnels) tunnel.destroy();
  tunnels.clear();
  return pageOffline(true);
}

function restoreInternet(name) {
  internet = true;
  phase = name;
  return pageOffline(false);
}

// Abre um endereço e anota, a cada 250 ms, o que mudou na tela: quando o texto aparece, quando
// o aviso aparece e em que endereço o app parou. Para quando a tela fica 4 s sem mudar depois
// de ter texto, ou quando o tempo acaba.
async function openAndWatch(url, maxMs) {
  const started = Date.now();
  const marks = [];
  let last = '';
  let stableSince = started;
  await send('Page.navigate', { url });
  while (Date.now() - started < maxMs) {
    let now;
    try {
      now = await evaluate(`({
        endereco: location.pathname,
        texto: document.body ? document.body.innerText.trim().length : 0,
        aviso: !!document.querySelector('app-offline-banner'),
        barraDoApp: !!document.querySelector('header'),
      })`);
    } catch {
      now = { endereco: null, texto: 0, aviso: false, barraDoApp: false };
    }
    const key = JSON.stringify(now);
    if (key !== last) {
      marks.push({ aosMs: Date.now() - started, ...now });
      last = key;
      stableSince = Date.now();
    }
    if (now.texto > 0 && Date.now() - stableSince > 4000) break;
    await sleep(250);
  }
  return marks;
}

// Uma sessão no formato que o SDK guarda, toda inventada: o token não foi assinado por ninguém
// e não vale em servidor nenhum. Serve para o app, sem internet, achar que alguém já entrou.
function fakeSession(expiresInSeconds) {
  const now = Math.floor(Date.now() / 1000);
  const part = (value) => Buffer.from(JSON.stringify(value)).toString('base64url');
  const user = {
    id: '00000000-0000-4000-8000-000000000001',
    aud: 'authenticated',
    role: 'authenticated',
    email: 'pessoa.de.teste@alunos.utfpr.edu.br',
    app_metadata: { provider: 'email' },
    user_metadata: { full_name: 'Pessoa de Teste' },
    created_at: '2026-01-01T00:00:00.000Z',
  };
  return {
    access_token: [
      part({ alg: 'HS256', typ: 'JWT' }),
      part({ sub: user.id, aud: user.aud, role: user.role, exp: now + expiresInSeconds }),
      'assinatura-ficticia',
    ].join('.'),
    token_type: 'bearer',
    expires_in: 3600,
    expires_at: now + expiresInSeconds,
    refresh_token: 'renovacao-ficticia',
    user,
  };
}

const storeSession = (session) =>
  evaluate(
    `localStorage.setItem(${JSON.stringify(sessionKey)}, ${JSON.stringify(JSON.stringify(session))})`,
  );

const report = {};
try {
  await send('Page.enable');
  await send('Runtime.enable');
  await send('Network.enable');
  await send('Emulation.setDeviceMetricsOverride', {
    width: 390,
    height: 844,
    deviceScaleFactor: 2,
    mobile: true,
  });

  // 3. Primeira visita, com internet; o service worker instala e guarda os arquivos.
  let loaded = once('Page.loadEventFired');
  await send('Page.navigate', { url: `${ORIGIN}/entrar` });
  await loaded;
  report.swAtivo = await evaluate(
    `Promise.race([
       navigator.serviceWorker.ready.then((registration) => registration.active?.state ?? 'sem worker ativo'),
       new Promise((resolve) => setTimeout(() => resolve('não registrou em 45 s'), 45000)),
     ])`,
  );
  // O `prefetch` baixa os arquivos logo depois de instalar; esperamos o cache parar de crescer.
  let caches = {};
  let cached = -1;
  for (let attempt = 0; attempt < 30; attempt += 1) {
    await sleep(1000);
    caches = await evaluate(
      `caches.keys().then((names) => Promise.all(names.map((name) => caches.open(name).then((cache) => cache.keys()).then((keys) => [name.replace(/[0-9a-f]{40}/, '<versão>'), keys.length]))))
         .then((pairs) => Object.fromEntries(pairs))`,
    );
    const now = Object.values(caches).reduce((total, size) => total + size, 0);
    if (now > 0 && now === cached) break;
    cached = now;
  }
  report.cachesDoServiceWorker = caches;
  report.comInternet = await evaluate(SNAPSHOT);

  // Formulário válido, ainda com internet: o botão "Entrar" liga.
  await typeInto('main input[type="email"]', 'pessoa.de.teste@alunos.utfpr.edu.br');
  await typeInto('main input[type="password"]', 'uma-senha-que-nunca-sai-daqui');
  await sleep(500);
  report.comInternetFormularioPreenchido = await evaluate(SNAPSHOT);

  // 4. Sem servidor e sem internet, para a página e para o service worker.
  await new Promise((resolve) => {
    server.close(resolve);
    server.closeAllConnections?.();
  });
  await cutInternet('sem internet, sem ter entrado');
  await sleep(1500);
  // A conexão caiu com a tela aberta: o que a pessoa digitou continua lá (CA4).
  report.semInternetSemRecarregar = await evaluate(SNAPSHOT);
  await shot('1-sem-internet-formulario-preenchido.png');

  // Recarrega sem internet.
  loaded = once('Page.loadEventFired');
  await send('Page.reload');
  await loaded;
  await sleep(2500);
  report.semInternetDepoisDeRecarregar = await evaluate(SNAPSHOT);
  await shot('2-sem-internet-depois-de-recarregar.png');

  // Uma tela que pede conta, aberta sem internet e sem ter entrado.
  report.semInternetTelaQuePedeContaLinhaDoTempo = await openAndWatch(
    `${ORIGIN}/minhas-rotas/nova`,
    20000,
  );
  report.semInternetTelaQuePedeConta = await evaluate(SNAPSHOT);

  // 5. A internet volta, sem recarregar (o servidor continua desligado: o app veio do cache).
  await restoreInternet('a internet voltou');
  await sleep(1500);
  report.conexaoVoltouSemRecarregar = await evaluate(SNAPSHOT);
  await typeInto('main input[type="email"]', 'pessoa.de.teste@alunos.utfpr.edu.br');
  await typeInto('main input[type="password"]', 'uma-senha-que-nunca-sai-daqui');
  await sleep(500);
  report.conexaoVoltouFormularioPreenchido = await evaluate(SNAPSHOT);

  if (sessionKey) {
    // 6a. Quem já entrou, com o token ainda válido, abre o app sem internet.
    await cutInternet('sem internet, sessão válida');
    await sleep(500);
    await storeSession(fakeSession(3600));
    report.sessaoValidaLinhaDoTempo = await openAndWatch(`${ORIGIN}/minhas-rotas/nova`, 30000);
    report.sessaoValida = await evaluate(SNAPSHOT);
    await shot('3-sem-internet-sessao-valida-publicar-rota.png');

    // 6b. Quem já entrou, com o token vencido há uma hora, abre o app sem internet pelo ícone
    // (o `start_url` do app instalado é a raiz).
    phase = 'sem internet, sessão vencida';
    await storeSession(fakeSession(-3600));
    const blank = sleep(5000).then(() => shot('4-sem-internet-sessao-vencida-aos-5s.png'));
    report.sessaoVencidaLinhaDoTempo = await openAndWatch(`${ORIGIN}/`, 100000);
    await blank;
    report.sessaoVencida = await evaluate(SNAPSHOT);
    await shot('5-sem-internet-sessao-vencida-no-fim.png');

    // A sessão fictícia sai do navegador antes de qualquer outra coisa.
    report.sessaoFicticiaApagada = await evaluate(
      `(localStorage.removeItem(${JSON.stringify(sessionKey)}), localStorage.getItem(${JSON.stringify(sessionKey)}) === null)`,
    );
  }
  report.pedidosPelaInternet = traffic;
} catch (error) {
  report.erro = String(error?.message ?? error);
  report.pedidosPelaInternet = traffic;
} finally {
  socket.close();
  chrome.kill();
  if (server.listening) server.close();
  proxy.close();
  for (const tunnel of tunnels) tunnel.destroy();
  await sleep(500);
  await rm(profile, { recursive: true, force: true }).catch(() => {});
}

await mkdir(outDir, { recursive: true });
await writeFile(path.join(outDir, 'resultado.json'), `${JSON.stringify(report, null, 2)}\n`);
console.log(JSON.stringify(report, null, 2));
process.exit(report.erro ? 1 : 0);
