import { DatePipe } from '@angular/common';
import { Component, inject, OnInit, signal } from '@angular/core';
import { AdminReview } from '../../core/models/admin.model';
import { AdminApiService } from '../../core/services/admin-api.service';

@Component({
  selector: 'app-admin-reviews',
  imports: [DatePipe],
  templateUrl: './reviews.component.html',
  styleUrl: './reviews.component.scss',
})
export class AdminReviewsComponent implements OnInit {
  private readonly api = inject(AdminApiService);
  readonly reviews = signal<AdminReview[]>([]);
  readonly loading = signal(true);
  readonly message = signal<string | null>(null);
  readonly page = signal(0);
  readonly totalPages = signal(0);

  ngOnInit(): void { this.load(); }

  load(): void {
    this.loading.set(true);
    this.api.reviews(this.page()).subscribe({
      next: (page) => {
        this.reviews.set(page.content);
        this.totalPages.set(page.totalPages);
        this.loading.set(false);
      },
      error: () => { this.message.set('Could not load reviews'); this.loading.set(false); },
    });
  }

  nextPage(delta: number): void {
    const target = this.page() + delta;
    if (target < 0 || target >= this.totalPages()) return;
    this.page.set(target);
    this.load();
  }

  approve(review: AdminReview, approved: boolean): void {
    this.api.approveReview(review.id, approved).subscribe(() => { this.message.set('Review updated'); this.load(); });
  }

  remove(review: AdminReview): void {
    if (!confirm('Delete this review?')) return;
    this.api.deleteReview(review.id).subscribe({
      next: () => { this.message.set('Review deleted'); this.load(); },
      error: () => this.message.set('Could not delete review'),
    });
  }
}
