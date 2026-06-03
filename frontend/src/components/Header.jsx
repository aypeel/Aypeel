import { Link, useNavigate } from "react-router-dom";
import { useAuth } from "@/lib/auth";
import { Wallet, LogOut, Sparkles } from "lucide-react";

export default function Header({ minimal = false }) {
  const { user, logout } = useAuth();
  const navigate = useNavigate();

  const handleLogout = async () => {
    await logout();
    navigate("/");
  };

  return (
    <header className="border-b border-[#E5E7EB] bg-[#FDFBF7]/80 backdrop-blur-md sticky top-0 z-40">
      <div className="max-w-7xl mx-auto px-6 md:px-10 h-16 flex items-center justify-between">
        <Link to="/" className="flex items-center gap-2 group" data-testid="header-logo">
          <div className="w-8 h-8 rounded-lg bg-[#D06D4D] grid place-items-center">
            <Wallet className="w-4 h-4 text-white" />
          </div>
          <span className="font-semibold tracking-tight text-[#1A201C] text-lg" style={{fontFamily:'Manrope'}}>Subbly</span>
        </Link>

        {!minimal && (
          <nav className="hidden md:flex items-center gap-7 text-sm text-[#5C6B61]">
            <Link to="/" className="hover:text-[#1A201C] transition-colors" data-testid="nav-home">Home</Link>
            {user && <Link to="/dashboard" className="hover:text-[#1A201C] transition-colors" data-testid="nav-dashboard">Dashboard</Link>}
            <Link to="/donate" className="hover:text-[#1A201C] transition-colors" data-testid="nav-donate">Donate</Link>
            <Link to="/premium" className="hover:text-[#1A201C] transition-colors flex items-center gap-1" data-testid="nav-premium">
              <Sparkles className="w-3.5 h-3.5" /> Premium
            </Link>
            <Link to="/terms" className="hover:text-[#1A201C] transition-colors" data-testid="nav-terms">Terms</Link>
          </nav>
        )}

        <div className="flex items-center gap-3">
          {user ? (
            <>
              <span className="hidden md:inline text-sm text-[#5C6B61]" data-testid="header-user-email">{user.email}</span>
              <button onClick={handleLogout} className="btn-secondary text-sm flex items-center gap-1.5" data-testid="header-logout-btn">
                <LogOut className="w-3.5 h-3.5" /> Logout
              </button>
            </>
          ) : (
            <>
              <Link to="/login" className="text-sm text-[#1A201C] hover:text-[#D06D4D]" data-testid="header-login-link">Login</Link>
              <Link to="/signup" className="btn-primary text-sm" data-testid="header-signup-btn">Get Started</Link>
            </>
          )}
        </div>
      </div>
    </header>
  );
}
