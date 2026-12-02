import { qorechainTestnet } from "@qorechain/evm";
import { ConnectButton } from "@rainbow-me/rainbowkit";
import { Menu, X } from "lucide-react";
import { createContext, useCallback, useContext, useEffect, useState, type ReactNode } from "react";
import { Link, NavLink, Outlet, useLocation } from "react-router-dom";
import { useAccount } from "wagmi";

import { POLLS_ADDRESS } from "../chain/generated/contracts";
import { connectNative } from "../pq/qorex";
import { AddressFull } from "../ui/AddressFull";
import { Notice } from "../ui/Notice";
import { refusalMessage } from "../ui/refusals";

interface NativeAccount {
  address: string | null;
  connect: () => Promise<string | null>;
}

const NativeContext = createContext<NativeAccount>({ address: null, connect: async () => null });

/** The QoreX native-lane account (qor1…), shared by every page. */
export function useNative(): NativeAccount {
  return useContext(NativeContext);
}

function NativeProvider({ children }: { children: ReactNode }) {
  const [address, setAddress] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const connect = useCallback(async () => {
    setError(null);
    try {
      const a = await connectNative();
      setAddress(a);
      return a;
    } catch (err) {
      setError(refusalMessage(err));
      return null;
    }
  }, []);
  return (
    <NativeContext.Provider value={{ address, connect }}>
      {error && (
        <div className="page pt-3">
          <Notice kind="error">{error}</Notice>
        </div>
      )}
      {children}
    </NativeContext.Provider>
  );
}

function NativeButton() {
  const { address, connect } = useNative();
  return address ? (
    <span className="inline-flex min-h-10 items-center rounded-full border border-hairline bg-white px-3.5 font-mono text-[12px]" title={address}>
      {address.slice(0, 10)}…{address.slice(-6)}
    </span>
  ) : (
    <button className="btn btn-small btn-outline min-h-10!" onClick={() => void connect()}>
      Connect QoreX
    </button>
  );
}

function TestnetPill() {
  return (
    <span className="inline-flex items-center gap-1.5 rounded-full border border-hairline bg-white px-3 py-1 text-[12px] font-medium text-ink">
      <span className="size-1.5 rounded-full bg-ok" aria-hidden />
      Testnet
    </span>
  );
}

/** Shown when the wallet is connected to a network other than the testnet. */
function NetworkNotice() {
  const { isConnected, chainId } = useAccount();
  if (!isConnected || chainId === qorechainTestnet.id) return null;
  return (
    <div className="page pt-3">
      <Notice kind="warning">
        QoreX is on mainnet. In the QoreX app, turn on Settings → Use testnet (developers); in the extension, turn on Developer mode and pick
        testnet. Then come back.
      </Notice>
    </div>
  );
}

const NAV = [
  { to: "/", label: "Proposals", end: true },
  { to: "/polls", label: "Polls", end: false },
  { to: "/propose", label: "Propose", end: false },
];

function navClass({ isActive }: { isActive: boolean }) {
  return `inline-flex min-h-10 items-center text-[13.5px] transition-colors ${
    isActive ? "text-ink underline decoration-ink underline-offset-[6px]" : "text-ink/75 hover:text-ink"
  }`;
}

function Header() {
  const [open, setOpen] = useState(false);
  const location = useLocation();
  useEffect(() => setOpen(false), [location.pathname]);
  return (
    <header className="sticky top-0 z-40 border-b border-hairline/70 bg-stone/90 backdrop-blur-md">
      <div className="page flex h-16 items-center justify-between gap-4">
        <div className="flex items-center gap-10">
          <Link to="/" className="inline-flex items-center gap-2 text-[17px] font-medium tracking-[-0.03em] text-ink" aria-label="Pnyx, home">
            <svg viewBox="0 0 20 16" className="h-3.5 w-[18px]" aria-hidden>
              <rect x="6" y="0" width="8" height="3" fill="currentColor" />
              <rect x="3" y="6" width="14" height="3" fill="currentColor" />
              <rect x="0" y="12" width="20" height="3" fill="currentColor" />
            </svg>
            Pnyx
          </Link>
          <nav className="hidden items-center gap-7 md:flex" aria-label="Main">
            {NAV.map((n) => (
              <NavLink key={n.to} to={n.to} end={n.end} className={navClass}>
                {n.label}
              </NavLink>
            ))}
          </nav>
        </div>
        <div className="flex items-center gap-2.5">
          <TestnetPill />
          <div className="hidden items-center gap-2.5 md:flex">
            <NativeButton />
            <ConnectButton chainStatus="icon" showBalance={false} accountStatus="address" />
          </div>
          <button
            type="button"
            className="-mr-2 inline-flex size-11 items-center justify-center md:hidden"
            aria-expanded={open}
            aria-controls="mobile-menu"
            aria-label={open ? "Close menu" : "Open menu"}
            onClick={() => setOpen(!open)}
          >
            {open ? <X className="size-5" strokeWidth={1.5} /> : <Menu className="size-5" strokeWidth={1.5} />}
          </button>
        </div>
      </div>
      {open && (
        <div id="mobile-menu" className="border-t border-hairline bg-stone px-5 py-6 md:hidden">
          <nav className="flex flex-col" aria-label="Main">
            {NAV.map((n) => (
              <NavLink key={n.to} to={n.to} end={n.end} className="border-b border-hairline/70 py-3 text-[18px] tracking-[-0.02em]">
                {n.label}
              </NavLink>
            ))}
          </nav>
          <div className="mt-6 flex flex-wrap items-center gap-3">
            <NativeButton />
            <ConnectButton chainStatus="icon" showBalance={false} accountStatus="address" />
          </div>
        </div>
      )}
    </header>
  );
}

function Footer() {
  return (
    <footer className="border-t border-hairline bg-white">
      <div className="page grid gap-10 py-14 text-[13px] leading-[1.65] text-muted lg:grid-cols-12 lg:gap-8">
        <div className="lg:col-span-4">
          <p className="inline-flex items-center gap-2 text-[17px] font-medium tracking-[-0.03em] text-ink">Pnyx</p>
          <p className="mt-2 max-w-sm">Governance for QoreChain, signed with post-quantum keys. Data is read live from the QoreChain testnet.</p>
        </div>
        <div className="lg:col-span-4">
          <p className="label-caps">Testnet and demo data</p>
          <p className="mt-3">Everything here runs on the QoreChain testnet (qorechain-diana).</p>
          <p className="mt-2">Items tagged Demo were created by the Pnyx team to show how the app works. They are real testnet transactions.</p>
        </div>
        <div className="lg:col-span-4">
          <p className="label-caps">Polls contract</p>
          <p className="mt-3">
            <AddressFull address={POLLS_ADDRESS} />
          </p>
          <p className="mt-4">Independent project, not an official QoreChain product. Type: Inter (OFL-1.1). Icons: Lucide (ISC).</p>
        </div>
      </div>
    </footer>
  );
}

export function Layout() {
  return (
    <NativeProvider>
      <a href="#main" className="sr-only focus:not-sr-only focus:fixed focus:top-2 focus:left-2 focus:z-50 focus:bg-white focus:px-4 focus:py-2">
        Skip to content
      </a>
      <Header />
      <NetworkNotice />
      <main id="main">
        <Outlet />
      </main>
      <Footer />
    </NativeProvider>
  );
}
