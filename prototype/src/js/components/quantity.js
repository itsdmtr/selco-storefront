// CSP-safe quantity stepper. Limits come from data-min / data-max.
// Note: the CSP build doesn't track reactivity through getters, so derived
// flags are plain properties kept in sync by `sync()`.
document.addEventListener('alpine:init', () => {
  window.Alpine.data('initQuantity', () => ({
    qty: 1,
    min: 1,
    max: 99,
    atMin: true,
    atMax: false,

    init() {
      this.min = Number(this.$el.dataset.min ?? 1);
      this.max = Number(this.$el.dataset.max ?? 99);
      this.qty = Number(this.$el.dataset.value ?? this.min);
      this.sync();
    },

    sync() {
      this.atMin = this.qty <= this.min;
      this.atMax = this.qty >= this.max;
    },

    increment() {
      if (this.qty < this.max) this.qty += 1;
      this.sync();
    },

    decrement() {
      if (this.qty > this.min) this.qty -= 1;
      this.sync();
    },

    onInput(event) {
      const n = Number.parseInt(event.target.value, 10);
      if (!Number.isNaN(n)) this.qty = n;
      this.sync();
    },

    clamp() {
      this.qty = Math.min(this.max, Math.max(this.min, this.qty || this.min));
      this.sync();
    },
  }));
});
