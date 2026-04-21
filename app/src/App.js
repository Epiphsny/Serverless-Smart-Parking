import { BrowserRouter, Routes, Route } from "react-router-dom";
import LoginPage from "./pages/LoginPage";
import CreateAccountPage from "./pages/CreateAccountPage";
import ConfirmAccountPage from "./pages/ConfirmAccountPage";
import ForgotPasswordPage from "./pages/ForgotPasswordPage";
import HomePage from "./pages/HomePage";
import ReservationsPage from "./pages/ReservationsPage";
import FAQPage from "./pages/FAQPage";
import SettingsPage from "./pages/SettingsPage";
import DriverProfilePage from "./pages/DriverProfilePage";
import LotPage from "./pages/LotPage";

function App() {
  return (
    <BrowserRouter>
      <Routes>
        <Route path="/" element={<LoginPage />} />
        <Route path="/login" element={<LoginPage />} />
        <Route path="/create-account" element={<CreateAccountPage />} />
        <Route path="/confirm" element={<ConfirmAccountPage />} />
        <Route path="/forgot-password" element={<ForgotPasswordPage />} />
        <Route path="/home" element={<HomePage />} />
        <Route path="/reservations" element={<ReservationsPage />} />
        <Route path="/faq" element={<FAQPage />} />
        <Route path="/settings" element={<SettingsPage />} />
        <Route path="/settings/profile" element={<DriverProfilePage />} />
        <Route path="/lot/:lotId" element={<LotPage />} />
      </Routes>
    </BrowserRouter>
  );
}

export default App;
