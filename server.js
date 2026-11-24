// @ts-check
const http = require('http');
const fs = require('fs');
const path = require('path');
const { Readable } = require('stream');

const DIST_DIR = path.join(__dirname, 'dist');
const PORT = process.env.PORT ? parseInt(process.env.PORT, 10) : 8080;
const HOST = '0.0.0.0';

const MIME_TYPES = {
  '.html': 'text/html; charset=utf-8',
  '.js': 'application/javascript; charset=utf-8',
  '.mjs': 'application/javascript; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.json': 'application/json; charset=utf-8',
  '.png': 'image/png',
  '.jpg': 'image/jpeg',
  '.jpeg': 'image/jpeg',
  '.gif': 'image/gif',
  '.svg': 'image/svg+xml',
  '.ico': 'image/x-icon',
  '.woff': 'font/woff',
  '.woff2': 'font/woff2',
  '.ttf': 'font/ttf',
  '.wasm': 'application/wasm',
  '.m3u8': 'application/vnd.apple.mpegurl',
  '.ts': 'video/MP2T',
};

/**
 * Rewrite m3u8 playlists so all relative & absolute URIs point to our local proxy
 * @param {string} content
 * @param {string} baseUrl
 * @returns {string}
 */
function rewriteM3u8(content, baseUrl) {
  const lines = content.split(/\r?\n/);
  return lines
    .map((line) => {
      const trimmed = line.trim();
      if (!trimmed) return line;

      // Handle tags that contain URI="..." (e.g., #EXT-X-KEY, #EXT-X-MEDIA, #EXT-X-MAP)
      if (trimmed.startsWith('#')) {
        if (trimmed.includes('URI="')) {
          return trimmed.replace(/URI="([^"]+)"/g, (match, uri) => {
            try {
              const abs = new URL(uri, baseUrl).href;
              return `URI="/api/proxy?url=${encodeURIComponent(abs)}"`;
            } catch {
              return match;
            }
          });
        }
        return line;
      }

      // Handle stream / segment URI line
      try {
        const abs = new URL(trimmed, baseUrl).href;
        return `/api/proxy?url=${encodeURIComponent(abs)}`;
      } catch {
        return line;
      }
    })
    .join('\n');
}

/**
 * Handle CORS and Streaming Proxy Requests
 * @param {http.IncomingMessage} req
 * @param {http.ServerResponse} res
 * @param {URL} parsedUrl
 */
async function handleProxy(req, res, parsedUrl) {
  // CORS Preflight
  if (req.method === 'OPTIONS') {
    res.writeHead(204, {
      'Access-Control-Allow-Origin': '*',
      'Access-Control-Allow-Methods': 'GET, HEAD, OPTIONS',
      'Access-Control-Allow-Headers': '*',
      'Access-Control-Max-Age': '86400',
    });
    res.end();
    return;
  }

  const targetUrl = parsedUrl.searchParams.get('url');
  if (!targetUrl) {
    res.writeHead(400, {
      'Content-Type': 'text/plain',
      'Access-Control-Allow-Origin': '*',
    });
    res.end('Missing "url" query parameter');
    return;
  }

  try {
    const upstreamHeaders = {
      'User-Agent':
        req.headers['user-agent'] ||
        'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0.0.0 Safari/537.36',
      Accept: '*/*',
    };

    if (req.headers.range) {
      upstreamHeaders['Range'] = req.headers.range;
    }

    const upstreamRes = await fetch(targetUrl, {
      method: req.method || 'GET',
      headers: upstreamHeaders,
      redirect: 'follow',
    });

    const contentType = (upstreamRes.headers.get('content-type') || '').toLowerCase();
    const cleanUrl = targetUrl.split('?')[0].toLowerCase();

    // Check if explicitly an M3U8 manifest
    const isExplicitM3u8 =
      cleanUrl.endsWith('.m3u8') ||
      cleanUrl.endsWith('.m3u') ||
      contentType.includes('mpegurl') ||
      contentType.includes('application/x-mpegurl');

    // Known media segments, keys, init fragments, or binary media chunks
    const isSegment =
      !isExplicitM3u8 &&
      (cleanUrl.endsWith('.ts') ||
        cleanUrl.endsWith('.key') ||
        cleanUrl.endsWith('.m4s') ||
        cleanUrl.endsWith('.mp4') ||
        cleanUrl.endsWith('.aac') ||
        cleanUrl.endsWith('.mp3') ||
        cleanUrl.endsWith('.vtt') ||
        cleanUrl.includes('/seg/') ||
        cleanUrl.includes('/segment') ||
        cleanUrl.includes('/fragment') ||
        cleanUrl.includes('/chunks') ||
        contentType.includes('video/') ||
        contentType.includes('audio/') ||
        contentType.includes('image/'));

    const responseHeaders = {
      'Access-Control-Allow-Origin': '*',
      'Access-Control-Allow-Methods': 'GET, HEAD, OPTIONS',
      'Access-Control-Allow-Headers': '*',
      'Access-Control-Expose-Headers': 'Content-Length, Content-Range, Content-Type, Accept-Ranges',
      'Cache-Control': 'no-cache, no-store, must-revalidate',
    };

    // If it is a video segment, key, or binary stream chunk, pipe directly to client
    if (isSegment) {
      if (contentType) responseHeaders['Content-Type'] = contentType;
      const contentLength = upstreamRes.headers.get('content-length');
      if (contentLength) responseHeaders['Content-Length'] = contentLength;
      const contentRange = upstreamRes.headers.get('content-range');
      if (contentRange) responseHeaders['Content-Range'] = contentRange;
      const acceptRanges = upstreamRes.headers.get('accept-ranges');
      if (acceptRanges) responseHeaders['Accept-Ranges'] = acceptRanges;

      res.writeHead(upstreamRes.status, responseHeaders);

      if (req.method === 'HEAD' || !upstreamRes.body) {
        res.end();
        return;
      }

      // Stream binary chunks directly from untouched body stream without buffering
      // @ts-ignore
      const nodeStream = Readable.fromWeb(upstreamRes.body);
      nodeStream.on('error', (err) => {
        console.warn('Proxy streaming error:', err.message);
        if (!res.headersSent) {
          res.writeHead(502);
        }
        res.end();
      });
      nodeStream.pipe(res);
      return;
    }

    // For playlists or ambiguous payloads: read raw bytes into Buffer
    // Crucial: We NEVER call upstreamRes.text() on unknown payloads because UTF-8 decoding
    // corrupts non-UTF-8 binary segments (e.g. fMP4 segments masquerading with .json or other extensions)
    const arrayBuf = await upstreamRes.arrayBuffer();
    const rawBuf = Buffer.from(arrayBuf);
    const textStart = rawBuf.subarray(0, 10).toString('utf-8').trimStart();
    const isM3u8 = isExplicitM3u8 || textStart.startsWith('#EXTM3U');

    if (isM3u8) {
      const rawText = rawBuf.toString('utf-8');
      const finalUrl = upstreamRes.url || targetUrl;
      const rewritten = rewriteM3u8(rawText, finalUrl);
      const outBuf = Buffer.from(rewritten, 'utf-8');

      responseHeaders['Content-Type'] = 'application/vnd.apple.mpegurl; charset=utf-8';
      responseHeaders['Content-Length'] = String(outBuf.byteLength);

      res.writeHead(upstreamRes.status, responseHeaders);
      res.end(outBuf);
      return;
    }

    // Binary / non-manifest fallback: ALWAYS send raw pristine buffer
    if (contentType) responseHeaders['Content-Type'] = contentType;
    responseHeaders['Content-Length'] = String(rawBuf.length);
    res.writeHead(upstreamRes.status, responseHeaders);
    res.end(rawBuf);
  } catch (err) {
    console.warn(`Proxy failed for ${targetUrl}:`, err.message);
    if (!res.headersSent) {
      res.writeHead(502, {
        'Content-Type': 'text/plain',
        'Access-Control-Allow-Origin': '*',
      });
      res.end(`Proxy error: ${err.message}`);
    } else {
      res.end();
    }
  }
}

/**
 * Handle Static Files from dist/
 * @param {http.IncomingMessage} req
 * @param {http.ServerResponse} res
 * @param {string} pathname
 */
function handleStatic(req, res, pathname) {
  let safePath = path.normalize(pathname).replace(/^(\.\.[\/\\])+/, '');
  if (safePath === '/' || safePath === '\\') {
    safePath = '/index.html';
  }

  let filePath = path.join(DIST_DIR, safePath);

  fs.stat(filePath, (err, stats) => {
    if (err || !stats.isFile()) {
      filePath = path.join(DIST_DIR, 'index.html');
    }

    const ext = path.extname(filePath).toLowerCase();
    const contentType = MIME_TYPES[ext] || 'application/octet-stream';

    const stream = fs.createReadStream(filePath);
    stream.on('open', () => {
      res.writeHead(200, {
        'Content-Type': contentType,
        'Access-Control-Allow-Origin': '*',
        'Cache-Control': ext === '.html' ? 'no-cache' : 'public, max-age=31536000, immutable',
      });
      stream.pipe(res);
    });

    stream.on('error', () => {
      res.writeHead(404, { 'Content-Type': 'text/plain' });
      res.end('Not Found');
    });
  });
}

const server = http.createServer((req, res) => {
  const host = req.headers.host || `localhost:${PORT}`;
  const parsedUrl = new URL(req.url || '/', `http://${host}`);

  if (parsedUrl.pathname === '/api/proxy' || parsedUrl.pathname === '/proxy') {
    handleProxy(req, res, parsedUrl);
  } else {
    handleStatic(req, res, parsedUrl.pathname);
  }
});

server.listen(PORT, HOST, () => {
  console.log(`IPTv Web Server with CORS Proxy running at http://${HOST}:${PORT}`);
});
