import test from 'node:test';
import assert from 'node:assert/strict';
import { fileURLToPath } from 'node:url';
import { createServer as createHttpServer } from 'node:http';
import React from 'react';
import { renderToString } from 'react-dom/server';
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
    const render = (path, loggedIn = false) => renderToString(
      React.createElement(RecoilRoot, { initializeState: ({ set }) => set(loginState, loggedIn) },
        React.createElement(StaticRouter, { location: path }, React.createElement(App))),
    );

    const publicPage = render('/');
    assert.match(publicPage, /Start your journal/);
    assert.match(publicPage, /id="welcome-heading"/);
    assert.doesNotMatch(publicPage, /Getting your space ready/);
    assert.doesNotMatch(publicPage, /mimo-loading-screen/);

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

    const renderResolved = (Component, session, cachedLogin) => renderToString(
      React.createElement(RecoilRoot, { initializeState: ({ set }) => set(loginState, cachedLogin) },
        React.createElement(StaticRouter, { location: '/' },
          React.createElement(Account.Provider, { value: { session, profile: null, completeOnboarding: async () => {} } },
            React.createElement(Component)))),
    );
    const confirmedSession = { user: { id: 'test-user', email: 'test@example.com', user_metadata: {} } };
    const signedInHome = renderResolved(Home, confirmedSession, false);
    assert.match(signedInHome, /mimo-world/);
    assert.doesNotMatch(signedInHome, /Start your journal/);

    await server.ssrLoadModule('/src/app/AuthenticatedApp.jsx');
    assert.doesNotMatch(renderResolved(AccountRoutes, confirmedSession, false), /Start your journal/);
    assert.match(renderResolved(AccountRoutes, null, true), /Start your journal/);
    // Allow the already-loaded authenticated route's lazy import to settle.
    await new Promise(resolve => setImmediate(resolve));
  } finally {
    await server.close();
  }
});
