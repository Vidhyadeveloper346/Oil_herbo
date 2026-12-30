import { BrowserRouter, Navigate, Route, Routes } from 'react-router-dom';
import { Layout } from './components/Layout.tsx';
import { AuthProvider } from './context/AuthContext.tsx';
import { CartProvider } from './context/CartContext.tsx';
import { LanguageProvider } from './context/LanguageContext.tsx';
import { ToastProvider } from './context/ToastContext.tsx';
import { AboutPage } from './pages/AboutPage.tsx';
import { AdminDashboardPage } from './pages/AdminDashboardPage.tsx';
import { CartPage } from './pages/CartPage.tsx';
import { CheckoutPage } from './pages/CheckoutPage.tsx';
import { ContactPage } from './pages/ContactPage.tsx';
import { HomePage } from './pages/HomePage.tsx';
import { KnowledgePage } from './pages/KnowledgePage.tsx';
import { LoginPage } from './pages/LoginPage.tsx';
import { ManufacturingPage } from './pages/ManufacturingPage.tsx';
import { MyOrdersPage } from './pages/MyOrdersPage.tsx';
import { PaymentPage } from './pages/PaymentPage.tsx';
import { ProductDetailsPage } from './pages/ProductDetailsPage.tsx';
import { ProductsPage } from './pages/ProductsPage.tsx';
import { ProfilePage } from './pages/ProfilePage.tsx';
import { QualityPage } from './pages/QualityPage.tsx';
import { RegisterPage } from './pages/RegisterPage.tsx';

export default function App() {
  return (
    <LanguageProvider>
      <ToastProvider>
        <AuthProvider>
          <CartProvider>
            <BrowserRouter>
              <Routes>
                <Route element={<Layout />}>
                  <Route path="/" element={<HomePage />} />
                  <Route path="/about" element={<AboutPage />} />
                  <Route path="/manufacturing" element={<ManufacturingPage />} />
                  <Route path="/products" element={<ProductsPage />} />
                  <Route path="/products/:slug" element={<ProductDetailsPage />} />
                  <Route path="/quality" element={<QualityPage />} />
                  <Route path="/knowledge" element={<KnowledgePage />} />
                  <Route path="/contact" element={<ContactPage />} />
                  <Route path="/register" element={<RegisterPage />} />
                  <Route path="/login" element={<LoginPage />} />
                  <Route path="/profile" element={<ProfilePage />} />
                  <Route path="/cart" element={<CartPage />} />
                  <Route path="/checkout" element={<CheckoutPage />} />
                  <Route path="/payment/:orderId" element={<PaymentPage />} />
                  <Route path="/orders" element={<MyOrdersPage />} />
                  <Route path="/admin" element={<AdminDashboardPage />} />
                  <Route path="*" element={<Navigate to="/" replace />} />
                </Route>
              </Routes>
            </BrowserRouter>
          </CartProvider>
        </AuthProvider>
      </ToastProvider>
    </LanguageProvider>
  );
}
