// CSP-safe quantity stepper. Limits come from data-min / data-max.
document.addEventListener('alpine:init', () => {
  window.Alpine.data('initQuantity', () => ({
    qty: 1,
    min: 1,
    max: 99,

    init() {
      this.min = Number(this.$el.dataset.min ?? 1);
      this.max = Number(this.$el.dataset.max ?? 99);
      this.qty = Number(this.$el.dataset.value ?? this.min);
    },

    get atMin() {
      return this.qty <= this.min;
    },

    get atMax() {
      return this.qty >= this.max;
    },

    increment() {
      if (!this.atMax) this.qty += 1;
    },

    decrement() {
      if (!this.atMin) this.qty -= 1;
    },

    onInput(event) {
      const n = Number.parseInt(event.target.value, 10);
      if (!Number.isNaN(n)) this.qty = n;
    },

    clamp() {
      this.qty = Math.min(this.max, Math.max(this.min, this.qty || this.min));
    },
  }));
});
