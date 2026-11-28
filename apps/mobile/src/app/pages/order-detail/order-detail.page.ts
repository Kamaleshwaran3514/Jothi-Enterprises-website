import { DatePipe } from '@angular/common';
import { Component, inject, OnInit, signal } from '@angular/core';
import { Capacitor } from '@capacitor/core';
import { Directory, Filesystem } from '@capacitor/filesystem';
import { Share } from '@capacitor/share';
import { firstValueFrom } from 'rxjs';
import { ActivatedRoute, RouterLink } from '@angular/router';
import { Order } from '../../core/models/order.model';
import { ShoppingService } from '../../core/services/shopping.service';

@Component({
  selector: 'app-order-detail',
  imports: [DatePipe, RouterLink],
  templateUrl: './order-detail.page.html',
  styleUrl: './order-detail.page.scss',
})
export class OrderDetailPage implements OnInit {
  private readonly route = inject(ActivatedRoute);
  private readonly shopping = inject(ShoppingService);

  readonly order = signal<Order | null>(null);
  readonly loading = signal(true);
  readonly message = signal<string | null>(null);
  readonly paymentResult = this.route.snapshot.queryParamMap.get('payment');

  ngOnInit(): void {
    const number = this.route.snapshot.paramMap.get('orderNumber') ?? '';
    this.shopping.order(number).subscribe({
      next: (order) => { this.order.set(order); this.loading.set(false); },
      error: () => this.loading.set(false),
    });
  }

  async downloadInvoice(): Promise<void> {
    const number = this.order()?.orderNumber;
    if (!number) return;

    try {
      const blob = await firstValueFrom(this.shopping.downloadInvoice(number));
      const filename = `invoice-${number}.pdf`;

      if (!Capacitor.isNativePlatform()) {
        const url = URL.createObjectURL(blob);
        const link = document.createElement('a');
        link.href = url;
        link.download = filename;
        link.click();
        URL.revokeObjectURL(url);
        return;
      }

      const base64 = await this.blobToBase64(blob);
      await Filesystem.writeFile({
        path: filename,
        data: base64,
        directory: Directory.Cache,
      });
      const uri = await Filesystem.getUri({ path: filename, directory: Directory.Cache });
      await Share.share({ title: 'Jothi Enterprises invoice', url: uri.uri });
    } catch (error: unknown) {
      this.message.set((error as { message?: string })?.message ?? 'Could not download invoice');
    }
  }

  private blobToBase64(blob: Blob): Promise<string> {
    return new Promise((resolve, reject) => {
      const reader = new FileReader();
      reader.onload = () => {
        const result = String(reader.result);
        resolve(result.substring(result.indexOf(',') + 1));
      };
      reader.onerror = () => reject(reader.error);
      reader.readAsDataURL(blob);
    });
  }

  cancel(): void {
    const order = this.order();
    if (!order) return;
    this.shopping.cancelOrder(order.orderNumber).subscribe({
      next: () => { this.message.set('Order cancelled.'); this.reload(order.orderNumber); },
      error: (error: unknown) => this.message.set((error as { error?: { message?: string } })?.error?.message ?? 'Action failed'),
    });
  }

  refund(): void {
    const order = this.order();
    if (!order) return;
    this.shopping.requestRefund(order.orderNumber, 'Customer request').subscribe({
      next: () => { this.message.set('Refund requested.'); this.reload(order.orderNumber); },
      error: (error: unknown) => this.message.set((error as { error?: { message?: string } })?.error?.message ?? 'Action failed'),
    });
  }

  private reload(number: string): void {
    this.shopping.order(number).subscribe((order) => this.order.set(order));
  }
}
