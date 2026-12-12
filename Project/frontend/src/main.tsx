import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import { BrowserRouter } from 'react-router-dom'
import App from './App'
import { ToastProvider } from './hooks/useToast'
import { ApiError } from './services/api'
import { pollInterval, startRealtime } from './lib/realtime'
import './index.css'

const MAX_RETRIES = 1

const queryClient = new QueryClient({
  defaultOptions: {
    queries: {
      staleTime: 1000,
      refetchInterval: pollInterval,
      refetchOnWindowFocus: true,
      // Client errors (4xx) will not succeed on retry; network and server errors might.
      retry: (count, error) => !(error instanceof ApiError && error.status && error.status < 500) && count < MAX_RETRIES,
      retryDelay: (attempt) => Math.min(1000 * 2 ** attempt, 4000),
    },
  },
})

startRealtime(queryClient)

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <QueryClientProvider client={queryClient}>
      <ToastProvider>
        <BrowserRouter>
          <App />
        </BrowserRouter>
      </ToastProvider>
    </QueryClientProvider>
  </StrictMode>,
)
