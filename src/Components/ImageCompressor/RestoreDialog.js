import React from "react";
import * as Dialog from "@radix-ui/react-dialog";
import { RotateCcw } from "lucide-react";
import { formatBytes } from "./utils";
import styles from "./ImageCompressor.module.scss";

const RestoreDialog = ({ items, onClose, onConfirm }) => {
  const single = items?.length === 1 ? items[0] : null;
  const now = (items || []).reduce((sum, item) => sum + item.size, 0);
  const original = (items || []).reduce((sum, item) => sum + (item.backup_size || 0), 0);

  return (
    <Dialog.Root open={Boolean(items)} onOpenChange={(open) => !open && onClose()}>
      <Dialog.Portal>
        <Dialog.Overlay className={styles.overlay} />
        <Dialog.Content className={styles.dialog}>
          <Dialog.Title className={styles.dialogTitle}>
            {single ? "Restore the original image?" : `Restore ${items?.length || 0} original images?`}
          </Dialog.Title>
          <Dialog.Description className={styles.dialogText}>
            {single ? <b>{single.filename}</b> : "The compressed versions"} will be replaced by the original from before
            compression. The backup is used up, and a new one is made if you compress again.
          </Dialog.Description>
          {original > 0 && (
            <div className={styles.dialogSizes}>
              <div>
                <small>Now</small>
                <strong>{formatBytes(now)}</strong>
              </div>
              <span aria-hidden="true">→</span>
              <div>
                <small>After restoring</small>
                <strong>{formatBytes(original)}</strong>
              </div>
            </div>
          )}
          <div className={styles.dialogActions}>
            <Dialog.Close className={styles.button}>Cancel</Dialog.Close>
            <button type="button" className={`${styles.button} ${styles.primary}`} onClick={onConfirm}>
              <RotateCcw size={16} /> Restore
            </button>
          </div>
        </Dialog.Content>
      </Dialog.Portal>
    </Dialog.Root>
  );
};

export default RestoreDialog;
