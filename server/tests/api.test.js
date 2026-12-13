import { after, before, beforeEach, describe, it } from 'node:test';
import assert from 'node:assert/strict';
import mongoose from 'mongoose';
import request from 'supertest';
import { MongoMemoryServer } from 'mongodb-memory-server';
import { createApp } from '../src/app.js';
import { env } from '../src/config/env.js';
import { User } from '../src/models/User.js';
import { Analysis } from '../src/models/Analysis.js';
import { ChatMessage } from '../src/models/ChatMessage.js';
import { parseGitHubUrl } from '../src/services/githubService.js';
import { extractDependencies } from '../src/services/analyzerService.js';

let mongod;
let app;
const originalFetch = globalThis.fetch;

function mockGitHubFetch() {
  globalThis.fetch = async (url) => {
    const u = String(url);

    if (u === 'https://api.github.com/repos/octocat/sample-app') {
      return new Response(
        JSON.stringify({
          name: 'sample-app',
          html_url: 'https://github.com/octocat/sample-app',
          owner: { login: 'octocat' },
          default_branch: 'main',
          description: 'Sample Node Express app',
          stargazers_count: 42,
          forks_count: 7,
          open_issues_count: 2,
          license: { spdx_id: 'MIT' },
          size: 128,
          language: 'JavaScript',
          private: false,
        }),
        { status: 200, headers: { 'Content-Type': 'application/json' } }
      );
    }

    if (u === 'https://api.github.com/repos/octocat/sample-app/languages') {
      return new Response(JSON.stringify({ JavaScript: 8000, CSS: 2000 }), {
        status: 200,
        headers: { 'Content-Type': 'application/json' },
      });
    }

    if (u.startsWith('https://api.github.com/repos/octocat/sample-app/git/trees/main')) {
      return new Response(
        JSON.stringify({
          truncated: false,
          tree: [
            { path: 'README.md', type: 'blob', size: 120 },
            { path: 'package.json', type: 'blob', size: 300 },
            { path: 'src', type: 'tree' },
            { path: 'src/index.js', type: 'blob', size: 420 },
            { path: 'src/routes/auth.js', type: 'blob', size: 350 },
            { path: 'tests', type: 'tree' },
            { path: 'tests/app.test.js', type: 'blob', size: 210 },
          ],
        }),
        { status: 200, headers: { 'Content-Type': 'application/json' } }
      );
    }

    if (u.includes('/contents/package.json')) {
      const content = Buffer.from(
        JSON.stringify({
          name: 'sample-app',
          dependencies: { express: '^4.19.2', mongoose: '^8.0.0' },
          devDependencies: { vitest: '^2.0.0' },
        })
      ).toString('base64');
      return new Response(JSON.stringify({ type: 'file', encoding: 'base64', content, size: 300 }), {
        status: 200,
        headers: { 'Content-Type': 'application/json' },
      });
    }

    if (u.includes('/contents/README.md')) {
      const content = Buffer.from('# Sample App\nExpress API demo').toString('base64');
      return new Response(JSON.stringify({ type: 'file', encoding: 'base64', content, size: 32 }), {
        status: 200,
        headers: { 'Content-Type': 'application/json' },
      });
    }

    if (u.includes('/contents/src/index.js')) {
      const content = Buffer.from("import express from 'express';\nimport './routes/auth.js';\n").toString('base64');
      return new Response(JSON.stringify({ type: 'file', encoding: 'base64', content, size: 60 }), {
        status: 200,
        headers: { 'Content-Type': 'application/json' },
      });
    }

    if (u.includes('/contents/src/routes/auth.js')) {
      const content = Buffer.from("export const authRouter = () => 'ok';\n").toString('base64');
      return new Response(JSON.stringify({ type: 'file', encoding: 'base64', content, size: 40 }), {
        status: 200,
        headers: { 'Content-Type': 'application/json' },
      });
    }

    if (u === 'https://api.github.com/repos/octocat/missing-repo') {
      return new Response(JSON.stringify({ message: 'Not Found' }), { status: 404 });
    }

    if (u === 'https://api.github.com/repos/octocat/rate-limited') {
      return new Response(JSON.stringify({ message: 'API rate limit exceeded' }), {
        status: 403,
        headers: { 'x-ratelimit-remaining': '0', 'x-ratelimit-reset': String(Math.floor(Date.now() / 1000) + 120) },
      });
    }

    return new Response(JSON.stringify({ message: 'Not Found' }), { status: 404 });
  };
}

describe('GitLyze Backend API & Services', () => {
  before(async () => {
    env.geminiApiKey = '';
    env.openaiApiKey = '';
    mongod = await MongoMemoryServer.create();
    await mongoose.connect(mongod.getUri());
    app = createApp();
    mockGitHubFetch();
  });

  after(async () => {
    globalThis.fetch = originalFetch;
    await mongoose.disconnect();
    if (mongod) await mongod.stop();
  });

  beforeEach(async () => {
    await Promise.all([User.deleteMany({}), Analysis.deleteMany({}), ChatMessage.deleteMany({})]);
  });

  it('validates and parses GitHub repository URLs cleanly', () => {
    assert.deepEqual(parseGitHubUrl('https://github.com/expressjs/express.git'), {
      owner: 'expressjs',
      repo: 'express',
      canonicalUrl: 'https://github.com/expressjs/express',
    });
    assert.throws(() => parseGitHubUrl('https://gitlab.com/user/repo'), /github\.com/i);
    assert.throws(() => parseGitHubUrl('https://github.com/onlyowner'), /owner and name/i);
  });

  it('extracts dependencies from package.json and requirements.txt', () => {
    const deps = extractDependencies({
      'package.json': JSON.stringify({
        dependencies: { express: '^4.19.0' },
        devDependencies: { eslint: '^9.0.0' },
      }),
      'requirements.txt': 'fastapi==0.110.0\nuvicorn>=0.27.0\n# comment\n',
    });

    assert.equal(deps.length, 4);
    assert.ok(deps.some((d) => d.name === 'express' && d.kind === 'runtime'));
    assert.ok(deps.some((d) => d.name === 'eslint' && d.kind === 'dev'));
    assert.ok(deps.some((d) => d.name === 'fastapi' && d.version === '==0.110.0'));
  });

  it('registers user with hashed password, logs in, and enforces auth', async () => {
    const regRes = await request(app).post('/api/auth/register').send({
      name: 'Ada Lovelace',
      email: 'ada@example.com',
      password: 'password123',
    });

    assert.equal(regRes.status, 201);
    assert.ok(regRes.body.token);
    assert.equal(regRes.body.user.email, 'ada@example.com');
    assert.equal(regRes.body.user.password, undefined);

    const dbUser = await User.findOne({ email: 'ada@example.com' }).select('+password');
    assert.notEqual(dbUser.password, 'password123');
    assert.ok(dbUser.password.startsWith('$2'));

    const loginRes = await request(app).post('/api/auth/login').send({
      email: 'ada@example.com',
      password: 'password123',
    });
    assert.equal(loginRes.status, 200);
    assert.ok(loginRes.body.token);

    const meRes = await request(app)
      .get('/api/auth/me')
      .set('Authorization', `Bearer ${loginRes.body.token}`);
    assert.equal(meRes.status, 200);
    assert.equal(meRes.body.user.name, 'Ada Lovelace');

    const unauthRes = await request(app).get('/api/analysis');
    assert.equal(unauthRes.status, 401);
  });

  it('analyzes a GitHub repo, caches results, isolates users, answers chat, and deletes cleanly', async () => {
    const user1 = await request(app).post('/api/auth/register').send({
      name: 'User One',
      email: 'one@example.com',
      password: 'password123',
    });
    const user2 = await request(app).post('/api/auth/register').send({
      name: 'User Two',
      email: 'two@example.com',
      password: 'password123',
    });

    const token1 = user1.body.token;
    const token2 = user2.body.token;

    // Invalid URL
    const invalidRes = await request(app)
      .post('/api/analysis')
      .set('Authorization', `Bearer ${token1}`)
      .send({ repositoryUrl: 'not-a-repo' });
    assert.equal(invalidRes.status, 400);

    // 404 repo
    const missingRes = await request(app)
      .post('/api/analysis')
      .set('Authorization', `Bearer ${token1}`)
      .send({ repositoryUrl: 'https://github.com/octocat/missing-repo' });
    assert.equal(missingRes.status, 404);

    // Rate limited repo
    const rateRes = await request(app)
      .post('/api/analysis')
      .set('Authorization', `Bearer ${token1}`)
      .send({ repositoryUrl: 'https://github.com/octocat/rate-limited' });
    assert.equal(rateRes.status, 429);

    // Valid analysis
    const createRes = await request(app)
      .post('/api/analysis')
      .set('Authorization', `Bearer ${token1}`)
      .send({ repositoryUrl: 'https://github.com/octocat/sample-app' });

    assert.equal(createRes.status, 201);
    assert.equal(createRes.body.cached, false);
    const analysis = createRes.body.analysis;
    assert.equal(analysis.owner, 'octocat');
    assert.equal(analysis.repositoryName, 'sample-app');
    assert.equal(analysis.fileCount, 5);
    assert.equal(analysis.directoryCount, 2);
    assert.ok(analysis.dependencies.some((d) => d.name === 'express'));
    assert.ok(analysis.architecture.nodes.length > 0);

    // Cached repeat call
    const cachedRes = await request(app)
      .post('/api/analysis')
      .set('Authorization', `Bearer ${token1}`)
      .send({ repositoryUrl: 'https://github.com/octocat/sample-app' });
    assert.equal(cachedRes.status, 200);
    assert.equal(cachedRes.body.cached, true);

    // User 2 cannot access User 1's analysis
    const forbiddenGet = await request(app)
      .get(`/api/analysis/${analysis._id}`)
      .set('Authorization', `Bearer ${token2}`);
    assert.equal(forbiddenGet.status, 404);

    // Grounded AI Chat works even without LLM key (fallback)
    const chatRes = await request(app)
      .post(`/api/chat/${analysis._id}`)
      .set('Authorization', `Bearer ${token1}`)
      .send({ message: 'Where is auth handled?' });
    assert.equal(chatRes.status, 201);
    assert.equal(chatRes.body.assistantMessage.role, 'assistant');
    assert.ok(chatRes.body.assistantMessage.referencedFiles.includes('src/routes/auth.js'));

    // Delete analysis cascades chat messages
    const delRes = await request(app)
      .delete(`/api/analysis/${analysis._id}`)
      .set('Authorization', `Bearer ${token1}`);
    assert.equal(delRes.status, 200);

    const remainingChats = await ChatMessage.countDocuments({ analysisId: analysis._id });
    assert.equal(remainingChats, 0);
  });

  it('allows guest analysis and chat without login, then claims into user history on signup', async () => {
    const guestId = 'guest-session-12345';

    const guestAnalyze = await request(app)
      .post('/api/analysis')
      .set('x-guest-id', guestId)
      .send({ repositoryUrl: 'https://github.com/octocat/sample-app' });

    assert.equal(guestAnalyze.status, 201);
    const analysisId = guestAnalyze.body.analysis._id;
    assert.equal(guestAnalyze.body.analysis.userId, null);

    // Other guests cannot access this guest analysis
    const otherGuestGet = await request(app)
      .get(`/api/analysis/${analysisId}`)
      .set('x-guest-id', 'guest-session-99999');
    assert.equal(otherGuestGet.status, 404);

    // Guest can chat without logging in
    const guestChat = await request(app)
      .post(`/api/chat/${analysisId}`)
      .set('x-guest-id', guestId)
      .send({ message: 'Where is auth handled?' });
    assert.equal(guestChat.status, 201);

    // Sign up and claim analysis into user history
    const signup = await request(app).post('/api/auth/register').send({
      name: 'Grace Hopper',
      email: 'grace@example.com',
      password: 'password123',
    });
    assert.equal(signup.status, 201);

    const claimRes = await request(app)
      .post(`/api/analysis/${analysisId}/claim`)
      .set('Authorization', `Bearer ${signup.body.token}`)
      .set('x-guest-id', guestId);
    assert.equal(claimRes.status, 200);
    assert.ok(claimRes.body.analysis.userId);

    const listRes = await request(app)
      .get('/api/analysis')
      .set('Authorization', `Bearer ${signup.body.token}`);
    assert.equal(listRes.status, 200);
    assert.equal(listRes.body.analyses.length, 1);
    assert.equal(listRes.body.analyses[0]._id, analysisId);
  });

  it('supports name-only quick signup and automatically claims guest analyses', async () => {
    const guestId = 'guest-quick-98765';

    const guestAnalyze = await request(app)
      .post('/api/analysis')
      .set('x-guest-id', guestId)
      .send({ repositoryUrl: 'https://github.com/octocat/sample-app' });
    assert.equal(guestAnalyze.status, 201);
    const analysisId = guestAnalyze.body.analysis._id;

    const quickRes = await request(app)
      .post('/api/auth/quick')
      .set('x-guest-id', guestId)
      .send({ name: 'Sanath' });

    assert.equal(quickRes.status, 201);
    assert.equal(quickRes.body.user.name, 'Sanath');
    assert.ok(quickRes.body.token);

    const listRes = await request(app)
      .get('/api/analysis')
      .set('Authorization', `Bearer ${quickRes.body.token}`);
    assert.equal(listRes.status, 200);
    assert.equal(listRes.body.analyses.length, 1);
    assert.equal(listRes.body.analyses[0]._id, analysisId);
  });
});
