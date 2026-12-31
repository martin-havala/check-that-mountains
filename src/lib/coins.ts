import bitcoin from '../assets/bitcoin.svg';
import cardano from '../assets/cardano.svg';
import dogecoin from '../assets/dogecoin.svg';
import ethereum from '../assets/ethereum.svg';
import litecoin from '../assets/litecoin.svg';
import solana from '../assets/solana.svg';
import xrp from '../assets/xrp.svg';

// since: first day in Bitstamp's price history
export const coins = [
	{ name: 'Bitcoin', market: 'btcusd', icon: bitcoin, since: new Date(2011, 7, 18) },
	{ name: 'Ethereum', market: 'ethusd', icon: ethereum, since: new Date(2017, 7, 16) },
	{ name: 'XRP', market: 'xrpusd', icon: xrp, since: new Date(2016, 11, 16) },
	{ name: 'Solana', market: 'solusd', icon: solana, since: new Date(2022, 7, 18) },
	{ name: 'Dogecoin', market: 'dogeusd', icon: dogecoin, since: new Date(2022, 11, 21) },
	{ name: 'Cardano', market: 'adausd', icon: cardano, since: new Date(2021, 10, 17) },
	{ name: 'Litecoin', market: 'ltcusd', icon: litecoin, since: new Date(2017, 5, 16) }
];
