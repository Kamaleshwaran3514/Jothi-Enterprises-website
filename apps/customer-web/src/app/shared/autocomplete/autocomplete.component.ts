import { Component, Input, forwardRef } from '@angular/core';
import { ControlValueAccessor, NG_VALUE_ACCESSOR } from '@angular/forms';

/** Reusable typeahead input that works with Angular reactive forms. */
@Component({
  selector: 'app-autocomplete',
  imports: [],
  templateUrl: './autocomplete.component.html',
  styleUrl: './autocomplete.component.scss',
  providers: [{
    provide: NG_VALUE_ACCESSOR,
    useExisting: forwardRef(() => AutocompleteComponent),
    multi: true,
  }],
})
export class AutocompleteComponent implements ControlValueAccessor {
  @Input({ required: true }) options: string[] = [];
  @Input() label = '';
  @Input() placeholder = '';
  @Input() id = 'autocomplete';
  @Input() invalid = false;
  @Input() error = '';

  value = '';
  open = false;
  highlighted = 0;

  private onChange: (value: string) => void = () => undefined;
  private onTouched: () => void = () => undefined;

  get filtered(): string[] {
    const query = this.value.trim().toLowerCase();
    if (!query) {
      return this.options.slice(0, 8);
    }
    const starts = this.options.filter((option) => option.toLowerCase().startsWith(query));
    const contains = this.options.filter((option) =>
      !option.toLowerCase().startsWith(query) && option.toLowerCase().includes(query));
    return [...starts, ...contains].slice(0, 8);
  }

  writeValue(value: string | null): void {
    this.value = value ?? '';
  }

  registerOnChange(fn: (value: string) => void): void {
    this.onChange = fn;
  }

  registerOnTouched(fn: () => void): void {
    this.onTouched = fn;
  }

  onInput(event: Event): void {
    this.value = (event.target as HTMLInputElement).value;
    this.onChange(this.value);
    this.open = true;
    this.highlighted = 0;
  }

  onFocus(): void {
    this.open = true;
  }

  onBlur(): void {
    // Let a click on a suggestion land before closing the list.
    setTimeout(() => {
      this.open = false;
      this.onTouched();
    }, 120);
  }

  onKeydown(event: KeyboardEvent): void {
    if (event.key === 'ArrowDown') {
      event.preventDefault();
      this.open = true;
      this.highlighted = Math.min(this.highlighted + 1, this.filtered.length - 1);
    } else if (event.key === 'ArrowUp') {
      event.preventDefault();
      this.highlighted = Math.max(this.highlighted - 1, 0);
    } else if (event.key === 'Enter' && this.open && this.filtered.length > 0) {
      event.preventDefault();
      this.select(this.filtered[this.highlighted]);
    } else if (event.key === 'Escape') {
      this.open = false;
    }
  }

  select(option: string): void {
    this.value = option;
    this.onChange(option);
    this.onTouched();
    this.open = false;
  }

  clear(): void {
    this.value = '';
    this.onChange('');
    this.open = true;
  }
}
