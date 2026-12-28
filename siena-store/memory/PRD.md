# SÍENA Public Storefront Refactor

## Original problem statement
Refactor the public SÍENA fragrance web experience with a simple but premium design, smooth motion that respects reduced-motion settings, payment perks moved to the payment step, home buttons on detail/cart/checkout/payment, social footer links under “Temukan SÍENA”, complete product descriptions for four fragrances, and flexible preparation for Vercel or Netlify without changing the current data storage.

## Architecture decisions
- React Router manages public home, product detail, cart, checkout, and payment routes.
- Cart state is intentionally kept in browser localStorage for this public storefront refactor; the existing backend and data storage were not changed.
- Framer Motion provides scroll reveals and the hero line reveal; Lenis provides smooth momentum scrolling only when `prefers-reduced-motion` is not enabled.
- Product content is centralized in the frontend product catalogue so each detail route remains consistent.
- Netlify SPA fallback (`public/_redirects`) and Vercel SPA rewrite (`vercel.json`) are included.

## Implemented
- Awwwards-inspired editorial art direction with custom SÍENA mark and SVG favicon.
- Kinetic hero, editorial product photography, one slow marquee, responsive collection grid, manifesto, and footer.
- Four full product detail experiences with composition notes, performance, descriptions, and add-to-cart action.
- Cart persistence, quantities, checkout form, payment confirmation state, and payment-only payment/deadline/confirmation boxes.
- “Kembali ke Beranda” on product detail, cart, checkout, and payment pages.
- Exact Instagram and TikTok links under “Temukan SÍENA”.
- Responsive mobile navigation and reduced-motion accessibility behavior.
- Production build and frontend E2E verification completed successfully.

## Prioritized backlog
- P0: Connect cart, checkout, and payment actions to the existing persistence/API layer when that storage implementation is available.
- P1: Add real payment provider and order status handling without changing the product-facing flow.
- P1: Add inventory and shipping calculation to checkout.
- P2: Add a journal/CMS source for editorial stories.