import { lazy, Suspense, type ReactNode } from 'react'
import { createBrowserRouter, RouterProvider, type LoaderFunctionArgs } from 'react-router-dom'
import Layout from './components/Layout'
import Status from './components/Status'
import Home from './pages/Home'
import About from './pages/About'
import Projects from './pages/Projects'
import Blog from './pages/Blog'
import Contact from './pages/Contact'
import Guestbook from './pages/Guestbook'
import NotFound from './pages/NotFound'
import ErrorPage from './pages/ErrorPage'
import { loadPost, loadProjectDetail, preloadPath } from './lib/preload'

// Detail pages pull in the markdown + syntax highlighting libraries, so load them only when visited.
const ProjectDetail = lazy(loadProjectDetail)
const Post = lazy(loadPost)

const lazyPage = (page: ReactNode) => <Suspense fallback={<Status kind="loading" />}>{page}</Suspense>

// Every navigation waits (briefly, see MAX_WAIT) for the next page's code and data, so the current
// page stays up and the new one appears complete. The first page load doesn't wait: it shows
// its own loading line instead of a blank screen.
let firstLoad = true
const preloadPage = async ({ request }: LoaderFunctionArgs) => {
  const done = preloadPath(new URL(request.url).pathname)
  if (firstLoad) firstLoad = false
  else await done
  return null
}

const router = createBrowserRouter([
  {
    element: <Layout />,
    errorElement: <ErrorPage />, // if the layout itself crashes
    children: [
      {
        errorElement: <ErrorPage />, // page crashes keep the nav and background
        children: [
          { path: '/', loader: preloadPage, element: <Home /> },
          { path: '/about', loader: preloadPage, element: <About /> },
          { path: '/projects', loader: preloadPage, element: <Projects /> },
          { path: '/projects/:slug', loader: preloadPage, element: lazyPage(<ProjectDetail />) },
          { path: '/blog', loader: preloadPage, element: <Blog /> },
          { path: '/blog/:slug', loader: preloadPage, element: lazyPage(<Post />) },
          { path: '/contact', loader: preloadPage, element: <Contact /> },
          { path: '/guestbook', loader: preloadPage, element: <Guestbook /> },
          { path: '*', element: <NotFound /> },
        ],
      },
    ],
  },
])

export default function App() {
  return <RouterProvider router={router} />
}
