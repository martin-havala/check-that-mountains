import * as d3 from 'd3';
import { MOOD_IMAGE, type CurrData } from '#lib/model.ts';

export function analyseData(data: CurrData[]): {
	data: CurrData[];
	moodImg: MOOD_IMAGE;
	lines: CurrData[][];
	skyline: CurrData[];
} {
	const blur = Math.ceil(data.length / 23);
	const blurredData: CurrData[] = [];
	for (let i = blur; i < data.length; i++) {
		blurredData.push({
			date: data[i].date,
			priceUsd: data.slice(i - blur, i).reduce((ac, v, i) => ac + (i * v.priceUsd) / blur, 0)
		});
	}
	const hills = [data.slice(0, blur)];
	blurredData.reduce(
		(ac, v, i) => {
			if (i === blurredData.length - 1) {
				hills.push(data.slice(ac.startIndex + blur));
			}
			if (v.priceUsd > blurredData[i > 0 ? i - 1 : i].priceUsd) {
				if (!ac.growing && i - ac.startIndex > blur) {
					hills.push(data.slice(ac.startIndex + blur, i + blur));

					return {
						startIndex: i,
						peakIndex: i,
						peakValue: Number.MIN_SAFE_INTEGER,
						growing: true
					};
				}
				if (v.priceUsd > ac.peakValue) {
					return {
						...ac,
						peakIndex: i,
						peakValue: v.priceUsd,
						growing: true
					};
				}
			}
			return {
				...ac,
				growing: false
			};
		},
		{
			startIndex: 0,
			peakIndex: 0,
			peakValue: Number.MIN_SAFE_INTEGER,
			growing: true
		}
	);
	const lastSegment = hills[hills.length - 1];

	const moodImg =
		data[0].priceUsd < data[data.length - 1].priceUsd
			? data[data.length - lastSegment.length].priceUsd <
				lastSegment[lastSegment.length - 1].priceUsd
				? MOOD_IMAGE.HAPPY
				: MOOD_IMAGE.DISAPPOINTED
			: MOOD_IMAGE.SAD;

	const points: CurrData[] = [];
	hills.forEach((h) => {
		const min = d3.minIndex(h.map((h) => h.priceUsd));
		const max = d3.maxIndex(h.map((h) => h.priceUsd));
		points.push(h[Math.min(min, max)], h[Math.max(min, max)]);
	});

	const turningPoints = new Set(
		points.filter(
			(p, i) =>
				i === 0 ||
				i === points.length - 1 ||
				(p.priceUsd > points[i - 1].priceUsd && p.priceUsd > points[i + 1].priceUsd) ||
				(p.priceUsd < points[i - 1].priceUsd && p.priceUsd < points[i + 1].priceUsd)
		)
	);

	const res: CurrData[][] = [[]];
	const skyline: CurrData[] = [];
	let buf: CurrData[] = [];

	data.forEach((p, i) => {
		if ((turningPoints.has(p) && buf.length) || i === data.length - 1) {
			buf.push(p);
			let buf2: CurrData[] = [];
			if (buf[0].priceUsd > p.priceUsd) {
				const downLine = Math.floor(Math.random() * buf.length * 0.7);
				buf2 = buf.slice(0, downLine).map((p) => ({
					date: new Date(
						p.date.getTime() + buf[buf.length - 1].date.getTime() - buf[0].date.getTime()
					),
					priceUsd: p.priceUsd + buf[buf.length - 1].priceUsd - buf[0].priceUsd
				}));
			}
			const skylinePart = buf.filter((p, i) =>
				i === 0 || i === buf.length - 1 || Math.random() > 0.6
			);
			res.push([...skylinePart, ...buf2]);
			skyline.push(...skylinePart);
			buf = [];
		}
		buf.push(p);
	});
	return { data, moodImg, lines: res, skyline };
}

export function renderData(
	svg: SVGSVGElement,
	{ data, lines, skyline }: { data: CurrData[]; lines: CurrData[][]; skyline: CurrData[] }
) {
	const [minDate, maxDate] = d3.extent(data, (d) => d.date);
	const [minPrice, maxPrice] = d3.extent([...data.map((d) => d.priceUsd), 0]);
	if (!minDate || !maxDate || minPrice === undefined || maxPrice === undefined) return;

	const xScale = d3.scaleTime([minDate, maxDate], [0, 300]);
	const yScale = d3.scaleLinear([minPrice, maxPrice], [120, 0]);
	const line = d3
		.line<CurrData>()
		.x((d) => xScale(d.date))
		.y((d) => yScale(d.priceUsd));

	const hills = d3.select(svg).select('#hills');
	hills
		.selectAll('path.skyline')
		.data([
			[
				{ date: xScale.invert(0), priceUsd: yScale.invert(270) },
				...skyline,
				{ date: xScale.invert(300), priceUsd: yScale.invert(270) }
			]
		])
		.join('path')
		.attr('class', 'skyline')
		// colors are set here because the stylesheet does not reach the <use> copy of #hills in every browser
		.style('fill', "url('#gradient')")
		.attr('d', line)
		.attr('stroke-width', 2);
	hills
		.selectAll('path.peaks')
		.data(lines)
		.join('path')
		.attr('class', 'peaks')
		.attr('fill', 'transparent')
		.attr('stroke', 'black')
		.attr('d', line)
		.attr('stroke-width', (d, i) => (lines.length * 3 - i) / lines.length);

	d3.select(svg)
		.select('#plot')
		.selectAll('path.currency')
		.data([data])
		.join('path')
		.attr('class', 'currency')
		.attr('d', line);
}
