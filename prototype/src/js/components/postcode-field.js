// CSP-safe Alpine component: UK postcode input (PR-LOC-01).
import { isValidUkPostcode, normalisePostcode } from '../../lib/postcode.ts';

document.addEventListener('alpine:init', () => {
  window.Alpine.data('initPostcodeField', () => ({
    value: '',
    invalid: false,
    touched: false,

    init() {
      this.value = this.$el.querySelector('input')?.getAttribute('value') ?? '';
    },

    onInput(event) {
      this.value = event.target.value;
      // Re-validate live only after the first blur, so we don't shout early.
      if (this.touched) this.invalid = !isValidUkPostcode(this.value);
    },

    validate() {
      this.touched = true;
      if (this.value.trim() === '') {
        this.invalid = false;
        return;
      }
      this.invalid = !isValidUkPostcode(this.value);
      if (!this.invalid) this.value = normalisePostcode(this.value);
    },
  }));
});
