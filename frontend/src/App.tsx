import { Routes, Route, useLocation } from "react-router-dom";
import { AnimatePresence } from "framer-motion";
import { HomePage } from "./pages/HomePage";
import { ProfilePage } from "./pages/ProfilePage";
import { GraphPage } from "./pages/GraphPage";
import { Layout } from "./components/Layout";

export function App() {
  const location = useLocation();

  return (
    <AnimatePresence mode="wait">
      <Routes location={location} key={location.pathname}>
        <Route element={<Layout />}>
          <Route path="/" element={<HomePage />} />
          <Route path="/profile/:ensName" element={<ProfilePage />} />
          <Route path="/graph" element={<GraphPage />} />
        </Route>
      </Routes>
    </AnimatePresence>
  );
}
