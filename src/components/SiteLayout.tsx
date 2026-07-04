import { ReactNode } from "react";
import { Link, NavLink, useLocation } from "react-router-dom";
import { Home, Menu, X } from "lucide-react";
import { useState } from "react";
import { Helmet } from "react-helmet-async";

interface SiteLayoutProps {
  children: ReactNode;
  title: string;
  description: string;
  canonical?: string;
}

const NAV = [
  { to: "/", label: "Check a property" },
  { to: "/guides", label: "Guides" },
  { to: "/about", label: "About" },
  { to: "/contact", label: "Contact" },
];

export function SiteLayout({ children, title, description, canonical }: SiteLayoutProps) {
  const [open, setOpen] = useState(false);
  const location = useLocation();
  const url = canonical || `https://ayehome.lovable.app${location.pathname}`;

  return (
    <div className="min-h-screen bg-background flex flex-col">
      <Helmet>
        <title>{title}</title>
        <meta name="description" content={description} />
        <link rel="canonical" href={url} />
        <meta property="og:title" content={title} />
        <meta property="og:description" content={description} />
        <meta property="og:url" content={url} />
        <meta name="twitter:title" content={title} />
        <meta name="twitter:description" content={description} />
      </Helmet>

      <header className="border-b border-border bg-card sticky top-0 z-40">
        <div className="max-w-6xl mx-auto px-4 sm:px-6 flex items-center justify-between h-16">
          <Link to="/" className="flex items-center gap-2">
            <Home className="h-6 w-6 text-primary" />
            <span className="font-heading font-bold text-lg text-foreground">AyeHome</span>
          </Link>

          <nav className="hidden md:flex items-center gap-1">
            {NAV.map((item) => (
              <NavLink
                key={item.to}
                to={item.to}
                end={item.to === "/"}
                className={({ isActive }) =>
                  `px-3 py-2 rounded-md text-sm font-medium transition-colors ${
                    isActive
                      ? "bg-primary/10 text-primary"
                      : "text-foreground hover:bg-accent"
                  }`
                }
              >
                {item.label}
              </NavLink>
            ))}
          </nav>

          <button
            className="md:hidden p-2"
            onClick={() => setOpen(!open)}
            aria-label="Toggle menu"
          >
            {open ? <X className="h-5 w-5" /> : <Menu className="h-5 w-5" />}
          </button>
        </div>

        {open && (
          <nav className="md:hidden border-t border-border bg-card px-4 py-2 flex flex-col">
            {NAV.map((item) => (
              <NavLink
                key={item.to}
                to={item.to}
                end={item.to === "/"}
                onClick={() => setOpen(false)}
                className={({ isActive }) =>
                  `px-3 py-3 rounded-md text-sm font-medium ${
                    isActive ? "bg-primary/10 text-primary" : "text-foreground"
                  }`
                }
              >
                {item.label}
              </NavLink>
            ))}
          </nav>
        )}
      </header>

      <main className="flex-1">{children}</main>

      <footer className="border-t border-border bg-card mt-16">
        <div className="max-w-6xl mx-auto px-4 sm:px-6 py-10 grid grid-cols-2 md:grid-cols-4 gap-8 text-sm">
          <div>
            <div className="flex items-center gap-2 mb-3">
              <Home className="h-5 w-5 text-primary" />
              <span className="font-heading font-bold text-foreground">AyeHome</span>
            </div>
            <p className="text-foreground/80">
              The Scottish home-buying decision tool. Tells you what you can offer, what it'll cost monthly, and whether you can win it — built on real lending rules and live LBTT.
            </p>
          </div>

          <div>
            <h4 className="font-semibold text-foreground mb-3">Tool</h4>
            <ul className="space-y-2">
              <li><Link to="/calculator" className="text-foreground/70 hover:text-primary">Calculator</Link></li>
              <li><Link to="/lbtt-calculator" className="text-foreground/70 hover:text-primary">LBTT calculator</Link></li>
              <li><Link to="/quotes" className="text-foreground/70 hover:text-primary">My Quotes</Link></li>
              <li><Link to="/auth" className="text-foreground/70 hover:text-primary">Sign in</Link></li>
            </ul>
          </div>

          <div>
            <h4 className="font-semibold text-foreground mb-3">Guides</h4>
            <ul className="space-y-2">
              <li><Link to="/guides" className="text-foreground/70 hover:text-primary">All guides</Link></li>
              <li><Link to="/guides/lbtt-explained" className="text-foreground/70 hover:text-primary">LBTT explained</Link></li>
              <li><Link to="/guides/first-time-buyer-scotland" className="text-foreground/70 hover:text-primary">First-time buyers</Link></li>
              <li><Link to="/guides/overbidding-scotland" className="text-foreground/70 hover:text-primary">Overbidding</Link></li>
            </ul>
          </div>

          <div>
            <h4 className="font-semibold text-foreground mb-3">Company</h4>
            <ul className="space-y-2">
              <li><Link to="/about" className="text-foreground/70 hover:text-primary">About</Link></li>
              <li><Link to="/contact" className="text-foreground/70 hover:text-primary">Contact</Link></li>
              <li><Link to="/privacy" className="text-foreground/70 hover:text-primary">Privacy</Link></li>
              <li><Link to="/terms" className="text-foreground/70 hover:text-primary">Terms</Link></li>
            </ul>
          </div>
        </div>

        <div className="border-t border-border">
          <div className="max-w-6xl mx-auto px-4 sm:px-6 py-4 text-xs text-foreground/80 flex flex-col sm:flex-row gap-2 justify-between">
            <span>© {new Date().getFullYear()} AyeHome. All figures are estimates — not financial advice.</span>
            <span>Made for buyers in Scotland 🏴󠁧󠁢󠁳󠁣󠁴󠁿</span>
          </div>
        </div>
      </footer>
    </div>
  );
}
