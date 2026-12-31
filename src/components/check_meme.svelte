<script lang="ts">
	import { MOOD_IMAGE, type CurrData } from '#lib/model.ts';
	import { analyseData, renderData } from '#lib/data.ts';
	import { DateInput } from 'date-picker-svelte';
	import img_bitcoin from '../assets/bitcoin.svg';
	import img_check from '../assets/check_out.svg';
	import img_checking from '../assets/checking.svg';
	import clouds from '../assets/clouds.svg';
	import clouds_backwards from '../assets/clouds_backwards.svg';
	import img_desperate from '../assets/desperate.svg';
	import img_happy from '../assets/happy.svg';
	import img_suspect from '../assets/suspect.svg';
	import { range } from 'd3';
	import { onMount } from 'svelte';

	const startDate = new Date();
	startDate.setFullYear(startDate.getFullYear() - 1);
	// first day in Bitstamp's price history
	const minDate = new Date(2011, 7, 18);
	const maxDate = new Date();
	maxDate.setDate(maxDate.getDate() - 3);

	const moodImages = {
		[MOOD_IMAGE.HAPPY]: img_happy,
		[MOOD_IMAGE.SAD]: img_desperate,
		[MOOD_IMAGE.DISAPPOINTED]: img_suspect
	};

	let svg: SVGSVGElement;
	let moodImg = $state(img_happy);
	let failed = $state(false);

	// Bitstamp returns at most 1000 days per call
	async function fetchPage(start: number): Promise<CurrData[]> {
		const res = await fetch(
			`https://www.bitstamp.net/api/v2/ohlc/btcusd/?step=86400&limit=1000&start=${start}`
		);
		if (!res.ok) throw new Error(`Bitstamp responded with ${res.status}`);
		const { data }: { data: { ohlc: { timestamp: string; close: string }[] } } = await res.json();
		if (!data.ohlc.length) throw new Error('Bitstamp returned no prices');
		return data.ohlc.map((day) => ({
			date: new Date(+day.timestamp * 1000),
			priceUsd: +day.close
		}));
	}

	async function fetchPrices(start: Date) {
		const starts = range(Math.floor(start.getTime() / 1000), Date.now() / 1000, 1000 * 86400);
		return (await Promise.all(starts.map(fetchPage))).flat();
	}

	let latest: Date;

	async function update(start: Date) {
		latest = start;
		try {
			const prices = await fetchPrices(start);
			if (start !== latest) return; // a newer date was picked meanwhile
			const result = analyseData(prices);
			renderData(svg, result);
			moodImg = moodImages[result.moodImg];
			failed = false;
		} catch (error) {
			if (start !== latest) return;
			console.error(error);
			failed = true;
		}
	}

	onMount(() => {
		update(startDate);
	});
</script>

<div class="flex">
	<label for="start-date">When did you invest? &nbsp;</label>
	<DateInput
		id="start-date"
		value={startDate}
		min={minDate}
		max={maxDate}
		closeOnSelection
		onselect={update}
		format="yyyy-MM-dd"
	/>
</div>
{#if failed}
	<p role="alert">Could not load bitcoin prices. Please try again later.</p>
{/if}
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

	<g id="hills" class="hills" transform="translate(300, 30)"></g>
	<use href="#hills" x="-300" y="300" />
	<g id="plot" transform="translate(0,330)"></g>
	<line x1="0" y1="360" x2="300" y2="360" />
	<line x1="0" y1="400" x2="300" y2="400" />
	<line x1="0" y1="440" x2="300" y2="440" />
	<line x1="0" y1="480" x2="300" y2="480" />
	<image href={img_check} height="300" width="300" />
	<image href={img_checking} height="300" width="300" x="0" y="320" />
	<image href={img_checking} height="300" width="300" x="300" y="0" />
	<image href={moodImg} height="300" width="300" x="300" y="300" />
	<image href={img_bitcoin} height="23" width="23" x="272" y="310" />
	<rect id="mainFrame" x="0" y="0" width="600" height="600" />
	<use href="#frame" x="0" y="0" />
	<use href="#frame" x="0" y="300" />
	<use href="#frame" x="300" y="0" />
	<use href="#frame" x="300" y="300" />
</svg>

<style>
	svg {
		width: 600px;
		height: 600px;
		:global(path.skyline) {
			opacity: 1;
			fill: url('#gradient');
		}

		:global(path.peaks) {
			stroke: black;
			fill: transparent;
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
</style>
