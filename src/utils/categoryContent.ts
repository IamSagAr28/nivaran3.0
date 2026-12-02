import { categoryToSlug } from './categorySlug';

export interface CategoryPageContent {
  h1: string;
  intro: string;
}

const CATEGORY_CONTENT_BY_SLUG: Record<string, CategoryPageContent> = {
  'aasan': {
    h1: 'Pooja Aasan in India',
    intro: 'Explore handcrafted eco-friendly pooja aasan, prayer mats for your daily puja, havan. Our range is delivered on time across India.',
  },
  'bags': {
    h1: 'Eco-Friendly Bags in India',
    intro: 'Carry your day in style with handcrafted & eco-friendly bags made from upcycled materials. Sustainable, sturdy and delivered across India.',
  },
  'bamboo-products': {
    h1: 'Bamboo Products in India',
    intro: 'Natural bamboo is made into useful everyday items. Simple, sustainable and shipped anywhere in India.',
  },
  'bandhanvar': {
    h1: 'Bandhanvar in India',
    intro: 'Give your entrance a traditional, festive look. Handcrafted bandhanvar made with care and delivered anywhere in India.',
  },
  'cans-and-bottle-sleeves': {
    h1: 'Cans and Bottle Sleeves in India',
    intro: 'Keep your drinks cool, safe and stylish with handcrafted sleeves for cans and bottles. Reusable, eco-friendly and delivered across India.',
  },
  'clothing-accessories': {
    h1: 'Clothing Accessories in India',
    intro: 'Complete your outfit with sustainable accessories made from waste materials. Order online across India.',
  },
  'clutch-bags': {
    h1: 'Clutch Bags in India',
    intro: 'From weddings to evenings out, find a clutch that completes your look. Order online across India.',
  },
  'corporate-hampers': {
    h1: 'Corporate Hampers in India',
    intro: 'Make your gift thoughtful and sustainable with handcrafted corporate hampers. Ideal for festivals, clients and employees, delivered across India.',
  },
  'curtain-tiebacks': {
    h1: 'Curtain Tiebacks in India',
    intro: 'Hold your curtains in style with sustainable tiebacks that suit every décor. Order online across India.',
  },
  'envelope': {
    h1: 'Envelope in India',
    intro: 'Add a personal touch to your gifts and invitations with handcrafted envelopes made from upcycled materials. Delivered across India.',
  },
  'festive-collection': {
    h1: 'Festive Collection in India',
    intro: 'Celebrate every festival with handcrafted, eco-friendly décor and gifts. Bring tradition home with sustainable pieces shipped across India.',
  },
  'files-and-folders': {
    h1: 'Files & Folders in India',
    intro: 'Keep your work and papers organised with handcrafted files and folders made from upcycled materials. Practical, durable and available across India.',
  },
  'gift-hamper': {
    h1: 'Gift Hamper in India',
    intro: 'Pick a thoughtful hamper filled with handcrafted, sustainable gifts for family, friends and festivals. Delivered across India.',
  },
  'eco-friendly-gifts': {
    h1: 'Eco-Friendly Gifts in India',
    intro: 'Discover thoughtful, handcrafted eco-friendly gifts made from upcycled pooja waste. Perfect for festivals, weddings and corporate gifting, and delivered across India.',
  },
  'household-decoratives': {
    h1: 'Household Decoratives in India',
    intro: 'Give your home a warm, handcrafted look with eco-friendly decorative pieces made from upcycled materials. Available across India.',
  },
  'key-cases': {
    h1: 'Key Cases in India',
    intro: 'Keep your keys safe and neat with handcrafted key cases made from upcycled materials. Compact, stylish and delivered across India.',
  },
  'mandir-curtain': {
    h1: 'Mandir Curtain in India',
    intro: 'Give your home mandir a graceful, sacred look with handcrafted curtains. Traditional designs delivered across India.',
  },
  'nivaran-membership-plan': {
    h1: 'Nivaran Membership Plan in India',
    intro: 'Join the Nivaran community and make sustainable living a habit. Enjoy member benefits while supporting responsible waste solutions across India.',
  },
  'oral-care': {
    h1: 'Oral Care in India',
    intro: 'Switch to natural, plastic-free oral care for a cleaner smile and a cleaner planet. Delivered across India.',
  },
  'organizers': {
    h1: 'Organizers in India',
    intro: 'Keep your desk, home and wardrobe neat with handcrafted organizers made from upcycled materials. Available across India.',
  },
  'plantable-religious-books': {
    h1: 'Plantable Religious Books in India',
    intro: 'Read, pray and then plant. Eco-friendly religious books made to grow into greenery, delivered across India.',
  },
  'plant-and-herbs-growing-kits': {
    h1: 'Plant and Herbs Growing Kits in India',
    intro: 'Grow your own herbs and plants at home with easy, eco-friendly kits. Great for beginners and gifting, delivered across India.',
  },
  'potli-bags': {
    h1: 'Potli Bags in India',
    intro: 'Add a traditional touch to your festive look with handcrafted potli bags. Perfect for weddings, pujas and gifting, delivered across India.',
  },
  'pots-and-planters': {
    h1: 'Pots & Planters in India',
    intro: 'Give your plants a stylish, sustainable home with handcrafted pots and planters made from upcycled materials. Available across India.',
  },
  'religious-and-ceremonial': {
    h1: 'Religious & Ceremonial Products in India',
    intro: 'Find handcrafted, eco-friendly items for puja, rituals and ceremonies. Made with care and delivered across India.',
  },
  'religious-and-ceremonial-products': {
    h1: 'Religious & Ceremonial Products in India',
    intro: 'Find handcrafted, eco-friendly items for puja, rituals and ceremonies. Made with care and delivered across India.',
  },
  'seedpaper-items': {
    h1: 'Seedpaper Items in India',
    intro: 'Give gifts that grow. Handmade seed paper items you can plant after use, delivered across India.',
  },
  'stationery': {
    h1: 'Stationery in India',
    intro: 'Write, plan and organise with handcrafted stationery made from upcycled materials. Practical, stylish and delivered across India.',
  },
  'tote-bags': {
    h1: 'Tote Bags in India',
    intro: 'Carry your essentials in sturdy, reusable tote bags made from upcycled materials. Perfect for shopping, work and gifting, delivered across India.',
  },
  'wallets-and-money-clips': {
    h1: 'Wallets and Money Clips in India',
    intro: 'Keep your cash and cards in style with handcrafted wallets and money clips made from upcycled materials. Delivered across India.',
  },
};

export function getCategoryPageContent(category?: string | null): CategoryPageContent {
  if (!category || category === 'All') {
    return {
      h1: 'Shop Products',
      intro: 'Modern upcycled essentials, crafted by artisans.',
    };
  }

  const slug = categoryToSlug(category);
  const matched = CATEGORY_CONTENT_BY_SLUG[slug];
  if (matched) {
    return matched;
  }

  return {
    h1: `${category.trim()} in India`,
    intro: `Explore handcrafted eco-friendly ${category.trim().toLowerCase()} made from upcycled materials. Delivered across India.`,
  };
}
