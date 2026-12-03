// Claimant (remote) webpack config
import path from 'node:path'
import webpack from 'webpack'
import HtmlWebpackPlugin from 'html-webpack-plugin'
// Read version ranges from package.json so the MF config never drifts from what npm installed
import pkg from './package.json' with { type: 'json' }

// Module Federation is built into webpack 5 (no extra package)
const { ModuleFederationPlugin } = webpack.container

// webpack calls this with CLI args; argv.mode comes from --mode
export default (_env, argv) => {
  const isProd = argv.mode === 'production'

  return {
    // Where webpack starts following imports
    entry: './src/index.ts',

    // Where the bundles go and how they are named
    output: {
      path: path.resolve(import.meta.dirname, 'dist'),
      // contenthash in prod: the name changes only when the content does (safe long-term caching)
      filename: isProd ? '[name].[contenthash].js' : '[name].js',
      // 'auto': chunks load from wherever remoteEntry.js was loaded (localhost:3001 or a CDN),
      // not from the host page's origin. '/' would make the Shell look for them on :3000.
      publicPath: 'auto',
      clean: true, // empty dist before each build
    },

    // Let imports omit these extensions
    resolve: {
      extensions: ['.tsx', '.ts', '.js'],
    },

    // Loaders: how each file type is turned into JS
    module: {
      rules: [
        {
          test: /\.[jt]sx?$/,
          exclude: /node_modules/,
          use: {
            loader: 'babel-loader',
            options: {
              presets: [
                '@babel/preset-env', // modern JS → what browsers support
                ['@babel/preset-react', { runtime: 'automatic' }], // JSX without `import React`
                '@babel/preset-typescript', // strip types (tsc checks them separately)
              ],
            },
          },
        },
      ],
    },

    // Plugins: extra build jobs
    plugins: [
      // Generates dist/index.html with the bundle <script> tags injected
      // excludeChunks: the standalone page doesn't need the container entry (chunk name = MF `name`)
      new HtmlWebpackPlugin({ template: './public/index.html', excludeChunks: ['claimant'] }),

      // Makes this build a federation container (remote)
      new ModuleFederationPlugin({
        // Global name of the container; hosts refer to it as claimant@<url>/remoteEntry.js
        name: 'claimant',
        // The small manifest file hosts download first
        filename: 'remoteEntry.js',
        // Public API: alias → local file. Nothing else in this app is reachable from outside
        exposes: {
          './App': './src/App', // the whole section, mounted by the Shell at /claims/*
          './ClaimStatusBadge': './src/components/ClaimStatusBadge', // a single component
        },
        // Libraries to negotiate with the host instead of always bundling a private copy.
        // singleton: React keeps internal state (the hooks dispatcher), so two copies on one
        // page break hooks ("Invalid hook call"). Whoever loads first provides it; the rest reuse it.
        shared: {
          react: { singleton: true, requiredVersion: pkg.dependencies.react },
          'react-dom': { singleton: true, requiredVersion: pkg.dependencies['react-dom'] },
          // Router state lives in React context: the remote must read the Shell's context object,
          // so it needs the same copy of react-router (else: "useNavigate() may be used only in the
          // context of a <Router>")
          'react-router': { singleton: true, requiredVersion: pkg.dependencies['react-router'] },
        },
      }),
    ],

    // Source maps: readable stack traces in DevTools
    devtool: isProd ? 'source-map' : 'eval-cheap-module-source-map',

    // Dev server (only used by `webpack serve`)
    devServer: {
      port: 3001,
      // The Shell (:3000) fetches files from here; allow cross-origin requests in dev
      headers: { 'Access-Control-Allow-Origin': '*' },
      historyApiFallback: true, // unknown URLs serve index.html so client-side routes survive refresh
      hot: true,
    },
  }
}
