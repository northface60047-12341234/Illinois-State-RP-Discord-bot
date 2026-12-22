// Helpers for the /erlc player command + its buttons.
// Uses the ER:LC (PRC) v2 API, which is the one that returns player locations and vehicles.
const axios = require('axios');
const path = require('node:path');
const fs = require('node:fs');
const { ERLC_SERVER_TOKEN } = require('./ErlcApi');

const API_V2 = 'https://api.erlc.gg/v2';
const SERVER_KEY = process.env.ERLC_SERVER_KEY || ERLC_SERVER_TOKEN;

// ---- Map settings -------------------------------------------------------
// Drop the ER:LC map image at assets/erlc-map.png (any size, square-ish works best).
// MAP_BOUNDS are the in-game X/Z coordinates that sit at the map image's edges.
// !! PLACEHOLDER VALUES - calibrate these so the dot lands in the right place !!
// To calibrate: compare the footer "X | Z | Dot: % across, % down" against the
// real position in-game for two different players and solve for min/max.
const MAP_PATH = path.join(__dirname, '..', 'assets', 'erlc-map.png');
// If the file above doesn't exist, the bot downloads it from here once and saves it.
const MAP_URL = 'https://erlc.gg/images/ERLC_Map.png';
const MAP_BOUNDS = { minX: 91, maxX: 5091, minZ: 226, maxZ: 5226 };
// -------------------------------------------------------------------------

const http = axios.create({
    baseURL: API_V2,
    headers: { 'server-key': SERVER_KEY },
    timeout: 10000,
});

function splitPlayer(raw = '') {
    const i = raw.lastIndexOf(':');
    return i === -1 ? { name: raw, id: null } : { name: raw.slice(0, i), id: raw.slice(i + 1) };
}

function apiError(err) {
    const code = err.response?.data?.code;
    if (code === 3002 || err.response?.status === 422) return 'The ER:LC server is offline (no players in it).';
    if (code === 2002) return 'The ER:LC server key is invalid.';
    if (err.response?.status === 429) return 'The ER:LC API is rate limited right now - try again in a few seconds.';
    return err.response?.data?.message || err.message || 'Unknown ER:LC API error.';
}

// Returns { player, vehicles } or throws an Error with a readable message.
async function findPlayer({ name, id }) {
    let data;
    try {
        ({ data } = await http.get('/server', { params: { Players: true, Vehicles: true } }));
    } catch (err) {
        throw new Error(apiError(err));
    }

    const players = (data?.Players || []).map(p => ({ ...p, ...splitPlayer(p.Player) }));
    let player = null;

    if (id) {
        player = players.find(p => String(p.id) === String(id));
    } else {
        const q = name.toLowerCase();
        player =
            players.find(p => p.name.toLowerCase() === q) ||
            (() => {
                const partial = players.filter(p => p.name.toLowerCase().startsWith(q));
                return partial.length === 1 ? partial[0] : null;
            })();
    }
    if (!player) return { player: null, vehicles: [] };

    const vehicles = (data?.Vehicles || []).filter(
        v => (v.Owner || '').toLowerCase() === player.name.toLowerCase()
    );
    return { player, vehicles };
}

async function runCommand(command) {
    try {
        await http.post('/server/command', { command });
    } catch (err) {
        throw new Error(apiError(err));
    }
}

function mapPercent(x, z) {
    const { minX, maxX, minZ, maxZ } = MAP_BOUNDS;
    const px = Math.min(1, Math.max(0, (x - minX) / (maxX - minX)));
    const pz = Math.min(1, Math.max(0, (z - minZ) / (maxZ - minZ)));
    return { px, pz };
}

// Makes sure the map image exists on disk, downloading it on first use. Returns true/false.
async function ensureMap() {
    if (fs.existsSync(MAP_PATH)) return true;
    try {
        const res = await axios.get(MAP_URL, { responseType: 'arraybuffer', timeout: 15000 });
        fs.mkdirSync(path.dirname(MAP_PATH), { recursive: true });
        fs.writeFileSync(MAP_PATH, Buffer.from(res.data));
        return true;
    } catch (err) {
        console.error('[erlc] Could not download map image:', err.message);
        return false;
    }
}

// Draws the player's dot + name tag on the map. Returns a PNG Buffer.
async function renderMap(player) {
    const { createCanvas, loadImage } = require('@napi-rs/canvas');
    const img = await loadImage(MAP_PATH);
    const canvas = createCanvas(img.width, img.height);
    const ctx = canvas.getContext('2d');
    ctx.drawImage(img, 0, 0);

    const x = player.Location?.LocationX;
    const z = player.Location?.LocationZ;
    const { px, pz } = mapPercent(x, z);
    const cx = px * img.width;
    const cy = pz * img.height;

    const scale = img.width / 1000;
    ctx.beginPath();
    ctx.arc(cx, cy, 7 * scale, 0, Math.PI * 2);
    ctx.fillStyle = '#2ecc71';
    ctx.fill();
    ctx.lineWidth = 2 * scale;
    ctx.strokeStyle = '#ffffff';
    ctx.stroke();

    const label = player.name;
    ctx.font = `bold ${16 * scale}px sans-serif`;
    const w = ctx.measureText(label).width + 12 * scale;
    const h = 24 * scale;
    const lx = Math.min(Math.max(cx - w / 2, 4), img.width - w - 4);
    const ly = Math.max(cy - 14 * scale - h, 4);
    ctx.fillStyle = 'rgba(0,0,0,0.75)';
    ctx.fillRect(lx, ly, w, h);
    ctx.fillStyle = '#ffffff';
    ctx.textBaseline = 'middle';
    ctx.fillText(label, lx + 6 * scale, ly + h / 2);

    return { buffer: canvas.toBuffer('image/png'), px, pz, x, z };
}

module.exports = { findPlayer, runCommand, renderMap, ensureMap, splitPlayer };