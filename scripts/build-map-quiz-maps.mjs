// Builds the Map Quiz maps (public/maps/*.json) from Natural Earth data, which is public domain.
// Needs d3-geo (npm install d3-geo) and these two files from github.com/nvkelso/natural-earth-vector:
//   geojson/ne_50m_admin_0_countries.geojson and geojson/ne_10m_admin_1_states_provinces.geojson
// Usage: node scripts/build-map-quiz-maps.mjs <folder with those files> public/maps
import fs from "node:fs";
import path from "node:path";
import { createRequire } from "node:module";
const require = createRequire(import.meta.url);
let d3;
try { d3 = require("d3-geo"); } catch { d3 = createRequire("/opt/npm-tools/node_modules/")("d3-geo"); }

const [srcDir, outDir] = process.argv.slice(2);
const countries = JSON.parse(fs.readFileSync(path.join(srcDir, "ne_50m_admin_0_countries.geojson"), "utf8")).features;
const states = JSON.parse(fs.readFileSync(path.join(srcDir, "ne_10m_admin_1_states_provinces.geojson"), "utf8")).features;

// ---------- geometry helpers ----------
// Douglas-Peucker on [lon, lat] points; tolerance in degrees.
function simplifyLine(points, tolerance) {
    if (points.length < 3) return points;
    const keep = new Uint8Array(points.length);
    keep[0] = keep[points.length - 1] = 1;
    const stack = [[0, points.length - 1]];
    while (stack.length) {
        const [a, b] = stack.pop();
        const [ax, ay] = points[a], [bx, by] = points[b];
        const dx = bx - ax, dy = by - ay, len = Math.hypot(dx, dy);
        let best = -1, index = -1;
        for (let i = a + 1; i < b; i++) {
            const d = len ? Math.abs(dy * points[i][0] - dx * points[i][1] + bx * ay - by * ax) / len
                : Math.hypot(points[i][0] - ax, points[i][1] - ay);
            if (d > best) { best = d; index = i; }
        }
        if (best > tolerance) { keep[index] = 1; stack.push([a, index], [index, b]); }
    }
    return points.filter((_, i) => keep[i]);
}
// A ring starts and ends at the same point, so split it at the point farthest from the start first.
function simplifyRing(ring, tolerance) {
    const [sx, sy] = ring[0];
    let far = 1, best = -1;
    for (let i = 1; i < ring.length - 1; i++) {
        const d = Math.hypot(ring[i][0] - sx, ring[i][1] - sy);
        if (d > best) { best = d; far = i; }
    }
    const out = [...simplifyLine(ring.slice(0, far + 1), tolerance), ...simplifyLine(ring.slice(far), tolerance).slice(1)];
    return out.length >= 4 ? out : null;
}
function polygonsOf(geometry) {
    return geometry.type === "Polygon" ? [geometry.coordinates] : geometry.coordinates;
}
function simplifyFeature(feature, tolerance) {
    const polygons = [];
    for (const polygon of polygonsOf(feature.geometry)) {
        const outer = simplifyRing(polygon[0], tolerance);
        if (!outer) continue;
        const simple = [outer, ...polygon.slice(1).map(r => simplifyRing(r, tolerance)).filter(Boolean)];
        // A tiny island squashed by simplifying can come out inside out and cover the whole globe: skip it.
        if (d3.geoArea({ type: "Polygon", coordinates: simple }) > 2 * Math.PI) continue;
        polygons.push(simple);
    }
    return { type: "Feature", properties: feature.properties, geometry: { type: "MultiPolygon", coordinates: polygons } };
}
function merge(features) {
    const coordinates = features.flatMap(f => polygonsOf(f.geometry));
    return { type: "Feature", properties: features[0].properties, geometry: { type: "MultiPolygon", coordinates } };
}

// ---------- one map ----------
function buildMap(cfg) {
    const { width, height } = cfg;
    const projection = cfg.projection().fitExtent([[16, 16], [width - 16, height - 16]], { type: "MultiPoint", coordinates: cfg.frame });
    projection.clipExtent([[-4, -4], [width + 4, height + 4]]);
    const geoPath = d3.geoPath(projection).digits(1);
    const minArea = cfg.minArea ?? 3;

    // Drop polygons too small to see, except the largest piece of each place.
    function pathFor(feature) {
        const simple = simplifyFeature(feature, cfg.tolerance);
        const parts = simple.geometry.coordinates
            .map(polygon => ({ polygon, area: geoPath.area({ type: "Polygon", coordinates: polygon }) }));
        const largest = Math.max(0, ...parts.map(p => p.area));
        const kept = parts.filter(p => p.area >= minArea || p.area === largest).map(p => p.polygon);
        const d = geoPath({ type: "MultiPolygon", coordinates: kept });
        return { d: d || "", largest: kept.length ? parts.find(p => p.area === largest).polygon : null };
    }

    const regions = [];
    const used = new Set();
    for (const item of cfg.regions) {
        const feature = item.feature;
        const { d, largest } = pathFor(feature);
        if (!d) throw new Error(`${cfg.name}: ${item.name} is outside the map`);
        let label;
        if (item.labelAt) label = projection(item.labelAt);
        else label = geoPath.centroid({ type: "Polygon", coordinates: largest });
        const [[x0, y0], [x1, y1]] = geoPath.bounds(feature);
        const small = (Math.min(x1, width) - Math.max(x0, 0)) * (Math.min(y1, height) - Math.max(y0, 0)) < cfg.smallArea;
        regions.push({ id: item.id, name: item.name, d, label: label.map(v => Math.round(v * 10) / 10), tap: (small || item.forceTap) && item.forceTap !== false ? (item.tapRadius || cfg.tapRadius) : 0 });
        used.add(feature);
    }
    regions.sort((a, b) => a.name.localeCompare(b.name));

    const neutral = [];
    for (const feature of cfg.neutral || []) {
        const { d } = pathFor(feature);
        if (d) neutral.push({ name: feature.properties.NAME_LONG || feature.properties.NAME, d });
    }
    const background = [];
    for (const feature of cfg.background) {
        if (used.has(feature) || (cfg.neutral || []).includes(feature)) continue;
        const { d } = pathFor(feature);
        if (d) background.push({ name: feature.properties.NAME, d });
    }
    const out = { width, height, regions, neutral, background };
    fs.writeFileSync(path.join(outDir, `${cfg.name}.json`), JSON.stringify(out));
    console.log(cfg.name.padEnd(14), String(regions.length).padStart(3), "regions",
        String(Math.round(fs.statSync(path.join(outDir, `${cfg.name}.json`)).size / 1024)).padStart(4), "KB",
        regions.filter(r => r.tap).map(r => r.name).join(", "));
}

// ---------- countries by ISO code ----------
const SOVEREIGN = new Set(["Sovereign country", "Sovereignty", "Country", "Disputed"]);
function country(iso) {
    const found = countries.filter(f => f.properties.ISO_A2_EH === iso.toUpperCase() && SOVEREIGN.has(f.properties.TYPE));
    if (found.length !== 1) throw new Error(`Country ${iso}: found ${found.length}`);
    return found[0];
}
function byName(name) {
    const f = countries.find(x => x.properties.NAME === name);
    if (!f) throw new Error(`No feature named ${name}`);
    return f;
}
const DISPLAY = {
    "Bosnia and Herz.": "Bosnia and Herzegovina", "Dem. Rep. Congo": "Dem. Rep. Congo", "Dominican Rep.": "Dominican Republic",
    "United States of America": "United States", "Marshall Is.": "Marshall Islands", "Solomon Is.": "Solomon Islands",
    "Central African Rep.": "Central African Rep."
};
function regionsFor(isoCodes, overrides = {}) {
    return isoCodes.map(iso => {
        const feature = overrides[iso]?.feature || country(iso);
        const name = DISPLAY[feature.properties.NAME] || feature.properties.NAME;
        return { id: iso, name, feature, labelAt: overrides[iso]?.labelAt, forceTap: overrides[iso]?.tap, tapRadius: overrides[iso]?.tapRadius };
    });
}

const conic = (rotate, parallels) => () => d3.geoConicEqualArea().rotate(rotate).parallels(parallels);
const azimuthal = (rotate) => () => d3.geoAzimuthalEqualArea().rotate(rotate).clipAngle(100);
const mercator = (rotate = [0, 0]) => () => d3.geoMercator().rotate(rotate);

// ---------- Nigeria ----------
{
    const ng = states.filter(f => f.properties.adm0_a3 === "NGA");
    const fix = { "Federal Capital Territory": "FCT", Nassarawa: "Nasarawa" };
    const regions = ng.map(f => {
        const name = fix[f.properties.name] || f.properties.name;
        // Lagos's centre falls on the lagoon, so its label sits on the mainland near Ikeja.
        const labelAt = name === "Lagos" ? [3.35, 6.62] : undefined;
        return { id: name.toLowerCase().replace(/[^a-z]+/g, "-"), name, feature: f, labelAt };
    });
    const [[lon0, lat0], [lon1, lat1]] = d3.geoBounds({ type: "FeatureCollection", features: ng });
    buildMap({
        name: "nigeria", width: 1000, height: 820, projection: mercator(), frame: [[lon0, lat0], [lon1, lat1]],
        tolerance: 0.006, minArea: 4, smallArea: 2600, tapRadius: 18, regions,
        background: ["BEN", "NER", "TCD", "CMR"].map(a3 => countries.find(f => f.properties.ADM0_A3 === a3))
    });
}

// ---------- Africa ----------
{
    const africa = countries.filter(f => f.properties.CONTINENT === "Africa");
    const ids = ["dz", "ao", "bj", "bw", "bf", "bi", "cm", "cf", "td", "cg", "ci", "cd", "dj", "eg", "gq", "er", "sz", "et", "ga", "gm",
        "gh", "gn", "gw", "ke", "ls", "lr", "ly", "mg", "mw", "ml", "mr", "ma", "mz", "na", "ne", "ng", "rw", "ss", "sn", "sl",
        "so", "za", "sd", "tz", "tg", "tn", "ug", "zm", "zw"];
    const somalia = merge([country("so"), byName("Somaliland")]);
    buildMap({
        name: "africa", width: 1000, height: 1040, projection: mercator(), frame: [[-17.6, -35], [51.5, 37.6]],
        tolerance: 0.04, minArea: 3, smallArea: 900, tapRadius: 16,
        regions: regionsFor(ids, { so: { feature: somalia } }),
        neutral: [byName("W. Sahara"), country("cv"), country("km"), country("st")],
        background: countries.filter(f => !africa.includes(f))
    });
}

// ---------- Europe ----------
{
    const ids = ["al", "ad", "at", "by", "be", "ba", "bg", "hr", "cz", "dk", "ee", "fi", "fr", "de", "gr", "hu", "is", "ie", "it", "lv",
        "li", "lt", "lu", "mt", "md", "me", "nl", "mk", "no", "pl", "pt", "ro", "ru", "rs", "sk", "si", "es", "se", "ch", "ua", "gb"];
    buildMap({
        name: "europe", width: 1000, height: 900, projection: azimuthal([-14, -53]),
        frame: [[-24, 63], [-10, 35.5], [28, 34.8], [42, 40], [45, 66], [28, 71.2], [8, 71]],
        tolerance: 0.025, minArea: 2, smallArea: 500, tapRadius: 13,
        regions: regionsFor(ids, { ru: { labelAt: [42, 58] }, fr: { labelAt: [2.4, 46.6] }, no: { labelAt: [9.5, 61.5] } }),
        neutral: [country("xk"), byName("Monaco"), byName("San Marino"), byName("Vatican")],
        background: countries.filter(f => f.properties.CONTINENT !== "Antarctica")
    });
}

// ---------- Asia ----------
{
    const ids = ["af", "am", "az", "bh", "bd", "bt", "bn", "kh", "cn", "cy", "ge", "in", "id", "ir", "iq", "il", "jp", "jo", "kz", "kw",
        "kg", "la", "lb", "my", "mn", "mm", "np", "kp", "om", "pk", "ph", "qa", "ru", "sa", "sg", "kr", "lk", "sy", "tj", "th",
        "tl", "tr", "tm", "ae", "uz", "vn", "ye"];
    buildMap({
        name: "asia", width: 1000, height: 860, projection: azimuthal([-88, -32]),
        frame: [[26, 37], [34, 12], [52, 12], [95, -11], [141, -10], [146, 44], [132, 56], [90, 60], [50, 55]],
        tolerance: 0.05, minArea: 2, smallArea: 500, tapRadius: 13,
        regions: regionsFor(ids, {
            ru: { labelAt: [96, 58] }, vn: { labelAt: [106.4, 20.7] }, my: { labelAt: [102, 4.2] },
            // Bahrain and Qatar are very close: a smaller circle for Bahrain keeps Qatar tappable.
            qa: { tap: false, labelAt: [51.25, 25.0] }, bh: { labelAt: [50.5, 26.2], tapRadius: 8 }
        }),
        neutral: [byName("Taiwan"), byName("Palestine"), byName("N. Cyprus"), byName("Hong Kong"), byName("Macao")],
        background: countries.filter(f => f.properties.CONTINENT !== "Antarctica")
    });
}

// ---------- North America ----------
{
    const ids = ["bs", "bz", "ca", "cr", "cu", "do", "sv", "gt", "ht", "hn", "jm", "mx", "ni", "pa", "tt", "us"];
    buildMap({
        name: "north-america", width: 1000, height: 1000, projection: conic([100, 0], [20, 60]),
        frame: [[-168, 66], [-125, 49], [-110, 21], [-80, 7.5], [-60, 10.5], [-52, 47], [-62, 70], [-95, 80], [-140, 70]],
        tolerance: 0.06, minArea: 2, smallArea: 450, tapRadius: 13,
        regions: regionsFor(ids, { us: { labelAt: [-99, 39] }, ca: { labelAt: [-106, 57] } }),
        neutral: ["AG", "BB", "DM", "GD", "KN", "LC", "VC"].map(iso => country(iso)).concat([byName("Greenland"), byName("Puerto Rico")]),
        background: countries.filter(f => f.properties.CONTINENT !== "Antarctica")
    });
}

// ---------- South America ----------
{
    const ids = ["ar", "bo", "br", "cl", "co", "ec", "gy", "py", "pe", "sr", "uy", "ve"];
    buildMap({
        name: "south-america", width: 860, height: 1040, projection: mercator(),
        frame: [[-81.5, 12.6], [-34.7, -5], [-68, -55.5], [-76, -20]],
        tolerance: 0.04, minArea: 2, smallArea: 500, tapRadius: 13,
        regions: regionsFor(ids, { cl: { labelAt: [-71, -30] } }),
        neutral: [byName("Falkland Is.")],
        background: countries.filter(f => f.properties.CONTINENT !== "Antarctica")
    });
}

// ---------- Australia & Oceania ----------
{
    const ids = ["au", "nz", "pg", "fj", "sb", "vu", "ws", "to", "ki", "mh", "fm", "pw"];
    buildMap({
        name: "oceania", width: 1000, height: 760, projection: mercator([-165, 0]),
        frame: [[112, -47.5], [-152, -47.5], [-152, 12], [112, 12]],
        tolerance: 0.03, minArea: 1, smallArea: 700, tapRadius: 14,
        regions: regionsFor(ids, {
            ki: { labelAt: [173, 1.4], tap: true }, fm: { labelAt: [158.2, 6.9], tap: true },
            mh: { labelAt: [171.2, 7.1], tap: true }, pw: { labelAt: [134.5, 7.4], tap: true },
            fj: { tap: true }, vu: { tap: true }
        }),
        neutral: [byName("Nauru"), byName("Tuvalu"), byName("New Caledonia")],
        background: countries.filter(f => f.properties.CONTINENT !== "Antarctica")
    });
}
