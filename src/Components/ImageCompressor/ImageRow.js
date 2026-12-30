import React, { memo, useState } from "react";
import * as DropdownMenu from "@radix-ui/react-dropdown-menu";
import { AlertCircle, Check, Copy, ExternalLink, ImageOff, Loader2, MinusCircle, MoreVertical, RotateCcw, Shrink } from "lucide-react";
import { folderOf, formatBytes, imageUrl, percentSaved, SIZE_FILTERS, sizeGroup } from "./utils";
import styles from "./ImageCompressor.module.scss";

const Outcome = ({ status }) => {
  switch (status?.state) {
    case "queued":
      return <span className={styles.muted}>Waiting…</span>;
    case "working":
      return (
        <span className={styles.working}>
          <Loader2 size={14} className={styles.spin} /> {status.type === "restore" ? "Restoring…" : "Compressing…"}
        </span>
      );
    case "success":
      return (
        <span className={styles.success}>
          <Check size={14} /> {percentSaved(status.before, status.after)}% smaller
        </span>
      );
    case "restored":
      return (
        <span className={styles.success}>
          <RotateCcw size={14} /> Original restored
        </span>
      );
    case "skipped":
      return (
        <span className={styles.muted}>
          <MinusCircle size={14} /> {status.reason || "Skipped"}
        </span>
      );
    case "failed":
      return (
        <span className={styles.failed}>
          <AlertCircle size={14} /> {status.reason || "Failed"}
        </span>
      );
    default:
      return null;
  }
};

const ImageRow = ({ item, status, selected, busy, backupView, onToggle, onCompress, onRestore, onCopy }) => {
  const [brokenUrl, setBrokenUrl] = useState(null);
  const url = imageUrl(item);
  const tone = SIZE_FILTERS.find((filter) => filter.key === sizeGroup(item.size))?.tone;
  const active = status?.state === "working";
  const before = status?.state === "success" ? status.before : backupView ? item.backup_size : null;

  return (
    <li className={`${styles.row} ${selected ? styles.rowSelected : ""} ${active ? styles.rowActive : ""}`}>
      <input
        type="checkbox"
        className={styles.checkbox}
        checked={selected}
        onChange={() => onToggle(item.path)}
        aria-label={`Select ${item.filename}`}
      />
      <a href={url} target="_blank" rel="noreferrer" className={styles.thumb} aria-label={`Open ${item.filename}`}>
        {brokenUrl === url ? (
          <ImageOff size={18} />
        ) : (
          <img src={url} alt="" loading="lazy" onError={() => setBrokenUrl(url)} />
        )}
      </a>
      <div className={styles.name}>
        <strong title={item.filename}>{item.filename}</strong>
        <span title={item.path}>{folderOf(item.path)}</span>
      </div>
      <div className={styles.outcome} aria-live="polite">
        <Outcome status={status} />
      </div>
      <div className={styles.size}>
        {before > item.size && <s>{formatBytes(before)}</s>}
        <span className={styles.sizePill} data-tone={tone}>
          {formatBytes(item.size)}
        </span>
      </div>
      <div className={styles.rowActions}>
        {backupView ? (
          <button type="button" className={styles.rowButton} disabled={busy} onClick={() => onRestore([item])}>
            <RotateCcw size={14} /> <span>Restore</span>
          </button>
        ) : (
          <button type="button" className={styles.rowButton} disabled={busy} onClick={() => onCompress([item.path])}>
            <Shrink size={14} /> <span>Compress</span>
          </button>
        )}
        <DropdownMenu.Root modal={false}>
          <DropdownMenu.Trigger asChild>
            <button type="button" className={styles.iconButton} aria-label={`More actions for ${item.filename}`}>
              <MoreVertical size={18} />
            </button>
          </DropdownMenu.Trigger>
          <DropdownMenu.Portal>
            <DropdownMenu.Content className={styles.menu} align="end" sideOffset={4}>
              <DropdownMenu.Item
                className={styles.menuItem}
                disabled={busy || !item.has_backup}
                onSelect={() => onRestore([item])}
              >
                <RotateCcw size={16} />
                <span>
                  Restore original
                  <small>
                    {!item.has_backup
                      ? "No backup for this image"
                      : item.backup_size
                        ? `Back to ${formatBytes(item.backup_size)}`
                        : "Backup available"}
                  </small>
                </span>
              </DropdownMenu.Item>
              <DropdownMenu.Item className={styles.menuItem} disabled={busy} onSelect={() => onCompress([item.path])}>
                <Shrink size={16} /> {item.has_backup ? "Compress again" : "Compress"}
              </DropdownMenu.Item>
              <DropdownMenu.Separator className={styles.menuLine} />
              <DropdownMenu.Item className={styles.menuItem} asChild>
                <a href={url} target="_blank" rel="noreferrer">
                  <ExternalLink size={16} /> Open image
                </a>
              </DropdownMenu.Item>
              <DropdownMenu.Item className={styles.menuItem} onSelect={() => onCopy(item.url)}>
                <Copy size={16} /> Copy link
              </DropdownMenu.Item>
            </DropdownMenu.Content>
          </DropdownMenu.Portal>
        </DropdownMenu.Root>
      </div>
    </li>
  );
};

export default memo(ImageRow);
