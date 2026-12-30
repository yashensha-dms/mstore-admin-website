"use client";
import React, { useEffect, useState } from "react";
import { RiRefreshLine, RiShieldCheckLine, RiCheckLine, RiErrorWarningLine, RiSkipForwardLine } from "react-icons/ri";
import request from "../../../../Utils/AxiosUtils";

const GROUPS = [
  { key: "gt_5mb", label: "> 5 MB", badgeClass: "bg-danger" },
  { key: "gt_2mb", label: "> 2 MB", badgeClass: "bg-warning text-dark" },
  { key: "gt_1mb", label: "> 1 MB", badgeClass: "bg-info text-dark" },
  { key: "gt_500kb", label: "> 500 KB", badgeClass: "bg-secondary" },
  { key: "lte_500kb", label: "≤ 500 KB (All Other Images)", badgeClass: "bg-dark" },
];

const formatBytes = (bytes) => {
  if (!bytes) return "0 B";
  const k = 1024;
  const sizes = ["B", "KB", "MB", "GB"];
  const i = Math.floor(Math.log(bytes) / Math.log(k));
  return `${parseFloat((bytes / Math.pow(k, i)).toFixed(2))} ${sizes[i]}`;
};

const ImageCompressorPage = () => {
  const [groups, setGroups] = useState({ gt_5mb: [], gt_2mb: [], gt_1mb: [], gt_500kb: [], lte_500kb: [] });
  const [selected, setSelected] = useState({});
  const [quality, setQuality] = useState(82);
  const [scanning, setScanning] = useState(false);
  const [compressing, setCompressing] = useState(false);
  const [resultsMap, setResultsMap] = useState({});

  const scanStorage = async () => {
    setScanning(true);
    try {
      const res = await request({ url: "image-compressor/scan", method: "get" });
      if (res?.data?.groups) {
        setGroups(res.data.groups);
        setSelected({});
      }
    } finally {
      setScanning(false);
    }
  };

  useEffect(() => {
    scanStorage();
  }, []);

  const toggleItem = (path) => {
    setSelected((prev) => ({ ...prev, [path]: !prev[path] }));
  };

  const toggleGroup = (groupKey) => {
    const items = groups[groupKey] || [];
    const allSelected = items.length > 0 && items.every((i) => selected[i.path]);
    const next = { ...selected };
    items.forEach((i) => {
      next[i.path] = !allSelected;
    });
    setSelected(next);
  };

  const selectedPaths = Object.keys(selected).filter((p) => selected[p]);

  const runCompression = async (pathsToCompress) => {
    if (!pathsToCompress.length) return;
    setCompressing(true);
    try {
      const res = await request({
        url: "image-compressor/compress",
        method: "post",
        data: { paths: pathsToCompress, quality },
      });
      const list = res?.data?.results || [];
      setResultsMap((prev) => {
        const next = { ...prev };
        list.forEach((r) => {
          next[r.path] = r;
        });
        return next;
      });
      await scanStorage();
    } finally {
      setCompressing(false);
    }
  };

  const allResults = Object.values(resultsMap);
  const successCount = allResults.filter((r) => r.status === "success").length;
  const skippedCount = allResults.filter((r) => r.status === "skipped").length;
  const failedCount = allResults.filter((r) => r.status === "failed").length;
  const totalOrig = allResults.reduce((s, r) => s + (r.original_size || 0), 0);
  const totalComp = allResults.reduce((s, r) => s + (r.compressed_size || r.original_size || 0), 0);
  const totalSaved = totalOrig > 0 ? Math.max(0, totalOrig - totalComp) : 0;
  const totalSavedPct = totalOrig > 0 ? Math.round((totalSaved / totalOrig) * 100) : 0;

  return (
    <div className="container-fluid">
      <div className="card mb-4">
        <div className="card-header d-flex justify-content-between align-items-center flex-wrap gap-3">
          <div>
            <h5 className="mb-1 d-flex align-items-center gap-2">
              <RiShieldCheckLine className="text-success" /> Image Compression & Storage Manager
            </h5>
            <small className="text-muted">
              Automatically creates <code>.bak</code> backups and validates integrity before replacing any file.
            </small>
          </div>
          <div className="d-flex align-items-center gap-3 flex-wrap">
            <div className="d-flex align-items-center gap-2">
              <label className="mb-0 small fw-semibold">Quality: {quality}%</label>
              <input
                type="range"
                className="form-range"
                style={{ width: 120 }}
                min={40}
                max={95}
                value={quality}
                onChange={(e) => setQuality(Number(e.target.value))}
              />
            </div>
            <button
              type="button"
              className="btn btn-outline-secondary btn-sm d-flex align-items-center gap-1"
              onClick={scanStorage}
              disabled={scanning || compressing}
            >
              <RiRefreshLine size={16} /> {scanning ? "Scanning..." : "Rescan"}
            </button>
            <button
              type="button"
              className="btn btn-primary btn-sm"
              disabled={selectedPaths.length === 0 || compressing}
              onClick={() => runCompression(selectedPaths)}
            >
              {compressing ? "Compressing..." : `Compress Selected (${selectedPaths.length})`}
            </button>
          </div>
        </div>

        {allResults.length > 0 && (
          <div className="card-body border-bottom bg-light">
            <div className="d-flex flex-wrap justify-content-between align-items-center gap-2">
              <div className="d-flex gap-3 flex-wrap">
                <span className="badge bg-success d-inline-flex align-items-center gap-1">
                  <RiCheckLine /> Success: {successCount}
                </span>
                <span className="badge bg-secondary d-inline-flex align-items-center gap-1">
                  <RiSkipForwardLine /> Skipped: {skippedCount}
                </span>
                <span className="badge bg-danger d-inline-flex align-items-center gap-1">
                  <RiErrorWarningLine /> Failed: {failedCount}
                </span>
              </div>
              <div className="small fw-semibold">
                Storage Saved: <span className="text-success">{formatBytes(totalSaved)} ({totalSavedPct}%)</span>
              </div>
            </div>
          </div>
        )}
      </div>

      {GROUPS.map((group) => {
        const items = groups[group.key] || [];
        const allGroupSelected = items.length > 0 && items.every((i) => selected[i.path]);
        return (
          <div key={group.key} className="card mb-3">
            <div className="card-header d-flex justify-content-between align-items-center">
              <div className="d-flex align-items-center gap-2">
                <input
                  type="checkbox"
                  className="form-check-input mt-0"
                  checked={allGroupSelected}
                  disabled={items.length === 0}
                  onChange={() => toggleGroup(group.key)}
                />
                <span className={`badge ${group.badgeClass}`}>{group.label}</span>
                <span className="text-muted small">({items.length} images)</span>
              </div>
              {items.length > 0 && (
                <button
                  type="button"
                  className="btn btn-outline-primary btn-sm"
                  disabled={compressing}
                  onClick={() => runCompression(items.map((i) => i.path))}
                >
                  Compress Group
                </button>
              )}
            </div>

            {items.length > 0 && (
              <div className="table-responsive">
                <table className="table align-middle mb-0">
                  <thead>
                    <tr>
                      <th style={{ width: 40 }}></th>
                      <th>Thumbnail</th>
                      <th>Filename</th>
                      <th>Storage Location</th>
                      <th>Original Size</th>
                      <th>Result</th>
                      <th className="text-end">Action</th>
                    </tr>
                  </thead>
                  <tbody>
                    {items.map((item) => {
                      const res = resultsMap[item.path];
                      return (
                        <tr key={item.path}>
                          <td>
                            <input
                              type="checkbox"
                              className="form-check-input"
                              checked={Boolean(selected[item.path])}
                              onChange={() => toggleItem(item.path)}
                            />
                          </td>
                          <td>
                            <img
                              src={item.url}
                              alt={item.filename}
                              style={{ width: 44, height: 44, objectFit: "cover", borderRadius: 6 }}
                            />
                          </td>
                          <td className="fw-medium">
                            {item.filename}
                            {item.has_backup && (
                              <span className="badge bg-light text-dark border ms-2">.bak</span>
                            )}
                          </td>
                          <td>
                            <code className="small">{item.path}</code>
                          </td>
                          <td>{formatBytes(item.size)}</td>
                          <td>
                            {res ? (
                              res.status === "success" ? (
                                <span className="text-success small fw-semibold">
                                  {formatBytes(res.compressed_size)} (-{res.saved_percent}%)
                                </span>
                              ) : res.status === "skipped" ? (
                                <span className="text-muted small">Skipped: {res.reason}</span>
                              ) : (
                                <span className="text-danger small">Failed: {res.reason}</span>
                              )
                            ) : (
                              <span className="text-muted small">—</span>
                            )}
                          </td>
                          <td className="text-end">
                            <button
                              type="button"
                              className="btn btn-outline-primary btn-sm"
                              disabled={compressing}
                              onClick={() => runCompression([item.path])}
                            >
                              Compress
                            </button>
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
            )}
          </div>
        );
      })}
    </div>
  );
};

export default ImageCompressorPage;
