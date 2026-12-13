/// <reference types="vitest/config" />
import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'
import tailwindcss from '@tailwindcss/vite'

// GitHub Pages serves this app from https://<user>.github.io/<REPO_NAME>/.
// Set REPO_NAME to your repository's name (must match exactly, case-sensitive).
// No git remote existed when this was written, so it defaults to the project folder name.
const REPO_NAME = 'office-in-out'

export default defineConfig({
  base: `/${REPO_NAME}/`,
  plugins: [react(), tailwindcss()],
  test: {
    environment: 'node',
    include: ['src/**/*.test.ts'],
  },
})
