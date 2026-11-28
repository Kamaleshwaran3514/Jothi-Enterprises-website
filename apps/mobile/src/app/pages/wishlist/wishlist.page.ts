import { Component, inject, OnInit, signal } from '@angular/core';
import { Router, RouterLink } from '@angular/router';
import { WishlistItem } from '../../core/models/shopping.model';
import { ShoppingService } from '../../core/services/shopping.service';

@Component({
  selector: 'app-wishlist',
  imports: [RouterLink],
  templateUrl: './wishlist.page.html',
  styleUrl: './wishlist.page.scss',
})
export class WishlistPage implements OnInit {
  private readonly shopping = inject(ShoppingService);
  private readonly router = inject(Router);
  readonly items = signal<WishlistItem[]>([]);
  readonly loading = signal(true);

  ngOnInit(): void { this.load(); }

  load(): void {
    this.shopping.wishlist().subscribe({
      next: (items) => { this.items.set(items); this.loading.set(false); },
      error: () => this.loading.set(false),
    });
  }

  remove(productId: number): void {
    this.shopping.removeFromWishlist(productId).subscribe((items) => this.items.set(items));
  }

  view(product: WishlistItem): void { void this.router.navigate(['/product', product.slug]); }
}
