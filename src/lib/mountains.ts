import * as d3 from 'd3';
import type { CurrData } from '#lib/model.ts';

type Point = [x: number, y: number];

const BASE = 120; // price 0, about where the trees start
const FOOT = 150; // hidden behind the trees
// widths of the overlapping shadows right of a ridge, together they fade out away from it
const SHADE_BANDS = [0.12, 0.3, 0.5, 0.75, 1];

const path = (points: Point[]) => `M${points.join('L')}`;
const jitter = (size: number) => (Math.random() - 0.5) * size;

// Alternating peaks and valleys, starting with a peak. Ignores wiggles smaller than minSize.
export function findTurns(points: Point[], minSize: number) {
	const turns: Point[] = [];
	let extreme = points[0];
	let climbing = true;
	for (const p of points) {
		const climb = extreme[1] - p[1];
		if (climbing ? climb >= 0 : climb <= 0) {
			extreme = p;
		} else if (Math.abs(climb) > minSize) {
			turns.push(extreme);
			extreme = p;
			climbing = !climbing;
		}
	}
	return [...turns, extreme];
}

// A jagged line running down from a point
function spur([x, y]: Point, lean: number, length: number): Point[] {
	const steps = Math.ceil(length / 6);
	return d3
		.range(steps + 1)
		.map((i) => [
			x + (lean * i) / steps + (i && (i % 2 ? 1.5 : -1.5) + jitter(4)),
			y + (length * i) / steps + (i && jitter(3))
		]);
}

// An uneven, gently jagged line across the panel
function snowLine(): Point[] {
	let level = 40;
	return d3.range(-10, 320, 10).map((x, i) => {
		level += (40 - level) * 0.3 + jitter(10);
		return [x + jitter(8), level + (i % 2 && 2 + Math.random() * 6)];
	});
}

// SVG paths for the price line and the mountains below it, in a panel 300 wide
export function drawMountains(data: CurrData[]) {
	const x = d3.scaleTime([data[0].date, data[data.length - 1].date], [0, 300]);
	const y = d3.scaleLinear([0, d3.max(data, (d) => d.priceUsd)!], [BASE, 0]);
	const price = data.map((d): Point => [x(d.date), y(d.priceUsd)]);
	// one point per 2px, long periods have many more days than pixels
	const skyline = d3
		.groups(price, (p) => Math.round(p[0] / 2))
		.map(([, points]) => d3.least(points, (p) => p[1])!);

	const shades = SHADE_BANDS.map(() => '');
	let ridges = '';
	let cracks = '';
	const peaks = new Set<Point>();
	// big mountains first, then the smaller peaks on them
	for (const minSize of [25, 5]) {
		const turns = findTurns(skyline, minSize);
		for (let i = 0; i < turns.length; i += 2) {
			const peak = turns[i];
			if (peaks.has(peak)) continue;
			peaks.add(peak);
			const left = turns[i - 1] ?? skyline[0];
			const right = turns[i + 1] ?? skyline[skyline.length - 1];
			const size = Math.max(left[1], right[1]) - peak[1];
			// at most half of the mountain's height
			const length = Math.min(size * (1.8 + Math.random() * 0.8), (BASE - peak[1]) / 2);
			if (length < 6) continue;

			const toward = Math.random() < 0.4 ? left : right;
			const lean = (toward[0] - peak[0]) * 0.6;
			const ridge = spur(peak, Math.max(-length / 2, Math.min(lean, length / 2)), length);
			ridges += path(ridge);
			const width = Math.min((right[0] - peak[0]) * 1.2, length * 0.8);
			SHADE_BANDS.forEach((band, j) => {
				const edge = ridge.map(([rx, ry]): Point => {
					const down = Math.max(0, (ry - peak[1]) / length);
					return [rx + width * band * Math.max(0, 1 - down) ** 0.7, ry];
				});
				shades[j] += path([...ridge, ...edge.toReversed()]) + 'Z';
			});
			ridge.slice(1, -1).forEach((start, j) => {
				if (Math.random() < 0.35) return;
				const reach = (length - (start[1] - peak[1])) * (0.25 + Math.random() * 0.3);
				cracks += path(spur(start, (j % 2 ? -0.8 : 0.8) * reach, reach));
			});
		}
	}

	return {
		price: path(price),
		skyline: path(skyline),
		mountain: path([[0, FOOT], ...skyline, [300, FOOT]]),
		snow: path([[-10, 0], ...snowLine(), [310, 0]]),
		shades,
		ridges,
		cracks
	};
}
