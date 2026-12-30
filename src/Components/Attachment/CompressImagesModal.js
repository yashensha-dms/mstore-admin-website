"use client";

import React, { useEffect, useRef, useState } from "react";
import * as Dialog from "@radix-ui/react-dialog";
import { CheckCircle2, Loader2, MinusCircle, Pause, Play, Undo2, X, XCircle, Minimize2 } from "lucide-react";
import request from "../../Utils/AxiosUtils";
import { compressAttachment, compressCandidates, restoreAttachment } from "../../Utils/AxiosUtils/API";
import { ToastNotification } from "../../Utils/CustomFunctions/ToastNotification";

const formatSize = (bytes) => {
  if (!bytes) return "0 KB";
  return bytes >= 1048576 ? `${(bytes / 1048576).toFixed(1)} MB` : `${Math.max(1, Math.round(bytes / 1024))} KB`;
};

const errorText = (res) => {
  const status = res?.response?.status;
  if (status === 404 || status === 405 || status === 400) return "The server doesn't have the compression tool yet. Deploy the backend update first.";
  if (status === 401) return "You're logged out. Log in and try again.";
  if (status === 403) return "You don't have permission to compress images.";
  return res?.response?.data?.message || "Can't reach the server. Check your connection and try again.";
};

/**
 * Compresses images one by one, so the shop stays fast while it runs.
 * `ids`: the images to compress, or null for every image not compressed yet.
 */
const CompressImagesModal = ({ open, ids, onClose }) => {
  const [queue, setQueue] = useState([]);
  const [loadError, setLoadError] = useState("");
  const [librarySize, setLibrarySize] = useState(null);
  const [state, setState] = useState("loading"); // loading | ready | running | paused | done
  const [results, setResults] = useState([]);
  const [undoing, setUndoing] = useState(false);
  const runningRef = useRef(false);
  const busyRef = useRef(false);
  const nextRef = useRef(0);

  useEffect(() => {
    if (!open) return;
    let current = true;
    runningRef.current = false;
    nextRef.current = 0;
    setResults([]);
    setLoadError("");
    setLibrarySize(null);

    if (ids) {
      setQueue(ids);
      setState("ready");
    } else {
      setQueue([]);
      setState("loading");
      request({ url: compressCandidates }).then((res) => {
        if (!current) return;
        if (Array.isArray(res?.data?.data)) {
          setQueue(res.data.data.map((item) => item.id));
          setLibrarySize(res.data.total_size);
        } else {
          setLoadError(errorText(res));
        }
        setState("ready");
      });
    }
    return () => {
      current = false;
      runningRef.current = false;
    };
  }, [open, ids]);

  const start = async () => {
    if (busyRef.current) return;
    busyRef.current = true;
    runningRef.current = true;
    setLoadError("");
    setState("running");

    while (runningRef.current && nextRef.current < queue.length) {
      const id = queue[nextRef.current];
      const res = await request({ url: compressAttachment, method: "post", data: { ids: [id] } });
      const result = res?.data?.data?.[0];
      if (!result) {
        // Stop here; "Continue" tries the same image again
        setLoadError(errorText(res));
        runningRef.current = false;
        break;
      }
      nextRef.current += 1;
      setResults((prev) => [result, ...prev]);
    }

    busyRef.current = false;
    runningRef.current = false;
    setState(nextRef.current >= queue.length ? "done" : "paused");
  };

  const pause = () => {
    runningRef.current = false;
  };

  const undo = async (items) => {
    setUndoing(true);
    let failed = 0;
    for (const item of items) {
      const res = await request({ url: restoreAttachment, method: "post", data: { ids: [item.id] } });
      const result = res?.data?.data?.[0];
      if (result?.status === "restored") {
        setResults((prev) => prev.map((r) => (r.id === item.id ? { ...r, status: "restored", reason: "Original put back" } : r)));
      } else {
        failed += 1;
      }
    }
    setUndoing(false);
    if (failed) ToastNotification("error", `${failed} ${failed === 1 ? "image" : "images"} couldn't be undone`);
    else ToastNotification("success", "Original put back");
  };

  const close = () => {
    if (undoing) return;
    if (state === "running" && !window.confirm("Stop compressing? Images that are already done stay compressed.")) return;
    runningRef.current = false;
    onClose(results.length > 0);
  };

  const compressed = results.filter((r) => r.status === "compressed");
  const before = compressed.reduce((sum, r) => sum + r.before, 0);
  const saved = compressed.reduce((sum, r) => sum + r.before - r.after, 0);
  const progress = queue.length ? Math.round((results.length / queue.length) * 100) : 0;
  const count = `${queue.length} ${queue.length === 1 ? "image" : "images"}`;

  return (
    <Dialog.Root open={open} onOpenChange={(value) => !value && close()}>
      <Dialog.Portal>
        <Dialog.Overlay className="fixed inset-0 bg-slate-950/70 backdrop-blur-sm z-[9998]" />
        <Dialog.Content
          aria-describedby={undefined}
          onInteractOutside={(e) => e.preventDefault()}
          className="fixed top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 bg-white rounded-3xl border border-slate-200 shadow-2xl z-[9999] w-[95vw] max-w-2xl max-h-[85vh] flex flex-col overflow-hidden font-sans outline-none"
        >
          <div className="flex items-center justify-between px-6 py-4 border-b border-slate-100 shrink-0">
            <div className="flex items-center gap-3">
              <div className="w-10 h-10 rounded-2xl bg-emerald-50 text-emerald-600 flex items-center justify-center">
                <Minimize2 className="w-5 h-5" />
              </div>
              <Dialog.Title className="text-base font-bold text-slate-800 mb-0">Compress images</Dialog.Title>
            </div>
            <button type="button" onClick={close} aria-label="Close" className="p-2 text-slate-400 hover:text-slate-600 hover:bg-slate-100 rounded-xl cursor-pointer">
              <X className="w-5 h-5" />
            </button>
          </div>

          <div className="p-6 flex-1 min-h-0 flex flex-col gap-4 overflow-hidden">
            {loadError && (
              <div role="alert" className="text-sm text-red-700 bg-red-50 border border-red-200 rounded-xl px-4 py-3">{loadError}</div>
            )}

            {state === "loading" && (
              <div className="flex items-center gap-2 text-sm text-slate-500">
                <Loader2 className="w-4 h-4 animate-spin" /> Looking for images to compress…
              </div>
            )}

            {state === "ready" && queue.length === 0 && !loadError && (
              <p className="text-sm text-slate-600 mb-0">Every image has already been checked. There is nothing left to compress.</p>
            )}

            {state === "ready" && queue.length > 0 && (
              <div className="text-sm text-slate-600 space-y-2">
                <p className="font-semibold text-slate-800 mb-0">
                  {count} {ids ? "selected" : "to check"}
                  {librarySize ? ` (${formatSize(librarySize)})` : ""}
                </p>
                <p className="mb-0">
                  The smaller file replaces the original everywhere it's used. Images that would lose visible quality are left as they are, and you can undo any image afterwards.
                </p>
              </div>
            )}

            {(results.length > 0 || state === "running") && (
              <>
                <div>
                  <div className="flex justify-between text-xs font-semibold text-slate-600 mb-1.5" aria-live="polite">
                    <span>{results.length} of {queue.length} checked</span>
                    <span>
                      {saved > 0 ? `${formatSize(saved)} saved (${Math.round((saved / before) * 100)}% smaller)` : "Nothing saved yet"}
                    </span>
                  </div>
                  <div className="h-2 rounded-full bg-slate-100 overflow-hidden">
                    <div className="h-full bg-emerald-500 transition-all" style={{ width: `${progress}%` }} />
                  </div>
                </div>

                <ul className="flex-1 min-h-0 overflow-y-auto border border-slate-200 rounded-2xl divide-y divide-slate-100 p-0 m-0 list-none">
                  {results.map((r) => (
                    <li key={r.id} className="flex items-center gap-3 px-4 py-2.5 text-xs w-full">
                      {r.status === "compressed" ? (
                        <CheckCircle2 className="w-4 h-4 text-emerald-500 shrink-0" />
                      ) : r.status === "failed" ? (
                        <XCircle className="w-4 h-4 text-red-500 shrink-0" />
                      ) : (
                        <MinusCircle className="w-4 h-4 text-slate-400 shrink-0" />
                      )}
                      <span className="flex-1 min-w-0 truncate font-medium text-slate-700" title={r.name}>{r.name}</span>
                      {r.status === "compressed" ? (
                        <>
                          <span className="text-slate-500 whitespace-nowrap">{formatSize(r.before)} → {formatSize(r.after)}</span>
                          <button
                            type="button"
                            disabled={undoing || state === "running"}
                            onClick={() => undo([r])}
                            className="inline-flex items-center gap-1 px-2 py-1 rounded-lg text-slate-600 hover:bg-slate-100 font-semibold cursor-pointer disabled:opacity-40"
                          >
                            <Undo2 className="w-3.5 h-3.5" /> Undo
                          </button>
                        </>
                      ) : (
                        <span className={`text-right ${r.status === "failed" ? "text-red-600" : "text-slate-500"}`}>{r.reason}</span>
                      )}
                    </li>
                  ))}
                </ul>
              </>
            )}
          </div>

          <div className="px-6 py-4 bg-slate-50 border-t border-slate-100 flex items-center justify-between gap-3 shrink-0">
            <span className="text-xs text-slate-500">{state === "running" ? "Keep this window open until it finishes." : ""}</span>
            <div className="flex items-center gap-2.5">
              {compressed.length > 1 && (state === "done" || state === "paused") && (
                <button
                  type="button"
                  disabled={undoing}
                  onClick={() => window.confirm(`Put back the originals of all ${compressed.length} images?`) && undo(compressed)}
                  className="inline-flex items-center gap-2 px-4 py-2.5 border border-slate-200 bg-white hover:bg-slate-100 text-slate-700 text-xs font-bold rounded-xl cursor-pointer disabled:opacity-50"
                >
                  <Undo2 className="w-3.5 h-3.5" /> {undoing ? "Undoing…" : "Undo all"}
                </button>
              )}
              {(state === "ready" || state === "paused") && queue.length > 0 && (
                <button
                  type="button"
                  disabled={undoing}
                  onClick={start}
                  className="inline-flex items-center gap-2 px-5 py-2.5 bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-bold rounded-xl cursor-pointer disabled:opacity-50"
                >
                  <Play className="w-3.5 h-3.5" /> {state === "paused" ? "Continue" : `Compress ${count}`}
                </button>
              )}
              {state === "running" && (
                <button type="button" onClick={pause} className="inline-flex items-center gap-2 px-5 py-2.5 bg-slate-800 hover:bg-slate-700 text-white text-xs font-bold rounded-xl cursor-pointer">
                  <Pause className="w-3.5 h-3.5" /> Pause
                </button>
              )}
              {(state === "done" || (state === "ready" && queue.length === 0)) && (
                <button type="button" disabled={undoing} onClick={close} className="px-5 py-2.5 bg-slate-900 hover:bg-slate-800 text-white text-xs font-bold rounded-xl cursor-pointer disabled:opacity-50">
                  Done
                </button>
              )}
            </div>
          </div>
        </Dialog.Content>
      </Dialog.Portal>
    </Dialog.Root>
  );
};

export default CompressImagesModal;
