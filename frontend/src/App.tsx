import { Routes, Route } from "react-router-dom";
import { HomePage } from "./pages/HomePage";
import { ProfilePage } from "./pages/ProfilePage";
import { GraphPage } from "./pages/GraphPage";
import { Layout } from "./components/Layout";

export function App() {
  return (
    <Routes>
      <Route element={<Layout />}>
        <Route path="/" element={<HomePage />} />
        <Route path="/profile/:ensName" element={<ProfilePage />} />
        <Route path="/graph" element={<GraphPage />} />
      </Route>
    </Routes>
  );
}
