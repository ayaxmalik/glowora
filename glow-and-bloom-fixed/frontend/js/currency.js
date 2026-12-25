const Currency = (() => {
  const state = {
    country: localStorage.getItem('gb_country') || 'PK',
    currency: localStorage.getItem('gb_currency') || 'PKR',
  };

  function init() {
    const countrySel = document.getElementById('countrySelect');
    const currencySel = document.getElementById('currencySelect');
    if (!countrySel || !currencySel) return;

    const activeMarket = MARKETS.find(m => m.code === state.country) || MARKETS[0];
    if (state.country !== 'ALL') state.country = activeMarket.code;
    state.currency = state.country === 'ALL' ? 'MIXED' : activeMarket.currency;
    localStorage.setItem('gb_country', state.country);
    localStorage.setItem('gb_currency', state.currency);

    const allOption = document.createElement('option');
    allOption.value = 'ALL';
    allOption.textContent = 'All Countries';
    countrySel.appendChild(allOption);

    MARKETS.forEach(m => {
      const o = document.createElement('option');
      o.value = m.code; o.textContent = m.name; countrySel.appendChild(o);
      const c = document.createElement('option');
      c.value = m.currency; c.textContent = m.currency; currencySel.appendChild(c);
    });

    if (state.country === 'ALL') {
      const mixed = document.createElement('option');
      mixed.value = 'MIXED'; mixed.textContent = 'Multiple currencies';
      currencySel.appendChild(mixed);
    }
    countrySel.value = state.country;
    currencySel.value = state.currency;
    currencySel.disabled = true;

    countrySel.addEventListener('change', () => {
      state.country = countrySel.value;
      const m = MARKETS.find(x => x.code === state.country);
      state.currency = state.country === 'ALL' ? 'MIXED' : m.currency;
      if (state.currency === 'MIXED' && !currencySel.querySelector('option[value="MIXED"]')) {
        const mixed = document.createElement('option');
        mixed.value = 'MIXED'; mixed.textContent = 'Multiple currencies';
        currencySel.appendChild(mixed);
      }
      currencySel.value = state.currency;
      localStorage.setItem('gb_country', state.country);
      localStorage.setItem('gb_currency', state.currency);
      document.dispatchEvent(new CustomEvent('marketchange'));
    });
  }

  function getMarket() { return state.country; }
  function getCurrency() { return state.currency; }
  function priceFor(product) {
    if (getMarket() === 'ALL') return Number(product.price ?? Object.values(product.prices || {})[0] ?? 0);
    return product.prices?.[getMarket()] ?? product.price ?? Object.values(product.prices || {})[0] ?? 0;
  }
  function format(amount, currency) {
    const code = currency || (state.currency === 'MIXED' ? '' : state.currency);
    return `${code ? code + ' ' : ''}${Number(amount).toLocaleString()}`;
  }
  return { init, getMarket, getCurrency, priceFor, format };
})();
