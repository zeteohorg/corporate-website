import { defineConfig, devices } from '@playwright/test';

// Set PREVIEW_PORT to run the tests of several checkouts on one machine.
const port = Number(process.env.PREVIEW_PORT || 4173);
const preview = `pnpm run preview --port ${port} --strictPort`;

export default defineConfig({
	testDir: 'tests',
	testMatch: /(.+\.)?(test|spec)\.[jt]s/,
	fullyParallel: true,
	workers: process.env.CI ? 2 : 4,
	// The news list loads many images, which is slow on small CI machines.
	timeout: 60_000,
	forbidOnly: !!process.env.CI,
	retries: process.env.CI ? 1 : 0,
	use: {
		baseURL: `http://localhost:${port}`,
		trace: 'on-first-retry'
	},
	projects: [{ name: 'chromium', use: { ...devices['Desktop Chrome'] } }],
	webServer: {
		// The CI workflow builds the site in an earlier step.
		command: process.env.CI ? preview : `pnpm run build && ${preview}`,
		port,
		timeout: 180_000,
		stdout: 'pipe',
		stderr: 'pipe'
	}
});
