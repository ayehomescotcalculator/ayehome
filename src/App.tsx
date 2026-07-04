import { Toaster } from "@/components/ui/toaster";
import { Toaster as Sonner } from "@/components/ui/sonner";
import { TooltipProvider } from "@/components/ui/tooltip";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { BrowserRouter, Routes, Route, Navigate } from "react-router-dom";
import { HelmetProvider } from "react-helmet-async";
import { AuthProvider } from "@/hooks/useAuth";
import Home from "./pages/Home";
import Calculator from "./pages/Index";
import About from "./pages/About";
import Contact from "./pages/Contact";
import Terms from "./pages/Terms";
import Guides from "./pages/Guides";
import LbttCalculator from "./pages/LbttCalculator";
import LbttExplained from "./pages/guides/LbttExplained";
import FirstTimeBuyer from "./pages/guides/FirstTimeBuyer";
import HomeMovers from "./pages/guides/HomeMovers";
import JointMortgage from "./pages/guides/JointMortgage";
import Overbidding from "./pages/guides/Overbidding";
import HomeReport from "./pages/guides/HomeReport";
import Mistakes from "./pages/guides/Mistakes";
import BrokerVsDirect from "./pages/guides/BrokerVsDirect";
import DepositStrategies from "./pages/guides/DepositStrategies";
import BestTime from "./pages/guides/BestTime";
import Auth from "./pages/Auth";
import MyQuotes from "./pages/MyQuotes";
import Privacy from "./pages/Privacy";
import NotFound from "./pages/NotFound";
import DevFees from "./pages/DevFees";

const queryClient = new QueryClient();

const App = () => (
  <HelmetProvider>
    <QueryClientProvider client={queryClient}>
      <AuthProvider>
        <TooltipProvider>
          <Toaster />
          <Sonner />
          <BrowserRouter>
            <Routes>
              <Route path="/" element={<Calculator />} />
              <Route path="/welcome" element={<Home />} />
              <Route path="/calculator" element={<Navigate to="/" replace />} />
              <Route path="/lbtt-calculator" element={<LbttCalculator framing="lbtt" />} />
              <Route path="/stamp-duty-calculator-scotland" element={<LbttCalculator framing="stamp-duty" />} />
              <Route path="/about" element={<About />} />
              <Route path="/contact" element={<Contact />} />
              <Route path="/terms" element={<Terms />} />
              <Route path="/guides" element={<Guides />} />
              <Route path="/guides/lbtt-explained" element={<LbttExplained />} />
              <Route path="/guides/first-time-buyer-scotland" element={<FirstTimeBuyer />} />
              <Route path="/guides/home-movers-scotland" element={<HomeMovers />} />
              <Route path="/guides/joint-mortgage-scotland" element={<JointMortgage />} />
              <Route path="/guides/overbidding-scotland" element={<Overbidding />} />
              <Route path="/guides/home-report-explained" element={<HomeReport />} />
              <Route path="/guides/mortgage-affordability-mistakes" element={<Mistakes />} />
              <Route path="/guides/mortgage-broker-vs-direct" element={<BrokerVsDirect />} />
              <Route path="/guides/deposit-strategies-scotland" element={<DepositStrategies />} />
              <Route path="/guides/best-time-to-buy-scotland" element={<BestTime />} />
              <Route path="/auth" element={<Auth />} />
              <Route path="/quotes" element={<MyQuotes />} />
              <Route path="/privacy" element={<Privacy />} />
              <Route path="/dev/fees" element={<DevFees />} />
              <Route path="*" element={<NotFound />} />
            </Routes>
          </BrowserRouter>
        </TooltipProvider>
      </AuthProvider>
    </QueryClientProvider>
  </HelmetProvider>
);

export default App;
