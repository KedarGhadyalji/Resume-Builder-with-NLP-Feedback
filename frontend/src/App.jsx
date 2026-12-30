import React, { lazy, Suspense, useEffect } from "react";
import { Route, Routes } from "react-router-dom";
import Home from "./pages/Home";
import { useDispatch } from "react-redux";
import api from "./configs/api";
import { login, setLoading } from "./app/features/authSlice";
import { Toaster } from "react-hot-toast";

import { getErrorMessage } from "./utils/getErrorMessage";
// Each page loads when first visited. Home is in the first download.
const Privacy = lazy(() => import("./pages/Privacy"));
const Terms = lazy(() => import("./pages/Terms"));
const Contact = lazy(() => import("./pages/Contact"));
const Layout = lazy(() => import("./pages/Layout"));
const Dashboard = lazy(() => import("./pages/Dashboard"));
const ResumeBuilder = lazy(() => import("./pages/ResumeBuilder"));
const Preview = lazy(() => import("./pages/Preview"));
const Account = lazy(() => import("./pages/Account"));
const ForgotPassword = lazy(() => import("./pages/ForgotPassword"));

const App = () => {
  const dispatch = useDispatch();

  const getUserData = async () => {
    const token = localStorage.getItem("token");

    if (!token) {
      dispatch(setLoading(false));
      return;
    }

    try {
      // Notice: No headers needed here anymore! The Interceptor handles it.
      const { data } = await api.get("/api/users/data");

      if (data.user) {
        dispatch(login({ token: localStorage.getItem("token"), user: data.user }));
      }
    } catch (error) {
      console.error(
        "Auth initialization failed:",
        getErrorMessage(error),
      );
      // An ended session is cleared by the API client. Other errors keep you signed in.
    } finally {
      dispatch(setLoading(false));
    }
  };

  useEffect(() => {
    getUserData();
  }, []);

  return (
    <>
      <Toaster />
      <Suspense fallback={<p role="status" className="p-8 font-mono text-sm">Loading…</p>}>
      <Routes>
        <Route path="/" element={<Home />} />
        <Route path="app" element={<Layout />}>
          <Route index element={<Dashboard />} />
          <Route path="account" element={<Account />} />
          <Route path="builder/:resumeId" element={<ResumeBuilder />} />
        </Route>
        <Route path="privacy" element={<Privacy />} />
        <Route path="terms" element={<Terms />} />
        <Route path="contact" element={<Contact />} />
        <Route path="forgot-password" element={<ForgotPassword />} />
        <Route path="view/:resumeId" element={<Preview />} />
      </Routes>
      </Suspense>
    </>
  );
};

export default App;
