import React, { useState } from 'react';
import { Link, NavLink, Outlet, useNavigate } from 'react-router-dom';
import { Menu, ShoppingBag, User as UserIcon, X } from 'lucide-react';
import { useAuth } from '../context/AuthContext.tsx';
import { useCart } from '../context/CartContext.tsx';
import { useLanguage } from '../context/LanguageContext.tsx';

export function Layout() {
  const { language, setLanguage, t } = useLanguage();
  const { user, config } = useAuth();
  const { cart } = useCart();
  const [menuOpen, setMenuOpen] = useState(false);
  const navigate = useNavigate();

  const itemCount = cart?.itemCount || 0;

  const navLinks = [
    { to: '/products', label: t.nav.products },
    { to: '/manufacturing', label: t.nav.process },
    { to: '/quality', label: t.nav.quality },
    { to: '/knowledge', label: t.nav.knowledge },
    { to: '/about', label: t.nav.about },
  ];

  const handleNavClick = (to: string) => {
    setMenuOpen(false);
    navigate(to);
  };

  return (
    <div className="min-h-screen flex flex-col bg-[#FAF9F5] text-[#1F2922] overflow-x-clip">
      <header className="sticky top-0 z-40 bg-[#FAF9F5]/95 backdrop-blur-sm border-b border-[#E3DFD3]">
        <div className="max-w-[1280px] mx-auto px-3 sm:px-6 lg:px-8 h-16 flex items-center justify-between gap-2 sm:gap-4 lg:gap-8">
          {/* Zone 1: Single-line brand wordmark */}
          <Link
            to="/"
            className="font-display text-lg sm:text-[26px] font-semibold tracking-[0.10em] sm:tracking-[0.14em] text-[#1A3C2A] whitespace-nowrap shrink-0"
          >
            {t.brand}
          </Link>

          {/* Zone 2: 5 concise single-line text nav links */}
          <nav className="hidden lg:flex items-center gap-7" aria-label="Primary">
            {navLinks.map((item) => (
              <NavLink
                key={item.to}
                to={item.to}
                className={({ isActive }) =>
                  `text-sm font-medium whitespace-nowrap shrink-0 py-1 border-b transition-colors ${
                    isActive
                      ? 'text-[#1A3C2A] border-[#B88A2E]'
                      : 'text-[#3C4740] border-transparent hover:text-[#1A3C2A] hover:border-[#D2CCB8]'
                  }`
                }
              >
                {item.label}
              </NavLink>
            ))}
          </nav>

          {/* Zone 3: Language toggle, account link, primary cart CTA */}
          <div className="flex items-center gap-1.5 sm:gap-4 shrink-0">
            <div
              className="hidden sm:flex items-center text-xs font-medium text-[#58655C] border-r border-[#E3DFD3] pr-3 gap-1.5"
              role="group"
              aria-label="Language"
            >
              <button
                type="button"
                onClick={() => setLanguage('en')}
                className={`cursor-pointer whitespace-nowrap px-1 py-0.5 transition-colors ${
                  language === 'en' ? 'text-[#1A3C2A] font-semibold underline underline-offset-4 decoration-[#B88A2E]' : 'hover:text-[#1A3C2A]'
                }`}
              >
                EN
              </button>
              <span aria-hidden="true">/</span>
              <button
                type="button"
                onClick={() => setLanguage('ta')}
                className={`cursor-pointer whitespace-nowrap px-1 py-0.5 transition-colors ${
                  language === 'ta' ? 'text-[#1A3C2A] font-semibold underline underline-offset-4 decoration-[#B88A2E]' : 'hover:text-[#1A3C2A]'
                }`}
              >
                தமிழ்
              </button>
            </div>

            <Link
              to={user ? (user.role === 'admin' ? '/admin' : '/profile') : '/login'}
              className="hidden md:inline-flex items-center gap-1.5 text-sm font-medium text-[#3C4740] hover:text-[#1A3C2A] whitespace-nowrap shrink-0 transition-colors"
              aria-label={user ? user.name : t.nav.login}
            >
              <UserIcon className="w-4 h-4" />
              <span>{user ? (user.role === 'admin' ? t.nav.admin : t.nav.account) : t.nav.login}</span>
            </Link>

            <Link
              to="/cart"
              className="inline-flex items-center gap-1.5 sm:gap-2 bg-[#1A3C2A] text-[#FAF9F5] px-2.5 sm:px-4 py-2 text-xs sm:text-sm font-medium hover:bg-[#12291C] transition-colors whitespace-nowrap shrink-0"
            >
              <ShoppingBag className="w-4 h-4 shrink-0" />
              <span className="tabular-nums">
                {t.nav.cart} ({itemCount})
              </span>
            </Link>

            <button
              type="button"
              onClick={() => setMenuOpen((prev) => !prev)}
              className="lg:hidden inline-flex items-center justify-center w-10 h-10 shrink-0 text-[#1F2922] hover:bg-[#EBF0EC] transition-colors cursor-pointer"
              aria-label={menuOpen ? 'Close navigation menu' : 'Open navigation menu'}
              aria-expanded={menuOpen}
            >
              {menuOpen ? <X className="w-5 h-5" /> : <Menu className="w-5 h-5" />}
            </button>
          </div>
        </div>

        {/* Mobile navigation drawer */}
        {menuOpen && (
          <div className="lg:hidden border-t border-[#E3DFD3] bg-[#FAF9F5] px-4 py-5 space-y-4">
            <nav className="flex flex-col space-y-1">
              {navLinks.map((item) => (
                <button
                  key={item.to}
                  type="button"
                  onClick={() => handleNavClick(item.to)}
                  className="text-left py-2.5 px-2 text-base font-medium text-[#1F2922] hover:bg-[#EBF0EC] border-b border-[#E3DFD3]/70 cursor-pointer"
                >
                  {item.label}
                </button>
              ))}
              <button
                type="button"
                onClick={() => handleNavClick('/contact')}
                className="text-left py-2.5 px-2 text-base font-medium text-[#1F2922] hover:bg-[#EBF0EC] border-b border-[#E3DFD3]/70 cursor-pointer"
              >
                {t.nav.contact}
              </button>
              <button
                type="button"
                onClick={() => handleNavClick(user ? '/orders' : '/login')}
                className="text-left py-2.5 px-2 text-base font-medium text-[#1F2922] hover:bg-[#EBF0EC] border-b border-[#E3DFD3]/70 cursor-pointer"
              >
                {user ? t.nav.orders : t.nav.login}
              </button>
              <button
                type="button"
                onClick={() => handleNavClick(user?.role === 'admin' ? '/admin' : '/profile')}
                className="text-left py-2.5 px-2 text-base font-medium text-[#1F2922] hover:bg-[#EBF0EC] border-b border-[#E3DFD3]/70 cursor-pointer"
              >
                {user?.role === 'admin' ? t.nav.admin : t.nav.account}
              </button>
              {!user && (
                <button
                  type="button"
                  onClick={() => handleNavClick('/admin')}
                  className="text-left py-2.5 px-2 text-sm text-[#58655C] hover:bg-[#EBF0EC] cursor-pointer"
                >
                  {t.nav.admin}
                </button>
              )}
            </nav>

            <div className="flex items-center gap-3 pt-1">
              <span className="text-xs text-[#58655C]">Language:</span>
              <button
                type="button"
                onClick={() => setLanguage('en')}
                className={`px-3 py-1.5 text-xs font-medium border cursor-pointer ${
                  language === 'en'
                    ? 'bg-[#1A3C2A] text-[#FAF9F5] border-[#1A3C2A]'
                    : 'border-[#D2CCB8] text-[#1F2922]'
                }`}
              >
                English
              </button>
              <button
                type="button"
                onClick={() => setLanguage('ta')}
                className={`px-3 py-1.5 text-xs font-medium border cursor-pointer ${
                  language === 'ta'
                    ? 'bg-[#1A3C2A] text-[#FAF9F5] border-[#1A3C2A]'
                    : 'border-[#D2CCB8] text-[#1F2922]'
                }`}
              >
                தமிழ்
              </button>
            </div>
          </div>
        )}
      </header>

      <main className="flex-1">
        <Outlet />
      </main>

      <footer className="bg-[#1A3C2A] text-[#FAF9F5] mt-20">
        <div className="max-w-[1280px] mx-auto px-4 sm:px-6 lg:px-8 py-14">
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-10 pb-12 border-b border-[#FAF9F5]/15">
            <div className="space-y-3">
              <p className="font-display text-2xl font-semibold tracking-[0.14em] text-[#FAF9F5]">
                {t.brand}
              </p>
              <p className="text-sm text-[#D8E1DA] leading-relaxed">{t.tagline}</p>
              <p className="text-xs text-[#D8E1DA]/80 leading-relaxed pt-1">
                {t.footer.taglineNote}
              </p>
            </div>

            <div>
              <h3 className="font-sans text-sm font-semibold text-[#FAF9F5] mb-4">{t.footer.shop}</h3>
              <ul className="space-y-2.5 text-sm text-[#D8E1DA]">
                <li><Link to="/products/groundnut-oil" className="hover:text-[#FBF4E4] transition-colors">Groundnut Oil</Link></li>
                <li><Link to="/products/sesame-oil" className="hover:text-[#FBF4E4] transition-colors">Sesame Oil</Link></li>
                <li><Link to="/products/coconut-oil" className="hover:text-[#FBF4E4] transition-colors">Coconut Oil</Link></li>
                <li><Link to="/products/sunflower-oil" className="hover:text-[#FBF4E4] transition-colors">Sunflower Oil</Link></li>
                <li><Link to="/products/rice-bran-oil" className="hover:text-[#FBF4E4] transition-colors">Rice Bran Oil</Link></li>
                <li><Link to="/products/mustard-oil" className="hover:text-[#FBF4E4] transition-colors">Mustard Oil</Link></li>
              </ul>
            </div>

            <div>
              <h3 className="font-sans text-sm font-semibold text-[#FAF9F5] mb-4">{t.footer.company}</h3>
              <ul className="space-y-2.5 text-sm text-[#D8E1DA]">
                <li><Link to="/about" className="hover:text-[#FBF4E4] transition-colors">{t.nav.about}</Link></li>
                <li><Link to="/manufacturing" className="hover:text-[#FBF4E4] transition-colors">{t.nav.process}</Link></li>
                <li><Link to="/quality" className="hover:text-[#FBF4E4] transition-colors">{t.nav.quality}</Link></li>
                <li><Link to="/knowledge" className="hover:text-[#FBF4E4] transition-colors">{t.nav.knowledge}</Link></li>
                <li><Link to="/contact" className="hover:text-[#FBF4E4] transition-colors">{t.nav.contact}</Link></li>
              </ul>
            </div>

            <div>
              <h3 className="font-sans text-sm font-semibold text-[#FAF9F5] mb-4">{t.footer.support}</h3>
              <ul className="space-y-2.5 text-sm text-[#D8E1DA]">
                <li><Link to="/orders" className="hover:text-[#FBF4E4] transition-colors">{t.nav.orders}</Link></li>
                <li><Link to="/profile" className="hover:text-[#FBF4E4] transition-colors">{t.nav.account}</Link></li>
                <li><Link to="/register" className="hover:text-[#FBF4E4] transition-colors">{t.nav.register}</Link></li>
                <li><Link to="/admin" className="hover:text-[#FBF4E4] transition-colors">{t.nav.admin}</Link></li>
              </ul>
              {config?.settings && (
                <p className="text-xs text-[#D8E1DA]/75 mt-5 leading-relaxed">
                  {config.settings.companyEmailPlaceholder}
                </p>
              )}
            </div>
          </div>

          <div className="pt-6 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4 text-xs text-[#D8E1DA]/80">
            <p>© {new Date().getFullYear()} {t.footer.rights}</p>
            <p>{config?.settings?.companyRegistrationPlaceholder || '[Registration details editable in Admin Settings]'}</p>
          </div>
        </div>
      </footer>
    </div>
  );
}
