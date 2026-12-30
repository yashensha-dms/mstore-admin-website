import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import request from "@/Utils/AxiosUtils";
import { apiError } from "./utils";

// Images go to the server one per call, so a big batch can't time out
const PARALLEL = 2;

const useImageCompressor = () => {
  const [items, setItems] = useState([]);
  const [scanning, setScanning] = useState(true);
  const [scanError, setScanError] = useState(null);
  const [scanCount, setScanCount] = useState(0);
  const [status, setStatus] = useState({}); // path -> { state, reason, before, after }
  const [job, setJob] = useState(null);
  const running = useRef(false);
  const stopRequested = useRef(false);
  const mounted = useRef(true);

  const scan = useCallback(async () => {
    setScanning(true);
    const res = await request({ url: "image-compressor/scan", method: "get" });
    if (!mounted.current) return;
    const error = apiError(res, "Could not load the images.");
    setScanError(error);
    if (!error) {
      setItems(Object.values(res.data.groups).flat());
      setStatus({});
      setScanCount((count) => count + 1);
    }
    setScanning(false);
  }, []);

  useEffect(() => {
    mounted.current = true;
    scan();
    return () => {
      mounted.current = false;
      stopRequested.current = true;
    };
  }, [scan]);

  const runOne = async (type, path, quality) => {
    const res = await request({
      url: `image-compressor/${type}`,
      method: "post",
      data: type === "compress" ? { paths: [path], quality } : { paths: [path] },
    });
    const error = apiError(res, "Something went wrong.");
    // A failed call (not a failed image) would fail the same way for the rest
    if (error) return { status: "failed", reason: error, fatal: true };
    return res.data.results[0] || { status: "failed", reason: "The server sent no result." };
  };

  /** type: "compress" | "restore". Resolves to the totals, or null if already busy. */
  const run = useCallback(async (type, paths, quality) => {
    if (running.current || !paths.length) return null;
    running.current = true;
    stopRequested.current = false;

    const totals = { type, total: paths.length, done: 0, success: 0, skipped: 0, failed: 0, before: 0, after: 0, error: null };
    setJob({ ...totals });
    setStatus((prev) => {
      const next = { ...prev };
      paths.forEach((path) => (next[path] = { state: "queued" }));
      return next;
    });

    const queue = [...paths];
    const worker = async () => {
      while (queue.length && !stopRequested.current) {
        const path = queue.shift();
        setStatus((prev) => ({ ...prev, [path]: { state: "working", type } }));
        const result = await runOne(type, path, quality);
        if (!mounted.current) return;

        totals.done += 1;
        if (result.status === "success" || result.status === "restored") totals.success += 1;
        else if (result.status === "skipped") totals.skipped += 1;
        else totals.failed += 1;
        if (result.status === "success") {
          totals.before += result.original_size;
          totals.after += result.compressed_size;
        }
        if (result.fatal) {
          totals.error = result.reason;
          stopRequested.current = true;
        }

        setStatus((prev) => ({
          ...prev,
          [path]: {
            state: result.status,
            reason: result.reason,
            before: result.original_size,
            after: result.compressed_size,
          },
        }));
        // An older backend sends no "file", so fall back to what the result says
        const file =
          result.file ||
          (result.status === "success" ? { size: result.compressed_size, has_backup: true, modified: Date.now() } : null);
        if (file) setItems((prev) => prev.map((item) => (item.path === path ? { ...item, ...file } : item)));
        setJob({ ...totals });
      }
    };
    await Promise.all(Array.from({ length: Math.min(PARALLEL, paths.length) }, worker));

    running.current = false;
    if (!mounted.current) return null;
    // Stopped early: whatever never started goes back to normal
    setStatus((prev) => {
      const next = { ...prev };
      queue.forEach((path) => delete next[path]);
      return next;
    });
    setJob(null);
    return { ...totals, stopped: queue.length > 0 };
  }, []);

  const stop = useCallback(() => {
    stopRequested.current = true;
    setJob((prev) => (prev ? { ...prev, stopping: true } : prev));
  }, []);

  const totals = useMemo(() => {
    const backups = items.filter((item) => item.has_backup);
    const withSize = backups.filter((item) => item.backup_size);
    return {
      count: items.length,
      size: items.reduce((sum, item) => sum + item.size, 0),
      backupCount: backups.length,
      backupSize: withSize.reduce((sum, item) => sum + item.backup_size, 0),
      saved: withSize.reduce((sum, item) => sum + Math.max(0, item.backup_size - item.size), 0),
    };
  }, [items]);

  return { items, scanning, scanError, scanCount, status, job, totals, scan, run, stop };
};

export default useImageCompressor;
