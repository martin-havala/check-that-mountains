<script lang="ts">
	import type { Snippet } from 'svelte';

	let { children }: { children: Snippet } = $props();
</script>

<div class="body">
	{@render children()}
</div>

<style>
	.body {
		margin: auto;
		text-align: center;
		max-width: 600px;
	}
</style>
