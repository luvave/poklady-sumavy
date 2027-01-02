import { NextResponse } from "next/server";

const EARTH_HALF_CIRC = 20037508.342789244;

function tileToMercatorBbox(z: number, x: number, y: number): [number, number, number, number] {
  const n = Math.pow(2, z);
  const tileSpan = (2 * EARTH_HALF_CIRC) / n;
  const minX = -EARTH_HALF_CIRC + x * tileSpan;
  const maxX = minX + tileSpan;
  const maxY = EARTH_HALF_CIRC - y * tileSpan;
  const minY = maxY - tileSpan;
  return [minX, minY, maxX, maxY];
}

function mercatorToWgs84(mx: number, my: number): [number, number] {
  const lon = (mx / EARTH_HALF_CIRC) * 180;
  const lat = (Math.atan(Math.exp((my / EARTH_HALF_CIRC) * Math.PI)) * 360) / Math.PI - 90;
  return [lat, lon];
}

/**
 * Exact WGS84 -> Czech S-JTSK (EPSG:5514, Křovák East North) conversion
 * using Bessel 1841 ellipsoid + 7-parameter Helmert transformation.
 */
function wgs84ToEpsg5514(latDeg: number, lonDeg: number): [number, number] {
  const d2r = Math.PI / 180;
  const b = latDeg * d2r;
  const l = lonDeg * d2r;
  const h = 450;

  // WGS84 -> Geocentric XYZ
  const aW = 6378137.0;
  const fW = 1 / 298.257223563;
  const e2W = 2 * fW - fW * fW;
  const sinB = Math.sin(b);
  const cosB = Math.cos(b);
  const nW = aW / Math.sqrt(1 - e2W * sinB * sinB);
  const xW = (nW + h) * cosB * Math.cos(l);
  const yW = (nW + h) * cosB * Math.sin(l);
  const zW = (nW * (1 - e2W) + h) * sinB;

  // Helmert WGS84 -> Bessel 1841 (S-JTSK)
  const dx = -570.69;
  const dy = -85.69;
  const dz = -462.84;
  const wx = (4.99821 / 3600) * d2r;
  const wy = (1.58676 / 3600) * d2r;
  const wz = (5.2611 / 3600) * d2r;
  const m = -3.543e-6;

  const xB = dx + (1 + m) * (xW + wz * yW - wy * zW);
  const yB = dy + (1 + m) * (-wz * xW + yW + wx * zW);
  const zB = dz + (1 + m) * (wy * xW - wx * yW + zW);

  // Geocentric XYZ -> Bessel lat/lon
  const aB = 6377397.15508;
  const fB = 1 / 299.152812853;
  const e2B = 2 * fB - fB * fB;
  const p = Math.sqrt(xB * xB + yB * yB);
  const lonB = Math.atan2(yB, xB);
  let latB = Math.atan2(zB, p * (1 - e2B));
  for (let i = 0; i < 5; i++) {
    const sb = Math.sin(latB);
    const nB = aB / Math.sqrt(1 - e2B * sb * sb);
    latB = Math.atan2(zB + e2B * nB * sb, p);
  }

  // Bessel -> Křovák conformal oblique conic projection (EPSG:5514)
  const e = Math.sqrt(e2B);
  const phi0 = 49.5 * d2r;
  const alpha = Math.sqrt(1 + (e2B / (1 - e2B)) * Math.pow(Math.cos(phi0), 4));
  const u0 = Math.asin(Math.sin(phi0) / alpha);
  const g = Math.pow((1 + e * Math.sin(phi0)) / (1 - e * Math.sin(phi0)), (alpha * e) / 2);
  const k =
    (Math.tan(u0 / 2 + Math.PI / 4) * g) / Math.pow(Math.tan(phi0 / 2 + Math.PI / 4), alpha);

  const sinLat = Math.sin(latB);
  const t = Math.pow((1 + e * sinLat) / (1 - e * sinLat), (alpha * e) / 2);
  const u =
    2 * (Math.atan((k * Math.pow(Math.tan(latB / 2 + Math.PI / 4), alpha)) / t) - Math.PI / 4);
  // Central meridian of Křovák oblique cone is 42°30' E of Ferro = 24°50' E of Greenwich
  const dv = alpha * ((24 + 50 / 60) * d2r - lonB);

  const uq = (59 + 42 / 60 + 42.6969 / 3600) * d2r;
  const s = Math.asin(Math.sin(uq) * Math.sin(u) + Math.cos(uq) * Math.cos(u) * Math.cos(dv));
  const d = Math.asin((Math.cos(u) * Math.sin(dv)) / Math.cos(s));

  const nCone = Math.sin(78.5 * d2r);
  const r0 = (0.9999 * (aB * Math.sqrt(1 - e2B))) / (1 - e2B * Math.pow(Math.sin(phi0), 2));
  const s0 = 78.5 * d2r;
  const rho0 = r0 / Math.tan(s0);
  const rho =
    rho0 * Math.pow(Math.tan(s0 / 2 + Math.PI / 4) / Math.tan(s / 2 + Math.PI / 4), nCone);
  const eps = nCone * d;

  // EPSG:5514: X = -Y_jtsk (easting, negative), Y = -X_jtsk (northing, negative)
  const easting = -rho * Math.sin(eps);
  const northing = -rho * Math.cos(eps);
  return [easting, northing];
}

function tileToEpsg5514Bbox(z: number, x: number, y: number): [number, number, number, number] {
  const [minMx, minMy, maxMx, maxMy] = tileToMercatorBbox(z, x, y);
  const corners = [
    mercatorToWgs84(minMx, minMy),
    mercatorToWgs84(maxMx, minMy),
    mercatorToWgs84(minMx, maxMy),
    mercatorToWgs84(maxMx, maxMy),
  ].map(([lat, lon]) => wgs84ToEpsg5514(lat, lon));

  const xs = corners.map((c) => c[0]);
  const ys = corners.map((c) => c[1]);
  return [Math.min(...xs), Math.min(...ys), Math.max(...xs), Math.max(...ys)];
}

function buildUpstreamUrl(layer: string, z: number, x: number, y: number): string | null {
  switch (layer) {
    case "military-2": {
      const [minX, minY, maxX, maxY] = tileToEpsg5514Bbox(z, x, y);
      return `https://gis.cenia.cz/mapcache/II_vojenske_mapovani/wms?SERVICE=WMS&VERSION=1.1.1&REQUEST=GetMap&LAYERS=II_vojenske_mapovani&STYLES=&SRS=EPSG:5514&BBOX=${minX},${minY},${maxX},${maxY}&WIDTH=256&HEIGHT=256&FORMAT=image/jpeg`;
    }
    case "military-3": {
      const [minX, minY, maxX, maxY] = tileToEpsg5514Bbox(z, x, y);
      return `https://gis.cenia.cz/mapcache/III_vojenske_mapovani/wms?SERVICE=WMS&VERSION=1.1.1&REQUEST=GetMap&LAYERS=III_vojenske_mapovani&STYLES=&SRS=EPSG:5514&BBOX=${minX},${minY},${maxX},${maxY}&WIDTH=256&HEIGHT=256&FORMAT=image/jpeg`;
    }
    case "ortofoto-1950": {
      const [minX, minY, maxX, maxY] = tileToEpsg5514Bbox(z, x, y);
      return `https://gis.cenia.cz/mapcache/ortofotomapa_historicka/wms?SERVICE=WMS&VERSION=1.1.1&REQUEST=GetMap&LAYERS=orto&STYLES=&SRS=EPSG:5514&BBOX=${minX},${minY},${maxX},${maxY}&WIDTH=256&HEIGHT=256&FORMAT=image/jpeg`;
    }
    case "ortofoto-2003": {
      const [minX, minY, maxX, maxY] = tileToMercatorBbox(z, x, y);
      return `https://geoportal.cuzk.cz/WMS_ORTOFOTO_ARCHIV/WMService.aspx?SERVICE=WMS&VERSION=1.3.0&REQUEST=GetMap&LAYERS=2003&STYLES=&CRS=EPSG:3857&BBOX=${minX},${minY},${maxX},${maxY}&WIDTH=256&HEIGHT=256&FORMAT=image/jpeg`;
    }
    case "lidar-dmr5g": {
      const [minX, minY, maxX, maxY] = tileToMercatorBbox(z, x, y);
      return `https://ags.cuzk.cz/arcgis2/services/dmr5g/ImageServer/WMSServer?SERVICE=WMS&VERSION=1.3.0&REQUEST=GetMap&LAYERS=dmr5g:GrayscaleHillshade&STYLES=&CRS=EPSG:3857&BBOX=${minX},${minY},${maxX},${maxY}&WIDTH=256&HEIGHT=256&FORMAT=image/png`;
    }
    case "ortofoto-now":
      return `https://ags.cuzk.cz/arcgis1/rest/services/ORTOFOTO_WM/MapServer/tile/${z}/${y}/${x}`;
    case "ztm-now":
      return `https://ags.cuzk.cz/arcgis1/rest/services/ZTM_WM/MapServer/tile/${z}/${y}/${x}`;
    case "esri-satellite":
      return `https://server.arcgisonline.com/ArcGIS/rest/services/World_Imagery/MapServer/tile/${z}/${y}/${x}`;
    case "opentopomap":
      return `https://tile.opentopomap.org/${z}/${x}/${y}.png`;
    default:
      return null;
  }
}

export async function GET(
  _request: Request,
  context: { params: Promise<{ layer: string; z: string; x: string; y: string }> },
) {
  const { layer, z: zStr, x: xStr, y: yStr } = await context.params;
  const z = Number.parseInt(zStr, 10);
  const x = Number.parseInt(xStr, 10);
  const y = Number.parseInt(yStr, 10);

  if (!Number.isFinite(z) || !Number.isFinite(x) || !Number.isFinite(y) || z < 0 || z > 19) {
    return NextResponse.json({ error: "Invalid tile coordinates" }, { status: 400 });
  }

  const upstream = buildUpstreamUrl(layer, z, x, y);
  if (!upstream) {
    return NextResponse.json({ error: "Unknown map layer" }, { status: 404 });
  }

  try {
    const res = await fetch(upstream, {
      headers: { "User-Agent": "PokladySumavy/1.0 (https://poklady-sumavy.vercel.app)" },
      signal: AbortSignal.timeout(8000),
      next: { revalidate: 2592000 },
    });

    if (!res.ok) {
      return new NextResponse(null, { status: 204 });
    }

    const contentType = res.headers.get("content-type") ?? "image/jpeg";
    if (!contentType.startsWith("image/")) {
      return new NextResponse(null, { status: 204 });
    }

    const body = await res.arrayBuffer();
    return new NextResponse(body, {
      status: 200,
      headers: {
        "Content-Type": contentType,
        "Cache-Control": "public, max-age=2592000, s-maxage=2592000, immutable",
        "Access-Control-Allow-Origin": "*",
      },
    });
  } catch {
    return new NextResponse(null, { status: 204 });
  }
}
