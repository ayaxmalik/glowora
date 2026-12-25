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
    state.country = activeMarket.code;
    state.currency = activeMarket.currency;
    localStorage.setItem('gb_country', state.country);
    localStorage.setItem('gb_currency', state.currency);
    currencySel.disabled = true;

    const allOption = document.createElement('option');\n    allOption.value = 'ALL'; allOption.textContent = 'All Countries'; countrySel.appendChild(allOption);\n    MARKETS.forEach(m => {
      const o = document.createElement('option');
      o.value = m.code; o.textContent = m.name; countrySel.appendChild(o);
      const c = document.createElement('option');
      c.value = m.currency; c.textContent = m.currency; currencySel.appendChild(c);
    });

    countrySel.value = state.country;
    currencySel.value = state.currency;

    countrySel.addEventListener('change', () => {
      state.country = countrySel.value;
      const m = MARKETS.find(x => x.code === state.country);
      state.currency = m.currency;
      currencySel.value = state.currency;
      localStorage.setItem('gb_country', state.country);
      localStorage.setItem('gb_currency', state.currency);
      document.dispatchEvent(new CustomEvent('marketchange'));
    });

  }

  function getMarket() {
    // Currency selector may override; country drives market pricing.
    return state.country;
  }
  function getCurrency() { return state.currency; }
  function priceFor(product) {
    return product.prices?.[getMarket()] ?? product.price ?? Object.values(product.prices || {})[0] ?? 0;
  }
  function format(amount) {
    return `${state.currency} ${Number(amount).toLocaleString()}`;
  }
  return { init, getMarket, getCurrency, priceFor, format };
})();