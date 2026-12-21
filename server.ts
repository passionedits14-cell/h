import 'dotenv/config';
import crypto from 'crypto';
import express from 'express';
import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';
import { z } from 'zod';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const PORT = Number(process.env.PORT || 3000);
const isProduction = process.env.NODE_ENV === 'production';

// Permanent server-side upload directory for owner product, banner & festival photographs
const UPLOAD_DIR = path.resolve(process.cwd(), 'uploads');
fs.mkdirSync(UPLOAD_DIR, { recursive: true });

// Read Firebase project & database ID safely from firebase-applet-config.json for JWT audience and live ownership checks
let FIREBASE_PROJECT_ID = 'gen-lang-client-0363419347';
let FIREBASE_DATABASE_ID = 'ai-studio-c7a3dc9c-c805-4b33-b452-652b1bbf7a10';
try {
  const cfgPath = path.resolve(process.cwd(), 'firebase-applet-config.json');
  if (fs.existsSync(cfgPath)) {
    const parsed = JSON.parse(fs.readFileSync(cfgPath, 'utf8'));
    if (typeof parsed.projectId === 'string' && parsed.projectId.length > 0) {
      FIREBASE_PROJECT_ID = parsed.projectId;
    }
    if (typeof parsed.firestoreDatabaseId === 'string' && parsed.firestoreDatabaseId.length > 0) {
      FIREBASE_DATABASE_ID = parsed.firestoreDatabaseId;
    }
  }
} catch {
  // Keep fallback project/database ids
}

const OWNER_ADMIN_EMAIL = (process.env.OWNER_ADMIN_EMAIL || 'passionedits14@gmail.com').toLowerCase();
const STORE_WHATSAPP = (process.env.WHATSAPP_STORE_NUMBER || '919000177713').replace(/\D/g, '');

// Google public JWK cache for verifying Firebase ID tokens without requiring IAM Admin SDK
interface CachedJwks {
  keys: Array<{ kid: string; n: string; e: string; kty: string; alg?: string }>;
  expiresAt: number;
}
let jwksCache: CachedJwks | null = null;

async function fetchGoogleJwks(): Promise<CachedJwks['keys']> {
  if (jwksCache && Date.now() < jwksCache.expiresAt) {
    return jwksCache.keys;
  }
  const resp = await fetch(
    'https://www.googleapis.com/service_accounts/v1/jwk/securetoken@system.gserviceaccount.com'
  );
  if (!resp.ok) {
    throw new Error('Failed to load Google token verification keys');
  }
  const data = (await resp.json()) as { keys?: CachedJwks['keys'] };
  const keys = Array.isArray(data.keys) ? data.keys : [];
  jwksCache = { keys, expiresAt: Date.now() + 60 * 60 * 1000 };
  return keys;
}

interface VerifiedFirebaseUser {
  uid: string;
  email: string;
  emailVerified: boolean;
}

function base64UrlDecode(str: string): Buffer {
  const padded = str.replace(/-/g, '+').replace(/_/g, '/');
  const padLen = (4 - (padded.length % 4)) % 4;
  return Buffer.from(padded + '='.repeat(padLen), 'base64');
}

async function verifyFirebaseIdToken(authHeader?: string): Promise<VerifiedFirebaseUser | null> {
  if (!authHeader || !authHeader.startsWith('Bearer ')) return null;
  const token = authHeader.slice(7).trim();
  const parts = token.split('.');
  if (parts.length !== 3) return null;

  try {
    const header = JSON.parse(base64UrlDecode(parts[0]).toString('utf8')) as {
      alg?: string;
      kid?: string;
    };
    if (header.alg !== 'RS256' || !header.kid) return null;

    const payload = JSON.parse(base64UrlDecode(parts[1]).toString('utf8')) as {
      aud?: string;
      iss?: string;
      sub?: string;
      exp?: number;
      iat?: number;
      email?: string;
      email_verified?: boolean;
    };

    const nowSec = Math.floor(Date.now() / 1000);
    if (
      payload.aud !== FIREBASE_PROJECT_ID ||
      payload.iss !== `https://securetoken.google.com/${FIREBASE_PROJECT_ID}` ||
      !payload.sub ||
      typeof payload.exp !== 'number' ||
      payload.exp < nowSec
    ) {
      return null;
    }

    const keys = await fetchGoogleJwks();
    const jwk = keys.find((k) => k.kid === header.kid);
    if (!jwk) return null;

    const pubKey = crypto.createPublicKey({ key: jwk as crypto.JsonWebKey, format: 'jwk' });
    const verifier = crypto.createVerify('RSA-SHA256');
    verifier.update(`${parts[0]}.${parts[1]}`);
    verifier.end();

    const validSig = verifier.verify(pubKey, base64UrlDecode(parts[2]));
    if (!validSig) return null;

    return {
      uid: payload.sub,
      email: (payload.email || '').toLowerCase(),
      emailVerified: Boolean(payload.email_verified),
    };
  } catch {
    return null;
  }
}

async function isAdminUser(
  user: VerifiedFirebaseUser | null,
  authHeader?: string
): Promise<boolean> {
  if (!user || !user.emailVerified || !authHeader) return false;
  const base = `https://firestore.googleapis.com/v1/projects/${encodeURIComponent(
    FIREBASE_PROJECT_ID
  )}/databases/${encodeURIComponent(FIREBASE_DATABASE_ID)}/documents`;
  const headers = { Authorization: authHeader };

  try {
    const ownResp = await fetch(`${base}/ownership/current`, { headers });
    if (ownResp.status === 200) {
      const ownData = (await ownResp.json()) as {
        fields?: { ownerEmail?: { stringValue?: string } };
      };
      const liveOwnerEmail = ownData.fields?.ownerEmail?.stringValue?.toLowerCase() || '';
      if (liveOwnerEmail && liveOwnerEmail === user.email) {
        return true;
      }
      // Allow explicitly granted collaborators registered in /admins/{uid}
      const adminResp = await fetch(`${base}/admins/${encodeURIComponent(user.uid)}`, { headers });
      return adminResp.status === 200;
    }
    if (ownResp.status === 404) {
      // No ownership transfer document yet — honour bootstrap owner or registered collaborator
      if (user.email === OWNER_ADMIN_EMAIL) return true;
      const adminResp = await fetch(`${base}/admins/${encodeURIComponent(user.uid)}`, { headers });
      return adminResp.status === 200;
    }
    return false;
  } catch {
    return false;
  }
}

function isWhatsAppConfigured(): boolean {
  return Boolean(process.env.WHATSAPP_PHONE_NUMBER_ID && process.env.WHATSAPP_ACCESS_TOKEN);
}

function getPublicBaseUrl(req: express.Request): string {
  if (process.env.APP_URL && /^https?:\/\//i.test(process.env.APP_URL)) {
    return process.env.APP_URL.replace(/\/$/, '');
  }
  const proto = (req.headers['x-forwarded-proto'] as string) || req.protocol || 'https';
  const host = (req.headers['x-forwarded-host'] as string) || req.get('host') || `localhost:${PORT}`;
  return `${proto.split(',')[0].trim()}://${host.split(',')[0].trim()}`;
}

function toAbsoluteImageUrl(rawUrl: string, baseUrl: string): string {
  const trimmed = rawUrl.trim();
  if (/^https?:\/\//i.test(trimmed)) return trimmed;
  if (trimmed.startsWith('/')) return `${baseUrl}${trimmed}`;
  return '';
}

function detectImageExtension(buffer: Buffer): 'jpg' | 'png' | 'webp' | null {
  if (buffer.length < 12) return null;
  // JPEG FF D8 FF
  if (buffer[0] === 0xff && buffer[1] === 0xd8 && buffer[2] === 0xff) return 'jpg';
  // PNG 89 50 4E 47 0D 0A 1A 0A
  if (
    buffer[0] === 0x89 &&
    buffer[1] === 0x50 &&
    buffer[2] === 0x4e &&
    buffer[3] === 0x47
  ) {
    return 'png';
  }
  // WebP RIFF....WEBP
  if (
    buffer.subarray(0, 4).toString('ascii') === 'RIFF' &&
    buffer.subarray(8, 12).toString('ascii') === 'WEBP'
  ) {
    return 'webp';
  }
  return null;
}

const app = express();
app.set('trust proxy', 1);
app.use(express.json({ limit: '8mb' }));

// Security headers suitable for iframe preview
app.use((_req, res, next) => {
  res.setHeader('X-Content-Type-Options', 'nosniff');
  res.setHeader('Referrer-Policy', 'strict-origin-when-cross-origin');
  next();
});

// Safe integration readiness endpoint (booleans only — zero secrets exposed)
app.get('/api/health', (_req, res) => {
  res.json({
    ok: true,
    whatsappApiConfigured: isWhatsAppConfigured(),
    storeWhatsapp: STORE_WHATSAPP,
  });
});

// Public image retrieval with strict path confinement
app.get('/api/uploads/:filename', (req, res) => {
  const filename = req.params.filename || '';
  if (!/^[a-zA-Z0-9_\-]+\.(jpg|png|webp)$/.test(filename)) {
    res.status(400).json({ error: 'Invalid filename' });
    return;
  }
  const resolved = path.resolve(UPLOAD_DIR, filename);
  if (!resolved.startsWith(UPLOAD_DIR + path.sep)) {
    res.status(403).json({ error: 'Forbidden' });
    return;
  }
  if (!fs.existsSync(resolved)) {
    res.status(404).json({ error: 'Image not found' });
    return;
  }
  res.setHeader('Cache-Control', 'public, max-age=31536000, immutable');
  res.sendFile(resolved);
});

const uploadSchema = z.object({
  dataUrl: z.string().min(20).max(7_500_000),
  label: z.string().max(60).optional(),
});

// Authenticated owner image upload endpoint (JPEG/PNG/WebP verified by magic bytes)
app.post('/api/uploads', async (req, res) => {
  const user = await verifyFirebaseIdToken(req.headers.authorization);
  if (!(await isAdminUser(user, req.headers.authorization))) {
    res.status(403).json({ error: 'Owner authentication required to upload store photographs.' });
    return;
  }

  const parsed = uploadSchema.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: 'Invalid upload payload.' });
    return;
  }

  const match = /^data:image\/(jpeg|jpg|png|webp);base64,([A-Za-z0-9+/=\s]+)$/.exec(
    parsed.data.dataUrl
  );
  if (!match) {
    res.status(400).json({ error: 'Only JPEG, PNG, or WebP images are accepted.' });
    return;
  }

  const buffer = Buffer.from(match[2], 'base64');
  if (buffer.length > 5 * 1024 * 1024) {
    res.status(413).json({ error: 'Image exceeds 5 MB maximum size.' });
    return;
  }

  const ext = detectImageExtension(buffer);
  if (!ext) {
    res.status(400).json({ error: 'File contents do not match a supported image format.' });
    return;
  }

  const safePrefix = (parsed.data.label || 'vastra')
    .toLowerCase()
    .replace(/[^a-z0-9]/g, '')
    .slice(0, 18) || 'vastra';
  const filename = `${safePrefix}_${Date.now()}_${crypto.randomBytes(4).toString('hex')}.${ext}`;
  const targetPath = path.resolve(UPLOAD_DIR, filename);

  if (!targetPath.startsWith(UPLOAD_DIR + path.sep)) {
    res.status(400).json({ error: 'Invalid upload destination.' });
    return;
  }

  fs.writeFileSync(targetPath, buffer);
  const relativeUrl = `/api/uploads/${filename}`;
  const publicUrl = `${getPublicBaseUrl(req)}${relativeUrl}`;

  res.status(201).json({
    filename,
    url: relativeUrl,
    publicUrl,
    sizeBytes: buffer.length,
  });
});

// WhatsApp order dispatch (Cloud API with product images when configured; honest click-to-chat fallback otherwise)
const whatsappOrderSchema = z.object({
  orderId: z.string().min(3).max(64),
  customerName: z.string().min(1).max(120),
  phone: z.string().min(6).max(20),
  whatsapp: z.string().max(20).optional(),
  address: z.string().min(3).max(400),
  city: z.string().min(1).max(80),
  state: z.string().min(1).max(80),
  pincode: z.string().min(4).max(12),
  total: z.number().nonnegative(),
  subtotal: z.number().nonnegative(),
  discount: z.number().nonnegative().optional(),
  items: z
    .array(
      z.object({
        name: z.string().max(160),
        color: z.string().max(60),
        size: z.string().max(10),
        quantity: z.number().int().positive(),
        unitPrice: z.number().nonnegative(),
        imageUrl: z.string().max(500),
      })
    )
    .min(1)
    .max(40),
});

function buildWhatsAppOrderText(
  order: z.infer<typeof whatsappOrderSchema>,
  resolvedImages: string[]
): string {
  const waNum = order.whatsapp?.trim() || order.phone;
  const lines: string[] = [
    `*VASTRA CLOTH STORE — NEW ORDER*`,
    `Order ID: ${order.orderId}`,
    `Customer: ${order.customerName}`,
    `Mobile: ${order.phone}`,
    `WhatsApp: ${waNum}`,
    `Delivery Address: ${order.address}, ${order.city}, ${order.state} - ${order.pincode}`,
    ``,
    `*Ordered Items:*`,
  ];

  order.items.forEach((item, idx) => {
    const unit = item.unitPrice.toLocaleString('en-IN');
    const lineTotal = (item.unitPrice * item.quantity).toLocaleString('en-IN');
    lines.push(
      `${idx + 1}. ${item.name} | ${item.color} / Size ${item.size} | Qty: ${item.quantity} × ₹${unit} = ₹${lineTotal}`
    );
    if (resolvedImages[idx]) {
      lines.push(`   Image: ${resolvedImages[idx]}`);
    }
  });

  lines.push(``);
  lines.push(`Subtotal: ₹${order.subtotal.toLocaleString('en-IN')}`);
  if (order.discount && order.discount > 0) {
    lines.push(`Discount: -₹${order.discount.toLocaleString('en-IN')}`);
  }
  lines.push(`*Total Amount: ₹${order.total.toLocaleString('en-IN')}*`);
  lines.push(``);
  lines.push(`Thank you for shopping at Vastra Cloth Store, Kamalanagar, Anantapur.`);

  return lines.join('\n');
}

app.post('/api/whatsapp/send-order', async (req, res) => {
  const parsed = whatsappOrderSchema.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: 'Invalid WhatsApp order payload.' });
    return;
  }

  const baseUrl = getPublicBaseUrl(req);
  const order = parsed.data;
  const resolvedImages = order.items.map((item) => toAbsoluteImageUrl(item.imageUrl, baseUrl));
  const message = buildWhatsAppOrderText(order, resolvedImages);
  const whatsappUrl = `https://wa.me/${STORE_WHATSAPP}?text=${encodeURIComponent(message)}`;

  if (!isWhatsAppConfigured()) {
    res.json({
      mode: 'click_to_chat_fallback',
      apiSent: false,
      statusLabel: 'Click-to-Chat Ready',
      message,
      whatsappUrl,
      imageUrls: resolvedImages.filter(Boolean),
      notice:
        'Direct WhatsApp order link is ready with itemized product details, prices, customer details, and accessible product image links.',
    });
    return;
  }

  const phoneNumberId = process.env.WHATSAPP_PHONE_NUMBER_ID!;
  const accessToken = process.env.WHATSAPP_ACCESS_TOKEN!;
  const graphVersion = process.env.WHATSAPP_GRAPH_VERSION || 'v21.0';
  const endpoint = `https://graph.facebook.com/${graphVersion}/${phoneNumberId}/messages`;

  try {
    let mediaSentCount = 0;
    const mediaFailures: string[] = [];

    for (let i = 0; i < order.items.length; i++) {
      const imgUrl = resolvedImages[i];
      if (!imgUrl) continue;
      const item = order.items[i];
      const caption = `${order.orderId} · ${item.name} (${item.color}, Size ${item.size}, Qty ${item.quantity}) — ₹${(
        item.unitPrice * item.quantity
      ).toLocaleString('en-IN')}`;

      const mediaResp = await fetch(endpoint, {
        method: 'POST',
        headers: {
          Authorization: `Bearer ${accessToken}`,
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          messaging_product: 'whatsapp',
          to: STORE_WHATSAPP,
          type: 'image',
          image: {
            link: imgUrl,
            caption,
          },
        }),
      });

      if (mediaResp.ok) {
        mediaSentCount += 1;
      } else {
        mediaFailures.push(item.name);
      }
    }

    const textResp = await fetch(endpoint, {
      method: 'POST',
      headers: {
        Authorization: `Bearer ${accessToken}`,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        messaging_product: 'whatsapp',
        to: STORE_WHATSAPP,
        type: 'text',
        text: { body: message },
      }),
    });

    if (!textResp.ok) {
      res.status(200).json({
        mode: 'click_to_chat_fallback',
        apiSent: false,
        statusLabel: 'Failed',
        message,
        whatsappUrl,
        imageUrls: resolvedImages.filter(Boolean),
        notice: 'WhatsApp API did not confirm delivery. Please use the WhatsApp click-to-chat link instead.',
      });
      return;
    }

    res.json({
      mode: 'cloud_api',
      apiSent: true,
      statusLabel: 'API Delivered',
      mediaSentCount,
      mediaFailures,
      message,
      whatsappUrl,
      imageUrls: resolvedImages.filter(Boolean),
    });
  } catch (err) {
    console.error('WhatsApp API error:', err);
    res.status(200).json({
      mode: 'click_to_chat_fallback',
      apiSent: false,
      statusLabel: 'Failed',
      message,
      whatsappUrl,
      imageUrls: resolvedImages.filter(Boolean),
      notice: 'WhatsApp API request failed. Use the click-to-chat link to send your order manually.',
    });
  }
});

// Festival WhatsApp greeting campaign dispatch (strictly opted-in recipients & owner auth)
const festivalCampaignSchema = z.object({
  festival: z.string().min(1).max(80),
  title: z.string().min(1).max(120),
  message: z.string().min(1).max(1200),
  imageUrl: z.string().max(500).optional(),
  recipients: z
    .array(
      z.object({
        name: z.string().max(120),
        phone: z.string().min(6).max(20),
        marketingConsent: z.literal(true),
      })
    )
    .max(500),
});

app.post('/api/whatsapp/send-festival', async (req, res) => {
  const user = await verifyFirebaseIdToken(req.headers.authorization);
  if (!(await isAdminUser(user, req.headers.authorization))) {
    res.status(403).json({ error: 'Owner authentication required.' });
    return;
  }

  const parsed = festivalCampaignSchema.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: 'Invalid campaign payload or non-consented recipient included.' });
    return;
  }

  if (!isWhatsAppConfigured()) {
    res.json({
      apiSent: false,
      mode: 'manual_ready',
      sentCount: 0,
      eligibleCount: parsed.data.recipients.length,
      message:
        'Campaign saved as Ready for Manual Send (only opted-in customers included). Use the WhatsApp share links to send greetings.',
    });
    return;
  }

  const phoneNumberId = process.env.WHATSAPP_PHONE_NUMBER_ID!;
  const accessToken = process.env.WHATSAPP_ACCESS_TOKEN!;
  const graphVersion = process.env.WHATSAPP_GRAPH_VERSION || 'v21.0';
  const endpoint = `https://graph.facebook.com/${graphVersion}/${phoneNumberId}/messages`;
  const baseUrl = getPublicBaseUrl(req);
  const absImg = parsed.data.imageUrl ? toAbsoluteImageUrl(parsed.data.imageUrl, baseUrl) : '';

  let sentCount = 0;
  for (const r of parsed.data.recipients) {
    const cleanPhone = r.phone.replace(/\D/g, '');
    const formatted = cleanPhone.length === 10 ? `91${cleanPhone}` : cleanPhone;
    const body = absImg
      ? {
          messaging_product: 'whatsapp',
          to: formatted,
          type: 'image',
          image: {
            link: absImg,
            caption: `${parsed.data.title}\n\n${parsed.data.message}\n\n— Vastra Cloth Store, Kamalanagar`,
          },
        }
      : {
          messaging_product: 'whatsapp',
          to: formatted,
          type: 'text',
          text: {
            body: `${parsed.data.title}\n\n${parsed.data.message}\n\n— Vastra Cloth Store, Kamalanagar`,
          },
        };

    try {
      const resp = await fetch(endpoint, {
        method: 'POST',
        headers: {
          Authorization: `Bearer ${accessToken}`,
          'Content-Type': 'application/json',
        },
        body: JSON.stringify(body),
      });
      if (resp.ok) sentCount += 1;
    } catch {
      // Continue dispatching to remaining opted-in recipients
    }
  }

  res.json({
    apiSent: sentCount > 0,
    mode: 'cloud_api',
    sentCount,
    eligibleCount: parsed.data.recipients.length,
  });
});

async function start() {
  if (!isProduction) {
    const { createServer: createViteServer } = await import('vite');
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distDir = path.resolve(process.cwd(), 'dist');
    app.use(express.static(distDir));
    app.get('*', (req, res) => {
      if (req.path.startsWith('/api/')) {
        res.status(404).json({ error: 'Not found' });
        return;
      }
      res.sendFile(path.join(distDir, 'index.html'));
    });
  }

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`Vastra Cloth Store server running on http://localhost:${PORT}`);
  });
}

start().catch((err) => {
  console.error('Failed to start server:', err);
  process.exit(1);
});
