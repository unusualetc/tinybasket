import { productsData, type Product, type ProductCategory } from '../data/products';

export type ShopFilterCategory = 'semua' | 'kremesan' | 'abon' | 'best-seller' | 'paket';

export function getAllProducts(): Product[] {
  return [...productsData].sort((a, b) => a.order - b.order);
}

export function getProductBySlug(slug: string): Product | undefined {
  return productsData.find((item) => item.slug === slug);
}

export function getFeaturedProducts(limit = 6): Product[] {
  return getAllProducts()
    .filter((item) => item.featured)
    .slice(0, limit);
}

export function getProductsByCategory(category: ProductCategory): Product[] {
  return getAllProducts().filter((item) => item.category === category);
}

export function filterProducts(options: {
  filter?: ShopFilterCategory;
  searchQuery?: string;
  sortBy?: 'urutan' | 'nama-az' | 'kategori';
}): Product[] {
  const { filter = 'semua', searchQuery = '', sortBy = 'urutan' } = options;

  let list = getAllProducts();

  if (filter === 'kremesan') {
    list = list.filter((p) => p.category === 'kremesan');
  } else if (filter === 'abon') {
    list = list.filter((p) => p.category === 'abon');
  } else if (filter === 'best-seller') {
    list = list.filter((p) => p.bestSeller);
  } else if (filter === 'paket') {
    list = list.filter((p) => p.inBundle);
  }

  if (searchQuery.trim().length > 0) {
    const q = searchQuery.toLowerCase().trim();
    list = list.filter(
      (p) =>
        p.name.toLowerCase().includes(q) ||
        p.categoryDisplay.toLowerCase().includes(q) ||
        p.shortDescription.toLowerCase().includes(q) ||
        p.variantLabel.toLowerCase().includes(q)
    );
  }

  if (sortBy === 'nama-az') {
    list.sort((a, b) => a.name.localeCompare(b.name, 'id'));
  } else if (sortBy === 'kategori') {
    list.sort((a, b) => a.category.localeCompare(b.category, 'id') || a.order - b.order);
  } else {
    list.sort((a, b) => a.order - b.order);
  }

  return list;
}

export function getRelatedProducts(currentProduct: Product, limit = 4): Product[] {
  const sameCategory = getAllProducts().filter(
    (p) => p.slug !== currentProduct.slug && p.category === currentProduct.category
  );
  const others = getAllProducts().filter(
    (p) => p.slug !== currentProduct.slug && p.category !== currentProduct.category
  );
  return [...sameCategory, ...others].slice(0, limit);
}
