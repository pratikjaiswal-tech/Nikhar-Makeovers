import React, { lazy, Suspense } from "react";
import { createRoot } from "react-dom/client";
import { BrowserRouter, Routes, Route } from "react-router-dom";
import { QueryClientProvider } from "@tanstack/react-query";
import { cache } from "./lib/data";
import "./base.css";
const Admin = lazy(() => import("./admin/Admin"));
const PublicSite = lazy(() => import("./public/PublicSite"));
createRoot(document.getElementById("root")!).render(
  <React.StrictMode>
    <QueryClientProvider client={cache}>
      <BrowserRouter>
        <Suspense
          fallback={
            <p role="status" style={{ padding: "2rem" }}>
              Loading…
            </p>
          }
        >
          <Routes>
            <Route path="/admin/*" element={<Admin />} />
            <Route path="/*" element={<PublicSite />} />
          </Routes>
        </Suspense>
      </BrowserRouter>
    </QueryClientProvider>
  </React.StrictMode>,
);
