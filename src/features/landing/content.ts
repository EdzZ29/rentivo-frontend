import {
  CalendarCheck,
  ChartColumn,
  HandCoins,
  KeyRound,
  Link as LinkIcon,
  Megaphone,
  Search,
  ShieldCheck,
  Tags,
  Undo2,
  Wallet,
  type LucideIcon,
} from "lucide-react";
import type { NavLink } from "@/config/site";

/**
 * Editorial copy for the landing page (FR-018…FR-023). Written for launch and reviewed by the
 * owner; this is marketing content, not catalog data (spec assumptions).
 */

export interface Step {
  icon: LucideIcon;
  title: string;
  text: string;
}

export const HOW_IT_WORKS: Step[] = [
  {
    icon: Search,
    title: "Find what you need",
    text: "Search by keyword, category, city and dates, then compare photos, prices and reviews.",
  },
  {
    icon: CalendarCheck,
    title: "Book your dates",
    text: "Choose a pricing plan by the hour, day, week or month and send your booking to the provider.",
  },
  {
    icon: KeyRound,
    title: "Pick it up",
    text: "Meet the provider or get it delivered, check the item together and start your rental.",
  },
  {
    icon: Undo2,
    title: "Return and review",
    text: "Return it on time in the same condition, get your deposit back and leave a review.",
  },
];

export const OWNER_BENEFITS: Step[] = [
  {
    icon: HandCoins,
    title: "Earn from idle items",
    text: "Turn the car, camera or condo you don't use every day into steady income.",
  },
  {
    icon: ShieldCheck,
    title: "Rent to verified customers",
    text: "See who is booking, with verified profiles and reviews from other providers.",
  },
  {
    icon: Tags,
    title: "Flexible pricing",
    text: "Set your own hourly, daily, weekly and monthly rates, deposits and extra fees.",
  },
  {
    icon: ChartColumn,
    title: "Business tools",
    text: "Manage listings, bookings, staff and earnings for one item or a whole fleet.",
  },
];

export const AFFILIATE_POINTS: Step[] = [
  {
    icon: LinkIcon,
    title: "Share your link",
    text: "Get a personal referral link for any listing, category or the whole marketplace.",
  },
  {
    icon: Megaphone,
    title: "Refer customers and providers",
    text: "Invite renters looking for a deal and owners who want to list their items.",
  },
  {
    icon: Wallet,
    title: "Earn commissions",
    text: "Receive a commission on completed bookings from the people you refer.",
  },
];

export interface Testimonial {
  quote: string;
  name: string;
  role: string;
  city: string;
}

/** Stories from early users — shown without ratings or verification claims (FR-021). */
export const TESTIMONIALS: Testimonial[] = [
  {
    quote:
      "We needed a 12-seater van for a family trip on short notice. Comparing prices by day made it easy to pick one that fit our budget.",
    name: "Maricel D.",
    role: "Renter",
    city: "Cebu City",
  },
  {
    quote:
      "My camera gear used to sit in a cabinet between shoots. Now it pays for its own upgrades on weekends.",
    name: "Paolo R.",
    role: "Provider",
    city: "Quezon City",
  },
  {
    quote:
      "Being able to set weekly and monthly rates for our condo units means fewer gaps between guests.",
    name: "Grace T.",
    role: "Business owner",
    city: "Davao City",
  },
];

export interface FaqItem {
  question: string;
  answer: string;
}

export const FAQ: FaqItem[] = [
  {
    question: "How does renting on Rentivo work?",
    answer:
      "Search for what you need, pick your dates and a pricing plan, and book with the provider. You pick the item up (or have it delivered when the provider offers it), use it, and return it at the end of your rental.",
  },
  {
    question: "How do I pay?",
    answer:
      "You pay through Rentivo when your booking is confirmed. The price you see shows the rate per hour, day, week or month; deposits and any extra fees are listed on each rental before you book.",
  },
  {
    question: "What is the deposit for and when do I get it back?",
    answer:
      "Some providers ask for a refundable security deposit to cover damage or late returns. It is returned after the item comes back in the same condition, following the provider's rental policy.",
  },
  {
    question: "Can I cancel a booking?",
    answer:
      "Yes. Each rental shows its cancellation policy before you book, including any deadline for a full refund.",
  },
  {
    question: "How does Rentivo keep renters and providers safe?",
    answer:
      "Providers can verify their identity or business to earn a verified badge, every completed booking can be reviewed, and you can report a listing or user to our support team at any time.",
  },
  {
    question: "How do I become a provider?",
    answer:
      "Create an account, choose whether you rent as an individual or a business, and list your first item with photos, prices and rules. Verification helps your listings stand out.",
  },
  {
    question: "How much does it cost to list my rentals?",
    answer:
      "You can start listing for free on the Starter plan, or choose a monthly plan with more business tools. Rentivo earns a commission only when a booking is completed, so you never pay commission on listings that don't rent. Your commission rate, and any monthly fee, are set out in your partner agreement (contract). Compare plans on the Partner with Rentivo page.",
  },
  {
    question: "Do I need an account to browse?",
    answer: "No. Anyone can search and view rentals. You only need an account to book, list items or join the affiliate program.",
  },
];

export interface FooterGroup {
  title: string;
  links: NavLink[];
}

export const FOOTER_LINKS: FooterGroup[] = [
  {
    title: "Company",
    links: [
      { label: "How it works", href: "/#how-it-works" },
      { label: "Partner with us", href: "/partners" },
      { label: "Affiliate program", href: "/affiliates" },
    ],
  },
  {
    title: "Support",
    links: [
      { label: "FAQ", href: "/#faq" },
      { label: "Help center", href: "/help" },
    ],
  },
  {
    title: "Legal",
    links: [
      { label: "Terms of service", href: "/terms" },
      { label: "Privacy policy", href: "/privacy" },
    ],
  },
];

