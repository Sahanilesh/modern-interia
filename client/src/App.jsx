import { BrowserRouter } from 'react-router-dom';
import ErrorBoundary from './components/common/ErrorBoundary.jsx';
import { SiteSettingsProvider } from './context/SiteSettingsContext.jsx';
import AppRoutes from './routes/AppRoutes.jsx';

export default function App() {
  return (
    <ErrorBoundary>
      <SiteSettingsProvider>
        <BrowserRouter>
          <AppRoutes />
        </BrowserRouter>
      </SiteSettingsProvider>
    </ErrorBoundary>
  );
}
