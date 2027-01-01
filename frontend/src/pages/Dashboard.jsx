import React, { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import { useSelector } from "react-redux";
import api from "../configs/api";
import toast from "react-hot-toast";
import ResumeRows from "../components/dashboard/ResumeRows";
import TitleDialog from "../components/dashboard/TitleDialog";

import { getErrorMessage } from "../utils/getErrorMessage";
import { useFeatures } from "../hooks/useFeatures";
const PAGE_SIZE = 12;

const Dashboard = () => {
  const { user, token } = useSelector((state) => state.auth);
  const [allResumes, setAllResumes] = useState([]);
  const [showCreateResumes, setShowCreateResume] = useState(false);
  const [showUploadResumes, setShowUploadResume] = useState(false);
  const [title, setTitle] = useState("");
  const [resume, setResume] = useState(null);
  const [editResumeId, setEditResumeId] = useState("");
  const [isLoading, setIsLoading] = useState(false);

  const navigate = useNavigate();

  const features = useFeatures();
  const importUnavailable = features.analyzer?.enabled === false;
  const [pagination, setPagination] = useState(null);
  const [isLoadingMore, setIsLoadingMore] = useState(false);

  // Loads one page; page 1 replaces the list, later pages are appended.
  const loadAllResumes = async (page = 1) => {
    setIsLoadingMore(true);
    try {
      const { data } = await api.get("/api/users/resumes", {
        params: { page, limit: PAGE_SIZE },
      });
      setAllResumes((prev) => (page === 1 ? data.resumes : [...prev, ...data.resumes]));
      setPagination(data.pagination);
    } catch (error) {
      toast.error(getErrorMessage(error));
    }
    setIsLoadingMore(false);
  };

  const createResume = async (event) => {
    try {
      event.preventDefault();
      const { data } = await api.post(
        "/api/resumes/create",
        { title },
        {
          headers: {
            Authorization: `Bearer ${token}`,
          },
        },
      );
      setAllResumes([data.resume, ...allResumes]); // list is newest-first
      setTitle("");
      setShowCreateResume(false);
      navigate(`/app/builder/${data.resume._id}`);
    } catch (error) {
      toast.error(getErrorMessage(error));
    }
  };

  const uploadResume = async (event) => {
    event.preventDefault();
    setIsLoading(true);
    try {
      // The PDF reader is large, so it downloads only when someone imports a file.
      const { default: pdfText } = await import("../utils/pdfText");
      const resumeText = (await pdfText(resume)).slice(0, 60000);
      if (!resumeText.trim()) throw new Error("This PDF has no selectable text. Scanned resumes can't be imported.");
      const { data } = await api.post(
        "/api/resumes/import",
        { title, resumeText },
        {
          headers: {
            Authorization: `Bearer ${token}`,
          },
        },
      );
      setTitle("");
      setResume(null);
      setShowUploadResume(false);
      toast.success("Imported. Check every field, especially names and dates.");
      navigate(`/app/builder/${data.resumeId}`);
    } catch (error) {
      toast.error(getErrorMessage(error));
    }
    setIsLoading(false);
  };

  const editTitle = async (event) => {
    try {
      event.preventDefault();
      const { data } = await api.put(
        "/api/resumes/update",
        { resumeId: editResumeId, resumeData: { title } },
        { headers: { Authorization: `Bearer ${token}` } },
      );
      setAllResumes(
        allResumes.map((resume) =>
          resume._id === editResumeId ? { ...resume, title } : resume,
        ),
      );
      setTitle("");
      setEditResumeId("");
      toast.success(data.message);
    } catch (error) {
      toast.error(getErrorMessage(error));
    }
  };

  const deleteResume = async (resumeId) => {
    try {
      const confirm = window.confirm(
        "Are you sure you want to delete this resume?",
      );
      if (confirm) {
        const { data } = await api.delete(`/api/resumes/delete/${resumeId}`, {
          headers: {
            Authorization: `Bearer ${token}`,
          },
        });
        setAllResumes(allResumes.filter((resume) => resume._id !== resumeId));
        setPagination((p) => p && { ...p, total: p.total - 1 });
        toast.success(data.message);
      }
    } catch (error) {
      toast.error(getErrorMessage(error));
    }
  };

  useEffect(() => {
    loadAllResumes();
  }, []);

  const mode = showCreateResumes ? "create" : showUploadResumes ? "upload" : editResumeId ? "rename" : null;
  const close = () => {
    setShowCreateResume(false);
    setShowUploadResume(false);
    setEditResumeId("");
    setTitle("");
    setResume(null);
  };

  return (
    <div className="max-w-3xl mx-auto px-6 py-10">
      <h1 className="font-display text-4xl font-semibold">Your resumes</h1>
      <p className="mt-2 text-ink/70">Welcome back, {user?.name}.</p>

      <div className="flex flex-wrap gap-3 my-8">
        <button type="button" onClick={() => setShowCreateResume(true)} className="px-5 py-3 rounded-sm bg-pen text-white font-semibold hover:bg-pen-dark">
          New Resume
        </button>
        <button type="button" onClick={() => setShowUploadResume(true)} className="px-5 py-3 rounded-sm border border-ink/40 font-semibold hover:border-ink">
          Upload PDF
        </button>
      </div>

      <ResumeRows
        resumes={allResumes}
        onOpen={(item) => navigate(`/app/builder/${item._id}`)}
        onRename={(item) => {
          setEditResumeId(item._id);
          setTitle(item.title);
        }}
        onDelete={deleteResume}
      />
      {!isLoadingMore && allResumes.length === 0 && <p className="py-6 text-ink/70">No resumes yet. Start a new one above.</p>}

      {pagination?.hasMore && (
        <button type="button" disabled={isLoadingMore} onClick={() => loadAllResumes(pagination.page + 1)} className="mt-6 underline underline-offset-4 disabled:opacity-60">
          {isLoadingMore ? "Loading…" : `Load more (${allResumes.length} of ${pagination.total})`}
        </button>
      )}

      {mode && (
        <TitleDialog
          mode={mode}
          title={title}
          onTitle={setTitle}
          file={resume}
          onFile={setResume}
          busy={isLoading}
          importUnavailable={importUnavailable}
          onSubmit={mode === "create" ? createResume : mode === "upload" ? uploadResume : editTitle}
          onClose={close}
        />
      )}
    </div>
  );
};

export default Dashboard;
