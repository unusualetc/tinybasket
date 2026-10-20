import React, { useState, useEffect } from 'react';
import {
  Database,
  RefreshCw,
  UploadCloud,
  CheckCircle2,
  AlertCircle,
  X,
  ExternalLink,
  Sparkles,
  Info,
} from 'lucide-react';
import type { Article } from '../../lib/notion';
import { Breadcrumbs } from '../ui/Breadcrumbs';
import { ArticleCard } from '../ui/ArticleCard';
import { Doodle } from '../ui/Doodle';

interface NotionStatusInfo {
  connected: boolean;
  hasApiKey: boolean;
  hasDatabaseId: boolean;
  databaseTitle?: string;
  articlesCount: number;
  source: 'notion' | 'fallback';
  message: string;
}

interface ArticleListViewProps {
  articles: Article[];
  initialCategory?: string;
  onNavigate: (href: string) => void;
  onArticlesUpdated?: (articles: Article[]) => void;
}

export const ArticleListView: React.FC<ArticleListViewProps> = ({
  articles,
  initialCategory = 'Semua',
  onNavigate,
  onArticlesUpdated,
}) => {
  const [selectedCategory, setSelectedCategory] = useState(initialCategory);
  const [notionStatus, setNotionStatus] = useState<NotionStatusInfo | null>(null);
  const [isNotionModalOpen, setIsNotionModalOpen] = useState(false);
  const [isRefreshing, setIsRefreshing] = useState(false);
  const [isSyncing, setIsSyncing] = useState(false);
  const [syncFeedback, setSyncFeedback] = useState<{
    type: 'success' | 'error' | 'info';
    message: string;
  } | null>(null);

  // Fetch Notion status on mount
  const fetchStatus = () => {
    fetch('/api/notion/status')
      .then((res) => (res.ok ? res.json() : null))
      .then((data) => {
        if (data) setNotionStatus(data);
      })
      .catch(() => {
        // ignore
      });
  };

  useEffect(() => {
    fetchStatus();
  }, []);

  const handleRefreshNotion = async () => {
    setIsRefreshing(true);
    setSyncFeedback(null);
    try {
      const res = await fetch('/api/notion/refresh', { method: 'POST' });
      const data = await res.json();
      if (data.success && Array.isArray(data.articles)) {
        if (onArticlesUpdated) onArticlesUpdated(data.articles);
        setSyncFeedback({
          type: 'success',
          message: `Berhasil disegarkan! ${data.articles.length} artikel dimuat langsung dari Notion.`,
        });
      } else {
        setSyncFeedback({
          type: 'info',
          message: data.message || 'Cache Notion diperbarui.',
        });
      }
      fetchStatus();
    } catch (err: any) {
      setSyncFeedback({
        type: 'error',
        message: err?.message || 'Gagal menyegarkan artikel dari Notion.',
      });
    } finally {
      setIsRefreshing(false);
    }
  };

  const handleSyncToNotion = async () => {
    setIsSyncing(true);
    setSyncFeedback(null);
    try {
      const res = await fetch('/api/notion/sync', { method: 'POST' });
      const data = await res.json();
      if (data.success) {
        setSyncFeedback({
          type: 'success',
          message: data.message,
        });
        // Automatically refresh articles after push
        handleRefreshNotion();
      } else {
        setSyncFeedback({
          type: 'error',
          message: data.message || 'Gagal menyinkronkan ke Notion.',
        });
      }
    } catch (err: any) {
      setSyncFeedback({
        type: 'error',
        message: err?.message || 'Terjadi kesalahan jaringan saat sinkronisasi ke Notion.',
      });
    } finally {
      setIsSyncing(false);
    }
  };

  useEffect(() => {
    setSelectedCategory(initialCategory || 'Semua');
  }, [initialCategory]);

  const categories = [
    'Semua',
    'Nutrisi Bayi',
    'Resep MPASI',
    'Tips Mama',
    'Parenting',
    'Produk Teman Mama',
  ];

  const normalizedCategory =
    selectedCategory.toLowerCase() === 'resep' || selectedCategory.toLowerCase() === 'mpasi'
      ? 'Resep MPASI'
      : selectedCategory;

  const filteredArticles =
    normalizedCategory === 'Semua'
      ? articles
      : articles.filter((a) => {
          const cat = (a.category || '').toLowerCase();
          const target = normalizedCategory.toLowerCase();
          if (target === 'resep mpasi') {
            return cat === 'resep mpasi' || cat === 'resep' || cat === 'mpasi';
          }
          return cat === target;
        });

  const featuredArticle = filteredArticles[0];
  const gridArticles = filteredArticles.slice(1);

  return (
    <div className="py-6 sm:py-10 px-4 sm:px-6 lg:px-8 bg-[#FFF7E8] min-h-screen">
      <div className="max-w-[1240px] mx-auto">
        <Breadcrumbs
          items={[
            { name: 'Beranda', href: '/' },
            { name: 'Blog', href: '/artikel' },
          ]}
          onNavigate={onNavigate}
        />

        {/* Editorial Hero */}
        <div className="bg-[#FCC4C4]/55 organic-panel p-6 sm:p-10 my-4 relative overflow-hidden">
          <div className="max-w-2xl relative z-10">
            <p className="text-xs font-bold text-[#6B1F2B] mb-1">
              blog dapur Teman Mama • terhubung dengan Notion CMS
            </p>
            <h1 className="heading-section text-[#6B1F2B]">
              cerita, tips, dan teman perjalanan MPASI
            </h1>
            <p className="text-sm sm:text-base text-[#4A2525]/85 mt-2.5 leading-relaxed">
              Mulai dari ide menu rumahan, cara menyajikan taburan kremesan dan abon, hingga catatan hangat untuk menemani Mama di setiap fase makan si kecil.
            </p>
          </div>
          <Doodle
            name="apple"
            size={58}
            className="block scale-75 sm:scale-100 absolute right-3 top-2 sm:right-8 sm:top-4 rotate-12 opacity-85"
          />
          <Doodle
            name="carrot"
            size={56}
            className="block scale-75 sm:scale-100 absolute right-24 bottom-1 sm:right-36 sm:bottom-3 -rotate-12 opacity-85"
          />
        </div>

        {/* Notion CMS Status & Sync Bar */}
        <div className="bg-[#FFFDF8] border border-[#6B1F2B]/15 rounded-2xl p-3.5 sm:p-4 my-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3 shadow-xs">
          <div className="flex items-center gap-3">
            <div
              className={`w-10 h-10 rounded-xl flex items-center justify-center shrink-0 ${
                notionStatus?.connected
                  ? 'bg-[#E8F5E9] text-[#2E7D32]'
                  : 'bg-[#FFF7E8] text-[#D9008B] border border-[#D9008B]/20'
              }`}
            >
              <Database className="w-5 h-5" />
            </div>
            <div>
              <div className="flex items-center gap-2">
                <span className="text-xs sm:text-sm font-bold text-[#6B1F2B]">
                  Notion CMS Blog
                </span>
                <span
                  className={`inline-flex items-center gap-1 text-[10px] font-bold px-2 py-0.5 rounded-full ${
                    notionStatus?.connected
                      ? 'bg-[#E8F5E9] text-[#2E7D32] border border-[#2E7D32]/20'
                      : 'bg-[#FFF3E0] text-[#E65100] border border-[#E65100]/20'
                  }`}
                >
                  <span
                    className={`w-1.5 h-1.5 rounded-full ${
                      notionStatus?.connected ? 'bg-[#2E7D32]' : 'bg-[#E65100]'
                    }`}
                  />
                  {notionStatus?.connected ? 'Terhubung Aktif' : 'Mode Editorial Bawaan'}
                </span>
              </div>
              <p className="text-xs text-[#4A2525]/75 mt-0.5">
                {notionStatus?.connected
                  ? `Database "${notionStatus.databaseTitle || 'Notion'}" — ${articles.length} artikel terdeteksi otomatis`
                  : `${articles.length} artikel siap disinkronkan & terdeteksi ke database Notion Anda`}
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2 shrink-0">
            <button
              type="button"
              onClick={handleRefreshNotion}
              disabled={isRefreshing}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-[#FFF7E8] hover:bg-[#FFD84D]/40 text-[#4A2525] border border-[#4A2525]/12 text-xs font-semibold cursor-pointer disabled:opacity-50 transition-colors"
            >
              <RefreshCw className={`w-3.5 h-3.5 ${isRefreshing ? 'animate-spin' : ''}`} />
              <span>{isRefreshing ? 'Menyegarkan...' : 'Refresh'}</span>
            </button>
            <button
              type="button"
              onClick={() => setIsNotionModalOpen(true)}
              className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-xl bg-[#6B1F2B] hover:bg-[#852735] text-white text-xs font-bold shadow-xs cursor-pointer transition-colors"
            >
              <UploadCloud className="w-3.5 h-3.5" />
              <span>Kelola & Sinkronkan Notion</span>
            </button>
          </div>
        </div>

        {/* Category Filter Buttons */}
        <div
          role="tablist"
          aria-label="Filter Kategori Artikel"
          className="flex flex-wrap items-center gap-2 my-6"
        >
          {categories.map((cat) => {
            const active = selectedCategory.toLowerCase() === cat.toLowerCase();
            return (
              <button
                key={cat}
                role="tab"
                aria-selected={active}
                type="button"
                onClick={() => {
                  setSelectedCategory(cat);
                  if (typeof window !== 'undefined') {
                    const nextUrl =
                      cat === 'Semua' ? '/artikel' : `/artikel?kategori=${encodeURIComponent(cat)}`;
                    window.history.replaceState({}, '', nextUrl);
                  }
                }}
                className={`btn-playful px-4 py-2 text-xs sm:text-sm font-semibold whitespace-nowrap cursor-pointer ${
                  active
                    ? 'bg-[#6B1F2B] text-white'
                    : 'bg-[#FFFDF8] text-[#4A2525] hover:bg-[#BCE4F4]/60'
                }`}
              >
                {cat}
              </button>
            );
          })}
        </div>

        {/* Featured + Asymmetric Article Grid or Empty State */}
        {filteredArticles.length === 0 ? (
          <div className="bg-[#FFFDF8] organic-panel p-12 text-center my-8">
            <Doodle name="flower" size={56} className="mx-auto mb-3" />
            <h2 className="font-display text-2xl text-[#6B1F2B] mb-2">
              Belum ada artikel di kategori &ldquo;{selectedCategory}&rdquo;
            </h2>
            <p className="text-sm text-[#4A2525]/75 max-w-md mx-auto mb-5">
              Mama dapat menambahkan artikel baru melalui database Notion dengan mengatur status <strong>Published</strong> dan memilih kategori <strong>{selectedCategory}</strong>.
            </p>
            <button
              type="button"
              onClick={() => setSelectedCategory('Semua')}
              className="btn-playful px-6 py-2.5 bg-[#FFD84D] text-[#4A2525] font-display text-sm font-bold cursor-pointer"
            >
              Lihat Semua Artikel
            </button>
          </div>
        ) : (
          <div className="space-y-8 pb-14">
            {featuredArticle && (
              <ArticleCard
                article={featuredArticle}
                featuredLayout={true}
                onNavigate={onNavigate}
              />
            )}

            {gridArticles.length > 0 && (
              <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
                {gridArticles.map((art) => (
                  <ArticleCard
                    key={art.id}
                    article={art}
                    onNavigate={onNavigate}
                  />
                ))}
              </div>
            )}
          </div>
        )}
      </div>

      {/* Notion CMS Management & Sync Modal */}
      {isNotionModalOpen && (
        <div
          role="dialog"
          aria-modal="true"
          aria-label="Kelola dan Sinkronisasi Notion CMS"
          className="fixed inset-0 z-50 bg-[#4A2525]/60 backdrop-blur-xs flex items-center justify-center p-3 sm:p-4 overflow-y-auto"
          onClick={() => setIsNotionModalOpen(false)}
        >
          <div
            className="w-full max-w-xl bg-[#FFFDF8] rounded-3xl shadow-2xl border-2 border-[#6B1F2B]/15 overflow-hidden flex flex-col max-h-[92vh] animate-in fade-in zoom-in-95 duration-200"
            onClick={(e) => e.stopPropagation()}
          >
            {/* Modal Header */}
            <div className="bg-[#FFF7E8] px-5 py-4 border-b border-[#4A2525]/10 flex items-center justify-between shrink-0">
              <div className="flex items-center gap-3">
                <div className="w-10 h-10 rounded-full bg-[#FCC4C4] border-2 border-[#6B1F2B] flex items-center justify-center text-[#6B1F2B]">
                  <Database className="w-5 h-5" />
                </div>
                <div>
                  <h2 className="font-display text-base font-bold text-[#6B1F2B] leading-tight">
                    Deteksi & Sinkronisasi Notion CMS
                  </h2>
                  <p className="text-[11px] text-[#4A2525]/70">
                    Otomatisasi artikel blog antara website Teman Mama dan Notion
                  </p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setIsNotionModalOpen(false)}
                aria-label="Tutup modal Notion"
                className="w-8 h-8 rounded-full bg-white flex items-center justify-center text-[#4A2525] hover:bg-[#FCC4C4] transition-colors cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            {/* Modal Body */}
            <div className="p-5 sm:p-6 overflow-y-auto space-y-4 text-xs sm:text-sm text-[#4A2525]">
              {/* Feedback alert */}
              {syncFeedback && (
                <div
                  className={`p-3.5 rounded-2xl flex items-start gap-2.5 text-xs font-medium leading-relaxed ${
                    syncFeedback.type === 'success'
                      ? 'bg-[#E8F5E9] text-[#2E7D32] border border-[#2E7D32]/25'
                      : syncFeedback.type === 'error'
                      ? 'bg-[#FFEBEE] text-[#C62828] border border-[#C62828]/25'
                      : 'bg-[#FFF7E8] text-[#4A2525] border border-[#4A2525]/20'
                  }`}
                >
                  {syncFeedback.type === 'success' ? (
                    <CheckCircle2 className="w-4 h-4 shrink-0 mt-0.5" />
                  ) : (
                    <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
                  )}
                  <div className="flex-1">{syncFeedback.message}</div>
                </div>
              )}

              {/* Status Box */}
              <div className="bg-[#FFF7E8]/70 border border-[#6B1F2B]/12 rounded-2xl p-4 space-y-3">
                <div className="flex items-center justify-between">
                  <span className="font-bold text-[#6B1F2B] text-xs uppercase tracking-wider">
                    Status Integrasi Notion
                  </span>
                  <span
                    className={`inline-flex items-center gap-1 text-[11px] font-bold px-2.5 py-0.5 rounded-full ${
                      notionStatus?.connected
                        ? 'bg-[#E8F5E9] text-[#2E7D32] border border-[#2E7D32]/20'
                        : 'bg-[#FFF3E0] text-[#E65100] border border-[#E65100]/20'
                    }`}
                  >
                    <span
                      className={`w-1.5 h-1.5 rounded-full ${
                        notionStatus?.connected ? 'bg-[#2E7D32]' : 'bg-[#E65100]'
                      }`}
                    />
                    {notionStatus?.connected ? 'Terhubung Aktif ke Notion' : 'Belum Terhubung'}
                  </span>
                </div>

                <div className="grid grid-cols-2 gap-2 text-xs">
                  <div className="bg-white p-2.5 rounded-xl border border-[#4A2525]/10 flex items-center justify-between">
                    <span className="text-[#4A2525]/75">NOTION_API_KEY</span>
                    <span
                      className={`font-semibold ${
                        notionStatus?.hasApiKey ? 'text-[#2E7D32]' : 'text-[#C62828]'
                      }`}
                    >
                      {notionStatus?.hasApiKey ? '✓ Terpasang' : '✕ Belum diisi'}
                    </span>
                  </div>
                  <div className="bg-white p-2.5 rounded-xl border border-[#4A2525]/10 flex items-center justify-between">
                    <span className="text-[#4A2525]/75">NOTION_DATABASE_ID</span>
                    <span
                      className={`font-semibold ${
                        notionStatus?.hasDatabaseId ? 'text-[#2E7D32]' : 'text-[#C62828]'
                      }`}
                    >
                      {notionStatus?.hasDatabaseId ? '✓ Terpasang' : '✕ Belum diisi'}
                    </span>
                  </div>
                </div>

                <p className="text-[11px] text-[#4A2525]/80 leading-relaxed">
                  {notionStatus?.message ||
                    'Menggunakan 13 artikel editorial bawaan. Untuk sinkronisasi langsung dengan Notion Anda, masukkan NOTION_API_KEY dan NOTION_DATABASE_ID di environment variable.'}
                </p>
              </div>

              {/* Action: Sync Fallback to Notion */}
              <div className="bg-white border border-[#6B1F2B]/15 rounded-2xl p-4 space-y-3">
                <div className="flex items-start gap-3">
                  <div className="w-8 h-8 rounded-xl bg-[#FCC4C4]/60 text-[#6B1F2B] flex items-center justify-center shrink-0">
                    <UploadCloud className="w-4 h-4" />
                  </div>
                  <div>
                    <h3 className="font-bold text-[#6B1F2B] text-xs sm:text-sm">
                      Sinkronkan / Ekspor Semua Artikel ke Notion
                    </h3>
                    <p className="text-[11px] sm:text-xs text-[#4A2525]/75 mt-0.5 leading-relaxed">
                      Klik tombol ini untuk otomatis membuat 13 artikel yang ada saat ini langsung ke database Notion Anda. Jika artikel sudah pernah dibuat sebelumnya, sistem otomatis melewatinya agar tidak duplikat.
                    </p>
                  </div>
                </div>

                <button
                  type="button"
                  onClick={handleSyncToNotion}
                  disabled={isSyncing || !notionStatus?.connected}
                  className="w-full py-2.5 px-4 rounded-xl bg-[#6B1F2B] hover:bg-[#852735] text-white text-xs font-bold cursor-pointer disabled:opacity-50 disabled:cursor-not-allowed flex items-center justify-center gap-2 shadow-xs transition-colors"
                >
                  <UploadCloud className={`w-4 h-4 ${isSyncing ? 'animate-bounce' : ''}`} />
                  <span>
                    {isSyncing
                      ? 'Sedang Mengunggah Artikel ke Notion...'
                      : notionStatus?.connected
                      ? 'Ekspor 13 Artikel Blog ke Database Notion'
                      : 'Perlu NOTION_API_KEY & NOTION_DATABASE_ID di .env'}
                  </span>
                </button>
              </div>

              {/* How it works info */}
              <div className="bg-[#FFF7E8]/50 border border-[#4A2525]/10 rounded-2xl p-4 space-y-2 text-xs">
                <div className="flex items-center gap-1.5 font-bold text-[#6B1F2B]">
                  <Sparkles className="w-4 h-4 text-[#D9008B]" />
                  <span>Bagaimana Artikel Otomatis Terdeteksi dari Notion?</span>
                </div>
                <ul className="space-y-1.5 text-[#4A2525]/85 list-disc pl-4 text-[11px] leading-relaxed">
                  <li>
                    <strong>Deteksi Real-time:</strong> Setiap artikel baru atau perubahan teks di database Notion Anda langsung terdeteksi otomatis oleh server blog ini.
                  </li>
                  <li>
                    <strong>Filter Status:</strong> Pastikan kolom <code>Status</code> di Notion diisi <code>Published</code> atau <code>Done</code> agar artikel tampil di website.
                  </li>
                  <li>
                    <strong>Properti Database:</strong> Gunakan kolom <code>Title</code> (atau <code>Name</code>), <code>Slug</code>, <code>Category</code>, <code>Excerpt</code>, dan <code>Published Date</code>.
                  </li>
                </ul>
              </div>

              {/* Quick refresh button */}
              <button
                type="button"
                onClick={handleRefreshNotion}
                disabled={isRefreshing}
                className="w-full py-2.5 px-4 rounded-xl bg-[#FFF7E8] hover:bg-[#FFD84D]/40 text-[#4A2525] border border-[#4A2525]/15 text-xs font-semibold cursor-pointer disabled:opacity-50 flex items-center justify-center gap-2 transition-colors"
              >
                <RefreshCw className={`w-4 h-4 ${isRefreshing ? 'animate-spin' : ''}`} />
                <span>Segarkan Cache Artikel dari Notion Sekarang</span>
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
