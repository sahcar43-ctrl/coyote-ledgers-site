(function () {
  'use strict';

  const form = document.querySelector('#affordability-form');
  const output = document.querySelector('#affordability-result');
  const error = document.querySelector('#affordability-error');
  const currency = new Intl.NumberFormat('en-US', {
    style: 'currency', currency: 'USD', maximumFractionDigits: 0
  });

  function principalAndInterest(principal, annualRate, months) {
    const monthlyRate = annualRate / 1200;
    if (monthlyRate === 0) return principal / months;
    return principal * monthlyRate / -Math.expm1(-months * Math.log1p(monthlyRate));
  }

  function render(event) {
    event.preventDefault();
    output.hidden = true;
    error.hidden = true;
    if (!form.reportValidity()) return;

    const input = Object.fromEntries([...new FormData(form)].map(([key, value]) => [key, Number(value)]));
    if (input.downPayment > input.price) {
      error.textContent = 'Enter a down payment that is no more than the home price.';
      error.hidden = false;
      return;
    }
    const loan = input.price - input.downPayment;
    const months = input.term * 12;
    const principalPayment = principalAndInterest(loan, input.rate, months);
    const mortgageExtras = loan > 0 ? input.mortgageInsurance : 0;
    const monthlyHousing = principalPayment + (input.propertyTax + input.insurance + input.maintenance) / 12
      + input.hoa + mortgageExtras + input.utilities;
    const essential = monthlyHousing + input.childcare + input.expenses;
    const monthlyBuffer = input.takeHome - essential - input.savings;
    const cashToClose = input.downPayment + input.closing;
    const remaining = input.liquid - cashToClose;
    const reserveTarget = essential * input.reserveMonths;
    const rateStress = monthlyBuffer + principalPayment - principalAndInterest(loan, input.rate + input.rateShock, months);

    const values = {
      principalPayment, monthlyHousing, monthlyBuffer, cashToClose, remaining, reserveTarget,
      reserveGap: remaining - reserveTarget,
      expenseStress: monthlyBuffer - input.costShock,
      incomeStress: monthlyBuffer - input.takeHome * input.incomeShock / 100,
      rateStress
    };
    for (const [key, amount] of Object.entries(values)) {
      output.querySelector('[data-result="' + key + '"]').textContent = currency.format(amount);
    }
    output.hidden = false;
    if (event.type === 'submit' && event.isTrusted) output.focus();
  }

  form.addEventListener('submit', render);
  form.querySelector('button[type=submit]').disabled = false;
  form.requestSubmit();
})();
