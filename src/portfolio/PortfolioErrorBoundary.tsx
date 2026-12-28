import React from 'react';

interface PortfolioErrorBoundaryProps {
  children: React.ReactNode;
}

interface PortfolioErrorBoundaryState {
  hasError: boolean;
}

export class PortfolioErrorBoundary extends React.Component<
  PortfolioErrorBoundaryProps,
  PortfolioErrorBoundaryState
> {
  state: PortfolioErrorBoundaryState = { hasError: false };

  static getDerivedStateFromError(): PortfolioErrorBoundaryState {
    return { hasError: true };
  }

  componentDidCatch(error: unknown) {
    console.error('[PortfolioErrorBoundary]', error);
  }

  private handleReload = () => {
    try {
      window.localStorage.removeItem('sobatbunda:live-chronicle:last-known-good:v1');
    } catch {
      // Ignore storage access errors in restricted browsers.
    }
    window.location.reload();
  };

  render() {
    if (this.state.hasError) {
      return (
        <main className="min-h-screen w-full bg-[#FFF7E8] text-[#4A2525] flex items-center justify-center p-6">
          <div className="max-w-md w-full rounded-2xl border border-[#791F30]/15 bg-white/90 p-7 text-center shadow-sm">
            <h1 className="font-display text-2xl font-bold text-[#791F30] mb-2">
              Halaman portofolio perlu dimuat ulang
            </h1>
            <p className="text-sm text-[#4A2525]/80 leading-relaxed mb-5">
              Terjadi kendala saat menampilkan data terbaru pada slide ini. Klik tombol di bawah
              untuk membersihkan cache tampilan sementara dan memuat ulang halaman.
            </p>
            <button
              type="button"
              onClick={this.handleReload}
              className="inline-flex items-center justify-center rounded-full bg-[#791F30] px-5 py-2.5 text-sm font-semibold text-[#FFF7E8] hover:bg-[#611826] transition-colors cursor-pointer"
            >
              Muat Ulang Portofolio
            </button>
          </div>
        </main>
      );
    }

    return this.props.children;
  }
}
