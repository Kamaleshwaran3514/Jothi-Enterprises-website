export interface InfoSection {
  heading: string;
  body: string;
}

export interface InfoPage {
  title: string;
  lead: string;
  sections: InfoSection[];
  updated: string;
}

/**
 * Placeholder policy copy for Phase 1. Before go-live, a legal/business owner must review and
 * replace these with Jothi Enterprises' final policies. They are honest placeholders, not claims.
 */
export const INFO_PAGES: Record<string, InfoPage> = {
  about: {
    title: 'About Jothi Enterprises',
    lead: 'A single-seller herbal and natural business, serving customers across India with carefully chosen everyday wellness products.',
    updated: 'Current information',
    sections: [
      {
        heading: 'Who we are',
        body: 'Jothi Enterprises is a single-seller business based in India. We offer herbal and natural products for everyday wellness and sell directly to our customers — there are no marketplace sellers or middlemen involved.',
      },
      {
        heading: 'What we sell',
        body: 'Our range includes skincare, bath and body care, hair care and herbal powders. Every product is listed with a clear price, photograph and description so you can choose with confidence.',
      },
      {
        heading: 'How we work',
        body: 'Orders are placed with cash on delivery, and shipment tracking appears in your order history once your order is dispatched. We deliver across India.',
      },
      {
        heading: 'Talk to us',
        body: 'For product questions, order help or delivery updates, message us on WhatsApp at +91 9965178108. We reply there directly.',
      },
    ],
  },
  privacy: {
    title: 'Privacy Policy',
    lead: 'How Jothi Enterprises handles the information you share with us.',
    updated: 'Draft — review pending',
    sections: [
      {
        heading: 'Information we collect',
        body: 'We collect details you provide when you register, place an order or contact us — such as your name, email address, phone number and delivery address. Payment card details are handled by our payment provider and are never stored by Jothi Enterprises.',
      },
      {
        heading: 'How we use it',
        body: 'We use your information to fulfil orders, provide support, send service-related notifications and improve our products. We do not sell your personal information.',
      },
      {
        heading: 'Your choices',
        body: 'You can update your profile and request account deletion by contacting us. Final data-retention and grievance details will be published before launch.',
      },
    ],
  },
  terms: {
    title: 'Terms and Conditions',
    lead: 'The terms that apply when you use the Jothi Enterprises website.',
    updated: 'Draft — review pending',
    sections: [
      {
        heading: 'Using this website',
        body: 'You agree to provide accurate information, keep your account secure and use this website only for lawful purposes. Product descriptions are provided for guidance and do not constitute medical advice.',
      },
      {
        heading: 'Orders and pricing',
        body: 'All prices are shown in Indian Rupees. Cash-on-delivery orders are confirmed at checkout; online payments are not enabled on this build. Jothi Enterprises may cancel an order where stock is unavailable or pricing information was incorrect.',
      },
      {
        heading: 'Intellectual property',
        body: 'All content, branding and product artwork on this website belong to Jothi Enterprises unless stated otherwise.',
      },
    ],
  },
  shipping: {
    title: 'Shipping Policy',
    lead: 'How Jothi Enterprises delivers your order across India.',
    updated: 'Current information',
    sections: [
      {
        heading: 'Delivery areas',
        body: 'We deliver across India. The delivery charge for your order is shown clearly at checkout before you confirm it.',
      },
      {
        heading: 'Order tracking',
        body: 'Once your order is packed and dispatched, the carrier and tracking number appear in your order history under Tracking.',
      },
      {
        heading: 'Delivery questions',
        body: 'Message us on WhatsApp at +91 9965178108 with your order number and we will help you with delivery updates.',
      },
    ],
  },
  returns: {
    title: 'Return and Refund Policy',
    lead: 'What happens if something is not right with your order.',
    updated: 'Draft — review pending',
    sections: [
      {
        heading: 'Damaged or incorrect items',
        body: 'If you receive a damaged or incorrect product, message us on WhatsApp at +91 9965178108 with your order number and photographs. We will review and guide you through the return process.',
      },
      {
        heading: 'Cancellation and refunds',
        body: 'You can cancel an order from your order history and tell us the reason. Online payment refunds are not enabled on this build; cash-on-delivery orders are settled at delivery.',
      },
    ],
  },
};
