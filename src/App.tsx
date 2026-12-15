import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { BrowserRouter, Route, Routes } from "react-router-dom";
import { Toaster as Sonner } from "@/components/ui/sonner";
import { Toaster } from "@/components/ui/toaster";
import { TooltipProvider } from "@/components/ui/tooltip";
import Index from "./pages/Index.tsx";
import ProductDetail from "./pages/ProductDetail.tsx";
import Remix from "./pages/Remix.tsx";
import Twitter from "./pages/Twitter.tsx";
import BuildKit from "./pages/BuildKit.tsx";
import Auth from "./pages/Auth.tsx";
import Dashboard from "./pages/Dashboard.tsx";
import Lesson from "./pages/Lesson.tsx";
import Quiz from "./pages/Quiz.tsx";
import ProfileAssessment from "./pages/ProfileAssessment.tsx";
import Admin from "./pages/Admin.tsx";
import { AuthProvider } from "./components/auth/AuthProvider.tsx";
import { ProtectedRoute } from "./components/auth/ProtectedRoute.tsx";
import { InstructorRoute } from "./components/auth/InstructorRoute.tsx";
import NotFound from "./pages/NotFound.tsx";

const queryClient = new QueryClient();

const App = () => (
  <QueryClientProvider client={queryClient}>
    <TooltipProvider>
      <Toaster />
      <Sonner />
      <BrowserRouter>
        <AuthProvider>
          <Routes>
            <Route path="/" element={<Index />} />
            <Route path="/auth" element={<Auth />} />
            <Route element={<ProtectedRoute />}>
              <Route path="/dashboard" element={<Dashboard />} />
              <Route path="/lesson/:lessonId" element={<Lesson />} />
              <Route path="/quiz/:quizId" element={<Quiz />} />
              <Route path="/assessment" element={<ProfileAssessment />} />
            </Route>
            <Route element={<InstructorRoute />}>
              <Route path="/admin" element={<Admin />} />
            </Route>
            <Route path="/product/:slug" element={<ProductDetail />} />
            <Route path="/remix" element={<Remix />} />
            <Route path="/twitter" element={<Twitter />} />
            <Route path="/buildkit" element={<BuildKit />} />
            {/* ADD ALL CUSTOM ROUTES ABOVE THE CATCH-ALL "*" ROUTE */}
            <Route path="*" element={<NotFound />} />
          </Routes>
        </AuthProvider>
      </BrowserRouter>
    </TooltipProvider>
  </QueryClientProvider>
);

export default App;
