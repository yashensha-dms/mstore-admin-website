export const SIZE_FILTERS = [
  { key: "all", label: "All sizes" },
  { key: "gt_5mb", label: "Over 5 MB", tone: "red" },
  { key: "gt_2mb", label: "2 – 5 MB", tone: "orange" },
  { key: "gt_1mb", label: "1 – 2 MB", tone: "amber" },
  { key: "gt_500kb", label: "500 KB – 1 MB", tone: "blue" },
  { key: "lte_500kb", label: "Under 500 KB", tone: "green" },
];

const KB = 1024;
const MB = 1024 * KB;

// Same limits as the API, so an image moves group as soon as it's compressed
export const sizeGroup = (bytes) => {
  if (bytes > 5 * MB) return "gt_5mb";
  if (bytes > 2 * MB) return "gt_2mb";
  if (bytes > MB) return "gt_1mb";
  if (bytes > 500 * KB) return "gt_500kb";
  return "lte_500kb";
};

export const formatBytes = (bytes) => {
  if (!bytes || bytes < 1) return "0 B";
  const units = ["B", "KB", "MB", "GB", "TB"];
  const i = Math.min(units.length - 1, Math.floor(Math.log(bytes) / Math.log(KB)));
  const value = bytes / Math.pow(KB, i);
  return `${value.toFixed(value >= 100 || i === 0 ? 0 : value >= 10 ? 1 : 2)} ${units[i]}`;
};

export const percentSaved = (before, after) =>
  before > 0 ? Math.max(0, Math.round(((before - after) / before) * 100)) : 0;

// The file keeps its address after compressing, so the browser needs a nudge to reload it
export const imageUrl = (item) =>
  item.modified ? `${item.url}${item.url.includes("?") ? "&" : "?"}v=${item.modified}` : item.url;

// "public:media/12/a.png" -> "public/media/12"
export const folderOf = (path) => {
  const parts = path.replace(":", "/").split("/");
  return parts.slice(0, -1).join("/");
};

// request() hands errors back instead of throwing them
export const apiError = (res, fallback) => {
  if (Array.isArray(res?.data?.results) || res?.data?.groups) return null;
  const status = res?.response?.status;
  if (status === 404 || status === 405) return "The server doesn't have this feature yet. Deploy the latest backend.";
  if (status === 401) return "Your session has expired. Please log in again.";
  if (status === 403) return "You don't have permission to do this.";
  if (status === 504 || res?.code === "ECONNABORTED") return "The server took too long to answer.";
  return res?.response?.data?.message || res?.message || fallback;
};
