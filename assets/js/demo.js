import {readDemoWeights} from './demo-weights.js';

const demoAmount = document.querySelector('#demo-amount');
const demoStatus = document.querySelector('#demo-amount-status');
const demoRows = document.querySelectorAll('.demo-example tr[data-weight]');
const euros = new Intl.NumberFormat('es-ES', {style:'currency', currency:'EUR', useGrouping:'always'});
const units = new Intl.NumberFormat('es-ES', {minimumFractionDigits:2, maximumFractionDigits:2, useGrouping:'always'});

function updateDemoAllocation() {
  const valid = demoAmount.validity.valid;
  demoAmount.setAttribute('aria-invalid', String(!valid));
  demoStatus.textContent = valid ? '' : 'Introduce un importe entre 1 € y 1.000.000 €.';
  for (const row of demoRows) {
    const amount = demoAmount.valueAsNumber * Number(row.dataset.weight) / 100;
    row.cells[1].textContent = valid && row.dataset.price ? units.format(amount / Number(row.dataset.price)) : '—';
    row.cells[2].textContent = valid ? euros.format(amount) : '—';
  }
}

demoAmount.addEventListener('input', updateDemoAllocation);
updateDemoAllocation();

async function showPublishedWeights() {
  const status = document.querySelector('#demo-weights-status');
  try {
    const response = await fetch('https://sfinance-murex.vercel.app/reportes/centinela_v4_ucits_summary.json', {
      credentials:'omit', cache:'no-cache', signal:AbortSignal.timeout(8000),
    });
    if (!response.ok) throw new Error('Publicación no disponible');
    const {date, weights, liquidity} = readDemoWeights(await response.json());
    const percent = new Intl.NumberFormat('es-ES', {style:'percent', minimumFractionDigits:2, maximumFractionDigits:2});
    const dateText = new Intl.DateTimeFormat('es-ES', {dateStyle:'long', timeZone:'UTC'}).format(new Date(date + 'T00:00:00Z'));
    for (const row of document.querySelectorAll('[data-demo-block]')) {
      const weight = weights[row.dataset.demoBlock];
      row.querySelector('meter').value = weight;
      row.querySelector('strong').textContent = percent.format(weight);
      row.querySelector('[data-no-exposure]').hidden = weight > 0;
    }
    document.querySelector('#demo-liquidity strong').textContent = percent.format(liquidity);
    document.querySelector('#demo-weight-breakdown').hidden = false;
    status.textContent = 'Pesos reales al cierre del ' + dateText + '.';
  } catch {
    status.textContent = 'Los pesos del último cierre no están disponibles en este momento.';
  }
}

void showPublishedWeights();
