// Claimant (remote) webpack config
import path from 'node:path'
import HtmlWebpackPlugin from 'html-webpack-plugin'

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
      // URL prefix for loading chunks (changes to 'auto' in step 1.4 when this becomes a remote)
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
    ],

    // Source maps: readable stack traces in DevTools
    devtool: isProd ? 'source-map' : 'eval-cheap-module-source-map',

    // Dev server (only used by `webpack serve`)
    devServer: {
      port: 3001,
      historyApiFallback: true, // unknown URLs serve index.html so client-side routes survive refresh
      hot: true,
    },
  }
}
