// Shell (host) webpack config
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
      // URL prefix for loading chunks; the Shell is always served from the site root
      publicPath: '/',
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
      new HtmlWebpackPlugin({ template: './public/index.html' }),

      // Makes this build a federation host
      new ModuleFederationPlugin({
        name: 'shell',
        // Remote alias → '<container global name>@<URL of its remoteEntry.js>'
        // `import('claimant/X')` is then resolved at runtime from :3001, not at build time
        // (hardcoded for now; read from env in step 2.5, loaded at runtime in Phase 5)
        remotes: {
          claimant: 'claimant@http://localhost:3001/remoteEntry.js',
          approver: 'approver@http://localhost:3002/remoteEntry.js',
          finance: 'finance@http://localhost:3003/remoteEntry.js',
        },
        // One React for the whole page. singleton: never load a second copy, even on a version
        // mismatch (warns instead). requiredVersion: the range this app was built against.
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
      port: 3000,
      historyApiFallback: true, // unknown URLs serve index.html so client-side routes survive refresh
      hot: true,
    },
  }
}
