import http from 'node:http';
import net from 'node:net';
import { afterAll, beforeAll, beforeEach, describe, expect, it } from 'vitest';
import { createApp } from '../server/app.ts';
import { disconnectDatabase, ensureDatabaseConnected } from '../server/config/database.ts';
import { resetRateLimits } from '../server/middleware/rateLimit.ts';
import { ProjectModel } from '../server/models/Project.ts';
import { UserModel } from '../server/models/User.ts';
import { UserSettingsModel } from '../server/models/UserSettings.ts';

let server: http.Server;
let baseUrl = '';

const sampleAnalysis = {
  isValidRequest: true,
  validationMessage: '',
  suggestedProjectName: 'Bakery Website',
  detectedProjectType: 'Website' as const,
  summary: 'Simple marketing website for a bakery.',
  confirmedRequirements: [
    {
      id: 'c1',
      title: 'Contact Form',
      evidence: 'with a contact form',
      explanation: 'Client requested a contact form.',
    },
  ],
  unclearRequirements: [],
  missingInformation: [],
  deliverables: [
    {
      id: 'd1',
      title: 'Home Page',
      description: 'Responsive landing page.',
      kind: 'confirmed' as const,
      completed: false,
    },
  ],
  clarificationQuestions: [],
  brief: {
    projectName: 'Bakery Website',
    projectOverview: 'Marketing website for a local bakery.',
    projectObjectives: ['Establish web presence'],
    confirmedRequirements: ['Contact form'],
    unclearRequirements: [],
    missingInformation: ['Timeline'],
    deliverables: ['Home Page'],
    projectConstraints: ['To be confirmed.'],
    acceptanceCriteria: ['To be confirmed.'],
    clarificationQuestions: ['When do you need to launch?'],
  },
};

function extractCookieValue(setCookieHeaders: string[] | undefined, cookieName: string): string | null {
  if (!setCookieHeaders?.length) return null;
  for (const header of setCookieHeaders) {
    if (header.startsWith(`${cookieName}=`)) {
      const pair = header.split(';')[0];
      const val = pair.slice(cookieName.length + 1);
      return val || null;
    }
  }
  return null;
}

async function startMockSmtpServer(): Promise<{
  port: number;
  getLastBody: () => string;
  close: () => Promise<void>;
}> {
  let lastBody = '';
  const smtpServer = net.createServer((socket) => {
    let inData = false;
    let buffer = '';
    socket.write('220 localhost ESMTP MockSMTP\r\n');

    socket.on('data', (chunk) => {
      const text = chunk.toString('utf8');
      buffer += text;

      if (inData) {
        if (buffer.includes('\r\n.\r\n')) {
          lastBody = buffer;
          inData = false;
          buffer = '';
          socket.write('250 2.0.0 OK queued\r\n');
        }
        return;
      }

      const lines = buffer.split('\r\n');
      buffer = lines.pop() || '';
      for (const line of lines) {
        const upper = line.toUpperCase();
        if (upper.startsWith('EHLO') || upper.startsWith('HELO')) {
          socket.write('250-localhost\r\n250 AUTH PLAIN LOGIN\r\n');
        } else if (upper.startsWith('AUTH')) {
          socket.write('235 2.7.0 Authentication successful\r\n');
        } else if (upper.startsWith('MAIL FROM') || upper.startsWith('RCPT TO')) {
          socket.write('250 2.1.0 OK\r\n');
        } else if (upper === 'DATA') {
          inData = true;
          socket.write('354 End data with <CR><LF>.<CR><LF>\r\n');
        } else if (upper === 'QUIT') {
          socket.write('221 Bye\r\n');
          socket.end();
        } else {
          socket.write('250 OK\r\n');
        }
      }
    });
  });

  await new Promise<void>((resolve) => {
    smtpServer.listen(0, '127.0.0.1', () => resolve());
  });
  const addr = smtpServer.address() as net.AddressInfo;

  return {
    port: addr.port,
    getLastBody: () => lastBody,
    close: () => new Promise<void>((resolve) => smtpServer.close(() => resolve())),
  };
}

describe('BriefReady MongoDB authentication & project isolation', () => {
  beforeAll(async () => {
    process.env.MONGODB_URI = '';
    process.env.JWT_SECRET = 'test_jwt_secret_for_vitest_suite_only_123456';
    process.env.EMAIL_HOST = '';
    process.env.EMAIL_USER = '';
    process.env.EMAIL_PASSWORD = '';

    await ensureDatabaseConnected();
    const app = createApp();
    server = http.createServer(app);
    await new Promise<void>((resolve) => {
      server.listen(0, '127.0.0.1', () => resolve());
    });
    const addr = server.address() as net.AddressInfo;
    baseUrl = `http://127.0.0.1:${addr.port}`;
  }, 30_000);

  beforeEach(async () => {
    resetRateLimits();
    await Promise.all([
      UserModel.deleteMany({}),
      UserSettingsModel.deleteMany({}),
      ProjectModel.deleteMany({}),
    ]);
  });

  afterAll(async () => {
    if (server) {
      await new Promise<void>((resolve) => server.close(() => resolve()));
    }
    await disconnectDatabase();
  });

  it('registers a new user, sets HTTP-only cookie, rejects duplicate email, and enforces strong passwords', async () => {
    const weakRes = await fetch(`${baseUrl}/api/auth/register`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', 'X-Requested-With': 'BriefReady' },
      body: JSON.stringify({
        fullName: 'Alex Rivera',
        email: 'alex@example.com',
        password: 'weak',
        confirmPassword: 'weak',
      }),
    });
    expect(weakRes.status).toBe(400);

    const registerRes = await fetch(`${baseUrl}/api/auth/register`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', 'X-Requested-With': 'BriefReady' },
      body: JSON.stringify({
        fullName: 'Alex Rivera',
        email: 'Alex@Example.com',
        password: 'StrongPassword!1',
        confirmPassword: 'StrongPassword!1',
      }),
    });
    expect(registerRes.status).toBe(201);
    const registerBody = await registerRes.json();
    expect(registerBody.user.email).toBe('alex@example.com');
    expect(registerBody.user.passwordHash).toBeUndefined();

    const setCookies = registerRes.headers.getSetCookie();
    expect(setCookies.some((c) => c.includes('briefready_session=') && c.includes('HttpOnly'))).toBe(true);

    const dupRes = await fetch(`${baseUrl}/api/auth/register`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', 'X-Requested-With': 'BriefReady' },
      body: JSON.stringify({
        fullName: 'Alex Duplicate',
        email: 'alex@example.com',
        password: 'StrongPassword!1',
        confirmPassword: 'StrongPassword!1',
      }),
    });
    expect(dupRes.status).toBe(409);
  });

  it('authenticates login, rejects incorrect password, persists session on /api/auth/me, and clears cookie on logout', async () => {
    await fetch(`${baseUrl}/api/auth/register`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', 'X-Requested-With': 'BriefReady' },
      body: JSON.stringify({
        fullName: 'Sam Jordan',
        email: 'sam@example.com',
        password: 'ValidPass!2026',
        confirmPassword: 'ValidPass!2026',
      }),
    });

    const badLogin = await fetch(`${baseUrl}/api/auth/login`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', 'X-Requested-With': 'BriefReady' },
      body: JSON.stringify({
        email: 'sam@example.com',
        password: 'WrongPassword!1',
        rememberMe: false,
      }),
    });
    expect(badLogin.status).toBe(401);

    const goodLogin = await fetch(`${baseUrl}/api/auth/login`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', 'X-Requested-With': 'BriefReady' },
      body: JSON.stringify({
        email: 'sam@example.com',
        password: 'ValidPass!2026',
        rememberMe: true,
      }),
    });
    expect(goodLogin.status).toBe(200);
    const cookieVal = extractCookieValue(goodLogin.headers.getSetCookie(), 'briefready_session');
    expect(cookieVal).toBeTruthy();

    // Session persistence check (/api/auth/me)
    const meRes = await fetch(`${baseUrl}/api/auth/me`, {
      headers: { Cookie: `briefready_session=${cookieVal}` },
    });
    expect(meRes.status).toBe(200);
    const meBody = await meRes.json();
    expect(meBody.user.email).toBe('sam@example.com');

    // Unauthenticated access to /api/auth/me & /api/projects is rejected
    const unauthMe = await fetch(`${baseUrl}/api/auth/me`);
    expect(unauthMe.status).toBe(401);
    const unauthProjects = await fetch(`${baseUrl}/api/projects`);
    expect(unauthProjects.status).toBe(401);

    // Logout clears session cookie
    const logoutRes = await fetch(`${baseUrl}/api/auth/logout`, {
      method: 'POST',
      headers: {
        Cookie: `briefready_session=${cookieVal}`,
        'X-Requested-With': 'BriefReady',
      },
    });
    expect(logoutRes.status).toBe(200);
    const clearedHeader = logoutRes.headers.getSetCookie().find((c) => c.startsWith('briefready_session='));
    expect(clearedHeader).toContain('briefready_session=;');
  });

  it('enforces strict per-user ownership on project records and blocks CSRF mutations without header/origin', async () => {
    const reg1 = await fetch(`${baseUrl}/api/auth/register`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', 'X-Requested-With': 'BriefReady' },
      body: JSON.stringify({
        fullName: 'Owner One',
        email: 'owner1@example.com',
        password: 'PasswordOne!1',
        confirmPassword: 'PasswordOne!1',
      }),
    });
    const cookie1 = extractCookieValue(reg1.headers.getSetCookie(), 'briefready_session');

    const reg2 = await fetch(`${baseUrl}/api/auth/register`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', 'X-Requested-With': 'BriefReady' },
      body: JSON.stringify({
        fullName: 'User Two',
        email: 'user2@example.com',
        password: 'PasswordTwo!2',
        confirmPassword: 'PasswordTwo!2',
      }),
    });
    const cookie2 = extractCookieValue(reg2.headers.getSetCookie(), 'briefready_session');

    // CSRF rejection when cookie-authenticated mutation omits Origin and X-Requested-With
    const csrfBlocked = await fetch(`${baseUrl}/api/projects`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Cookie: `briefready_session=${cookie1}`,
      },
      body: JSON.stringify({
        projectName: 'Owner Project',
        projectType: 'Website',
        originalRequest: 'Build a modern website for my business quickly.',
        analysis: sampleAnalysis,
      }),
    });
    expect(csrfBlocked.status).toBe(403);

    // Owner creates project
    const createRes = await fetch(`${baseUrl}/api/projects`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'X-Requested-With': 'BriefReady',
        Cookie: `briefready_session=${cookie1}`,
      },
      body: JSON.stringify({
        projectName: 'Owner Project',
        projectType: 'Website',
        originalRequest: 'Build a modern website for my business quickly.',
        analysis: sampleAnalysis,
      }),
    });
    expect(createRes.status).toBe(201);
    const created = await createRes.json();
    const projectId = created.project.id;

    // User 2 cannot list, read, update, or delete User 1's project
    const list2 = await fetch(`${baseUrl}/api/projects`, {
      headers: { Cookie: `briefready_session=${cookie2}` },
    });
    expect((await list2.json()).projects).toHaveLength(0);

    const read2 = await fetch(`${baseUrl}/api/projects/${projectId}`, {
      headers: { Cookie: `briefready_session=${cookie2}` },
    });
    expect(read2.status).toBe(404);

    const patch2 = await fetch(`${baseUrl}/api/projects/${projectId}`, {
      method: 'PATCH',
      headers: {
        'Content-Type': 'application/json',
        'X-Requested-With': 'BriefReady',
        Cookie: `briefready_session=${cookie2}`,
      },
      body: JSON.stringify({ projectName: 'Hacked' }),
    });
    expect(patch2.status).toBe(404);

    const del2 = await fetch(`${baseUrl}/api/projects/${projectId}`, {
      method: 'DELETE',
      headers: {
        'X-Requested-With': 'BriefReady',
        Cookie: `briefready_session=${cookie2}`,
      },
    });
    expect(del2.status).toBe(404);
  });

  it('explains missing SMTP credentials on forgot-password and completes full password reset + single-use token invalidation', async () => {
    await fetch(`${baseUrl}/api/auth/register`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', 'X-Requested-With': 'BriefReady' },
      body: JSON.stringify({
        fullName: 'Reset Tester',
        email: 'reset@example.com',
        password: 'InitialPass!1',
        confirmPassword: 'InitialPass!1',
      }),
    });

    // Missing credentials returns explicit 503 explanation instead of faking delivery
    const missingEmailRes = await fetch(`${baseUrl}/api/auth/forgot-password`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', 'X-Requested-With': 'BriefReady' },
      body: JSON.stringify({ email: 'reset@example.com' }),
    });
    expect(missingEmailRes.status).toBe(503);
    const missingEmailJson = await missingEmailRes.json();
    expect(missingEmailJson.error).toBe('EMAIL_NOT_CONFIGURED');

    // Now spin up mock SMTP server and configure credentials
    const smtp = await startMockSmtpServer();
    process.env.EMAIL_HOST = '127.0.0.1';
    process.env.EMAIL_PORT = String(smtp.port);
    process.env.EMAIL_USER = 'noreply@briefready.test';
    process.env.EMAIL_PASSWORD = 'smtp_test_password';

    try {
      const forgotRes = await fetch(`${baseUrl}/api/auth/forgot-password`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', 'X-Requested-With': 'BriefReady' },
        body: JSON.stringify({ email: 'reset@example.com' }),
      });
      expect(forgotRes.status).toBe(200);

      const rawMail = smtp.getLastBody().replace(/=\r\n/g, '').replace(/=3D/g, '=');
      const tokenMatch = rawMail.match(/token=([a-f0-9]{64})/i);
      expect(tokenMatch).toBeTruthy();
      const resetToken = tokenMatch![1];

      // Reset password using received token
      const resetRes = await fetch(`${baseUrl}/api/auth/reset-password`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', 'X-Requested-With': 'BriefReady' },
        body: JSON.stringify({
          token: resetToken,
          password: 'NewStrongPass!99',
          confirmPassword: 'NewStrongPass!99',
        }),
      });
      expect(resetRes.status).toBe(200);

      // Reusing same token fails immediately
      const reuseRes = await fetch(`${baseUrl}/api/auth/reset-password`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', 'X-Requested-With': 'BriefReady' },
        body: JSON.stringify({
          token: resetToken,
          password: 'AnotherStrongPass!88',
          confirmPassword: 'AnotherStrongPass!88',
        }),
      });
      expect(reuseRes.status).toBe(400);

      // Old password fails, new password succeeds
      const oldLogin = await fetch(`${baseUrl}/api/auth/login`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', 'X-Requested-With': 'BriefReady' },
        body: JSON.stringify({ email: 'reset@example.com', password: 'InitialPass!1' }),
      });
      expect(oldLogin.status).toBe(401);

      const newLogin = await fetch(`${baseUrl}/api/auth/login`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', 'X-Requested-With': 'BriefReady' },
        body: JSON.stringify({ email: 'reset@example.com', password: 'NewStrongPass!99' }),
      });
      expect(newLogin.status).toBe(200);
    } finally {
      process.env.EMAIL_HOST = '';
      process.env.EMAIL_USER = '';
      process.env.EMAIL_PASSWORD = '';
      await smtp.close();
    }
  });
});
