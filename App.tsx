import React from 'react';
import { BrowserRouter, Routes, Route, useLocation } from 'react-router-dom';
import { ProjectProvider } from './context/ProjectContext';
import Navbar from './components/Navbar';
import Footer from './components/Footer';
import WhatsAppButton from './components/WhatsAppButton';
import SmoothScroll from './components/SmoothScroll';

// Pages
import Home from './pages/Home';
import Projects from './pages/Projects';
import ProjectDetails from './pages/ProjectDetails';
import About from './pages/About';
import Contact from './pages/Contact';
import Admin from './pages/Admin';
import Login from './pages/Login';
import Gallery from './pages/Gallery';
import Privacy from './pages/Privacy';
import Terms from './pages/Terms';

const Layout: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  // The admin and its sign-in page have their own layout, without the public menu and footer.
  if (/^\/(admin|login)/.test(useLocation().pathname)) return <>{children}</>;
  return (
    <div className="flex flex-col min-h-screen font-sans">
      <Navbar />
      <main className="flex-grow">
        {children}
      </main>
      <WhatsAppButton />
      <Footer />
    </div>
  );
};

import AnalyticsTracker from './components/AnalyticsTracker';
import SEOMetaTags from './components/SEOMetaTags';

const App: React.FC = () => {
  return (
    <ProjectProvider>
      <BrowserRouter>
        <AnalyticsTracker />
        <SEOMetaTags />
        <SmoothScroll />
        <Layout>
          <Routes>
            <Route path="/" element={<Home />} />
            <Route path="/projects" element={<Projects />} />
            <Route path="/projects/:id" element={<ProjectDetails />} />
            <Route path="/gallery" element={<Gallery />} />
            <Route path="/about" element={<About />} />
            <Route path="/contact" element={<Contact />} />
            <Route path="/admin" element={<Admin />} />
            <Route path="/login" element={<Login />} />
            <Route path="/privacy-policy" element={<Privacy />} />
            <Route path="/terms-of-service" element={<Terms />} />
          </Routes>
        </Layout>
      </BrowserRouter>
    </ProjectProvider>
  );
};

export default App;