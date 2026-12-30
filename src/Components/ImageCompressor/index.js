"use client";
import React, { useCallback, useEffect, useMemo, useState } from "react";
import * as Switch from "@radix-ui/react-switch";
import { AlertCircle, Archive, HardDrive, Images, RefreshCw, RotateCcw, Search, Shrink, Square, TrendingDown, X } from "lucide-react";
import { ToastNotification } from "@/Utils/CustomFunctions/ToastNotification";
import ImageRow from "./ImageRow";
import RestoreDialog from "./RestoreDialog";
import useImageCompressor from "./useImageCompressor";
import { formatBytes, percentSaved, SIZE_FILTERS, sizeGroup } from "./utils";
import styles from "./ImageCompressor.module.scss";

const PAGE_SIZE = 50;

const PRESETS = [
  { label: "Smallest", value: 60 },
  { label: "Balanced", value: 82 },
  { label: "Best quality", value: 92 },
];

const SORTS = {
  largest: { label: "Largest first", compare: (a, b) => b.size - a.size },
  smallest: { label: "Smallest first", compare: (a, b) => a.size - b.size },
  name: { label: "Name A–Z", compare: (a, b) => a.filename.localeCompare(b.filename) },
  newest: { label: "Recently changed", compare: (a, b) => (b.modified || 0) - (a.modified || 0) },
};

const plural = (count, word) => `${count.toLocaleString()} ${word}${count === 1 ? "" : "s"}`;

const Stat = ({ icon: Icon, label, value, note, tone }) => (
  <div className={styles.stat} data-tone={tone}>
    <span className={styles.statIcon}>
      <Icon size={18} />
    </span>
    <div>
      <small>{label}</small>
      <strong>{value}</strong>
      <span>{note}</span>
    </div>
  </div>
);

const ImageCompressor = () => {
  const { items, scanning, scanError, scanCount, status, job, totals, scan, run, stop } = useImageCompressor();
  const [backupView, setBackupView] = useState(false);
  const [sizeFilter, setSizeFilter] = useState("all");
  const [search, setSearch] = useState("");
  const [sort, setSort] = useState("largest");
  const [quality, setQuality] = useState(82);
  const [selected, setSelected] = useState(() => new Set());
  const [visibleCount, setVisibleCount] = useState(PAGE_SIZE);
  const [restoring, setRestoring] = useState(null);
  const busy = Boolean(job) || scanning;

  const inView = useMemo(() => (backupView ? items.filter((item) => item.has_backup) : items), [items, backupView]);

  const groups = useMemo(() => {
    const result = Object.fromEntries(SIZE_FILTERS.map(({ key }) => [key, { count: 0, size: 0 }]));
    inView.forEach((item) => {
      [result.all, result[sizeGroup(item.size)]].forEach((group) => {
        group.count += 1;
        group.size += item.size;
      });
    });
    return result;
  }, [inView]);

  // Images as they were when the list was last arranged. Without this, rows would
  // jump around or drop out of the filter while they're being compressed.
  // eslint-disable-next-line react-hooks/exhaustive-deps
  const arranged = useMemo(() => new Map(items.map((item) => [item.path, item])), [scanCount, backupView, sizeFilter, search, sort]);

  const filtered = useMemo(() => {
    const term = search.trim().toLowerCase();
    const listed = (item) => arranged.get(item.path) || item;
    return inView
      .filter((item) => sizeFilter === "all" || sizeGroup(listed(item).size) === sizeFilter)
      .filter((item) => !term || item.path.toLowerCase().includes(term))
      .sort((a, b) => SORTS[sort].compare(listed(a), listed(b)));
  }, [inView, arranged, sizeFilter, search, sort]);

  useEffect(() => setVisibleCount(PAGE_SIZE), [backupView, sizeFilter, search, sort]);

  // Only what is in the list counts, so nothing hidden gets compressed by surprise
  const selectedItems = useMemo(() => filtered.filter((item) => selected.has(item.path)), [filtered, selected]);
  const allSelected = filtered.length > 0 && selectedItems.length === filtered.length;

  const toggle = useCallback((path) => {
    setSelected((prev) => {
      const next = new Set(prev);
      next.has(path) ? next.delete(path) : next.add(path);
      return next;
    });
  }, []);
  const clearSelection = () => setSelected(new Set());
  const toggleAll = () => setSelected(allSelected ? new Set() : new Set(filtered.map((item) => item.path)));

  const switchView = (checked) => {
    setBackupView(checked);
    setSizeFilter("all");
    clearSelection();
  };

  const compress = useCallback(
    async (paths) => {
      const result = await run("compress", paths, quality);
      if (!result) return;
      setSelected(new Set());
      if (result.error) return ToastNotification("error", result.error);
      if (result.success) {
        const saved = result.before - result.after;
        ToastNotification(
          "success",
          `${plural(result.success, "image")} compressed. Saved ${formatBytes(saved)} (${percentSaved(result.before, result.after)}%).`
        );
      } else if (result.skipped) {
        ToastNotification("info", `${plural(result.skipped, "image")} skipped. The reason is shown in the list.`);
      }
      if (result.failed) ToastNotification("error", `${plural(result.failed, "image")} failed. The reason is shown in the list.`);
    },
    [run, quality]
  );

  const confirmRestore = async () => {
    const paths = restoring.map((item) => item.path);
    setRestoring(null);
    const result = await run("restore", paths);
    if (!result) return;
    clearSelection();
    if (result.error) return ToastNotification("error", result.error);
    if (result.success) ToastNotification("success", `${plural(result.success, "original image")} restored.`);
    if (result.failed) ToastNotification("error", `${plural(result.failed, "image")} could not be restored.`);
  };

  const copyLink = useCallback(async (url) => {
    try {
      await navigator.clipboard.writeText(url);
      ToastNotification("success", "Link copied.");
    } catch (e) {
      ToastNotification("error", "Could not copy the link.");
    }
  }, []);

  const rescan = () => {
    clearSelection();
    scan();
  };

  const progress = job ? Math.round((job.done / job.total) * 100) : 0;
  const shown = filtered.slice(0, visibleCount);

  return (
    <div className={styles.page}>
      <header className={styles.header}>
        <div>
          <h1>Image Compressor</h1>
          <p>Shrink heavy images. The original is always backed up first, so you can restore it any time.</p>
        </div>
        <div className={styles.headerActions}>
          <label className={styles.switchLabel} data-on={backupView}>
            <Archive size={16} />
            Backups only
            <span className={styles.count}>{totals.backupCount}</span>
            <Switch.Root className={styles.switch} checked={backupView} onCheckedChange={switchView} disabled={Boolean(job)}>
              <Switch.Thumb className={styles.switchThumb} />
            </Switch.Root>
          </label>
          <button type="button" className={styles.button} onClick={rescan} disabled={busy}>
            <RefreshCw size={16} className={scanning ? styles.spin : ""} /> {scanning ? "Scanning…" : "Rescan"}
          </button>
        </div>
      </header>

      <section className={styles.stats} aria-label="Storage summary">
        <Stat icon={Images} label="Images" value={totals.count.toLocaleString()} note="on the server" />
        <Stat icon={HardDrive} label="Image size" value={formatBytes(totals.size)} note="what visitors load" />
        <Stat
          icon={TrendingDown}
          label="Saved so far"
          value={formatBytes(totals.saved)}
          note={totals.saved ? `${percentSaved(totals.size + totals.saved, totals.size)}% lighter` : "nothing compressed yet"}
          tone="green"
        />
        <Stat
          icon={Archive}
          label="Backups"
          value={formatBytes(totals.backupSize)}
          note={totals.backupCount ? "extra disk space in use" : "no backups yet"}
        />
      </section>

      {!backupView && (
        <section className={styles.quality} aria-label="Compression quality">
          <div className={styles.presets} role="group" aria-label="Quality presets">
            {PRESETS.map((preset) => (
              <button
                key={preset.value}
                type="button"
                aria-pressed={quality === preset.value}
                disabled={Boolean(job)}
                onClick={() => setQuality(preset.value)}
              >
                {preset.label}
              </button>
            ))}
          </div>
          <input
            type="range"
            min={40}
            max={95}
            value={quality}
            disabled={Boolean(job)}
            style={{ "--fill": `${((quality - 40) / 55) * 100}%` }}
            onChange={(e) => setQuality(Number(e.target.value))}
            aria-label="Quality"
          />
          <output>{quality}%</output>
          <p>
            {quality >= 90
              ? "Keeps every colour in PNGs, so they shrink less."
              : "Images over 1600 px are resized to fit. PNGs keep transparency."}
          </p>
        </section>
      )}

      <section className={styles.panel}>
        <div className={styles.filters} role="group" aria-label="Filter by size">
          {SIZE_FILTERS.map((filter) => (
            <button
              key={filter.key}
              type="button"
              data-tone={filter.tone}
              aria-pressed={sizeFilter === filter.key}
              disabled={!groups[filter.key].count && sizeFilter !== filter.key}
              onClick={() => setSizeFilter(filter.key)}
            >
              <span>
                {filter.label} <b>{groups[filter.key].count.toLocaleString()}</b>
              </span>
              <small>{formatBytes(groups[filter.key].size)}</small>
              <i style={{ width: `${groups.all.size ? (groups[filter.key].size / groups.all.size) * 100 : 0}%` }} />
            </button>
          ))}
        </div>

        <div className={styles.toolbar}>
          <label className={styles.selectAll}>
            <input
              type="checkbox"
              className={styles.checkbox}
              checked={allSelected}
              ref={(el) => el && (el.indeterminate = selectedItems.length > 0 && !allSelected)}
              disabled={!filtered.length}
              onChange={toggleAll}
            />
            Select all {filtered.length.toLocaleString()}
          </label>
          <div className={styles.search}>
            <Search size={16} />
            <input
              type="text"
              placeholder="Search by name or folder"
              aria-label="Search images"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
            />
            {search && (
              <button type="button" onClick={() => setSearch("")} aria-label="Clear search">
                <X size={14} />
              </button>
            )}
          </div>
          <select value={sort} onChange={(e) => setSort(e.target.value)} aria-label="Sort images">
            {Object.entries(SORTS).map(([key, { label }]) => (
              <option key={key} value={key}>
                {label}
              </option>
            ))}
          </select>
        </div>

        {scanError ? (
          <div className={styles.empty}>
            <AlertCircle size={28} />
            <strong>Images could not be loaded</strong>
            <p>{scanError}</p>
            <button type="button" className={styles.button} onClick={rescan} disabled={busy}>
              Try again
            </button>
          </div>
        ) : scanning && !items.length ? (
          <ul className={styles.list} aria-label="Loading images">
            {Array.from({ length: 6 }, (_, i) => (
              <li key={i} className={styles.skeleton} />
            ))}
          </ul>
        ) : !filtered.length ? (
          <div className={styles.empty}>
            {backupView ? <Archive size={28} /> : <Images size={28} />}
            <strong>{backupView && !inView.length ? "No backups yet" : "No images match"}</strong>
            <p>
              {backupView && !inView.length
                ? "Compress an image and its original will show up here."
                : "Try another size or search."}
            </p>
          </div>
        ) : (
          <>
            <ul className={styles.list}>
              {shown.map((item) => (
                <ImageRow
                  key={item.path}
                  item={item}
                  status={status[item.path]}
                  selected={selected.has(item.path)}
                  busy={busy}
                  backupView={backupView}
                  onToggle={toggle}
                  onCompress={compress}
                  onRestore={setRestoring}
                  onCopy={copyLink}
                />
              ))}
            </ul>
            {filtered.length > shown.length && (
              <button type="button" className={styles.more} onClick={() => setVisibleCount((count) => count + PAGE_SIZE)}>
                Show more ({(filtered.length - shown.length).toLocaleString()} left)
              </button>
            )}
          </>
        )}
      </section>

      {(job || selectedItems.length > 0) && (
        <div className={styles.bar} role="region" aria-label={job ? "Progress" : "Selected images"}>
          {job ? (
            <>
              <div className={styles.barText}>
                <strong>
                  {job.type === "restore" ? "Restoring" : "Compressing"} {job.done} of {job.total}
                </strong>
                <span>
                  {job.type === "compress" && `${formatBytes(job.before - job.after)} saved`}
                  {job.skipped > 0 && ` · ${job.skipped} skipped`}
                  {job.failed > 0 && ` · ${job.failed} failed`}
                </span>
              </div>
              <div className={styles.progress} role="progressbar" aria-valuenow={progress} aria-valuemin={0} aria-valuemax={100}>
                <i style={{ width: `${progress}%` }} />
              </div>
              <button type="button" className={styles.button} onClick={stop} disabled={job.stopping}>
                <Square size={14} /> {job.stopping ? "Stopping…" : "Stop"}
              </button>
            </>
          ) : (
            <>
              <div className={styles.barText}>
                <strong>{plural(selectedItems.length, "image")} selected</strong>
                <span>{formatBytes(selectedItems.reduce((sum, item) => sum + item.size, 0))}</span>
              </div>
              <button type="button" className={styles.button} onClick={clearSelection}>
                Clear
              </button>
              {backupView ? (
                <button
                  type="button"
                  className={`${styles.button} ${styles.primary}`}
                  disabled={busy}
                  onClick={() => setRestoring(selectedItems)}
                >
                  <RotateCcw size={16} /> Restore
                </button>
              ) : (
                <button
                  type="button"
                  className={`${styles.button} ${styles.primary}`}
                  disabled={busy}
                  onClick={() => compress(selectedItems.map((item) => item.path))}
                >
                  <Shrink size={16} /> Compress
                </button>
              )}
            </>
          )}
        </div>
      )}

      <RestoreDialog items={restoring} onClose={() => setRestoring(null)} onConfirm={confirmRestore} />
    </div>
  );
};

export default ImageCompressor;
