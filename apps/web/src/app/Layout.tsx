import { ConnectButton } from "@rainbow-me/rainbowkit";
import { createContext, useCallback, useContext, useState, type ReactNode } from "react";
import { NavLink, Outlet } from "react-router-dom";

import { connectNative } from "../pq/qorex";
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
      {error && <Notice kind="error">{error}</Notice>}
      {children}
    </NativeContext.Provider>
  );
}

function NativeButton() {
  const { address, connect } = useNative();
  return address ? (
    <span className="muted" title={address}>
      {address.slice(0, 10)}…{address.slice(-6)}
    </span>
  ) : (
    <button className="secondary" onClick={() => void connect()}>
      Connect QoreX
    </button>
  );
}

export function Layout() {
  return (
    <NativeProvider>
      <header className="top">
        <strong>Pnyx</strong>
        <nav>
          <NavLink to="/" end>
            Proposals
          </NavLink>
          <NavLink to="/polls">Polls</NavLink>
          <NavLink to="/propose">Propose</NavLink>
        </nav>
        <div className="row">
          <NativeButton />
          <ConnectButton chainStatus="icon" showBalance={false} />
        </div>
      </header>
      <main>
        <p className="muted">QoreChain testnet (qorechain-diana). Votes and polls are signed with your post-quantum key in QoreX.</p>
        <Outlet />
      </main>
    </NativeProvider>
  );
}
