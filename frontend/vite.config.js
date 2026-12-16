
import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'
import tailwindcss from '@tailwindcss/vite'
import { fileURLToPath } from 'node:url'

export default defineConfig({
  plugins: [
    react(),
    tailwindcss(),
  ],
  resolve: {
    alias: {
      '@': fileURLToPath(new URL('./src', import.meta.url)),
    },
  },
  build: {
    rolldownOptions: {
      output: {
        codeSplitting: {
          groups: [
            {
              name: 'vendor-react',
              test: /node_modules[\\/](react|react-dom|scheduler|react-router|react-router-dom|react-redux|@reduxjs[\\/]toolkit|immer|reselect)[\\/]/,
            },
            {
              name: 'vendor-charts',
              test: /node_modules[\\/](recharts|d3-.*|victory-vendor|decimal\.js-light|eventemitter3|tiny-invariant)[\\/]/,
            },
            {
              name: 'vendor-markdown',
              test: /node_modules[\\/](react-markdown|remark-.*|unified|micromark.*|mdast-.*|hast-.*|unist-.*|vfile.*|bail|trough|devlop|property-information|space-separated-tokens|comma-separated-tokens|html-url-attributes|estree-walker|zwitch|longest-streak|ccount|escape-string-regexp|markdown-table|decode-named-character-reference|character-entities|trim-lines)[\\/]/,
            },
            {
              name: 'vendor-ui',
              test: /node_modules[\\/](lucide-react|radix-ui|@radix-ui|class-variance-authority|cn|clsx|tailwind-merge)[\\/]/,
            },
          ],
        },
      },
    },
  },
})
