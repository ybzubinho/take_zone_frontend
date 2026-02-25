import React from "react";
import { BrowserRouter, Routes, Route } from "react-router-dom";
import Home from "./screens/Home/Home";
import About from "./screens/About/About";
import FAQ from "./screens/FAQ/Faq";
import Profile from "./screens/Profile/Profile";
import RanksSelection from "./screens/RanksSelection/RanksSelection";
import Ranking from "./screens/Ranking/Ranking";
import FeaturedComparison from "./screens/FeaturedComparison/FeaturedComparison";
import SignIn from "./auth/SignIn/SignIn";
import SignUp from "./auth/SignUp/SignUp";
import ToastContainer from "./components/Toast/ToastContainer";
import { AuthProvider } from "./lib/contexts/AuthContext";
import PasswordProtection from "./components/PasswordProtection/PasswordProtection";

function App() {
  return (
    <BrowserRouter>
      <AuthProvider>
        <ToastContainer>
          <Routes>
            <Route path="/" element={
              <PasswordProtection sectionName="Tier">
                <RanksSelection />
              </PasswordProtection>
            } />
            <Route path="/about" element={<About />} />
            <Route path="/faq" element={<FAQ />} />
            <Route path="/profile" element={<Profile />} />
            <Route path="/ranks" element={
              <PasswordProtection sectionName="Tier">
                <RanksSelection />
              </PasswordProtection>
            } />
            <Route path="/ranking/:type" element={
              <PasswordProtection sectionName="Ranking">
                <Ranking />
              </PasswordProtection>
            } />
            <Route path="/ranking" element={
              <PasswordProtection sectionName="Ranking">
                <Ranking />
              </PasswordProtection>
            } />
            <Route path="/signin" element={<SignIn />} />
            <Route path="/signup" element={<SignUp />} />
            <Route path="/comps" element={
              <PasswordProtection sectionName="Comps">
                <FeaturedComparison />
              </PasswordProtection>
            } />
          </Routes>
        </ToastContainer>
      </AuthProvider>
    </BrowserRouter>
  );
}

export default App;
