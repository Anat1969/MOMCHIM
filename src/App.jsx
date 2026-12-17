import { Toaster } from "@/components/ui/toaster"
import { QueryClientProvider } from '@tanstack/react-query'
import { queryClientInstance } from '@/lib/query-client'
// HashRouter: deep links live after the "#", so they work on any static host
import { HashRouter as Router, Route, Routes } from 'react-router-dom';
import PageNotFound from './lib/PageNotFound';
import AppLayout from './components/AppLayout';
import Cover from './pages/Cover';
import Open from './pages/Open';
import Dashboard from './pages/Dashboard';
import PersonaEditor from './pages/PersonaEditor';
import ExpertChat from './pages/ExpertChat';
import Confrontation from './pages/Confrontation';
import Works from './pages/Works';

function App() {
  return (
    <QueryClientProvider client={queryClientInstance}>
      <Router>
        <Routes>
          <Route element={<AppLayout />}>
            <Route path="/" element={<Cover />} />
            <Route path="/open" element={<Open />} />
            <Route path="/experts" element={<Dashboard />} />
            <Route path="/persona/:id" element={<PersonaEditor />} />
            <Route path="/chat/:personaId" element={<ExpertChat />} />
            <Route path="/confrontation" element={<Confrontation />} />
            <Route path="/works" element={<Works />} />
          </Route>
          <Route path="*" element={<PageNotFound />} />
        </Routes>
      </Router>
      <Toaster />
    </QueryClientProvider>
  )
}

export default App
