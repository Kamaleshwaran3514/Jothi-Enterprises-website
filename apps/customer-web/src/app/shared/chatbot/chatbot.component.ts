import { Component, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { RouterLink } from '@angular/router';
import { environment } from '../../../environments/environment';

interface ChatLink { label: string; url: string }
interface ChatMessage { role: 'bot' | 'user'; text: string; link?: ChatLink }
interface ChatAnswer { text: string; link?: ChatLink }

@Component({
  selector: 'app-chatbot',
  imports: [RouterLink, FormsModule],
  templateUrl: './chatbot.component.html',
  styleUrl: './chatbot.component.scss',
})
export class ChatbotComponent {
  readonly open = signal(false);
  readonly draft = signal('');
  readonly messages = signal<ChatMessage[]>([{
    role: 'bot',
    text: 'Hi! I’m the Jothi Enterprises assistant. Ask me about products, orders, delivery or payments — or message us on WhatsApp.',
  }]);
  readonly quickReplies = ['Track my order', 'Browse products', 'Cancellation', 'Payment', 'WhatsApp'];

  private readonly whatsappUrl = `https://wa.me/${environment.whatsappNumber}?text=${encodeURIComponent('Hi Jothi Enterprises, I have a question.')}`;
  private readonly waLink: ChatLink = { label: 'Chat on WhatsApp', url: this.whatsappUrl };

  toggle(): void {
    this.open.update((value) => !value);
  }

  sendInput(input: HTMLInputElement): void {
    const text = input.value.trim();
    if (!text) return;
    this.draft.set(text);
    this.send();
    input.value = '';
  }

  send(quick?: string): void {
    const text = (quick ?? this.draft()).trim();
    if (!text) return;
    this.messages.update((items) => [...items, { role: 'user', text }]);
    this.draft.set('');
    this.messages.update((items) => [...items, { role: 'bot', ...this.answer(text) }]);
  }

  private answer(raw: string): ChatAnswer {
    const text = raw.toLowerCase();
    const link = (label: string, url: string): ChatLink => ({ label, url });

    if (/whatsapp|human|person|agent|contact|call|speak|support/.test(text)) {
      return { text: 'For anything I can’t answer, message us directly on WhatsApp:', link: this.waLink };
    }
    if (/cancel|refund|return/.test(text)) {
      return { text: 'Open your order and tap “Cancel order” to share a reason. Refunds are handled after review.', link: link('View my orders', '/orders') };
    }
    if (/track|order|dispatch|where is my|shipped|delivery status/.test(text)) {
      return { text: 'You can see live order status and tracking number here:', link: link('View orders & tracking', '/orders') };
    }
    if (/deliver|shipping|shipping charge|courier/.test(text)) {
      return { text: 'We deliver across India. Delivery charges are shown at checkout, and tracking appears once your order is dispatched.', link: link('View orders', '/orders') };
    }
    if (/pay|payment|cod|cash|online|razorpay/.test(text)) {
      return { text: 'Cash on delivery is available — pay in cash when your order arrives. Online payments are not enabled on this build.' };
    }
    if (/address|profile|phone|mobile|name|photo|avatar/.test(text)) {
      return { text: 'You can edit your name, mobile number, delivery address and profile photo here:', link: link('Open my profile', '/profile') };
    }
    if (/cart|basket|add to cart/.test(text)) {
      return { text: 'Your cart is here:', link: link('Open cart', '/cart') };
    }
    if (/review|rating|star|feedback/.test(text)) {
      return { text: 'Open any product to give it a star rating and write a review:', link: link('Browse products', '/products') };
    }
    if (/product|shop|buy|price|search|neem|soap|cream|oil|tea|powder|herbal/.test(text)) {
      return { text: 'Browse our full herbal collection here:', link: link('Shop products', '/products') };
    }
    if (/thank/.test(text)) return { text: 'You’re welcome! Is there anything else I can help with?' };
    if (/hi|hello|hey|good morning|good evening/.test(text)) {
      return { text: 'Hello! Ask me about products, orders, delivery, cancellation or payments.' };
    }
    return {
      text: 'I can help with products, orders and tracking, cancellation, delivery, payments and profile details. For anything else, chat with us directly:',
      link: this.waLink,
    };
  }
}
