import 'dotenv/config';
import crypto from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import express, { type Request, type Response } from 'express';
import { createServer as createViteServer } from 'vite';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const PORT = Number(process.env.PORT) || 3000;
const IS_PROD = process.env.NODE_ENV === 'production';

// Ephemeral in-memory HMAC signing secret (regenerated on boot; never committed or logged)
const TOKEN_SIGNING_KEY = crypto.randomBytes(32);
const TOKEN_TTL_MS = 1000 * 60 * 60 * 12; // 12 hours

// Persistent local store for first-run claimed admin hash (gitignored .data directory)
const DATA_DIR = path.resolve(__dirname, '.data');
const CREDENTIAL_FILE = path.resolve(DATA_DIR, 'admin-auth.json');

const USERNAME_PATTERN = /^[a-zA-Z0-9_.-]{3,40}$/;

interface StoredCredential {
  username: string;
  saltHex: string;
  hashHex: string;
  createdAt: string;
}

interface TokenPayload {
  sub: string;
  jti: string;
  exp: number;
}

const revokedTokenIds = new Set<string>();
const loginAttempts = new Map<string, { count: number; resetAt: number }>();
const RATE_LIMIT_WINDOW_MS = 15 * 60 * 1000;
const RATE_LIMIT_MAX_ATTEMPTS = 10;

function sha256Buffer(value: string): Buffer {
  return crypto.createHash('sha256').update(value, 'utf8').digest();
}

function safeEqualText(a: string, b: string): boolean {
  return crypto.timingSafeEqual(sha256Buffer(a), sha256Buffer(b));
}

function readStoredCredential(): StoredCredential | null {
  try {
    if (!fs.existsSync(CREDENTIAL_FILE)) return null;
    const raw = fs.readFileSync(CREDENTIAL_FILE, 'utf8');
    const parsed = JSON.parse(raw) as Partial<StoredCredential>;
    if (
      typeof parsed.username === 'string' &&
      typeof parsed.saltHex === 'string' &&
      typeof parsed.hashHex === 'string'
    ) {
      return {
        username: parsed.username,
        saltHex: parsed.saltHex,
        hashHex: parsed.hashHex,
        createdAt: typeof parsed.createdAt === 'string' ? parsed.createdAt : '',
      };
    }
    return null;
  } catch {
    return null;
  }
}

function writeStoredCredential(cred: StoredCredential): void {
  if (!fs.existsSync(DATA_DIR)) {
    fs.mkdirSync(DATA_DIR, { recursive: true, mode: 0o700 });
  }
  const tmpPath = path.resolve(DATA_DIR, `admin-auth.${crypto.randomBytes(6).toString('hex')}.tmp`);
  fs.writeFileSync(tmpPath, JSON.stringify(cred), { encoding: 'utf8', mode: 0o600 });
  fs.renameSync(tmpPath, CREDENTIAL_FILE);
}

function getCredentialSource(): 'env' | 'claimed' | 'unconfigured' {
  const envUser = process.env.ADMIN_USERNAME?.trim() ?? '';
  const envPass = process.env.ADMIN_PASSWORD ?? '';
  if (envUser.length >= 3 && envPass.length >= 6) {
    return 'env';
  }
  if (readStoredCredential()) {
    return 'claimed';
  }
  return 'unconfigured';
}

function verifyCredentials(usernameInput: string, passwordInput: string): { ok: boolean; canonicalUser: string } {
  const source = getCredentialSource();
  const normalizedInput = usernameInput.trim().toLowerCase();

  if (source === 'env') {
    const envUser = (process.env.ADMIN_USERNAME ?? '').trim();
    const envPass = process.env.ADMIN_PASSWORD ?? '';
    const userOk = safeEqualText(normalizedInput, envUser.toLowerCase());
    const passOk = safeEqualText(passwordInput, envPass);
    return { ok: userOk && passOk, canonicalUser: envUser };
  }

  if (source === 'claimed') {
    const stored = readStoredCredential();
    if (!stored) return { ok: false, canonicalUser: '' };
    const userOk = safeEqualText(normalizedInput, stored.username.toLowerCase());
    const derived = crypto.scryptSync(passwordInput, Buffer.from(stored.saltHex, 'hex'), 64);
    const expected = Buffer.from(stored.hashHex, 'hex');
    const passOk = derived.length === expected.length && crypto.timingSafeEqual(derived, expected);
    return { ok: userOk && passOk, canonicalUser: stored.username };
  }

  return { ok: false, canonicalUser: '' };
}

function signToken(username: string): { token: string; expiresAt: number } {
  const expiresAt = Date.now() + TOKEN_TTL_MS;
  const payload: TokenPayload = {
    sub: username,
    jti: crypto.randomBytes(16).toString('hex'),
    exp: expiresAt,
  };
  const encoded = Buffer.from(JSON.stringify(payload), 'utf8').toString('base64url');
  const sig = crypto
    .createHmac('sha256', TOKEN_SIGNING_KEY)
    .update(encoded, 'utf8')
    .digest('base64url');
  return { token: `${encoded}.${sig}`, expiresAt };
}

function verifyBearerToken(headerValue: string | undefined): TokenPayload | null {
  if (!headerValue || !headerValue.startsWith('Bearer ')) return null;
  const token = headerValue.slice('Bearer '.length).trim();
  const parts = token.split('.');
  if (parts.length !== 2) return null;
  const [encoded, sig] = parts;
  if (!encoded || !sig) return null;
  const expectedSig = crypto
    .createHmac('sha256', TOKEN_SIGNING_KEY)
    .update(encoded, 'utf8')
    .digest('base64url');
  if (!safeEqualText(sig, expectedSig)) return null;
  try {
    const payload = JSON.parse(Buffer.from(encoded, 'base64url').toString('utf8')) as TokenPayload;
    if (!payload || typeof payload.sub !== 'string' || typeof payload.jti !== 'string' || typeof payload.exp !== 'number') {
      return null;
    }
    if (Date.now() > payload.exp) return null;
    if (revokedTokenIds.has(payload.jti)) return null;
    return payload;
  } catch {
    return null;
  }
}

function isRateLimited(ipKey: string): boolean {
  const now = Date.now();
  const entry = loginAttempts.get(ipKey);
  if (!entry || now > entry.resetAt) {
    return false;
  }
  return entry.count >= RATE_LIMIT_MAX_ATTEMPTS;
}

function recordFailedAttempt(ipKey: string): void {
  const now = Date.now();
  const entry = loginAttempts.get(ipKey);
  if (!entry || now > entry.resetAt) {
    loginAttempts.set(ipKey, { count: 1, resetAt: now + RATE_LIMIT_WINDOW_MS });
  } else {
    entry.count += 1;
  }
  if (loginAttempts.size > 1000) {
    for (const [k, v] of loginAttempts.entries()) {
      if (now > v.resetAt) loginAttempts.delete(k);
    }
  }
}

function clearAttempts(ipKey: string): void {
  loginAttempts.delete(ipKey);
}

async function startServer() {
  const app = express();
  app.set('trust proxy', 1);
  app.use(express.json({ limit: '16kb' }));

  app.get('/api/admin/status', (req: Request, res: Response) => {
    const source = getCredentialSource();
    const session = verifyBearerToken(req.headers.authorization);
    res.setHeader('Cache-Control', 'no-store');
    res.json({
      configured: source !== 'unconfigured',
      source,
      authenticated: Boolean(session),
      username: session?.sub ?? null,
    });
  });

  app.post('/api/admin/setup', (req: Request, res: Response) => {
    res.setHeader('Cache-Control', 'no-store');
    const source = getCredentialSource();
    if (source !== 'unconfigured') {
      res.status(409).json({
        error: 'Admin login is already configured. Please sign in with your username and password.',
      });
      return;
    }

    const body = req.body as { username?: unknown; password?: unknown } | undefined;
    const username = typeof body?.username === 'string' ? body.username.trim() : '';
    const password = typeof body?.password === 'string' ? body.password : '';

    if (!USERNAME_PATTERN.test(username)) {
      res.status(400).json({
        error: 'Username must be 3 to 40 characters (letters, numbers, underscore, dot, or hyphen).',
      });
      return;
    }
    if (password.length < 6 || password.length > 128) {
      res.status(400).json({
        error: 'Password must be between 6 and 128 characters.',
      });
      return;
    }

    const salt = crypto.randomBytes(16);
    const derived = crypto.scryptSync(password, salt, 64);
    writeStoredCredential({
      username,
      saltHex: salt.toString('hex'),
      hashHex: derived.toString('hex'),
      createdAt: new Date().toISOString(),
    });

    const { token, expiresAt } = signToken(username);
    res.status(201).json({ token, username, expiresAt });
  });

  app.post('/api/admin/login', (req: Request, res: Response) => {
    res.setHeader('Cache-Control', 'no-store');
    const ipKey = req.ip || 'unknown';
    if (isRateLimited(ipKey)) {
      res.status(429).json({
        error: 'Too many failed login attempts. Please wait 15 minutes and try again.',
      });
      return;
    }

    const source = getCredentialSource();
    if (source === 'unconfigured') {
      res.status(400).json({
        error: 'Admin credentials are not set up yet. Complete the first-run setup form.',
      });
      return;
    }

    const body = req.body as { username?: unknown; password?: unknown } | undefined;
    const username = typeof body?.username === 'string' ? body.username : '';
    const password = typeof body?.password === 'string' ? body.password : '';

    if (!username.trim() || !password) {
      res.status(400).json({ error: 'Please enter both username and password.' });
      return;
    }

    const verification = verifyCredentials(username, password);
    if (!verification.ok) {
      recordFailedAttempt(ipKey);
      res.status(401).json({ error: 'Invalid username or password.' });
      return;
    }

    clearAttempts(ipKey);
    const { token, expiresAt } = signToken(verification.canonicalUser);
    res.json({ token, username: verification.canonicalUser, expiresAt });
  });

  app.post('/api/admin/logout', (req: Request, res: Response) => {
    res.setHeader('Cache-Control', 'no-store');
    const session = verifyBearerToken(req.headers.authorization);
    if (session) {
      if (revokedTokenIds.size > 500) {
        revokedTokenIds.clear();
      }
      revokedTokenIds.add(session.jti);
    }
    res.json({ ok: true });
  });

  if (IS_PROD) {
    const distDir = path.resolve(__dirname, 'dist');
    app.use(express.static(distDir, { index: false }));
    app.get(/^(?!\/api\/).*/, (_req: Request, res: Response) => {
      res.sendFile(path.join(distDir, 'index.html'));
    });
  } else {
    const vite = await createViteServer({
      plugins: [
        {
          name: 'disable-vite-client-ws',
          transform(code, id) {
            if (id.includes('vite/dist/client/client.mjs')) {
              return {
                code: code.replace(
                  'transport.connect(createHMRHandler(handleMessage));',
                  '/* HMR WebSocket disabled in middleware mode */',
                ),
                map: null,
              };
            }
            return null;
          },
        },
      ],
      server: {
        middlewareMode: true,
        hmr: false,
        ws: false,
        watch: process.env.DISABLE_HMR === 'true' ? null : undefined,
      },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  }

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`Vinu Store server running on http://0.0.0.0:${PORT}`);
  });
}

void startServer();
