import { MOOD_IMAGE, type CurrData } from '#lib/model.ts';

export function analyseData(data: CurrData[]): MOOD_IMAGE {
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

	return data[0].priceUsd < data[data.length - 1].priceUsd
		? data[data.length - lastSegment.length].priceUsd < lastSegment[lastSegment.length - 1].priceUsd
			? MOOD_IMAGE.HAPPY
			: MOOD_IMAGE.DISAPPOINTED
		: MOOD_IMAGE.SAD;
}
