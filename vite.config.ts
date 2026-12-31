import adapter from '@sveltejs/adapter-static';
import { sveltekit } from '@sveltejs/kit/vite';
import { defineConfig } from 'vite';

export default defineConfig(({ mode }) => ({
	plugins: [
		sveltekit({
			// GitHub Pages serves the committed docs/ folder
			adapter: adapter({ pages: 'docs' }),
			paths: { base: mode === 'development' ? '' : '/check-that-mountains' },
			// GitHub Pages' Jekyll ignores folders starting with an underscore
			appDir: 'app'
		})
	]
}));
