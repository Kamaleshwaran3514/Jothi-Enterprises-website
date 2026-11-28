import { Component, ElementRef, EventEmitter, Input, Output, QueryList, ViewChildren, signal } from '@angular/core';

@Component({
  selector: 'app-otp-input',
  imports: [],
  templateUrl: './otp-input.component.html',
  styleUrl: './otp-input.component.scss',
})
export class OtpInputComponent {
  @Input() set value(value: string) {
    const chars = (value ?? '').replace(/\D/g, '').slice(0, 6).split('');
    this.digits.set(Array.from({ length: 6 }, (_, index) => chars[index] ?? ''));
  }
  @Output() readonly valueChange = new EventEmitter<string>();

  @ViewChildren('box') boxes?: QueryList<ElementRef<HTMLInputElement>>;

  readonly digits = signal<string[]>(Array(6).fill(''));

  onInput(index: number, event: Event): void {
    const input = event.target as HTMLInputElement;
    const digit = input.value.replace(/\D/g, '').slice(-1);
    const next = [...this.digits()];
    next[index] = digit;
    this.digits.set(next);
    this.emit();
    if (digit && index < 5) {
      this.boxes?.get(index + 1)?.nativeElement.focus();
    }
  }

  onKeydown(index: number, event: KeyboardEvent): void {
    if (event.key === 'Backspace' && !this.digits()[index] && index > 0) {
      this.boxes?.get(index - 1)?.nativeElement.focus();
    }
    if (event.key === 'ArrowLeft' && index > 0) {
      this.boxes?.get(index - 1)?.nativeElement.focus();
    }
    if (event.key === 'ArrowRight' && index < 5) {
      this.boxes?.get(index + 1)?.nativeElement.focus();
    }
  }

  onPaste(event: ClipboardEvent): void {
    const text = event.clipboardData?.getData('text') ?? '';
    const digits = text.replace(/\D/g, '').slice(0, 6);
    if (!digits) return;
    event.preventDefault();
    this.digits.set(Array.from({ length: 6 }, (_, index) => digits[index] ?? ''));
    this.emit();
    this.boxes?.get(Math.min(digits.length, 5))?.nativeElement.focus();
  }

  private emit(): void {
    this.valueChange.emit(this.digits().join(''));
  }
}
