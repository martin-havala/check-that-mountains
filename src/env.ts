import { defineEnvVars } from '@sveltejs/kit/env';

export const variables = defineEnvVars({
	COINCAP_API_KEY: {
		description: 'CoinCap v3 key. Not a secret: it ships to every visitor in the JS bundle.',
		public: true,
		static: true
	}
});
