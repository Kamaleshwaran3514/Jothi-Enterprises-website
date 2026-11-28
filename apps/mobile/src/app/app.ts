import { Component, inject } from '@angular/core';
import { RouterOutlet } from '@angular/router';
import { PushService } from './core/services/push.service';
import { addIcons } from 'ionicons';
import { cartOutline, homeOutline, leafOutline, personOutline, receiptOutline } from 'ionicons/icons';

addIcons({ homeOutline, leafOutline, cartOutline, receiptOutline, personOutline });

@Component({
  selector: 'app-root',
  imports: [RouterOutlet],
  template: `<router-outlet></router-outlet>`,
})
export class App {
  private readonly push = inject(PushService);

  constructor() {
    void this.push.initialise();
  }
}
