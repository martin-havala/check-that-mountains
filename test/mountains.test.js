import assert from 'node:assert/strict';
import { test } from 'node:test';
import { drawMountains, findTurns } from '../src/lib/mountains.ts';

const prices = (values) =>
	values.map((priceUsd, i) => ({ priceUsd, date: new Date(Date.UTC(2020, 0, 1 + i)) }));

test('finds peaks and valleys but ignores small wiggles', () => {
	const points = [50, 20, 22, 19, 60, 58, 30].map((y, x) => [x, y]);
	assert.deepEqual(
		findTurns(points, 5).map(([x]) => x),
		[3, 4, 6]
	);
});

test('starts with a peak when the price falls from day one', () => {
	assert.deepEqual(findTurns([[0, 0], [1, 40], [2, 10]], 5).map(([x]) => x), [0, 1, 2]);
});

test('draws valid paths for awkward price histories', () => {
	const long = Array.from({ length: 5600 }, (_, i) => 100 + 90 * Math.sin(i / 50) + (i % 7));
	for (const values of [[1, 2], [2, 1], [5, 5, 5, 5], [0.00001, 0.00002, 0.00001], long]) {
		const paths = drawMountains(prices(values));
		assert.ok(paths.price && paths.mountain);
		assert.doesNotMatch(Object.values(paths).join(), /NaN|undefined|Infinity/);
	}
});

test('ridges are at most half as long as the mountain is high', () => {
	const values = Array.from({ length: 300 }, (_, i) => 100 + 90 * Math.sin(i / 8));
	const ridges = drawMountains(prices(values)).ridges.split('M').slice(1);
	assert.ok(ridges.length > 3);
	for (const ridge of ridges) {
		const heights = ridge.split('L').map((p) => +p.split(',')[1]);
		// 1.5 is the random jitter of the tip
		assert.ok(heights.at(-1) - heights[0] <= (120 - heights[0]) / 2 + 1.5);
	}
});
