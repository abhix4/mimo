import test from 'node:test';
import assert from 'node:assert/strict';
import { fileURLToPath } from 'node:url';
import { createServer as createHttpServer } from 'node:http';
import React from 'react';
import { PassThrough } from 'node:stream';
import { text } from 'node:stream/consumers';
import { renderToPipeableStream, renderToString } from 'react-dom/server';
import { StaticRouter } from 'react-router-dom/server.js';
import { RecoilRoot } from 'recoil';
import { createServer } from 'vite';
import react from '@vitejs/plugin-react';

test('initial app render shows the public homepage without bypassing account loading', async () => {
  const server = await createServer({
    root: fileURLToPath(new URL('../', import.meta.url)),
    configFile: false,
    envFile: false,
    plugins: [react()],
    resolve: { alias: { src: fileURLToPath(new URL('../src', import.meta.url)) } },
    // Attach Vite's WebSocket handler to an unlistened server. Rendering these
    // modules should not need a network port or a real Supabase project.
    server: { middlewareMode: true, hmr: { server: createHttpServer() }, watch: null },
    define: {
      'import.meta.env.VITE_SUPABASE_URL': JSON.stringify('https://auth.example'),
      'import.meta.env.VITE_SUPABASE_ANON_KEY': JSON.stringify('public-test-key'),
    },
    logLevel: 'error',
  });
  try {
    const { default: App, AccountRoutes } = await server.ssrLoadModule('/src/app/App.jsx');
    const { Account } = await server.ssrLoadModule('/src/features/auth/SessionGate.tsx');
    const { default: Home } = await server.ssrLoadModule('/src/features/thoughts/Home.jsx');
    const { loginState } = await server.ssrLoadModule('/src/app/state.js');
    const appAt = (path, loggedIn = false) => (
      React.createElement(RecoilRoot, { initializeState: ({ set }) => set(loginState, loggedIn) },
        React.createElement(StaticRouter, { location: path }, React.createElement(App)))
    );

    const render = (...args) => renderToString(appAt(...args));
    const publicPage = render('/');
    assert.match(publicPage, /Start your journal/);
    assert.match(publicPage, /id="welcome-heading"/);
    assert.match(publicPage, /href="\/onboarding\/preview"/);
    assert.match(publicPage, /href="\/world\/preview"/);
    for (const [, target] of publicPage.matchAll(/href="#([\w-]+)"/g)) {
      assert.ok(publicPage.includes('id="' + target + '"'), 'Missing destination for #' + target);
    }
    const { accessories } = await server.ssrLoadModule('@wishper/contracts');
    const { default: artwork } = await server.ssrLoadModule('/src/features/mascot/engine/mimo/mimo.svg?raw');
    for (const { id, name } of accessories) {
      assert.ok(publicPage.includes(name), 'Missing accessory choice for ' + name);
      assert.ok(artwork.includes('id="mimo-' + id + '"'), 'Missing mascot layer for ' + name);
    }
    assert.doesNotMatch(publicPage, /Getting your space ready/);
    assert.doesNotMatch(publicPage, /mimo-loading-screen/);

    // Wait for the deferred chat component. Keep the homepage and setup checks synchronous.
    const stream = new PassThrough();
    const chat = renderToPipeableStream(appAt('/world/preview'), {
      onAllReady: () => chat.pipe(stream),
      onError: error => stream.destroy(error),
    });
    const preview = await text(stream);
    assert.match(preview, /Preview with sample replies/);
    assert.doesNotMatch(preview, /Open your account/);
    assert.doesNotMatch(preview, /Write in journal/);

    const intro = render('/onboarding/preview');
    assert.match(intro, /What should I call you/);
    assert.match(intro, /Skip for now/);
    assert.match(intro, /won’t save your answers/);
    assert.doesNotMatch(intro, /Sign out/);
    const { practicePrompts } = await server.ssrLoadModule('/src/features/onboarding/prompts.ts');
    for (const { id, question } of practicePrompts) {
      const draft = render('/onboarding/preview?prompt=' + id);
      assert.match(draft, /aria-label="Practice entry"/);
      assert.ok(draft.includes(question), 'Practice draft should open with the ' + id + ' question');
      assert.doesNotMatch(draft, /Sign out/);
    }
    assert.match(render('/onboarding/preview?prompt=unknown'), /What should I call you/);
    assert.match(render('/onboarding?prompt=calm'), /Getting your space ready/);
    assert.match(render('/onboarding'), /Getting your space ready/);

    const accountPage = render('/journals');
    assert.match(accountPage, /Getting your space ready/);
    assert.doesNotMatch(accountPage, /Start your journal/);

    const returningUser = render('/', true);
    assert.match(returningUser, /Getting your space ready/);
    assert.doesNotMatch(returningUser, /Start your journal/);

    for (const callback of ['/?code=oauth-test-code', '/#access_token=test-token&token_type=bearer']) {
      const returningFromGoogle = render(callback);
      assert.match(returningFromGoogle, /Getting your space ready/);
      assert.doesNotMatch(returningFromGoogle, /Start your journal/);
    }

    const renderResolved = (Component, session, cachedLogin, path = '/') => renderToString(
      React.createElement(RecoilRoot, { initializeState: ({ set }) => set(loginState, cachedLogin) },
        React.createElement(StaticRouter, { location: path },
          React.createElement(Account.Provider, { value: { session, profile: null, completeOnboarding: async () => {} } },
            React.createElement(Component)))),
    );
    const confirmedSession = { user: { id: 'test-user', email: 'test@example.com', user_metadata: {} } };
    const signedInHome = renderResolved(Home, confirmedSession, false);
    assert.match(signedInHome, /mimo-world/);
    assert.doesNotMatch(signedInHome, /Start your journal/);

    const { default: SignedInApp } = await server.ssrLoadModule('/src/app/AuthenticatedApp.jsx');
    for (const path of ['/', '/journals', '/insights', '/talk', '/talk/sample', '/conversations', '/profile', '/shop']) {
      const page = renderResolved(SignedInApp, confirmedSession, true, path);
      if (path === '/') {
        assert.match(page, /Write in journal/);
        assert.match(page, /Talk to Mimo/);
      }
      if (path === '/insights') {
        assert.match(page, /aria-label="Journal date range"/);
        assert.match(page, /role="status".*journal-loading-mascot.*Looking through your journal/);
        assert.doesNotMatch(page, /Your insights start with one entry|No entries in this period|Writing rhythm/);
      }
      assert.equal(page.match(/aria-label="Main navigation"/g)?.length, 1, path);
      assert.match(page, /href="\/journals"/);
      assert.match(page, /href="\/talk"/);
      assert.match(page, /aria-label="Open your account"/);
    }
    assert.doesNotMatch(renderResolved(AccountRoutes, confirmedSession, false), /Start your journal/);
    assert.match(renderResolved(AccountRoutes, null, true), /Start your journal/);
    // Allow the already-loaded authenticated route's lazy import to settle.
    await new Promise(resolve => setImmediate(resolve));
  } finally {
    await server.close();
  }
});
