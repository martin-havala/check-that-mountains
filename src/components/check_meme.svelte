<script lang="ts">
	import { MOOD_IMAGE, type CurrData } from '#lib/model.ts';
	import { analyseData, renderData } from '#lib/data.ts';
	import { coins } from '#lib/coins.ts';
	import { DateInput } from 'date-picker-svelte';
	import img_check from '../assets/check_out.svg';
	import img_checking from '../assets/checking.svg';
	import clouds from '../assets/clouds.svg';
	import clouds_backwards from '../assets/clouds_backwards.svg';
	import img_desperate from '../assets/desperate.svg';
	import img_happy from '../assets/happy.svg';
	import img_suspect from '../assets/suspect.svg';
	import { range } from 'd3';
	import { backOut } from 'svelte/easing';
	import { prefersReducedMotion } from 'svelte/motion';
	import { scale } from 'svelte/transition';

	const yearAgo = new Date();
	yearAgo.setFullYear(yearAgo.getFullYear() - 1);
	const maxDate = new Date();
	maxDate.setDate(maxDate.getDate() - 3);

	const moodImages = {
		[MOOD_IMAGE.HAPPY]: img_happy,
		[MOOD_IMAGE.SAD]: img_desperate,
		[MOOD_IMAGE.DISAPPOINTED]: img_suspect
	};

	let svg: SVGSVGElement;
	let coin = $state.raw(coins[0]);
	let picked = $state.raw(yearAgo);
	const start = $derived(picked < coin.since ? coin.since : picked);
	let moodImg = $state(img_happy);
	let failed = $state(false);

	let menu: HTMLElement;
	let trigger: HTMLElement;
	let open = $state(false);
	// shortcut: the ring fits 8 bubbles, grow the radius before adding more than 9 coins
	const bubbles = $derived(
		coins
			.filter((c) => c !== coin)
			.map((c, i, others) => {
				const angle = (i / others.length) * 2 * Math.PI - Math.PI / 2;
				return { coin: c, x: 50 * Math.cos(angle), y: 50 * Math.sin(angle) };
			})
	);

	function pick(next: typeof coin) {
		coin = next;
		open = false;
		trigger.focus();
	}

	function closeOutside(event: Event) {
		if (!menu.contains(event.target as Node)) open = false;
	}

	function closeOnEscape(event: KeyboardEvent) {
		if (event.key !== 'Escape' || !open) return;
		open = false;
		trigger.focus();
	}

	// Bitstamp returns at most 1000 days per call
	async function fetchPage(market: string, start: number): Promise<CurrData[]> {
		const res = await fetch(
			`https://www.bitstamp.net/api/v2/ohlc/${market}/?step=86400&limit=1000&start=${start}`
		);
		if (!res.ok) throw new Error(`Bitstamp responded with ${res.status}`);
		const { data }: { data: { ohlc: { timestamp: string; close: string }[] } } = await res.json();
		if (!data.ohlc.length) throw new Error('Bitstamp returned no prices');
		return data.ohlc.map((day) => ({
			date: new Date(+day.timestamp * 1000),
			priceUsd: +day.close
		}));
	}

	async function fetchPrices(market: string, start: Date) {
		const starts = range(Math.floor(start.getTime() / 1000), Date.now() / 1000, 1000 * 86400);
		return (await Promise.all(starts.map((s) => fetchPage(market, s)))).flat();
	}

	$effect(() => {
		let stale = false; // set once another coin or date is picked
		fetchPrices(coin.market, start)
			.then((prices) => {
				if (stale) return;
				const result = analyseData(prices);
				renderData(svg, result);
				moodImg = moodImages[result.moodImg];
				failed = false;
			})
			.catch((error) => {
				if (stale) return;
				console.error(error);
				failed = true;
			});
		return () => {
			stale = true;
		};
	});
</script>

<svelte:window onclick={closeOutside} onfocusin={closeOutside} onkeydown={closeOnEscape} />

<div class="flex">
	<label for="start-date">When did you invest? &nbsp;</label>
	<DateInput
		id="start-date"
		value={start}
		min={coin.since}
		max={maxDate}
		closeOnSelection
		browseWithoutSelecting
		onselect={(date) => (picked = date)}
		format="yyyy-MM-dd"
	/>
</div>
{#if failed}
	<p role="alert">Could not load {coin.name} prices. Please try again later.</p>
{/if}
<div class="meme">
	<svg bind:this={svg}>
		<defs>
			<linearGradient id="gradient" gradientTransform="rotate(270, 0.5, 0.5)">
				<stop offset="0%" stop-color="#62b03e" />
				<stop offset="33%" stop-color="#62b03e" />
				<stop offset="33%" stop-color="#62b03e" />
				<stop offset="33%" stop-color="black" />
				<stop offset="33.5%" stop-color="black" />
				<stop offset="33.5%" stop-color="green" />

				<stop offset="44%" stop-color="green" />
				<stop offset="44%" stop-color="black" />
				<stop offset="44.5%" stop-color="black" />
				<stop offset="44.5%" stop-color="rgba(126, 126, 130, 1)" />
				<stop offset="77%" stop-color="rgba(126, 126, 130, 1)" />
				<stop offset="90%" stop-color="rgba(255, 255, 255, 1)" />
				<stop offset="100%" stop-color="rgba(255, 255, 255, 1)" />
			</linearGradient>
			<!-- one panel, in the coordinates of #hills and #plot -->
			<clipPath id="panel">
				<rect x="0" y="-30" width="300" height="300" />
			</clipPath>
			<rect
				id="frame"
				x="0"
				y="0"
				width="300"
				height="300"
				style="fill:none; stroke: black; stroke-width: 3px;pointer-events: none;"
			/>
		</defs>

		<image href={clouds_backwards} height="300" width="300" x="0" y="0" />
		<image href={clouds} height="300" width="300" x="0" y="300" />
		<image href={clouds} height="300" width="300" x="300" y="0" />
		<image href={clouds_backwards} height="300" width="300" x="300" y="300" />

		<g
			id="hills"
			class="hills"
			clip-path="url(#panel)"
			stroke-linecap="round"
			stroke-linejoin="round"
			transform="translate(300, 30)"
		></g>
		<use href="#hills" x="-300" y="300" />
		<g id="plot" clip-path="url(#panel)" transform="translate(0,330)"></g>
		<line x1="0" y1="360" x2="300" y2="360" />
		<line x1="0" y1="400" x2="300" y2="400" />
		<line x1="0" y1="440" x2="300" y2="440" />
		<line x1="0" y1="480" x2="300" y2="480" />
		<image href={img_check} height="300" width="300" />
		<image href={img_checking} height="300" width="300" x="0" y="320" />
		<image href={img_checking} height="300" width="300" x="300" y="0" />
		<image href={moodImg} height="300" width="300" x="300" y="300" />
		<image href={coin.icon} height="23" width="23" x="272" y="310" />
		<rect id="mainFrame" x="0" y="0" width="600" height="600" />
		<use href="#frame" x="0" y="0" />
		<use href="#frame" x="0" y="300" />
		<use href="#frame" x="300" y="0" />
		<use href="#frame" x="300" y="300" />
	</svg>
	<div class="coins" bind:this={menu}>
		<button
			class="trigger"
			bind:this={trigger}
			aria-label="Change cryptocurrency, now {coin.name}"
			aria-expanded={open}
			title="Change cryptocurrency"
			onclick={() => (open = !open)}
		></button>
		{#if open}
			{#each bubbles as bubble, i (bubble.coin.market)}
				<button
					class="bubble"
					style:left="{bubble.x}px"
					style:top="{bubble.y}px"
					style:transform-origin="calc(50% - {bubble.x}px) calc(50% - {bubble.y}px)"
					aria-label={bubble.coin.name}
					title={bubble.coin.name}
					onclick={() => pick(bubble.coin)}
					transition:scale|global={{
						duration: prefersReducedMotion.current ? 0 : 250,
						delay: prefersReducedMotion.current ? 0 : i * 30,
						easing: backOut
					}}
				>
					<img src={bubble.coin.icon} alt="" />
				</button>
			{/each}
		{/if}
	</div>
</div>

<style>
	svg {
		width: 600px;
		height: 600px;
		:global(path.skyline) {
			opacity: 1;
			fill: url('#gradient');
		}

		:global(.currency) {
			stroke: orange;
			stroke-width: 3;
			opacity: 1;
		}

		:global(path) {
			fill: transparent;
			stroke-linecap: round;
			stroke-linejoin: round;
		}

		rect {
			stroke: black;
			stroke-width: 4;
			fill: transparent;
		}
		#mainFrame {
			stroke-width: 8;
			pointer-events: none;
		}

		line {
			stroke: orange;
			stroke-width: 1;
			opacity: 0.5;
		}
	}
	image {
		pointer-events: none;
	}
	.flex {
		display: flex;
		margin: 2em auto;
		justify-content: center;
		align-items: center;
		text-align: center;

		width: 100%;
	}
	.meme {
		position: relative;
		width: 600px;
	}
	/* zero-size box at the center of the coin icon, the ring is laid out around it */
	.coins {
		position: absolute;
		left: 283.5px;
		top: 321.5px;
	}
	.coins button {
		position: absolute;
		box-sizing: border-box;
		width: 34px;
		height: 34px;
		margin: -17px;
		padding: 0;
		border-radius: 50%;
		cursor: pointer;
	}
	.trigger {
		background: transparent;
		border: 0;
	}
	.trigger:hover {
		box-shadow: inset 0 0 0 4px rgb(255 255 255 / 0.6);
	}
	.bubble {
		background: white;
		border: 2px solid black;
	}
	.bubble img {
		display: block;
		width: 100%;
		transition: scale 0.15s;
	}
	.bubble:hover img {
		scale: 1.2;
	}
</style>
