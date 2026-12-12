import { defineConfig } from '@playwright/test'

const baseURL = process.env.PORTFOLIO_BASE_URL ?? 'http://127.0.0.1:4189/'

export default defineConfig({
  testDir: './e2e',
  testMatch: '**/*.pw.ts',
  timeout: 75_000,
  workers: 1,
  outputDir: './test-results',
  reporter: [['list'], ['html', { open: 'never' }]],
  use: { baseURL, channel: 'chrome' },
  projects: [
    { name: 'interface', grepInvert: /mede FPS/ },
    {
      name: 'desempenho',
      grep: /mede FPS/,
      use: {
        // No macOS, a GPU mantém a cadência do Chrome sem janela.
        launchOptions: process.platform === 'darwin' ? { args: ['--enable-gpu'] } : undefined,
      },
    },
  ],
  webServer: process.env.PORTFOLIO_BASE_URL ? undefined : {
    command: 'npm run dev -- --host 127.0.0.1 --port 4189 --strictPort',
    url: baseURL,
    reuseExistingServer: true,
  },
})
