import React from 'react';
import { BrowserRouter as Router, Routes, Route, Navigate } from 'react-router-dom';
import Layout from './components/Layout';
import DueloPage from './pages/Duelo';

const App = () => {
  return (
    <Router>
      <Layout>
        <Routes>
          <Route path="/" element={<Navigate to="/duelo" replace />} />
          <Route path="/duelo" element={<DueloPage />} />
        </Routes>
      </Layout>
    </Router>
  );
};

export default App;
