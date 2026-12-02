import "@fontsource-variable/inter";
import "@rainbow-me/rainbowkit/styles.css";
import "./ui/theme.css";

import { RainbowKitProvider, lightTheme } from "@rainbow-me/rainbowkit";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import React from "react";
import { createRoot } from "react-dom/client";
import { WagmiProvider } from "wagmi";

import { App } from "./app/App.js";
import { config } from "./wagmi.js";

const queryClient = new QueryClient();

// RainbowKit's modal and Connect button, themed to the app: ink pills, no shadow.
const base = lightTheme({ accentColor: "#111111", accentColorForeground: "#ffffff", borderRadius: "large", fontStack: "system" });
const walletTheme = {
  ...base,
  fonts: { body: '"Inter Variable", system-ui, -apple-system, "Segoe UI", Roboto, sans-serif' },
  shadows: { ...base.shadows, connectButton: "none" },
};

const container = document.getElementById("root");
if (!container) {
  throw new Error("Root element #root not found");
}

createRoot(container).render(
  <React.StrictMode>
    <WagmiProvider config={config}>
      <QueryClientProvider client={queryClient}>
        <RainbowKitProvider theme={walletTheme}>
          <App />
        </RainbowKitProvider>
      </QueryClientProvider>
    </WagmiProvider>
  </React.StrictMode>,
);
