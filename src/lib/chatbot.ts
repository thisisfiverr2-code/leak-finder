/**
 * Leak Finder chatbot, simple and free.
 *
 * Rule based only, no LLM call, no API key, no third party service.
 * The bot matches keywords in the visitor's message and returns a
 * plain-English answer from a fixed list. Anything it cannot answer
 * says so and points at the quick buttons and Daniel's booking link.
 *
 * No em dashes anywhere in the copy, Daniel's rule.
 */

import { EXPERT } from "@/config";

export type ChatAction = { label: string; href: string; external?: boolean };

export type ChatReply = {
  text: string;
  actions?: ChatAction[];
};

export const CHAT_GREETING =
  "Hi, I am the LeakFinder helper. Ask me anything about the audit, or tap a button below.";

export const CHAT_QUICK_BUTTONS: { label: string; message: string }[] = [
  { label: "Start my audit", message: "start my audit" },
  { label: "How does it work?", message: "how does it work" },
  { label: "Book a call with Daniel", message: "book a call with Daniel" },
  { label: "What does it check?", message: "what does it check" },
];

export const EMAIL_RE = /[A-Z0-9._%+-]+@[A-Z0-9.-]+\.[A-Z]{2,}/i;

export function extractEmail(text: string): string | null {
  const found = text.match(EMAIL_RE);
  return found ? found[0] : null;
}

function contactActions(): ChatAction[] {
  return [
    { label: "Book a call", href: EXPERT.CALENDLY_URL, external: true },
    { label: "Email Daniel", href: `mailto:${EXPERT.EMAIL}` },
    { label: "Visit femidaniel.com", href: EXPERT.WEBSITE, external: true },
  ];
}

function auditActions(): ChatAction[] {
  return [{ label: "Start my audit", href: "#start-audit" }];
}

export function getChatReply(rawMessage: string): ChatReply {
  const message = rawMessage.toLowerCase().trim();

  if (!message) {
    return { text: "Type a question, or tap one of the buttons below." };
  }

  // Greetings and thanks.
  if (/^(hi|hello|hey|good (morning|afternoon|evening)|yo)\b/.test(message) || message === "hi" || message === "hello") {
    return {
      text: "Hello. I can explain what LeakFinder does, how the audit works, what it checks, what you get, or how to book a call with Daniel. What would you like to know?",
      actions: auditActions(),
    };
  }
  if (message.includes("thank")) {
    return { text: "You are welcome. Anything else you want to know before you start your audit?" };
  }

  // Cost, always before the generic "what" match, because "how much" is a question.
  if (
    message.includes("cost") ||
    message.includes("price") ||
    message.includes("pricing") ||
    message.includes("how much") ||
    message.includes("is it free") ||
    message.includes("do i have to pay") ||
    message.includes("pay")
  ) {
    return {
      text: "The audit is free to run here. There is nothing to pay to see your score and your leaks. If you want Daniel to fix the leaks for you, book a call and he will talk you through it.",
      actions: contactActions(),
    };
  }

  // Book a call / talk to Daniel / a human.
  if (
    message.includes("book") ||
    message.includes("call") ||
    message.includes("talk to daniel") ||
    message.includes("speak to") ||
    message.includes("human") ||
    message.includes("expert") ||
    message.includes("contact") ||
    message.includes("daniel") ||
    message.includes("help me") ||
    message.includes("fix") ||
    message.includes("work with")
  ) {
    return {
      text: "You can book a 30 minute call with Daniel, email him, or find him on LinkedIn. He is the expert behind LeakFinder and he will talk you through your results and what to fix first.",
      actions: contactActions(),
    };
  }

  // Email, privacy, what happens with my details.
  if (
    message.includes("email") ||
    message.includes("privacy") ||
    message.includes("my data") ||
    message.includes("my details") ||
    message.includes("spam") ||
    message.includes("follow up")
  ) {
    return {
      text: "Your email goes to Daniel so he can send your results and follow up with you. It is not shared with anyone else. If you want Daniel to follow up, just type your email address here and I will save it for him.",
    };
  }

  // How the audit works.
  if (
    message.includes("how does it work") ||
    message.includes("how it works") ||
    message.includes("how do i") ||
    message.includes("how to") ||
    message.includes("start") ||
    message.includes("begin") ||
    message.includes("process") ||
    message.includes("steps") ||
    message.includes("long does it take") ||
    message.includes("how long")
  ) {
    return {
      text: "It takes a few minutes. First add your name and website, then pick the social accounts you use for your business, add a link for each one, answer four quick checks, and add your email last to see your results. That is the whole audit.",
      actions: auditActions(),
    };
  }

  // What it checks.
  if (
    message.includes("what does it check") ||
    message.includes("what do you check") ||
    message.includes("check") ||
    message.includes("social") ||
    message.includes("linkedin") ||
    message.includes("instagram") ||
    message.includes("facebook") ||
    message.includes("tiktok") ||
    message.includes("youtube") ||
    message.includes("website") ||
    message.includes("funnel") ||
    message.includes("lead magnet") ||
    message.includes("monetis") ||
    message.includes("views")
  ) {
    return {
      text: "It checks your LinkedIn, Instagram, Facebook, X, TikTok and YouTube, your website, your lead magnets and funnels, your views and engagement, and how you make money from each audience. It also checks if your YouTube channel can earn from the Partner Programme.",
      actions: auditActions(),
    };
  }

  // What is LeakFinder / what does it do. This must come before the
  // results branch below, because "LeakFinder" contains "leak".
  if (
    message.includes("what is") ||
    message.includes("what does it do") ||
    message.includes("about") ||
    message.includes("leakfinder")
  ) {
    return {
      text: "LeakFinder finds where a coach is losing clients. It checks your socials, website, lead magnets, funnels, views and monetisation, then gives you a score and a list of leaks, with what you stand to gain by fixing each one.",
      actions: auditActions(),
    };
  }

  // What do I get, score, results.
  if (
    message.includes("what do i get") ||
    message.includes("result") ||
    message.includes("score") ||
    message.includes("report") ||
    message.includes("leak") ||
    message.includes("percent") ||
    message.includes("visibility") ||
    message.includes("get from")
  ) {
    return {
      text: "You get a readiness score out of 100, three visibility percentages (Found Online, Converts Audience, Found by New People), the leaks found on each platform, and what to fix first, plus what you stand to gain when each leak is fixed.",
      actions: auditActions(),
    };
  }

  // Fallback, honest, with a way forward.
  return {
    text: "I do not know that yet. I can help with how the audit works, what it checks, what you get, what it costs, or booking a call with Daniel. Tap a button below, or type one of those.",
    actions: contactActions(),
  };
}
