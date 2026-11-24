const { getDefaultConfig } = require('expo/metro-config');
const { Readable } = require('stream');

const config = getDefaultConfig(__dirname);

/**
 * Rewrite m3u8 playlists so all relative & absolute URIs point to our local proxy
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
 * Handle CORS and Streaming Proxy Requests in Metro dev server
 */
async function handleProxy(req, res) {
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

  const host = req.headers.host || 'localhost:8081';
  const parsedUrl = new URL(req.url, `http://${host}`);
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

    const responseHeaders = {
      'Access-Control-Allow-Origin': '*',
      'Access-Control-Allow-Methods': 'GET, HEAD, OPTIONS',
      'Access-Control-Allow-Headers': '*',
      'Access-Control-Expose-Headers': 'Content-Length, Content-Range, Content-Type, Accept-Ranges',
      'Cache-Control': 'no-cache, no-store, must-revalidate',
    };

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

      // Stream binary chunks directly from untouched body stream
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

const prevEnhance = config.server?.enhanceMiddleware;
config.server = {
  ...config.server,
  enhanceMiddleware: (middleware, server) => {
    const parent = prevEnhance ? prevEnhance(middleware, server) : middleware;
    return (req, res, next) => {
      const urlPath = (req.url || '').split('?')[0];
      if (urlPath === '/api/proxy' || urlPath === '/proxy') {
        handleProxy(req, res);
      } else {
        return parent(req, res, next);
      }
    };
  },
};

module.exports = config;
