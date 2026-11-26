/// <reference lib="deno.ns" />
import { join } from "node:path";
import { serveDir } from "jsr:@std/http@^1/file-server";
import Magnet2torrent from "magnet2torrent-js";

import {
  DEFAULT_PUBLIC_TRACKERS,
  normalizeMagnetInput,
  sanitizeTorrentName,
} from "./src/lib/magnet.ts";
import { extractPublicTrackers } from "./src/lib/trackers.ts";

const CONVERSION_TIMEOUT_SECONDS = 30;
const MAX_REQUEST_BYTES = 20_000;
const MAX_PREVIEW_FILES = 50;
const MAX_PREVIEW_HEADER_LENGTH = 6_000;
const FS_ROOT = join(import.meta.dirname ?? Deno.cwd(), "out");

type ConversionRequest = {
  magnet?: unknown;
};

type ParsedTorrentMeta = {
  announce?: unknown;
  files?: Array<{
    length?: unknown;
    name?: unknown;
    path?: unknown;
  }>;
  length?: unknown;
  name?: unknown;
};

function errorResponse(code: "invalid_input" | "timeout" | "conversion_failed", status: number) {
  return Response.json({ code }, { status });
}

function isTimeoutError(error: unknown) {
  const message = error instanceof Error ? error.message : String(error);
  return /timed?\s*out|timeout/i.test(message);
}

async function readRequestBody(request: Request) {
  const declaredLength = Number(request.headers.get("content-length"));
  if (Number.isFinite(declaredLength) && declaredLength > MAX_REQUEST_BYTES) {
    throw new Error("Request body is too large");
  }

  if (!request.body) throw new Error("Request body is missing");

  const reader = request.body.getReader();
  const decoder = new TextDecoder();
  let body = "";
  let receivedBytes = 0;

  while (true) {
    const { done, value } = await reader.read();
    if (done) break;

    receivedBytes += value.byteLength;
    if (receivedBytes > MAX_REQUEST_BYTES) {
      await reader.cancel();
      throw new Error("Request body is too large");
    }
    body += decoder.decode(value, { stream: true });
  }

  body += decoder.decode();
  return JSON.parse(body) as ConversionRequest;
}

async function handleConvert(request: Request) {
  let body: ConversionRequest;

  try {
    body = await readRequestBody(request);
  } catch {
    return errorResponse("invalid_input", 400);
  }

  if (typeof body.magnet !== "string") {
    return errorResponse("invalid_input", 400);
  }

  const normalized = normalizeMagnetInput(body.magnet);
  if (!normalized.success) {
    return errorResponse("invalid_input", 400);
  }

  try {
    const inputTrackers = extractPublicTrackers(normalized.value.magnet);
    const trackers = [...new Set([...inputTrackers, ...DEFAULT_PUBLIC_TRACKERS])];
    const converter = new Magnet2torrent({
      addTrackersToTorrent: true,
      trackers,
      timeout: CONVERSION_TIMEOUT_SECONDS,
    });
    const torrent = await converter.getTorrent(normalized.value.magnet);
    const torrentBuffer = torrent.toTorrentFile();
    const meta = torrent as ParsedTorrentMeta;

    const fileName = sanitizeTorrentName(typeof meta.name === "string" ? meta.name : undefined);
    const encodedFileName = encodeURIComponent(fileName);

    const rawFiles = Array.isArray(meta.files) ? meta.files : [];
    const totalSize =
      typeof meta.length === "number" && Number.isFinite(meta.length)
        ? meta.length
        : rawFiles.reduce(
            (sum, file) => sum + (typeof file.length === "number" ? file.length : 0),
            0,
          );
    const fileCount = rawFiles.length > 0 ? rawFiles.length : totalSize > 0 ? 1 : 0;
    const trackerCount = Array.isArray(meta.announce) ? meta.announce.length : trackers.length;

    const filesPreview: Array<{ length: number; name: string }> = [];
    for (const file of rawFiles.slice(0, MAX_PREVIEW_FILES)) {
      const candidate = {
        length: typeof file.length === "number" ? file.length : 0,
        name:
          typeof file.path === "string"
            ? file.path
            : typeof file.name === "string"
              ? file.name
              : fileName,
      };
      const nextPreview = [...filesPreview, candidate];
      if (encodeURIComponent(JSON.stringify(nextPreview)).length > MAX_PREVIEW_HEADER_LENGTH) {
        break;
      }
      filesPreview.push(candidate);
    }

    return new Response(new Uint8Array(torrentBuffer), {
      headers: {
        "Cache-Control": "no-store",
        "Content-Disposition": `attachment; filename="download.torrent"; filename*=UTF-8''${encodedFileName}`,
        "Content-Type": "application/x-bittorrent",
        "X-Info-Hash": normalized.value.infoHash,
        "X-Torrent-Files-Count": String(fileCount),
        "X-Torrent-Files-Preview": encodeURIComponent(JSON.stringify(filesPreview)),
        "X-Torrent-Name": encodedFileName,
        "X-Torrent-Size": String(totalSize),
        "X-Torrent-Trackers-Count": String(trackerCount),
      },
    });
  } catch (error) {
    if (isTimeoutError(error)) {
      return errorResponse("timeout", 504);
    }

    console.error(
      "Magnet metadata conversion failed:",
      error instanceof Error ? error.message : "Unknown error",
    );
    return errorResponse("conversion_failed", 422);
  }
}

Deno.serve(async (request: Request) => {
  const url = new URL(request.url);

  if (url.pathname === "/api/convert" && request.method === "POST") {
    return await handleConvert(request);
  }

  const response = await serveDir(request, {
    fsRoot: FS_ROOT,
    quiet: true,
  });

  if (
    response.status === 404 &&
    request.method === "GET" &&
    (request.headers.get("accept") ?? "").includes("text/html")
  ) {
    const indexRequest = new Request(new URL("/index.html", request.url), {
      headers: request.headers,
    });
    return await serveDir(indexRequest, {
      fsRoot: FS_ROOT,
      quiet: true,
    });
  }

  return response;
});