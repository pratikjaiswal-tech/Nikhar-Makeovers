import { Upload } from "tus-js-client";
import { backend, endpoint } from "../lib/data";
export const imageLimit = Math.min(
  12,
  Number(import.meta.env.VITE_MAX_IMAGE_MB) || 12,
);
export const videoLimit = Math.min(
  50,
  Number(import.meta.env.VITE_MAX_VIDEO_MB) || 50,
);
const quality = Math.min(
  1,
  Math.max(0.75, Number(import.meta.env.VITE_IMAGE_QUALITY) || 0.9),
);
export async function inspect(file: File, kind: "photo" | "video") {
  if (
    !file.size ||
    file.size > (kind === "photo" ? imageLimit : videoLimit) * 1048576
  )
    throw Error("File is empty or exceeds the displayed upload limit.");
  if (
    /[\\/\u0000-\u001f\u007f\u202a-\u202e\u2066-\u2069]/.test(file.name) ||
    /\.(exe|js|svg|html|bat|cmd|com|ps1)(\.|$)/i.test(file.name)
  )
    throw Error("Choose a file with a safe, ordinary filename.");
  const bytes = new Uint8Array(await file.slice(0, 64).arrayBuffer()),
    ascii = new TextDecoder("latin1").decode(bytes);
  let mime = "";
  if (bytes[0] === 255 && bytes[1] === 216 && bytes[2] === 255)
    mime = "image/jpeg";
  else if ([137, 80, 78, 71, 13, 10, 26, 10].every((b, i) => bytes[i] === b))
    mime = "image/png";
  else if (ascii.startsWith("RIFF") && ascii.slice(8, 12) === "WEBP")
    mime = "image/webp";
  else if (
    ascii.slice(4, 8) === "ftyp" &&
    /(isom|iso[2-9]|mp4[12]|avc1|M4V )/.test(ascii.slice(8))
  )
    mime = "video/mp4";
  else if (
    [26, 69, 223, 163].every((b, i) => bytes[i] === b) &&
    ascii.includes("webm")
  )
    mime = "video/webm";
  if (
    !mime.startsWith(kind === "photo" ? "image/" : "video/") ||
    (file.type && file.type !== mime)
  )
    throw Error("The file contents do not match an accepted format.");
  return mime;
}
async function canvasBlob(
  source: CanvasImageSource,
  width: number,
  height: number,
  max: number,
  q: number,
) {
  const scale = Math.min(1, max / Math.max(width, height)),
    c = document.createElement("canvas");
  c.width = Math.max(1, Math.round(width * scale));
  c.height = Math.max(1, Math.round(height * scale));
  const ctx = c.getContext("2d");
  if (!ctx) throw Error("This browser could not process the image.");
  ctx.drawImage(source, 0, 0, c.width, c.height);
  const blob = await new Promise<Blob>((resolve, reject) =>
    c.toBlob(
      (b) => (b ? resolve(b) : reject(Error("Image conversion failed."))),
      "image/webp",
      q,
    ),
  );
  return { blob, width: c.width, height: c.height };
}
export async function photoFiles(file: File) {
  await inspect(file, "photo");
  const pic = await createImageBitmap(file, { imageOrientation: "from-image" });
  try {
    const full = await canvasBlob(pic, pic.width, pic.height, 3200, quality),
      thumb = await canvasBlob(pic, pic.width, pic.height, 600, 0.85);
    return { ...full, thumb: thumb.blob };
  } finally {
    pic.close();
  }
}
export async function videoInfo(
  file: File,
): Promise<{
  thumb?: Blob;
  width?: number;
  height?: number;
  duration_seconds?: number;
}> {
  const video = document.createElement("video"),
    url = URL.createObjectURL(file);
  video.muted = true;
  video.preload = "auto";
  try {
    return await new Promise((resolve) => {
      const timer = setTimeout(() => resolve({}), 5000);
      video.onloadedmetadata = () => {
        video.currentTime = Math.min(0.15, video.duration / 2);
      };
      video.onerror = () => {
        clearTimeout(timer);
        resolve({});
      };
      video.onseeked = async () => {
        try {
          const t = await canvasBlob(
            video,
            video.videoWidth,
            video.videoHeight,
            600,
            0.86,
          );
          resolve({
            thumb: t.blob,
            width: video.videoWidth,
            height: video.videoHeight,
            duration_seconds: Number.isFinite(video.duration)
              ? video.duration
              : undefined,
          });
        } catch {
          resolve({});
        } finally {
          clearTimeout(timer);
        }
      };
      video.src = url;
    });
  } finally {
    video.onseeked = null;
    video.onloadedmetadata = null;
    video.onerror = null;
    video.removeAttribute("src");
    video.load();
    URL.revokeObjectURL(url);
  }
}
export async function sendBlob(
  blob: Blob,
  bucket: string,
  folder: string,
  category: string,
  signal: AbortSignal,
  progress: (sent: number, total: number) => void,
  identity: string,
) {
  const client = backend(),
    { data } = await client.auth.getSession();
  if (!data.session) throw Error("Session expired. Sign in and retry.");
  const ext = (
    {
      "video/mp4": "mp4",
      "video/webm": "webm",
      "image/webp": "webp",
      "image/jpeg": "jpg",
      "image/png": "png",
    } as Record<string, string>
  )[blob.type];
  if (!ext) throw Error("Unsupported upload format.");
  let objectName =
    folder + "/" + category + "/" + crypto.randomUUID() + "." + ext;
  const storageHost = endpoint.replace(
    /^(https:\/\/[a-z0-9-]+)\.supabase\.co$/,
    "$1.storage.supabase.co",
  );
  const fingerprint = [
    "nikhar-v1",
    endpoint,
    data.session.user.id,
    bucket,
    category,
    identity,
    blob.size,
  ].join("|");
  await new Promise<void>((resolve, reject) => {
    if (signal.aborted) {
      reject(Error("Upload paused. Retry to resume."));
      return;
    }
    const stop = () => {
      void upload
        .abort()
        .then(() => reject(Error("Upload paused. Retry to resume.")), reject);
    };
    const finish = (fn: () => void) => {
      signal.removeEventListener("abort", stop);
      fn();
    };
    const upload = new Upload(blob, {
      endpoint: storageHost + "/storage/v1/upload/resumable",
      chunkSize: 6 * 1024 * 1024,
      uploadDataDuringCreation: true,
      removeFingerprintOnSuccess: true,
      retryDelays: [0, 1000, 3000, 8000, 15000],
      headers: {
        authorization: "Bearer " + data.session!.access_token,
        apikey: import.meta.env.VITE_SUPABASE_PUBLISHABLE_KEY,
      },
      onBeforeRequest: async (req) => {
        const session = await client.auth.getSession();
        if (!session.data.session) throw Error("Session expired");
        req.setHeader(
          "authorization",
          "Bearer " + session.data.session.access_token,
        );
      },
      metadata: {
        bucketName: bucket,
        objectName,
        contentType: blob.type,
        cacheControl: "0",
      },
      fingerprint: async () => fingerprint,
      onProgress: progress,
      onError: (e) =>
        finish(() =>
          reject(
            Error(
              /413|quota|limit/i.test(e.message)
                ? "Storage limit reached. Compress the file or use an Instagram Reel."
                : "Upload interrupted. Check your connection and storage limit, then retry.",
            ),
          ),
        ),
      onSuccess: () => finish(resolve),
    });
    signal.addEventListener("abort", stop, { once: true });
    void upload
      .findPreviousUploads()
      .then((previous) => {
        if (signal.aborted) return;
        const last = previous.find(
          (p) =>
            p.metadata?.bucketName === bucket &&
            p.metadata?.objectName?.startsWith(folder + "/" + category + "/") &&
            Date.now() - Date.parse(p.creationTime) < 23 * 3600000,
        );
        if (last) {
          objectName = last.metadata!.objectName;
          upload.resumeFromPreviousUpload(last);
        }
        upload.start();
      })
      .catch((e) => finish(() => reject(e)));
  });
  return objectName;
}
