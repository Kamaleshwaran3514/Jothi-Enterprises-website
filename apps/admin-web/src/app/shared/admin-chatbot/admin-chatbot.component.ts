import { Component, inject, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { Observable } from 'rxjs';
import { environment } from '../../../environments/environment';
import { AdminApiService } from '../../core/services/admin-api.service';

interface ChatLink { label: string; url: string }
interface ChatMessage { role: 'bot' | 'user'; text: string; link?: ChatLink }
interface CacheEntry { text: string; at: number }

const STATUSES = ['PENDING_PAYMENT', 'PAID', 'PROCESSING', 'SHIPPED', 'DELIVERED', 'CANCELLED', 'REFUND_REQUESTED', 'REFUNDED'];
const HELP = [
  'Admin chat commands:',
  '• dashboard — store overview',
  '• orders [status] — list orders (e.g. orders pending)',
  '• cancelled — cancellations and reasons',
  '• status <ORDER> <STATUS> — change order status',
  '• ship <ORDER> <TRACKING> — add a Blue Dart shipment',
  '• products — catalogue count and first items',
  '• low stock — items below threshold',
  '• coupons — active coupon codes',
  '• customers — customer count and recent signups',
  '• reviews — recent reviews',
  '• reports — order and stock summary',
  '• notifications — low stock and cancellation alerts',
  '• weekly — 7-day store report',
  'Add “refresh” to any read command to fetch fresh data.',
  'Deletes, refunds and catalogue editing stay in the normal admin pages.',
].join('\n');

@Component({
  selector: 'app-admin-chatbot',
  imports: [FormsModule],
  templateUrl: './admin-chatbot.component.html',
  styleUrl: './admin-chatbot.component.scss',
})
export class AdminChatbotComponent {
  private readonly api = inject(AdminApiService);
  private readonly cache = new Map<string, CacheEntry>();
  private readonly ttlMs = 15_000;
  private prefetched = false;

  readonly open = signal(false);
  readonly busy = signal(false);
  readonly draft = signal('');
  readonly messages = signal<ChatMessage[]>([{
    role: 'bot',
    text: 'Admin assistant ready. Type “help” to see what I can do — view orders, change status, add shipments, check stock and reports.',
  }]);
  readonly quickReplies = ['notifications', 'weekly', 'help', 'dashboard', 'orders pending', 'low stock'];
  readonly unread = signal(0);
  private alertsShown = false;

  toggle(): void {
    const wasOpen = this.open();
    this.open.update((value) => !value);
    if (!wasOpen) {
      if (!this.prefetched) { this.prefetched = true; this.prefetch(); }
      this.loadNotifications(true);
    }
  }

  private wa(label: string, text: string): ChatLink {
    return { label, url: `https://wa.me/${environment.whatsappNumber}?text=${encodeURIComponent(text)}` };
  }

  private loadNotifications(announce = false): void {
    this.api.notifications().subscribe({
      next: (rows) => {
        const unread = rows.filter((row) => !row.read);
        this.unread.set(unread.length);
        if (announce && unread.length && !this.alertsShown) {
          this.alertsShown = true;
          this.bot(`🔔 You have ${unread.length} new alert(s). Type “notifications” to review or share on WhatsApp.`);
        }
      },
      error: () => undefined,
    });
  }

  /** Warms the cache in the background so the first command feels instant. */
  private prefetch(): void {
    const keep = (key: string, text: string) => this.cache.set(key, { text, at: Date.now() });
    this.api.dashboard().subscribe({
      next: (d) => keep('dashboard', `Orders: ${d.totalOrders} · Customers: ${d.totalCustomers} · Products: ${d.totalProducts}\nLow stock: ${d.lowStockItems} · Pending payments: ${d.pendingPayments}`),
      error: () => undefined,
    });
    this.api.orders(0, '').subscribe({
      next: (page) => keep('orders:', page.content.length
        ? `${page.content.length} matching order(s):\n${page.content.slice(0, 10).map((o) => `• ${o.orderNumber} · ${o.status} · ₹${o.total}`).join('\n')}`
        : 'No orders found for that filter.'),
      error: () => undefined,
    });
    this.api.products(0).subscribe({
      next: (page) => keep('products', `${page.totalElements} products. First items:\n${page.content.slice(0, 8).map((p) => `• ${p.name} · ₹${p.price} · stock ${p.stock}`).join('\n')}`),
      error: () => undefined,
    });
    this.api.inventory().subscribe({
      next: (rows) => {
        const low = rows.filter((row) => row.lowStock);
        keep('stock', low.length
          ? `${low.length} item(s) below threshold:\n${low.slice(0, 8).map((r) => `• ${r.productName} (${r.sku}) · ${r.available} left`).join('\n')}`
          : 'All items are above their low-stock threshold.');
      },
      error: () => undefined,
    });
    this.api.coupons().subscribe({
      next: (rows) => keep('coupons', rows.length
        ? `Coupons:\n${rows.map((c) => `• ${c.code} · ${c.discountType} ${c.discountValue}${c.active ? ' (active)' : ' (inactive)'}`).join('\n')}`
        : 'No coupons yet.'),
      error: () => undefined,
    });
  }

  sendInput(input: HTMLInputElement): void {
    const text = input.value.trim();
    if (!text || this.busy()) return;
    this.draft.set(text);
    this.send();
    input.value = '';
  }

  send(quick?: string): void {
    const text = (quick ?? this.draft()).trim();
    if (!text || this.busy()) return;
    this.messages.update((items) => [...items, { role: 'user', text }]);
    this.draft.set('');
    this.busy.set(true);
    this.run(text);
  }

  /** Answers repeated read commands instantly from a short-lived in-memory cache. */
  private cached<T>(key: string, source: Observable<T>, format: (value: T) => string, force = false): void {
    const hit = this.cache.get(key);
    if (!force && hit && Date.now() - hit.at < this.ttlMs) {
      this.bot(hit.text);
      return;
    }
    source.subscribe({
      next: (value) => {
        const text = format(value);
        this.cache.set(key, { text, at: Date.now() });
        this.bot(text);
      },
      error: (error: unknown) => this.fail(error),
    });
  }

  private invalidate(prefix: string): void {
    for (const key of this.cache.keys()) if (key.startsWith(prefix)) this.cache.delete(key);
  }

  private bot(text: string): void {
    this.messages.update((items) => [...items, { role: 'bot', text }]);
    this.busy.set(false);
  }

  private botWithLink(text: string, link: ChatLink): void {
    this.messages.update((items) => [...items, { role: 'bot', text, link }]);
    this.busy.set(false);
  }

  private fail(error: unknown): void {
    const message = (error as { error?: { message?: string } })?.error?.message ?? 'That command failed. Please try again.';
    this.bot(`⚠ ${message}`);
  }

  private run(raw: string): void {
    let text = raw.toLowerCase().trim();
    const force = text.endsWith(' refresh');
    if (force) text = text.slice(0, -8).trim();

    if (text === 'help' || text === '?' || text === 'commands') { this.bot(HELP); return; }
    if (text === 'clear cache') { this.cache.clear(); this.bot('Cache cleared. The next read command will fetch fresh data.'); return; }

    if (text === 'notifications' || text === 'alerts') {
      this.api.notifications().subscribe({
        next: (rows) => {
          const unread = rows.filter((row) => !row.read);
          const list = unread.length ? unread : rows.slice(0, 5);
          const summary = list.length ? list.map((n) => `• ${n.title} — ${n.body}`).join('\n') : 'No alerts yet.';
          const waText = `Jothi Enterprises alerts:\n${list.map((n) => `${n.title} — ${n.body}`).join('\n')}`.slice(0, 1200);
          this.botWithLink(`Alerts (${unread.length} unread):\n${summary}`, this.wa('Send alerts to WhatsApp', waText));
          for (const n of unread) this.api.markNotificationRead(n.id).subscribe({ error: () => undefined });
          this.unread.set(0);
        },
        error: (error: unknown) => this.fail(error),
      });
      return;
    }

    if (text === 'weekly' || text === 'weekly report') {
      this.api.weeklyReport().subscribe({
        next: (r) => {
          const text = `Weekly report (${r.from} to ${r.to}):\nOrders ${r.orders} · Cancelled ${r.cancelled}\nNew customers ${r.newCustomers} · Low stock ${r.lowStock}`;
          this.botWithLink(text, this.wa('Share report on WhatsApp', text));
        },
        error: (error: unknown) => this.fail(error),
      });
      return;
    }

    const statusCommand = text.match(/^status\s+(\S+)\s+(\S+)$/);
    if (statusCommand) {
      const order = statusCommand[1].toUpperCase();
      const status = statusCommand[2].toUpperCase();
      if (!STATUSES.includes(status)) { this.bot(`Unknown status. Use one of: ${STATUSES.join(', ')}`); return; }
      this.api.updateOrderStatus(order, status).subscribe({
        next: () => {
          this.invalidate('orders');
          this.invalidate('dashboard');
          this.invalidate('cancelled');
          this.bot(`✅ ${order} status changed to ${status}.`);
        },
        error: (error: unknown) => this.fail(error),
      });
      return;
    }

    const shipCommand = text.match(/^ship\s+(\S+)\s+(.+)$/);
    if (shipCommand) {
      const order = shipCommand[1].toUpperCase();
      const tracking = shipCommand[2].trim();
      this.api.createShipment(order, 'Blue Dart', tracking).subscribe({
        next: () => {
          this.invalidate('orders');
          this.invalidate('dashboard');
          this.bot(`✅ Shipment added to ${order}: Blue Dart · ${tracking}`);
        },
        error: (error: unknown) => this.fail(error),
      });
      return;
    }

    if (text === 'dashboard' || text === 'summary') {
      this.cached('dashboard', this.api.dashboard(), (d) => [
        `Orders: ${d.totalOrders} · Customers: ${d.totalCustomers} · Products: ${d.totalProducts}`,
        `Low stock: ${d.lowStockItems} · Pending payments: ${d.pendingPayments}`,
      ].join('\n'), force);
      return;
    }

    const orderMatch = text.match(/^orders(?:\s+([a-z_]+))?$/);
    if (orderMatch || text === 'cancelled') {
      if (text === 'cancelled') {
        this.cached('cancelled', this.api.cancelledOrders(), (rows) => rows.length
          ? `Cancelled orders (${rows.length}):\n${rows.slice(0, 8).map((o) => `• ${o.orderNumber} · ₹${o.total} · ${o.reason || 'No reason given'}`).join('\n')}`
          : 'No cancelled orders yet.', force);
        return;
      }
      const filter = orderMatch?.[1] ?? '';
      this.cached(`orders:${filter}`, this.api.orders(0, filter), (page) => {
        const matches = filter
          ? page.content.filter((o) => o.status.toLowerCase().includes(filter)
            || o.paymentStatus.toLowerCase().includes(filter))
          : page.content;
        return matches.length
          ? `${matches.length} matching order(s):\n${matches.slice(0, 10).map((o) => `• ${o.orderNumber} · ${o.status} · ₹${o.total}`).join('\n')}`
          : 'No orders found for that filter.';
      }, force);
      return;
    }

    if (text === 'products' || text === 'catalogue') {
      this.cached('products', this.api.products(0), (page) =>
        `${page.totalElements} products. First items:\n${page.content.slice(0, 8).map((p) => `• ${p.name} · ₹${p.price} · stock ${p.stock}`).join('\n')}`, force);
      return;
    }

    if (text === 'low stock' || text === 'stock') {
      this.cached('stock', this.api.inventory(), (rows) => {
        const low = rows.filter((row) => row.lowStock);
        return low.length
          ? `${low.length} item(s) below threshold:\n${low.slice(0, 8).map((r) => `• ${r.productName} (${r.sku}) · ${r.available} left`).join('\n')}`
          : 'All items are above their low-stock threshold.';
      }, force);
      return;
    }

    if (text === 'coupons') {
      this.cached('coupons', this.api.coupons(), (rows) => rows.length
        ? `Coupons:\n${rows.map((c) => `• ${c.code} · ${c.discountType} ${c.discountValue}${c.active ? ' (active)' : ' (inactive)'}`).join('\n')}`
        : 'No coupons yet.', force);
      return;
    }

    if (text === 'customers') {
      this.cached('customers', this.api.customers(0), (page) =>
        `${page.totalElements} customer(s). Recent:\n${page.content.slice(0, 8).map((c) => `• ${c.fullName} · ${c.email}`).join('\n')}`, force);
      return;
    }

    if (text === 'reviews') {
      this.cached('reviews', this.api.reviews(0), (page) =>
        `${page.totalElements} review(s). Recent:\n${page.content.slice(0, 8).map((r) => `• ${r.productName} · ${r.rating}★ · ${r.approved ? 'approved' : 'pending'}`).join('\n')}`, force);
      return;
    }

    if (text === 'reports' || text === 'report') {
      this.cached('reports', this.api.reports(), (r) => [
        `Orders ${r.totalOrders} · Paid ${r.paidOrders} · Pending ${r.pendingOrders}`,
        `COD ${r.codOrders} · Cancelled ${r.cancelledOrders} · Customers ${r.totalCustomers}`,
        `Revenue ₹${r.revenue} · Low stock ${r.lowStockItems}`,
      ].join('\n'), force);
      return;
    }

    this.bot('I didn’t recognise that command. Type “help” for the full list.');
  }
}
