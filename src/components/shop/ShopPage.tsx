import React, { useState, useEffect, useMemo } from 'react'
import { Header } from '../Header'
import { Footer } from '../Footer'
import { useShopCart } from '../../contexts/ShopCartContext'
import { useRouter } from '../../utils/Router'
import { apiUrl, fetchProducts, fetchCategories } from '../../utils/shopApi'
import { categoryToSlug, getCategoryUrl, slugToCategory } from '../../utils/categorySlug'
import { getCategoryPageContent } from '../../utils/categoryContent'
import { getCachedPageSeo } from '../../utils/usePageSeo'
import { Share2 } from 'lucide-react'
import ShareProductModal, { ShareProduct } from './ShareProductModal'


interface Product {
  id: string | number
  title: string
  price: number
  compare_at_price?: number
  images: string[]
  category: string
  colors: string[]
  variants?: Array<any>
  variant_types?: Array<{ name: string; options: string[] }>
  material: string
  stock: number
  featured: number
  custom_slug?: string
  description?: string
  createdAt?: string
  created_at?: string
}

const CITY_TO_CODE: Record<string, string> = {
  'kanpur': 'kn',
  'mumbai': 'mum',
  'delhi ncr': 'del',
  'delhi': 'del',
  'bangalore': 'blr',
  'hyderabad': 'hyd',
  'pune': 'pune',
  'lucknow': 'lko',
  'kolkata': 'kol',
  'jaipur': 'jai',
  'chennai': 'chn',
  'ahmedabad': 'ahd',
  'varanasi': 'var',
};

function getProductDetailUrl(p: Product) {
  if (!p || !p.id) return '/products';
  const safeId = p.id;
  const rawTitle = p.title || 'product';
  const baseSlug = rawTitle.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-+|-+$/g, '');

  try {
    const prefCity = localStorage.getItem('preferred_city');
    if (prefCity) {
      const code = CITY_TO_CODE[prefCity.toLowerCase()] || 'kn';
      const citySlugPart = prefCity.toLowerCase().replace(/\s+/g, '-');
      // Always include product ID so each product is 100% uniquely identified!
      return `/${code}/${safeId}-${baseSlug}-in-${citySlugPart}`;
    }
  } catch {}
  return `/product/${safeId}`;
}

interface ShopPageProps {
  params?: {
    category?: string
  }
}

export default function ShopPage({ params }: ShopPageProps = {}) {
  const { addToCart } = useShopCart()
  const { navigateTo } = useRouter()

  const [products, setProducts] = useState<Product[]>([])
  const [categories, setCategories] = useState<string[]>(['All'])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')

  const [search, setSearch] = useState('')
  const [selectedCategory, setSelectedCategory] = useState('All')
  const [sort, setSort] = useState('newest')
  const [minPrice, setMinPrice] = useState(0)
  const [maxPrice, setMaxPrice] = useState(10000)
  const [stockFilter, setStockFilter] = useState<'all' | 'in' | 'out'>('all')
  const [addedIds, setAddedIds] = useState<Set<string>>(new Set())
  const [shareProduct, setShareProduct] = useState<ShareProduct | null>(null)

  // Deduplicated list of categories for filter sidebar
  const displayCategories = useMemo(() => {
    const seen = new Set<string>()
    const list: string[] = ['All']
    categories.forEach(c => {
      const trimmed = (c || '').trim()
      if (!trimmed || trimmed.toLowerCase() === 'all') return
      const slug = categoryToSlug(trimmed)
      if (!seen.has(slug)) {
        seen.add(slug)
        list.push(trimmed)
      }
    })
    return list
  }, [categories])

  // Sync selected category with URL (route param, search query, or pathname)
  useEffect(() => {
    const routeCategoryParam = params?.category || ''
    const pathSegments = window.location.pathname.split('/').filter(Boolean)
    const pathSlug = pathSegments[0] === 'products' && pathSegments[1] ? pathSegments[1] : ''
    const effectiveSlug = routeCategoryParam || pathSlug

    const searchParams = new URLSearchParams(window.location.search)
    const searchCat = searchParams.get('category')

    if (effectiveSlug) {
      const matched = slugToCategory(effectiveSlug, categories)
      setSelectedCategory(matched)
    } else if (searchCat) {
      const matched = slugToCategory(categoryToSlug(searchCat), categories)
      setSelectedCategory(matched)
      // Clean up URL in address bar to /products/<slug> without full reload
      if (matched && matched !== 'All') {
        const cleanUrl = getCategoryUrl(matched)
        if (window.location.pathname + window.location.search !== cleanUrl) {
          window.history.replaceState(null, '', cleanUrl)
        }
      }
    } else {
      setSelectedCategory('All')
    }
  }, [params?.category, categories])

  // Initial products & categories fetch
  useEffect(() => {
    Promise.all([fetchProducts(), fetchCategories()])
      .then(([productsData, categoriesData]) => {
        setProducts(productsData.products || [])
        setCategories(['All', ...(categoriesData.categories || [])])
      })
      .catch(() => setError('Failed to load products. Please try again.'))
      .finally(() => setLoading(false))
  }, [])

  // Dynamic SEO Meta Tags & Schema for Shop Page & Categories
  useEffect(() => {
    const isCategorySelected = selectedCategory && selectedCategory !== 'All'
    const originalTitle = document.title
    const currentPath = isCategorySelected ? getCategoryUrl(selectedCategory) : '/products'

    // Title
    const newTitle = isCategorySelected
      ? `${selectedCategory} | Sustainable Upcycled Products | Nivaran`
      : 'Shop Sustainable Upcycled Products | Nivaran'
    document.title = newTitle

    // Meta Description
    let metaDesc = document.querySelector('meta[name="description"]')
    if (!metaDesc) {
      metaDesc = document.createElement('meta')
      metaDesc.setAttribute('name', 'description')
      document.head.appendChild(metaDesc)
    }
    const prevDesc = metaDesc.getAttribute('content')
    const newDesc = isCategorySelected
      ? `Explore handcrafted, eco-friendly ${selectedCategory.toLowerCase()} made from upcycled materials. 100% sustainable, zero-waste products by Nivaran Upcyclers.`
      : 'Browse modern upcycled eco-friendly products, sustainable bags, handmade stationery, and home decor by Nivaran Upcyclers.'
    metaDesc.setAttribute('content', newDesc)

    // Canonical link
    let canonical = document.querySelector('link[rel="canonical"]') as HTMLLinkElement | null
    if (!canonical) {
      canonical = document.createElement('link')
      canonical.setAttribute('rel', 'canonical')
      document.head.appendChild(canonical)
    }
    const prevCanonical = canonical.getAttribute('href')
    const canonicalUrl = isCategorySelected
      ? `https://www.nivaranupcyclers.com${getCategoryUrl(selectedCategory)}`
      : 'https://www.nivaranupcyclers.com/products'
    canonical.setAttribute('href', canonicalUrl)

    // Apply custom page SEO if configured by SEO team in admin panel
    let isMounted = true
    getCachedPageSeo().then(map => {
      if (!isMounted) return
      const custom = map[currentPath.toLowerCase()] || map['/products']
      if (custom) {
        if (custom.meta_title && custom.meta_title.trim()) document.title = custom.meta_title.trim()
        if (custom.meta_description && custom.meta_description.trim()) metaDesc?.setAttribute('content', custom.meta_description.trim())
        if (custom.canonical_url && custom.canonical_url.trim()) canonical?.setAttribute('href', custom.canonical_url.trim())
      }
    })

    // Structured Data (JSON-LD)
    const scriptId = 'category-jsonld-schema'
    let scriptTag = document.getElementById(scriptId) as HTMLScriptElement | null
    if (!scriptTag) {
      scriptTag = document.createElement('script')
      scriptTag.id = scriptId
      scriptTag.type = 'application/ld+json'
      document.head.appendChild(scriptTag)
    }

    const schemaData = {
      '@context': 'https://schema.org',
      '@type': 'CollectionPage',
      name: newTitle,
      url: canonicalUrl,
      description: newDesc,
      breadcrumb: {
        '@type': 'BreadcrumbList',
        itemListElement: [
          {
            '@type': 'ListItem',
            position: 1,
            name: 'Home',
            item: 'https://www.nivaranupcyclers.com/'
          },
          {
            '@type': 'ListItem',
            position: 2,
            name: 'Shop',
            item: 'https://www.nivaranupcyclers.com/products'
          },
          ...(isCategorySelected
            ? [
                {
                  '@type': 'ListItem',
                  position: 3,
                  name: selectedCategory,
                  item: canonicalUrl
                }
              ]
            : [])
        ]
      }
    }
    scriptTag.textContent = JSON.stringify(schemaData)

    return () => {
      try {
        document.title = originalTitle
        if (prevDesc && metaDesc) metaDesc.setAttribute('content', prevDesc)
        if (prevCanonical && canonical) canonical.setAttribute('href', prevCanonical)
        const existingScript = document.getElementById(scriptId)
        if (existingScript && existingScript.parentNode) existingScript.parentNode.removeChild(existingScript)
      } catch {}
    }
  }, [selectedCategory])

  const handleCategorySelect = (cat: string) => {
    if (cat === 'All' || cat === selectedCategory || (cat !== 'All' && selectedCategory !== 'All' && categoryToSlug(cat) === categoryToSlug(selectedCategory))) {
      setSelectedCategory('All')
      navigateTo('/products')
    } else {
      setSelectedCategory(cat)
      navigateTo(getCategoryUrl(cat))
    }
  }

  const maxProductPrice = useMemo(() => {
    if (!Array.isArray(products) || products.length === 0) return 10000;
    const prices = products.map(p => Number(p?.price) || 0).filter(pr => pr > 0);
    return prices.length > 0 ? Math.max(...prices) : 10000;
  }, [products]);

  useEffect(() => {
    if (maxProductPrice > 0) setMaxPrice(maxProductPrice);
  }, [maxProductPrice]);

  const filtered = useMemo(() => {
    if (!Array.isArray(products)) return [];
    let list = [...products];
    if (selectedCategory && selectedCategory !== 'All') {
      const selectedSlug = categoryToSlug(selectedCategory);
      list = list.filter(p => p && (p.category === selectedCategory || categoryToSlug(p.category) === selectedSlug));
    }
    if (search) {
      const q = search.toLowerCase();
      list = list.filter(p =>
        p && (
          (p.title || '').toLowerCase().includes(q) ||
          (p.description || '').toLowerCase().includes(q) ||
          (p.material || '').toLowerCase().includes(q)
        )
      );
    }
    list = list.filter(p => {
      const pr = Number(p?.price) || 0;
      return pr >= minPrice && pr <= maxPrice;
    });
    if (stockFilter === 'in') list = list.filter(p => Number(p?.stock || 0) > 0);
    if (stockFilter === 'out') list = list.filter(p => Number(p?.stock || 0) === 0);
    
    if (sort === 'price_asc') list.sort((a, b) => (Number(a?.price) || 0) - (Number(b?.price) || 0));
    else if (sort === 'price_desc') list.sort((a, b) => (Number(b?.price) || 0) - (Number(a?.price) || 0));
    else list.sort((a, b) => new Date(b?.created_at || b?.createdAt || 0).getTime() - new Date(a?.created_at || a?.createdAt || 0).getTime());
    
    return list;
  }, [products, selectedCategory, search, minPrice, maxPrice, sort, stockFilter]);

  const handleAddToCart = (e: React.MouseEvent, p: Product) => {
    e.stopPropagation()
    const variants = Array.isArray(p.variants) ? p.variants : []
    let variantDescription = undefined;

    if (p.variant_types && p.variant_types.length > 0 && variants.length > 0) {
      const firstAvailable = variants.find(v => Number(v.stock || 0) > 0) || variants[0];
      if (firstAvailable?.attributes) {
        variantDescription = Object.values(firstAvailable.attributes).join(', ');
      }
    } else if (variants.length > 0) {
      variantDescription = variants.find(v => Number(v.stock || 0) > 0)?.color || variants[0]?.color;
    }

    addToCart({
      productId: String(p.id),
      title: p.title,
      price: p.price,
      image: apiUrl(`/api/products/${p.id}/media/0`),
      category: p.category,
      material: p.material,
      variantColor: variantDescription,
    })
    const id = String(p.id)
    setAddedIds(prev => new Set([...prev, id]))
    setTimeout(() => setAddedIds(prev => { const s = new Set(prev); s.delete(id); return s }), 1500)
  }

  return (
    <div className="min-h-screen shop-page">
      <Header showCategories={false} />

      {/* Top Banner */}
      <div className="shop-hero">
        <div className="max-w-7xl mx-auto px-4 py-8">
          <div className="hero-content">
            <div>
              <p className="hero-kicker">NIVARAN UPCYCLERS</p>
              <h1 className="hero-title">{getCategoryPageContent(selectedCategory).h1}</h1>
              <p className="hero-sub">{getCategoryPageContent(selectedCategory).intro}</p>
            </div>
            <div className="hero-pill">Free shipping above ₹999</div>
          </div>
        </div>
      </div>

      <div className="max-w-7xl mx-auto px-4 py-8">
        <div className="shop-layout">
          {/* Filters */}
          <aside className="filter-panel">
            <div className="filter-card">
              <div className="filter-block">
                <label className="filter-label">Search</label>
                <input
                  type="text"
                  value={search}
                  onChange={e => setSearch(e.target.value)}
                  placeholder="Search products"
                  className="filter-input"
                />
              </div>

              <div className="filter-block">
                <div className="filter-heading">Product Type</div>
                <div className="filter-list">
                  {displayCategories.map(cat => (
                    <label key={cat} className="filter-item">
                      <input
                        type="checkbox"
                        checked={
                          (cat === 'All' && selectedCategory === 'All') ||
                          (cat !== 'All' && selectedCategory !== 'All' && (selectedCategory === cat || categoryToSlug(cat) === categoryToSlug(selectedCategory)))
                        }
                        onChange={() => handleCategorySelect(cat)}
                      />
                      <span>{cat}</span>
                    </label>
                  ))}
                </div>
              </div>

              <div className="filter-block">
                <div className="filter-heading">Price Range</div>
                <div className="filter-row">
                  <input
                    type="number"
                    min="0"
                    max={maxProductPrice}
                    value={minPrice}
                    onChange={e => setMinPrice(Number(e.target.value) || 0)}
                    placeholder="Min"
                    className="filter-mini"
                  />
                  <input
                    type="number"
                    min="0"
                    max={maxProductPrice}
                    value={maxPrice}
                    onChange={e => setMaxPrice(Number(e.target.value))}
                    placeholder="Max"
                    className="filter-mini"
                  />
                </div>
              </div>

              <div className="filter-block">
                <div className="filter-heading">Availability</div>
                <label className="filter-item">
                  <input
                    type="radio"
                    name="stock"
                    checked={stockFilter === 'all'}
                    onChange={() => setStockFilter('all')}
                  />
                  <span>All Products</span>
                </label>
                <label className="filter-item">
                  <input
                    type="radio"
                    name="stock"
                    checked={stockFilter === 'in'}
                    onChange={() => setStockFilter('in')}
                  />
                  <span>In Stock</span>
                </label>
                <label className="filter-item">
                  <input
                    type="radio"
                    name="stock"
                    checked={stockFilter === 'out'}
                    onChange={() => setStockFilter('out')}
                  />
                  <span>Sold Out</span>
                </label>
              </div>

              <div className="filter-actions">
                <button className="filter-apply">Apply Filters</button>
                <button
                  onClick={() => {
                    setSearch('');
                    setSelectedCategory('All');
                    setMinPrice(0);
                    setMaxPrice(maxProductPrice);
                    setStockFilter('all');
                    navigateTo('/products');
                  }}
                  className="filter-clear"
                >
                  Clear All
                </button>
              </div>
            </div>
          </aside>

          {/* Products */}
          <main>
            <div className="toolbar">
              <div className="toolbar-left">Showing {filtered.length} products</div>
              <div className="toolbar-right">
                <span>Sort by</span>
                <select value={sort} onChange={e => setSort(e.target.value)}>
                  <option value="newest">Featured</option>
                  <option value="price_asc">Price: Low to High</option>
                  <option value="price_desc">Price: High to Low</option>
                </select>
              </div>
            </div>

            {error && (
              <div className="error-banner">{error}</div>
            )}

            {loading ? (
              <div className="skeleton-grid grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-3 gap-4 sm:gap-6">
                {[1, 2, 3, 4, 5, 6].map(i => (
                  <div key={i} className="skeleton-card">
                    <div className="skeleton-img"></div>
                    <div className="skeleton-line"></div>
                    <div className="skeleton-line short"></div>
                  </div>
                ))}
              </div>
            ) : filtered.length === 0 ? (
              <div className="empty-state">
                <p>No products found</p>
                <span>Try adjusting your filters or search terms.</span>
              </div>
            ) : (
              <div className="product-grid grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-3 gap-4 sm:gap-6">
                {filtered.map((p, index) => (
                  <div key={p.id} className="product-card" style={{ animationDelay: `${index * 40}ms` }}>
                    <div
                      onClick={() => navigateTo(getProductDetailUrl(p))}
                      className="product-media"
                    >
                      <img
                        src={apiUrl(`/api/products/${p.id}/media/0`)}
                        alt={p.title}
                        loading="lazy"
                        onError={(e) => {
                          e.currentTarget.src = 'data:image/svg+xml,%3Csvg xmlns="http://www.w3.org/2000/svg" width="300" height="300"%3E%3Crect fill="%23E5E5E5" width="300" height="300"/%3E%3Ctext x="50%25" y="50%25" text-anchor="middle" dominant-baseline="middle" font-family="Arial" font-size="24" fill="%23999"%3E🌿%3C/text%3E%3C/svg%3E'
                        }}
                      />
                      {p.stock === 0 && (
                        <div className="stock-overlay">Out of Stock</div>
                      )}
                    </div>

                    <div className="product-body">
                      <div className="product-meta">{p.category}</div>
                      <div className="product-title">{p.title}</div>
                      <div className="product-price">₹{Number(p.price || 0).toFixed(0)}</div>
                        <div className="product-sub" style={{ fontSize: '0.75rem', marginTop: '4px', color: '#6b7280', overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
                          {p.variant_types && p.variant_types.length > 0
                            ? p.variant_types.map(vt => `${vt.options.length} ${vt.name}s`).join(' • ')
                            : `${p.colors?.length || 0} colours`} / {p.material}
                        </div>
                        <div className="product-actions" style={{ marginTop: '12px', display: 'flex', gap: '8px' }}>
                        <button
                          onClick={(e) => {
                            e.stopPropagation()
                            handleAddToCart(e, p)
                          }}
                          disabled={p.stock === 0}
                          className={`btn-primary ${p.stock === 0 ? 'btn-disabled' : addedIds.has(String(p.id)) ? 'btn-added' : ''}`}
                          style={{ flex: 1 }}
                        >
                          {addedIds.has(String(p.id)) ? 'Added' : 'Add to Cart'}
                        </button>
                        <button
                          onClick={(e) => { e.stopPropagation(); navigateTo(getProductDetailUrl(p)); }}
                          className="btn-secondary"
                        >
                          View
                        </button>
                        <button
                          onClick={(e) => {
                            e.stopPropagation();
                            setShareProduct({
                              id: p.id,
                              title: p.title,
                              price: p.price,
                              image: apiUrl(`/api/products/${p.id}/media/0`),
                              category: p.category,
                              custom_slug: p.custom_slug
                            });
                          }}
                          title="Share Product Link"
                          aria-label="Share product"
                          style={{
                            padding: '8px 10px',
                            borderRadius: '8px',
                            border: '1px solid #e5e7eb',
                            backgroundColor: '#ffffff',
                            cursor: 'pointer',
                            display: 'inline-flex',
                            alignItems: 'center',
                            justifyContent: 'center',
                            color: '#374151',
                            transition: 'all 0.2s'
                          }}
                          onMouseOver={(e) => {
                            e.currentTarget.style.backgroundColor = '#FFF8E1';
                            e.currentTarget.style.borderColor = '#F8D548';
                            e.currentTarget.style.color = '#854d0e';
                          }}
                          onMouseOut={(e) => {
                            e.currentTarget.style.backgroundColor = '#ffffff';
                            e.currentTarget.style.borderColor = '#e5e7eb';
                            e.currentTarget.style.color = '#374151';
                          }}
                        >
                          <Share2 size={16} />
                        </button>
                      </div>
                      <div className="product-brand">NIVARAN UPCYCLERS</div>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </main>
        </div>
      </div>

      <div className="footer-spacer" />

      {shareProduct && (
        <ShareProductModal
          isOpen={Boolean(shareProduct)}
          onClose={() => setShareProduct(null)}
          product={shareProduct}
        />
      )}

      <Footer />

      <style>{`
        @import url('https://fonts.googleapis.com/css2?family=Manrope:wght@400;500;600;700;800&display=swap');

        .shop-page {
          font-family: 'Manrope', sans-serif;
          background: #f6f6f6;
          color: #111827;
        }

        .shop-hero {
          background: linear-gradient(135deg, #fff2c2 0%, #fff8dd 45%, #ffffff 100%);
          border-bottom: 1px solid #f0e4bf;
        }

        .hero-content {
          display: flex;
          align-items: center;
          justify-content: space-between;
          gap: 24px;
        }

        .shop-layout {
          display: grid;
          grid-template-columns: 1fr;
          gap: 24px;
        }

        .hero-kicker {
          font-size: 11px;
          letter-spacing: 0.32em;
          text-transform: uppercase;
          color: #8a6d00;
          font-weight: 700;
        }

        .hero-title {
          font-size: 30px;
          font-weight: 800;
          color: #111827;
        }

        .hero-sub {
          font-size: 14px;
          color: #5f6368;
          margin-top: 6px;
          max-width: 720px;
          line-height: 1.55;
        }

        .hero-pill {
          background: #111827;
          color: #ffffff;
          font-size: 12px;
          padding: 10px 18px;
          border-radius: 999px;
          width: fit-content;
          box-shadow: 0 10px 24px rgba(17, 24, 39, 0.25);
        }

        .footer-spacer {
          height: 24px;
        }

        .filter-panel {
          position: sticky;
          top: 18px;
          align-self: start;
        }

        .filter-card {
          background: #ffffff;
          border: 1px solid #ececec;
          border-radius: 16px;
          padding: 18px;
          box-shadow: 0 12px 24px rgba(0,0,0,0.05);
        }

        .filter-block { margin-bottom: 18px; }

        .filter-label {
          font-size: 11px;
          font-weight: 700;
          letter-spacing: 0.2em;
          text-transform: uppercase;
          color: #6b7280;
        }

        .filter-input {
          margin-top: 8px;
          width: 100%;
          border: 1px solid #e5e7eb;
          padding: 10px 12px;
          border-radius: 10px;
          font-size: 13px;
        }

        .filter-heading {
          font-size: 12px;
          font-weight: 700;
          text-transform: uppercase;
          color: #111827;
          margin-bottom: 10px;
          letter-spacing: 0.14em;
        }

        .filter-list {
          max-height: 220px;
          overflow-y: auto;
          display: grid;
          gap: 8px;
        }

        .filter-item {
          display: flex;
          gap: 8px;
          font-size: 13px;
          color: #111827;
          align-items: center;
        }

        .filter-row {
          display: grid;
          grid-template-columns: 1fr 1fr;
          gap: 8px;
        }

        .filter-mini {
          border: 1px solid #e5e7eb;
          border-radius: 10px;
          padding: 8px 10px;
          font-size: 12px;
        }

        .filter-actions {
          display: grid;
          gap: 8px;
          border-top: 1px solid #f0f0f0;
          padding-top: 12px;
        }

        .filter-apply {
          background: #111827;
          color: #ffffff;
          padding: 10px 12px;
          border-radius: 10px;
          font-weight: 700;
          font-size: 12px;
        }

        .filter-clear {
          border: 1px solid #111827;
          color: #111827;
          background: #ffffff;
          padding: 10px 12px;
          border-radius: 10px;
          font-weight: 700;
          font-size: 12px;
        }

        .toolbar {
          display: flex;
          justify-content: space-between;
          align-items: center;
          background: #ffffff;
          border: 1px solid #ececec;
          border-radius: 12px;
          padding: 12px 16px;
          font-size: 12px;
          color: #6b7280;
          margin-bottom: 18px;
        }

        .toolbar-right {
          display: flex;
          gap: 8px;
          align-items: center;
        }

        .toolbar-right select {
          border: 1px solid #e5e7eb;
          border-radius: 8px;
          padding: 6px 10px;
          font-size: 12px;
        }

        .error-banner {
          background: #ffecec;
          border: 1px solid #f4baba;
          color: #b42318;
          padding: 10px 12px;
          border-radius: 10px;
          font-size: 12px;
          margin-bottom: 12px;
        }

        .product-card {
          background: #ffffff;
          border: 1px solid #ededed;
          border-radius: 16px;
          overflow: hidden;
          box-shadow: 0 10px 20px rgba(0,0,0,0.05);
          animation: fadeUp 0.35s ease both;
          transition: transform 0.2s ease, box-shadow 0.2s ease;
        }

        .product-card:hover {
          transform: translateY(-4px);
          box-shadow: 0 16px 30px rgba(0,0,0,0.08);
        }

        .product-media {
          height: 240px;
          background: #f8f9fa;
          position: relative;
          overflow: hidden;
          cursor: pointer;
          display: flex;
          align-items: center;
          justify-content: center;
          padding: 8px;
        }

        .product-media img {
          max-width: 100%;
          max-height: 100%;
          width: auto;
          height: auto;
          object-fit: contain;
        }

        .media-fallback {
          display: flex;
          align-items: center;
          justify-content: center;
          height: 100%;
          font-size: 40px;
          opacity: 0.4;
        }

        .stock-overlay {
          position: absolute;
          inset: 0;
          background: rgba(0,0,0,0.4);
          color: #ffffff;
          display: flex;
          align-items: center;
          justify-content: center;
          font-size: 12px;
          font-weight: 700;
        }

        .product-body {
          padding: 14px;
        }

        .product-meta {
          font-size: 10px;
          letter-spacing: 0.2em;
          text-transform: uppercase;
          color: #9ca3af;
          font-weight: 700;
        }

        .product-title {
          font-size: 14px;
          font-weight: 700;
          color: #111827;
          margin-top: 6px;
        }

        .product-price {
          font-size: 16px;
          font-weight: 800;
          color: #111827;
          margin-top: 6px;
        }

        .product-sub {
          font-size: 11px;
          text-transform: uppercase;
          color: #6b7280;
          margin-top: 6px;
        }

        .product-actions {
          display: grid;
          grid-template-columns: 1fr 1fr;
          gap: 8px;
          margin-top: 12px;
        }

        .btn-primary {
          background: #111827;
          color: #ffffff;
          border-radius: 10px;
          padding: 8px 10px;
          font-size: 11px;
          font-weight: 700;
        }

        .btn-secondary {
          border: 1px solid #111827;
          color: #111827;
          border-radius: 10px;
          padding: 8px 10px;
          font-size: 11px;
          font-weight: 700;
        }

        .btn-disabled {
          background: #e5e7eb;
          color: #9ca3af;
        }

        .btn-added {
          background: #f3c623;
          color: #111827;
        }

        .product-brand {
          font-size: 9px;
          letter-spacing: 0.2em;
          text-transform: uppercase;
          color: #c0c4cc;
          margin-top: 10px;
        }

        .empty-state {
          text-align: center;
          padding: 80px 20px;
          background: #ffffff;
          border: 1px solid #ededed;
          border-radius: 16px;
          color: #6b7280;
          font-size: 14px;
        }

        .empty-state span {
          display: block;
          margin-top: 6px;
          font-size: 12px;
        }

        .skeleton-card {
          background: #ffffff;
          border: 1px solid #ededed;
          border-radius: 16px;
          padding: 14px;
        }

        .skeleton-img {
          height: 200px;
          background: #f1f1f1;
          border-radius: 12px;
        }

        .skeleton-line {
          height: 10px;
          background: #f1f1f1;
          border-radius: 8px;
          margin-top: 12px;
        }

        .skeleton-line.short {
          width: 60%;
        }

        @media (min-width: 900px) {
          .shop-layout {
            grid-template-columns: 280px 1fr;
            gap: 32px;
          }
        }

        @media (max-width: 1024px) {
          .filter-panel {
            position: static;
          }
        }

        @media (max-width: 768px) {
          .hero-title {
            font-size: 24px;
          }

          .hero-pill {
            margin-top: 8px;
          }

          .hero-content {
            flex-direction: column;
            align-items: flex-start;
          }

          .toolbar {
            flex-direction: column;
            align-items: flex-start;
            gap: 8px;
          }

          .toolbar-right {
            width: 100%;
            justify-content: space-between;
          }

          .filter-card {
            border-radius: 12px;
          }

          .product-media {
            height: 200px;
          }
        }

        @media (max-width: 480px) {
          .product-grid,
          .skeleton-grid {
            grid-template-columns: 1fr;
          }

          .product-actions {
            grid-template-columns: 1fr;
          }
        }

        @keyframes fadeUp {
          from { opacity: 0; transform: translateY(8px); }
          to { opacity: 1; transform: translateY(0); }
        }
      `}</style>
    </div>
  )
}

