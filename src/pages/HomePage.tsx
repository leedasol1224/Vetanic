import React from 'react';
import { VisualHeroSection } from '../components/home/VisualHeroSection';
import { VisualShopProducts } from '../components/home/VisualShopProducts';
import { VisualBrandBanner } from '../components/home/VisualBrandBanner';
import { VisualSingaporeLaunch } from '../components/home/VisualSingaporeLaunch';
import { YearEndBundlesSection } from '../components/products/YearEndBundlesSection';

export const HomePage: React.FC = () => {
  return (
    <main className="flex-1 bg-[#FAF7F2]">
      {/* 1. HERO — Festive Year-End Sale (or evergreen after 23 Dec) */}
      <VisualHeroSection />

      {/* 2. COMPACT FEATURED YEAR-END BUNDLES (Visible automatically during Year-End Sale) */}
      <YearEndBundlesSection compact />

      {/* 3. FEATURED / SHOP PRODUCTS — 4 large cards with DOG | CAT | ALL filters */}
      <VisualShopProducts />

      {/* 4. LARGE LIFESTYLE PHOTOGRAPHY — Full-width photo break */}
      <VisualBrandBanner />

      {/* 5. SINGAPORE STORE — Evergreen brand/product section */}
      <VisualSingaporeLaunch />
    </main>
  );
};
