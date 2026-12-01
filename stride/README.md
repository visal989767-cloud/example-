# STRIDE – High-Performance Sneaker Store & 3D Footwear Lab

A modern, professional e-commerce sneaker website featuring an interactive 3D WebGL shoe background, 3D customizer studio, seamless multi-page routing, full shopping cart with dynamic free shipping progress, multi-currency conversion, quick-view modal with magnifying zoom, live order tracking simulator, and checkout with confetti celebration.

## 🚀 Key Features

### 1. Interactive 3D Sneaker Background (WebGL & Three.js)
- **Procedural PBR Sneaker Model**: Chunky Aeropush v4 sole with translucent heel air capsule, shock absorber pillars, streamlined upper, breathable toe matrix mesh, padded collar, criss-cross braided laces with metallic aglets, and signature STRIDE aerodynamic crests.
- **Mouse Parallax & 360° Drag Orbit**: Smooth spring lerping physics following mouse movement or touch drag on mobile devices.
- **Dynamic Colorway Switcher**: Switch between Volt Cyber, Triple Noir, Hyper Crimson, Glacier Cyan, and Mocha Suede in real time with smooth material transitions.
- **3D Floating Tech Pins**: Real-time 3D coordinate pins highlighting performance specs (e.g., Aeropush Sole 84% Return, 260g Ultralight).
- **Atmospheric 3D Particles**: Glowing ambient dust particles orbiting in 3D space.

### 2. Dedicated 3D Sneaker Customizer Studio (`#studio`)
- Full 360° interactive orbit camera.
- Component-by-component color selection (Upper, Outsole, Swoosh Crest, Laces).
- **CAD Wireframe Mode**: View blueprint polygon topology.
- **Exploded Tech View**: Animate midsole, upper, and laces apart to inspect internal architecture.
- **Order Custom Creation**: Direct "Order Custom Sneaker ($159)" action that adds the customized pair straight into your cart.

### 3. Multi-Page Architecture
- **Home (`#home`)**: Hero with 3D Sneaker stage, brand ticker marquee, 4 value proposition perks, trending drops, 3D innovation lab callout, flash sale with live countdown timer, and verified customer reviews.
- **Shop Catalog (`#shop`)**: Category filter chips (All, Low Top, High Top, Running, Sale, Wishlist), brand selector, sort by (Price, Rating, Newest), search filtering, product cards with discount tags, wishlist hearts, and quick add buttons.
- **3D Studio (`#studio`)**: Dedicated full-screen 3D footwear laboratory.
- **About Us & Lab (`#about`)**: STRIDE manifesto, 4 core pillars of innovation, and interactive milestone timeline (2020-2026).
- **Tracking & Support (`#contact`)**: Interactive live order tracker simulator (enter order # to see shipment progress checkpoints), customer service form, and interactive FAQ accordion.

### 4. Complete E-Commerce Cart & Checkout
- **Slide-over Cart Drawer**: Dynamic progress bar toward free shipping ($100 threshold), item quantity steppers, size indicators, item deletion, and promo code validation (`STRIDE10` for 10% off, `VIP20` for 20% off).
- **Multi-Currency Engine**: Switch between USD ($), EUR (€), and GBP (£) on the fly with live calculation across all items.
- **Product Quick-View Modal**: Magnifying zoom lens on hover, live viewers counter, stock scarcity indicator ("Only 3 pairs left!"), interactive size selector (EU 38-45) with size guide, and add to bag.
- **Checkout Modal**: Shipping details form, payment method simulation (Credit Card, Apple Pay, PayPal), and celebratory confetti burst with order confirmation.

## 📂 File Structure

```
stride/
├── index.html          # Semantic HTML5 multi-page layout and modal containers
├── style.css           # Modern luxury dark aesthetic, responsive design system & animations
├── 3d-shoe.js          # Three.js 3D sneaker engine (procedural mesh, 360° controls, materials)
├── products-data.js    # Catalog database & high-res base64 sneaker imagery
├── script.js           # Multi-page router, cart/wishlist engine, quick view, order tracker
└── README.md           # Documentation & feature overview
```

## 💻 How to Run

1. Open `index.html` in any modern web browser (Google Chrome, Microsoft Edge, Mozilla Firefox, Safari).
2. Works offline or online (loads Three.js from CDN for 3D rendering).
3. No build tools or server setup required!
