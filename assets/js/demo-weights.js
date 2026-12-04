const blockKeys = ['Equity', 'Bonds', 'HardAssets', 'LongVol', 'Cmdty'];

export function readDemoWeights(data) {
  const date = data?.asof;
  const close = new Date(date + 'T00:00:00Z');
  if (data?.currency !== 'EUR' || !/^\d{4}-\d{2}-\d{2}$/.test(date) || !Number.isFinite(close.getTime())
    || close.toISOString().slice(0, 10) !== date) throw new Error('Cierre no válido');

  const weights = {};
  let liquidity = 0;
  for (const key of blockKeys) {
    const weight = data.blocks_real?.[key]?.w_real;
    const holdings = Object.entries(data.holdings?.[key] ?? {}).filter(([, units]) => units > 0);
    if (!Number.isFinite(weight) || weight < 0 || weight > 1 || (weight > 0 && !holdings.length)) {
      throw new Error('Bloque incompleto');
    }
    const isCash = ticker => ticker === '__CASH__' || ticker === data.cash_proxy;
    const cashHoldings = holdings.filter(([ticker]) => isCash(ticker));
    let cashShare = 0;
    if (cashHoldings.length) {
      if (cashHoldings.length === holdings.length) cashShare = weight;
      else {
        let totalValue = 0;
        let cashValue = 0;
        for (const [ticker, units] of holdings) {
          const price = data.close_px?.[ticker] ?? (isCash(ticker) ? data.close_px?.[data.cash_proxy] ?? data.close_px?.__CASH__ : undefined);
          if (!Number.isFinite(price) || price <= 0) throw new Error('Precio de cierre incompleto');
          const value = units * price;
          totalValue += value;
          if (isCash(ticker)) cashValue += value;
        }
        cashShare = weight * cashValue / totalValue;
      }
    }
    liquidity += cashShare;
    weights[key] = Math.max(0, weight - cashShare);
  }
  const total = Object.values(weights).reduce((sum, weight) => sum + weight, liquidity);
  if (Math.abs(total - 1) > 0.005) throw new Error('Pesos de cierre incompletos');
  return {date, weights, liquidity};
}
