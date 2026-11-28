import { Component } from '@angular/core';
import { RouterOutlet } from '@angular/router';
import { HeaderComponent } from './layout/header/header.component';
import { FooterComponent } from './layout/footer/footer.component';
import { ChatbotComponent } from './shared/chatbot/chatbot.component';
import { MobileNavComponent } from './shared/mobile-nav/mobile-nav.component';

@Component({
  selector: 'app-root',
  imports: [RouterOutlet, HeaderComponent, FooterComponent, ChatbotComponent, MobileNavComponent],
  templateUrl: './app.html',
  styleUrl: './app.scss',
})
export class App {}
