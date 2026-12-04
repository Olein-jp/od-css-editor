import { defineConfig, devices } from '@playwright/test';

export default defineConfig( {
	testDir: './tests/e2e',
	workers: 1,
	timeout: 60_000,
	expect: { timeout: 10_000 },
	use: {
		...devices[ 'Desktop Chrome' ],
		viewport: { width: 1440, height: 980 },
		baseURL: process.env.OD_CSS_EDITOR_URL ?? 'http://localhost:8889',
		trace: 'retain-on-failure',
	},
} );
