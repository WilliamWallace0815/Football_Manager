/* Fußballmanager – Online-Saison über PeerJS (WebRTC).
   Der Gastgeber rechnet das ganze Spiel. Mitspieler bekommen nur, was sie sehen dürfen:
   ihre eigenen Fragen und den öffentlichen Spielstand. Verdeckte Karten des Gegners werden
   vor dem Senden neu gemischt (wie bei der Vorausschau der KI), der Zufallsgenerator wird nicht verschickt. */
self.FM_ONLINE = function (C) {
"use strict";
const { FM, FS, T, L, esc, rnd32, speichernLS, lesenLS, loeschenLS, ser, deser, STAERKE } = C;
const B = () => FM.BALLER;
const PING_MS = 4000, TOT_MS = 15000;

let rolle = null;     // null | "host" | "gast"
// ---------------------------------------------------------------- gemeinsame Hilfen
function peerOptionen() {
  const p = new URLSearchParams(location.search);
  const o = { debug: 1 };
  if (p.get("peerhost")) {
    o.host = p.get("peerhost"); o.port = +(p.get("peerport") || 9000); o.path = p.get("peerpath") || "/";
    o.secure = p.get("peersecure") === "1"; o.config = { iceServers: [] };
  }
  return o;
}
function linkFuer(raum) {
  const p = new URLSearchParams(location.search); p.delete("raum"); p.set("raum", raum);
  return location.origin + location.pathname + "?" + p.toString();
}
const neueId = () => "fm-" + Array.from({ length: 10 }, () => "abcdefghijkmnpqrstuvwxyz23456789"[rnd32() % 32]).join("");
const shuffle = a => { for (let i = a.length - 1; i > 0; i--) { const j = rnd32() % (i + 1); [a[i], a[j]] = [a[j], a[i]]; } return a; };
const g = () => C.get();
// Nachrichten gehen als Text (JSON) über den Datenkanal. Große Nachrichten werden in Stücke geteilt,
// weil Browser (vor allem Safari) nur begrenzt große Einzelnachrichten verschicken.
const STUECK = 12000;
let nachrichtNr = 0;
function sicherSenden(conn, msg) {
  try {
    if (!conn || !conn.open) return;
    const s = JSON.stringify(msg);
    if (s.length <= STUECK) { conn.send("1" + s); return; }
    const id = (++nachrichtNr).toString(36) + "x" + rnd32().toString(36), n = Math.ceil(s.length / STUECK);
    for (let i = 0; i < n; i++) conn.send("2" + id + "|" + i + "|" + n + "|" + s.slice(i * STUECK, (i + 1) * STUECK));
  } catch (e) { console.warn("senden", e); }
}
const puffer = new WeakMap();
function empfangen(conn, roh, weiter) {
  if (typeof roh !== "string") { if (roh && typeof roh === "object") weiter(roh); return; }
  if (roh[0] === "1") { try { weiter(JSON.parse(roh.slice(1))); } catch (e) { console.warn("empfangen", e); } return; }
  if (roh[0] !== "2") return;
  const teile = roh.slice(1).split("|", 3), kopf = teile.join("|").length + 2;
  const [id, i, n] = [teile[0], +teile[1], +teile[2]];
  let p = puffer.get(conn); if (!p) { p = new Map(); puffer.set(conn, p); }
  let e = p.get(id); if (!e) { e = { n, stuecke: [], da: 0 }; p.set(id, e); }
  if (e.stuecke[i] === undefined) { e.stuecke[i] = roh.slice(kopf); e.da++; }
  if (e.da === e.n) { p.delete(id); try { weiter(JSON.parse(e.stuecke.join(""))); } catch (x) { console.warn("empfangen", x); } }
}
// ---------------------------------------------------------------- Ersatzweg über einen öffentlichen Nachrichtenserver (MQTT)
// Klappt die direkte Verbindung zwischen den Browsern nicht (z. B. weil das WLAN Geräte voneinander abschirmt),
// laufen die Nachrichten über einen kostenlosen öffentlichen MQTT-Server. Ein Konto ist nicht nötig.
const RELAIS = (() => { const p = new URLSearchParams(location.search); return p.get("relais") ? [p.get("relais")] : ["wss://broker.hivemq.com:8884/mqtt", "wss://broker.emqx.io:8084/mqtt", "wss://test.mosquitto.org:8081/mqtt"]; })();
const NUR_RELAIS = new URLSearchParams(location.search).get("nurrelais") === "1";
const thema = raum => "fm-brettspiel/v1/" + raum;
function relaisVerbinden(fertig, i) {
  i = i || 0;
  if (typeof mqtt === "undefined") return;
  const url = RELAIS[i % RELAIS.length];
  const client = mqtt.connect(url, { clientId: "fm" + rnd32().toString(36) + rnd32().toString(36), clean: true, reconnectPeriod: 3000, connectTimeout: 8000, keepalive: 30 });
  let ok = false;
  client.on("connect", () => { if (!ok) { ok = true; fertig(client, url); } });
  client.on("error", e => console.warn("relais", url, e && e.message));
  setTimeout(() => { if (!ok) { try { client.end(true); } catch (e) {} relaisVerbinden(fertig, i + 1); } }, 9000);
}
function relaisConn(client, ziel, vorsatz) {
  return { open: true, relais: true, peerConnection: null, send(str) { if (this.open) client.publish(ziel, vorsatz + str, { qos: 0 }); }, close() { this.open = false; }, on() {} };
}
function iceZustand(conn) { try { return conn.peerConnection ? conn.peerConnection.iceConnectionState : ""; } catch (e) { return ""; } }

// ================================================================ Gastgeber
const H = {
  peer: null, raum: null, status: "zu", fehler: "",
  gaeste: new Map(),   // cid -> {cid, name, conn, zuletzt}
  sitze: {},           // Vereinsname -> cid (nur Mitspieler)
  ersetzt: new Set(),  // Vereinsnamen, die jetzt die KI spielt
  offen: new Map(),    // id -> {cid, res, fallback}
  letzte: new Map(),   // cid -> letzte Nachricht (zum erneuten Senden nach Verbindungsabbruch)
  relais: null, relaisConns: new Map(), zaehler: 0, versuche: 0, offeneVerb: 0, letzterVersuch: 0, laeuft: false, timer: null, weiter: [], fortsetzung: null
};
let osetup = lesenLS("fm_osetup") || { name: "Mein Verein", gegner: [] };
C.vereineUmstellen(osetup);

function hostOeffnen(raum) {
  hostSchliessen();
  rolle = "host"; H.raum = raum; H.status = "oeffnet"; H.fehler = "";
  const versuch = n => {
    const peer = new Peer(raum, peerOptionen());
    H.peer = peer;
    peer.on("open", () => { H.status = "offen"; C.render(); });
    peer.on("connection", conn => {
      H.versuche++; H.letzterVersuch = Date.now(); C.render();
      conn.on("open", () => { H.offeneVerb++; C.render(); });
      conn.on("data", d => empfangen(conn, d, x => hostEmpfang(conn, x)));
      conn.on("close", () => hostTrennung(conn));
      conn.on("error", () => hostTrennung(conn));
    });
    peer.on("disconnected", () => { if (!peer.destroyed) setTimeout(() => { try { peer.reconnect(); } catch (e) {} }, 1500); });
    peer.on("error", err => {
      console.warn("peer", err.type, err);
      if (err.type === "unavailable-id" && n < 12) { peer.destroy(); H.status = "oeffnet"; H.fehler = L("Der Raum ist noch belegt, neuer Versuch …", "The room is still taken, trying again …"); C.render(); setTimeout(() => versuch(n + 1), 5000); return; }
      if (["network", "server-error", "socket-error", "socket-closed"].includes(err.type)) { H.fehler = L("Keine Verbindung zum Vermittlungsserver. Neuer Versuch …", "No connection to the signalling server. Trying again …"); C.render(); return; }
      if (err.type === "browser-incompatible") { H.status = "fehler"; H.fehler = L("Dieser Browser kann kein WebRTC.", "This browser does not support WebRTC."); C.render(); }
    });
  };
  if (!NUR_RELAIS) versuch(0);
  // Ersatzweg immer mit öffnen
  const raumJetzt = raum;
  relaisVerbinden(client => {
    if (H.raum !== raumJetzt || rolle !== "host") { client.end(true); return; }
    H.relais = client;
    client.subscribe(thema(raum) + "/h");
    client.on("message", (topic, buf) => {
      const str = buf.toString(), k = str.indexOf("\n"); if (k < 1) return;
      const cid = str.slice(0, k);
      let c = H.relaisConns.get(cid);
      if (!c || !c.open) { c = relaisConn(client, thema(raum) + "/g/" + cid, ""); H.relaisConns.set(cid, c); H.versuche++; H.offeneVerb++; }
      empfangen(c, str.slice(k + 1), x => hostEmpfang(c, x));
    });
    if (H.status !== "offen") { H.status = "offen"; H.fehler = ""; }
    C.render();
  });
  clearInterval(H.timer);
  H.timer = setInterval(() => {
    const jetzt = Date.now();
    for (const x of H.gaeste.values()) {
      if (x.conn && x.conn.open) sicherSenden(x.conn, { typ: "ping" });
      if (x.conn && jetzt - x.zuletzt > TOT_MS) { try { x.conn.close(); } catch (e) {} x.conn = null; C.render(); }
    }
  }, PING_MS);
}
function hostSchliessen() {
  clearInterval(H.timer);
  if (H.peer) { try { H.peer.destroy(); } catch (e) {} }
  if (H.relais) { try { H.relais.end(true); } catch (e) {} }
  H.relais = null; H.relaisConns = new Map();
  H.peer = null; H.status = "zu"; H.gaeste = new Map(); H.sitze = {}; H.ersetzt = new Set(); H.offen = new Map(); H.letzte = new Map(); H.laeuft = false; H.weiter = [];
}
const onlineGaeste = () => [...H.gaeste.values()].filter(x => x.conn && x.conn.open);
const gastVonConn = conn => [...H.gaeste.values()].find(x => x.conn === conn);
function hostTrennung(conn) { const x = gastVonConn(conn); if (x) { x.conn = null; C.render(); if (!H.laeuft) lobbySenden(); } }
function eindeutig(name, cid) {
  name = String(name || "").trim().slice(0, 30) || L("Mitspieler", "Friend");
  const belegt = new Set([osetup.name, ...osetup.gegner.map(x => x.name), ...[...H.gaeste.values()].filter(x => x.cid !== cid).map(x => x.name)]);
  let n = name, k = 2; while (belegt.has(n)) n = name + " " + k++;
  return n;
}
function hostEmpfang(conn, d) {
  if (!d || typeof d !== "object") return;
  let x = gastVonConn(conn);
  if (x) x.zuletzt = Date.now();
  if (d.typ === "ping") return;
  if (d.typ === "hallo") {
    const cid = String(d.cid || "").slice(0, 40); if (!cid) return;
    if (H.laeuft) {
      let gast = H.gaeste.get(cid);
      if (!gast) {   // neues Gerät oder gelöschter Speicher: freien Platz mit gleichem Namen übernehmen
        const alt = [...H.gaeste.values()].find(y => y.name === d.name && !(y.conn && y.conn.open) && H.sitze[y.name] === y.cid);
        if (alt) { H.gaeste.delete(alt.cid); alt.cid = cid; H.sitze[alt.name] = cid; H.gaeste.set(cid, alt); if (H.letzte.has(alt.cid)) H.letzte.set(cid, H.letzte.get(alt.cid)); gast = alt; }
      }
      if (!gast || H.ersetzt.has(gast.name)) { sicherSenden(conn, { typ: "abgelehnt", grund: gast ? "ersetzt" : "laeuft" }); setTimeout(() => conn.close(), 500); return; }
      if (gast.conn && gast.conn !== conn) { try { gast.conn.close(); } catch (e) {} }
      gast.conn = conn; gast.zuletzt = Date.now();
      sicherSenden(conn, { typ: "willkommen", name: gast.name, raum: H.raum });
      const l = H.letzte.get(cid); if (l) sicherSenden(conn, l);
      C.render(); return;
    }
    let gast = H.gaeste.get(cid);
    if (!gast && H.gaeste.size + osetup.gegner.length + 1 >= 6) { sicherSenden(conn, { typ: "abgelehnt", grund: "voll" }); setTimeout(() => conn.close(), 500); return; }
    if (!gast) { gast = { cid, name: "", conn, zuletzt: Date.now() }; H.gaeste.set(cid, gast); }
    if (gast.conn && gast.conn !== conn) { try { gast.conn.close(); } catch (e) {} }
    gast.conn = conn; gast.zuletzt = Date.now(); gast.name = eindeutig(d.name, cid);
    sicherSenden(conn, { typ: "willkommen", name: gast.name, raum: H.raum });
    lobbySenden(); C.render(); return;
  }
  if (!x) return;
  if (d.typ === "antwort" || d.typ === "weiter") {
    const o = H.offen.get(d.id);
    if (!o || o.cid !== x.cid) return;
    H.offen.delete(d.id);
    o.res(o.pruefen ? o.pruefen(d.a) : d.a);
  }
}
function lobbySenden() {
  const msg = { typ: "lobby", host: osetup.name, spieler: [...H.gaeste.values()].map(x => ({ name: x.name, online: !!(x.conn && x.conn.open) })), kis: osetup.gegner.map(x => x.name), variante: C.varianteVon(osetup) };
  for (const x of H.gaeste.values()) sicherSenden(x.conn, Object.assign({ du: x.name }, msg));
}
function senden(cid, msg) {
  H.letzte.set(cid, msg);
  const x = H.gaeste.get(cid); if (x) sicherSenden(x.conn, msg);
}
// Frage an einen Mitspieler; fallback liefert die Antwort, falls der Verein an die KI geht
function frage(cid, msg, fallback, pruefen) {
  return new Promise(res => {
    const id = ++H.zaehler; msg.id = id;
    H.offen.set(id, { cid, res, fallback, pruefen });
    senden(cid, msg);
  });
}
// --- Was ein Mitspieler sehen darf
function lageFuerGast() {
  const { sp } = g();
  const d = FS.lageSpeichern(sp);
  d.rngState = rnd32();
  d.teams.forEach(t => { if (t.kiRng !== null) t.kiRng = rnd32(); });
  d.stapel = shuffle(d.stapel.slice()); d.skill_stapel = shuffle(d.skill_stapel.slice());
  return d;
}
function mZustand(s) {
  const { m } = g();
  const k = m.kopie(new FM.RNG(rnd32()), [null, null]);
  k.determinisieren(s);
  const d = FM.speichern(k);
  d.rngState = rnd32(); d.neue_sperren = m.neue_sperren;
  return d;
}
const cidVon = t => (t ? H.sitze[t.name] : undefined);
const istFern = t => rolle === "host" && H.laeuft && !!t && cidVon(t) !== undefined && !H.ersetzt.has(t.name);
function anAlleAusser(ausser, baue) { for (const [name, cid] of Object.entries(H.sitze)) if (name !== ausser && !H.ersetzt.has(name)) senden(cid, baue(name)); }

// --- Saison
function fallbackSaison(q) {
  if (q.art === "aufstellung") return () => FM.kiAufstellung(q.t.kader.filter(b => !q.t.gesperrt.includes(b.id)));
  if (q.art === "matchen") return () => false;
  if (q.art === "sponsor") return () => "fix";
  if (q.art === "rundenende") return () => true;
  return () => null;
}
function pruefeSaison(q) {
  const { sp } = g();
  return a => {
    a = deser(a, sp.teams);
    if (q.art === "aufstellung") {
      const erlaubt = q.t.kader.filter(b => !q.t.gesperrt.includes(b.id));
      if (!Array.isArray(a) || !a.length || a.length > FM.AN.HAND_MAX_BALLER || a.some(b => !erlaubt.includes(b)) || new Set(a).size !== a.length) return FM.kiAufstellung(erlaubt);
    }
    if (q.art === "sofort" && a !== null && typeof a !== "number") return null;
    if (q.art === "voll" && !(a && q.t.kader.includes(a))) return null;
    if (q.art === "aktion" && a !== null && !Array.isArray(a) && !(a && a.kuendigen && q.t.kader.includes(a.kuendigen))) return null;
    return a;
  };
}
function saisonFrage(q) {
  const t = q.t, cid = cidVon(t), { sp } = g();
  const lage = lageFuerGast();
  anAlleAusser(t.name, () => ({ typ: "saison", state: lage, warten: { wer: t.name, was: q.art } }));
  return frage(cid, { typ: "saison", state: lage, du: t.name, q: ser(q, sp.teams) }, fallbackSaison(q), pruefeSaison(q));
}
function alleWarten(wer, was) {
  if (rolle !== "host" || !H.laeuft) return;
  const lage = lageFuerGast();
  anAlleAusser(null, () => ({ typ: "saison", state: lage, warten: { wer, was } }));
}
async function alleBestaetigen(q) {
  if (rolle !== "host" || !H.laeuft) return C.sFrage(q);
  const { sp } = g();
  const lage = lageFuerGast();
  const offen = new Set(Object.keys(H.sitze).filter(n => !H.ersetzt.has(n)));
  offen.add(g().meinVerein);
  const aktualisieren = () => { const u = g().ui; if (u.seite === "sRunde" && !u.sAntwort) { u.wartenAuf = [...offen]; C.render(); } };
  const lokal = new Promise(res => C.frageZeigen(q, a => { offen.delete(g().meinVerein); const u = g().ui; u.sAntwort = null; u.wartenAuf = [...offen]; C.render(); res(a); }));
  const fern = Object.entries(H.sitze).filter(([n]) => !H.ersetzt.has(n)).map(([n, cid]) =>
    frage(cid, { typ: "saison", state: lage, du: n, q: ser(q, sp.teams) }, () => true).then(() => { offen.delete(n); aktualisieren(); }));
  await Promise.all([lokal, ...fern]);
  return true;
}
function saisonEnde() { if (rolle !== "host") return; const lage = lageFuerGast(); anAlleAusser(null, () => ({ typ: "ende", state: lage })); H.letzte.clear(); }
function speichern() {
  const { sp, meinVerein } = g();
  speichernLS("fm_online", { state: FS.speichern(sp), raum: H.raum, sitze: H.sitze, ersetzt: [...H.ersetzt], meinVerein, gaeste: [...H.gaeste.values()].map(x => ({ cid: x.cid, name: x.name })) });
}

// --- Match
function matchNachricht(s, phase, extra) {
  const { m, log, ui } = g();
  return Object.assign({ typ: "match", s, phase, mstate: mZustand(s), aktuell: ser(m.aktuell), log: ser(log), letztes: ser(ui.letztes), vorDuell: ui.vorDuell,
    gegnerMensch: !!m.teams[1 - s].mensch, kiLabel: m.teams[1 - s].staerkeName || "" }, extra || {});
}
function zuschauer() {
  const { m } = g(); const drin = new Set(m.teams.map(t => t.name));
  return Object.entries(H.sitze).filter(([n]) => !drin.has(n) && !H.ersetzt.has(n));
}
function zuschauenSenden() {
  const { m, log } = g();
  const z = zuschauer(); if (!z.length) return;
  const msg = { typ: "zuschauen", state: lageFuerGast(), namen: m.teams.map(t => t.name), tore: m.tore.slice(), pos: m.pos, duelle: m.duelle, halb: m.halbzeiten === 2 ? m.halb : 0, log: ser(log.slice(0, 40)), ende: m.vorbei() };
  for (const [, cid] of z) senden(cid, msg);
}
function matchStart() { if (rolle === "host" && H.laeuft) zuschauenSenden(); }
function matchWarten(req) {
  if (rolle !== "host" || !H.laeuft) return;
  const { m, fernSeiten } = g();
  for (const s of fernSeiten) if (s !== req.s) senden(cidVon(m.teams[s]), matchNachricht(s, "warten", { wartenReq: { art: req.art, zuerst: req.zuerst } }));
}
function matchFrage(req, lokal) {
  const { m, ui } = g();
  if (lokal) { ui.phase = "kidenkt"; ui.kiReq = req; ui.grund = null; ui.grundTaktik = null; C.render(); }
  matchWarten(req);
  const s = req.s;
  return frage(cidVon(m.teams[s]), matchNachricht(s, "frage", { req: ser(req) }), () => C.kiAntwort(req, false), a => {
    a = deser(a);
    const { m: mm } = g();
    if (req.art === "legen") { const z = { baller: (a && a.baller || []).filter(Boolean), liegen: a && a.liegen || null, skill: a && a.skill || null }; if (a && a.linie && mm.letzte[s].includes(a.linie)) z.linie = a.linie; return mm.zug_ok(s, z) ? z : FM.faustregel(s, mm, req.info); }
    if (req.art === "hzkader") return mm.hzkader_ok(s, a) ? a : FM.antwortFaust(mm, req);
    if (req.art === "halbzeit") return mm.halbzeit_ok(s, a) ? a : FM.antwortFaust(mm, req);
    if (req.art === "taktik") return req.opts.includes(a) ? a : null;
    if (req.art === "abwerfen") return mm.hand_b[s].includes(a) ? a : FM.antwortFaust(mm, req);
    if (req.art === "zurueck") return mm.letzte[s].includes(a) ? a : FM.antwortFaust(mm, req);
    if (req.art === "aufnehmen") return mm.bank[s].includes(a) ? a : FM.antwortFaust(mm, req);
    return a;
  });
}
function matchErgebnis(vorbei) {
  if (rolle !== "host" || !H.laeuft) return;
  const { m, fernSeiten } = g();
  H.weiter = [...fernSeiten].map(s => frage(cidVon(m.teams[s]), matchNachricht(s, vorbei ? "ende" : "ergebnis"), () => true));
  zuschauenSenden();
}
function matchWeiter() { const w = H.weiter; H.weiter = []; return Promise.all(w); }

// --- Verein an die KI geben (wenn ein Mitspieler nicht wiederkommt)
function ersetzen(name) {
  const { sp, m, fernSeiten } = g();
  const t = sp.teams.find(x => x.name === name); if (!t || !H.sitze[name]) return;
  const cid = H.sitze[name];
  H.ersetzt.add(name);
  t.mensch = false; t.ki = new FS.KI("Ausgewogen", "fix", new FM.RNG(rnd32())); t.matchki = STAERKE.stark.cfg; t.staerkeName = "stark";
  if (m) { const s = m.teams.indexOf(t); if (s >= 0) { fernSeiten.delete(s); m.ki[s] = STAERKE.stark.cfg; } }
  for (const [id, o] of [...H.offen]) if (o.cid === cid) { H.offen.delete(id); o.res(o.fallback()); }
  const x = H.gaeste.get(cid); if (x) { sicherSenden(x.conn, { typ: "abgelehnt", grund: "ersetzt" }); }
  C.render();
}

// ================================================================ Mitspieler (Gast)
const G = { peer: null, conn: null, raum: null, cid: null, name: "", status: "zu", fehler: "", lobby: null, aktId: null, zuletzt: 0, timer: null, versuch: null, beendet: false };
function gastDaten(raum) { return lesenLS("fm_gast_" + raum) || { cid: "c" + rnd32().toString(36) + rnd32().toString(36), name: "" }; }
function beitretenSeite(raum) {
  rolle = "gast"; G.raum = raum;
  const d = gastDaten(raum); G.cid = d.cid; G.name = d.name;
  C.set({ ui: { seite: d.name ? "gLobby" : "gBeitreten" } });
  C.render();
  if (d.name) gastVerbinden();
}
function gastVerbinden() {
  speichernLS("fm_gast_" + G.raum, { cid: G.cid, name: G.name });
  G.beendet = false;
  if (NUR_RELAIS) gastRelais();
  else if (!G.peer || G.peer.destroyed) {
    G.status = "verbindet";
    const peer = new Peer(undefined, peerOptionen()); G.peer = peer;
    peer.on("open", () => verbindeConn());
    peer.on("disconnected", () => { if (!peer.destroyed && !G.beendet) setTimeout(() => { try { peer.reconnect(); } catch (e) {} }, 1500); });
    peer.on("error", err => {
      console.warn("peer", err.type, err);
      if (err.type === "peer-unavailable") { G.status = "suche"; C.render(); planeVersuch(); return; }
      if (!G.relaisClient) gastRelais();
      if (err.type === "browser-incompatible") { G.status = "fehler"; G.fehler = L("Dieser Browser kann kein WebRTC.", "This browser does not support WebRTC."); C.render(); return; }
      G.status = "suche"; C.render(); planeVersuch();
    });
  } else if (G.peer.open) verbindeConn();
  clearInterval(G.timer);
  G.timer = setInterval(() => {
    if (G.conn && G.conn.open) sicherSenden(G.conn, { typ: "ping" });
    if (G.conn && Date.now() - G.zuletzt > TOT_MS) { try { G.conn.close(); } catch (e) {} G.conn = null; G.status = "suche"; C.render(); planeVersuch(); }
  }, PING_MS);
}
function planeVersuch() { if (G.beendet) return; clearTimeout(G.versuch); G.versuch = setTimeout(() => { if (!(G.conn && G.conn.open)) { if (G.relaisClient) gastRelais(); else verbindeConn(); } }, 3000); }
// Ersatzweg: eigener Briefkasten beim MQTT-Server, Nachrichten an den Briefkasten des Gastgebers
function gastRelais() {
  if (G.beendet) return;
  const hallo = c => { G.zuletzt = Date.now(); if (G.status !== "verbunden") G.status = "verbindet"; sicherSenden(c, { typ: "hallo", cid: G.cid, name: G.name }); C.render(); };
  if (G.relaisClient) { const c = relaisConn(G.relaisClient, thema(G.raum) + "/h", G.cid + "\n"); G.relaisC = c; hallo(c); return; }
  G.relaisClient = "verbindet";
  relaisVerbinden(client => {
    if (G.beendet) { client.end(true); return; }
    G.relaisClient = client;
    const ich = thema(G.raum) + "/g/" + G.cid;
    client.subscribe(ich);
    client.on("message", (topic, buf) => {
      if (topic !== ich || G.beendet) return;
      const c = G.relaisC;
      G.zuletzt = Date.now();
      if (G.conn !== c) { if (G.conn && G.conn !== c) { try { G.conn.close(); } catch (e) {} } G.conn = c; }
      if (G.status !== "verbunden") { G.status = "verbunden"; G.weg = "relais"; C.render(); }
      empfangen(c, buf.toString(), gastEmpfang);
    });
    const c = relaisConn(client, thema(G.raum) + "/h", G.cid + "\n"); G.relaisC = c;
    hallo(c);
  });
}
function verbindeConn() {
  if (G.relaisClient) return gastRelais();
  if (G.beendet || !G.peer || G.peer.destroyed) return;
  if (G.peer.disconnected) { try { G.peer.reconnect(); } catch (e) {} planeVersuch(); return; }
  const conn = G.peer.connect(G.raum, { reliable: true, serialization: "raw" });
  if (G.status !== "verbunden") G.status = "verbindet";
  G.versuche = (G.versuche || 0) + 1; G.ice = "";
  const iceTimer = setInterval(() => { const z = iceZustand(conn); if (z !== G.ice) { G.ice = z; if (!offen) C.render(); } if (offen || G.beendet) clearInterval(iceTimer); }, 1000);
  let offen = false;
  conn.on("open", () => { if (G.conn && G.conn.open && G.conn.relais) { conn.close(); return; } offen = true; G.conn = conn; G.weg = "direkt"; G.zuletzt = Date.now(); G.status = "verbunden"; sicherSenden(conn, { typ: "hallo", cid: G.cid, name: G.name }); C.render(); });
  conn.on("data", d => { G.zuletzt = Date.now(); empfangen(conn, d, gastEmpfang); });
  conn.on("close", () => { if (G.conn === conn) { G.conn = null; if (!G.beendet) { G.status = "suche"; C.render(); planeVersuch(); } } });
  conn.on("error", () => { if (!offen) planeVersuch(); });
  // Nach 15 Sekunden ohne direkte Verbindung zusätzlich den Ersatzweg starten
  setTimeout(() => { if (!offen && !G.beendet && !G.relaisClient) gastRelais(); }, 15000);
  // Über einen Umweg-Server (TURN) kann der Aufbau lange dauern: großzügig warten
  setTimeout(() => { if (!offen && !G.beendet) { clearInterval(iceTimer); try { conn.close(); } catch (e) {} planeVersuch(); } }, 60000);
}
function gastSchliessen() {
  G.beendet = true; clearInterval(G.timer); clearTimeout(G.versuch);
  if (G.peer) { try { G.peer.destroy(); } catch (e) {} }
  if (G.relaisClient && G.relaisClient.end) { try { G.relaisClient.end(true); } catch (e) {} }
  G.relaisClient = null; G.relaisC = null;
  G.peer = null; G.conn = null; G.status = "zu"; G.aktId = null;
}
function gastSenden(msg) { sicherSenden(G.conn, msg); }
function ladeSaison(state) {
  const sp = FS.lageLaden(state);
  C.set({ sp, meinVerein: G.name });
  return sp;
}
function gastEmpfang(d) {
  if (!d || typeof d !== "object") return;
  const st = g();
  switch (d.typ) {
    case "ping": return;
    case "willkommen": G.name = d.name; speichernLS("fm_gast_" + G.raum, { cid: G.cid, name: G.name }); C.set({ meinVerein: G.name }); if (st.ui.seite === "gBeitreten") C.set({ ui: { seite: "gLobby" } }); C.render(); return;
    case "abgelehnt":
      G.fehler = d.grund === "voll" ? L("Das Spiel ist schon voll (höchstens 6 Vereine).", "The game is already full (at most 6 clubs).")
        : d.grund === "ersetzt" ? L("Dein Verein wird jetzt von der KI gespielt. Frag den Gastgeber, falls du wieder einsteigen willst.", "Your club is now played by the AI. Ask the host if you want to rejoin.")
        : L("Das Spiel läuft schon ohne dich.", "The game is already running without you.");
      gastSchliessen(); C.set({ ui: { seite: "gBeitreten" } }); C.render(); return;
    case "lobby": G.lobby = d; if (st.ui.seite[0] === "g") C.render(); return;
    case "saison": {
      const sp = ladeSaison(d.state);
      if (d.q) {
        if (d.id === G.aktId && st.ui.sAntwort) { C.render(); return; }
        G.aktId = d.id;
        const q = deser(d.q, sp.teams);
        C.frageZeigen(q, a => {
          const u = g().ui; u.sAntwort = null;
          gastSenden({ typ: "antwort", id: d.id, a: ser(a, sp.teams) });
          if (q.art === "rundenende") u.wartenAuf = [];
          C.render();
        });
      } else {
        G.aktId = null;
        const alt = st.ui.seite;
        C.set({ ui: { seite: "sWarten", w: d.warten, scrollTop: alt !== "sWarten" && alt !== "sGeld" } }); C.render();
      }
      return;
    }
    case "zuschauen":
      ladeSaison(d.state);
      C.set({ zuschauDaten: { namen: d.namen, tore: d.tore, pos: d.pos, duelle: d.duelle, halb: d.halb, log: deser(d.log), ende: d.ende }, m: null, ich: -1, ui: { seite: "sZuschauen", scrollTop: st.ui.seite !== "sZuschauen" } });
      C.render(); return;
    case "ende": ladeSaison(d.state); C.set({ ui: { seite: "sEnde", scrollTop: true } }); C.render(); return;
    case "match": {
      const m = FM.laden(d.mstate, [null, null]);
      m.aktuell = deser(d.aktuell); m.neue_sperren = d.mstate.neue_sperren || [[], []];
      const neu = d.id !== G.aktId; G.aktId = d.id;
      const alt = st.ui;
      const ui = alt.seite === "match" ? alt : { seite: "match", scrollTop: true };
      ui.vorDuell = d.vorDuell; ui.letztes = deser(d.letztes); ui.grund = null; ui.grundTaktik = null;
      const kontext = { modus: "saison", gegnerMensch: d.gegnerMensch, kiLabel: d.kiLabel, fertig: null };
      ui.resolve = null; ui.antwort = null;
      if (d.phase === "frage") {
        if (neu || !ui.req) { ui.req = deser(d.req); ui.phase = ui.req.art; ui.sel = { baller: [], liegen: null, skill: null }; ui.fehler = ""; ui.tipp = null; }
        ui.antwort = a => { ui.antwort = null; ui.req = null; gastSenden({ typ: "antwort", id: d.id, a: ser(a) }); ui.phase = "kidenkt"; ui.kiReq = { art: "gesendet" }; C.render(); };
      } else if (d.phase === "warten") { ui.phase = "kidenkt"; ui.kiReq = d.wartenReq || {}; ui.req = null; ui.tipp = null; }
      else if (d.phase === "ergebnis") { ui.phase = "ergebnis"; ui.req = null; ui.tipp = null; ui.resolve = () => { ui.resolve = null; gastSenden({ typ: "weiter", id: d.id }); ui.phase = "kidenkt"; ui.kiReq = { art: "weiter" }; C.render(); }; }
      else if (d.phase === "ende") { ui.phase = "ende"; ui.req = null; kontext.fertig = () => gastSenden({ typ: "weiter", id: d.id }); }
      C.set({ m, ich: d.s, log: deser(d.log), kontext, ui });
      C.render(); return;
    }
  }
}

// ================================================================ Seiten
function statusText() {
  if (rolle === "host") {
    if (H.status === "oeffnet") return L("Raum wird geöffnet …", "Opening room …");
    if (H.status === "fehler") return H.fehler;
    const n = onlineGaeste().length;
    return L(`Online · ${n} ${n === 1 ? "Mitspieler" : "Mitspieler"} verbunden`, `Online · ${n} ${n === 1 ? "friend" : "friends"} connected`);
  }
  if (rolle === "gast") {
    if (G.status === "verbunden") return L("Verbunden", "Connected") + (G.weg === "relais" ? L(" (über Server)", " (via server)") : "");
    if (G.status === "suche") return L("Suche den Gastgeber …", "Looking for the host …") + (G.versuche > 1 ? L(` (Versuch ${G.versuche})`, ` (attempt ${G.versuche})`) : "");
    if (G.status === "verbindet" && G.ice) return L("Verbindung wird aufgebaut", "Setting up the connection") + ` (${G.ice}${G.versuche > 1 ? ", " + L("Versuch ", "attempt ") + G.versuche : ""})`;
    if (G.status === "fehler") return G.fehler;
    return L("Verbinde …", "Connecting …");
  }
  return "";
}
function kopfHTML() {
  const ok = rolle === "host" ? H.status === "offen" : G.status === "verbunden";
  const u = g().ui;
  return `<span class="chip" style="background:transparent;color:#fff;border:1px solid ${ok ? "#7fd19c" : "#ffcc1a"}">${ok ? "●" : "○"} ${esc(statusText())}</span>` +
    (u.verlassenFrage ? `<span class="zeile" style="gap:4px;color:#fff">${rolle === "host" ? L("Spiel für alle beenden?", "End the game for everyone?") : L("Spiel verlassen?", "Leave the game?")}<button class="klein" data-act="o-verlassen-ja">${L("Ja", "Yes")}</button><button class="klein" data-act="o-verlassen-nein">${L("Nein", "No")}</button></span>`
      : `<button class="klein" data-act="o-verlassen">${L("Spiel verlassen", "Leave game")}</button>`);
}
function hostWartenHTML(w) {
  if (rolle !== "host" || !w || !w.wer || !H.sitze[w.wer] || H.ersetzt.has(w.wer)) return "";
  const x = H.gaeste.get(H.sitze[w.wer]); const da = x && x.conn && x.conn.open;
  if (da) return `<p class="mute klein-t">${L(`${esc(w.wer)} ist verbunden.`, `${esc(w.wer)} is connected.`)}</p>`;
  return `<div class="hinweis">${L(`${esc(w.wer)} ist gerade nicht verbunden. Öffnet er den Link wieder, geht es weiter. Kommt er nicht zurück, kann die KI seinen Verein übernehmen.`, `${esc(w.wer)} is not connected right now. If they open the link again, the game continues. If they do not come back, the AI can take over their club.`)}
    <div class="zeile" style="margin-top:6px"><button class="klein" data-act="o-ersetzen" data-n="${esc(w.wer)}">${L("KI übernimmt diesen Verein", "AI takes over this club")}</button></div></div>`;
}
function kiZahlOk() { return H.gaeste.size + osetup.gegner.length + 1; }
function zeige() {
  const u = g().ui, app = C.app;
  if (u.seite === "oLobby") {
    const link = H.status === "offen" ? linkFuer(H.raum) : "";
    const n = kiZahlOk();
    const fort = !!H.fortsetzung;
    const gaeste = fort ? H.fortsetzung.gaeste : [...H.gaeste.values()];
    const istDa = cid => { const x = H.gaeste.get(cid); return !!(x && x.conn && x.conn.open); };
    app.innerHTML = `<div class="band"><div class="wrap">
      <div class="zeile" style="justify-content:space-between;margin-bottom:12px"><h2>${fort ? L("Online-Saison fortsetzen", "Resume online season") : L("Online-Spiel eröffnen", "Host an online game")}</h2>
        <button class="haupt" data-act="o-start" ${(fort || (n >= 2 && H.gaeste.size >= 1)) && H.status === "offen" ? "" : "disabled"}>${fort ? L("Weiterspielen", "Continue") : L("Saison starten", "Start season")}</button></div>
      ${fort ? "" : C.variantenWahl(osetup, "o-variante")}
      <div class="grid2">
        <section class="panel"><h3>${L("Einladungslink", "Invite link")}</h3>
          ${link ? `<p>${L("Schick diesen Link deinen Mitspielern. Sie öffnen ihn im Browser, geben ihren Vereinsnamen ein und sind dabei.", "Send this link to your friends. They open it in a browser, enter their club name and they are in.")}</p>
            <div class="zeile"><input id="olink" readonly value="${esc(link)}" style="flex:1 1 260px" aria-label="${L("Einladungslink", "Invite link")}"><button data-act="o-kopieren">${L("Kopieren", "Copy")}</button></div>`
          : `<p class="mute">${esc(H.fehler || statusText())}</p>`}
          <p class="mute klein-t">${L("Das Spiel läuft in deinem Browser. Lass dieses Fenster offen, bis die Saison vorbei ist. Gespeichert wird nach jeder Runde.", "The game runs in your browser. Keep this window open until the season is over. It is saved after every round.")}</p>
          ${fort ? "" : `<div class="feld"><label class="cond" for="oname">${L("Dein Verein", "Your club")}</label><input id="oname" data-sfeld="o-name" maxlength="30" value="${esc(osetup.name)}">${C.wappenWahl(osetup.name, "o-wappen")}</div>`}
          <h3 style="margin-top:14px">${L("Mitspieler", "Friends")} (${gaeste.length})</h3>
          ${gaeste.length ? gaeste.map(x => `<div class="zeile" style="justify-content:space-between;border-bottom:1px solid var(--line);padding:6px 0"><span>${istDa(x.cid) ? "🟢" : "⚪"} ${esc(x.name)}</span>${fort ? "" : `<button class="klein" data-act="o-kick" data-n="${esc(x.cid)}">${L("Entfernen", "Remove")}</button>`}</div>`).join("") : `<p class="mute">${L("Noch niemand da.", "Nobody here yet.")}</p>`}
          ${H.versuche ? `<p class="mute klein-t">${L("Verbindungsversuche", "Connection attempts")}: ${H.versuche} · ${L("davon aufgebaut", "established")}: ${H.offeneVerb}</p>` : ""}
        </section>
        ${fort ? `<section class="panel"><h3>${L("Stand", "Status")}</h3><p>${L(`Gespeichert nach Runde ${H.fortsetzung.state.runde}. Sobald alle wieder da sind, klick auf „Weiterspielen“. Wer fehlt, kann später dazukommen, das Spiel wartet dann auf ihn.`, `Saved after round ${H.fortsetzung.state.runde}. Once everyone is back, click “Continue”. Anyone missing can join later; the game will wait for them.`)}</p></section>`
          : `<section class="panel"><div class="zeile" style="justify-content:space-between"><h3>${L("KI-Vereine", "AI clubs")} (${osetup.gegner.length})</h3>
          <span class="zeile"><button class="klein" data-act="o-weniger" ${osetup.gegner.length <= 0 ? "disabled" : ""}>− ${L("Verein", "club")}</button><button class="klein" data-act="o-mehr" ${n >= 6 ? "disabled" : ""}>+ ${L("Verein", "club")}</button></span></div>
          ${C.kiZeilenHTML(osetup.gegner, "o-")}
          <p class="mute klein-t">${L("Höchstens 6 Vereine insgesamt. Die Reihenfolge in Runde 1 wird ausgelost.", "At most 6 clubs in total. The order in round 1 is drawn at random.")} ${n >= 2 ? C.saisonInfo(n) : ""}</p></section>`}
      </div></div></div>`;
    return;
  }
  if (u.seite === "gBeitreten") {
    app.innerHTML = `<div class="band"><div class="wrap"><section class="panel" style="max-width:560px">
      <h2>${L("Online-Spiel beitreten", "Join an online game")}</h2>
      ${G.fehler ? `<div class="fehler">${esc(G.fehler)}</div>` : ""}
      <p>${L("Du wurdest zu einer Saison Matchplan eingeladen. Gib deinem Verein einen Namen.", "You have been invited to a Matchplan season. Give your club a name.")}</p>
      <div class="feld"><label class="cond" for="gname">${L("Dein Verein", "Your club")}</label><input id="gname" value="${esc(G.name || "")}" maxlength="30">${C.wappenWahl(G.name, "g-wappen")}<div class="mute klein-t" style="margin-top:4px">${L("Wähle einen Verein aus dem Brettspiel oder tippe einen eigenen Namen ein.", "Pick a club from the board game or type your own name.")}</div></div>
      <div class="zeile"><button class="haupt" data-act="g-beitreten">${L("Beitreten", "Join")}</button></div></section></div></div>`;
    return;
  }
  if (u.seite === "gLobby") {
    const lb = G.lobby;
    app.innerHTML = `<div class="band"><div class="wrap"><section class="panel" style="max-width:640px">
      <h2>${L("Warte auf den Anpfiff", "Waiting for kick-off")}</h2>
      <p>${esc(statusText())}${G.status === "verbunden" ? " · " + L("Dein Verein", "Your club") + ": <b>" + esc(G.name) + "</b>" : ""}</p>
      ${lb ? `<p>${L("Gastgeber", "Host")}: <b>${esc(lb.host)}</b></p><p>${L("Spielvariante", "Match type")}: <b>${C.VARIANTEN[C.varianteVon(lb)].name()}</b><br><span class="mute klein-t">${C.VARIANTEN[C.varianteVon(lb)].txt()}</span></p><p>${L("Mitspieler", "Friends")}: ${lb.spieler.map(x => esc(x.name) + (x.online ? "" : " ⚪")).join(", ")}</p>${lb.kis.length ? `<p>${L("KI-Vereine", "AI clubs")}: ${esc(lb.kis.join(", "))}</p>` : ""}` : ""}
      <p class="mute klein-t">${L("Der Gastgeber startet die Saison. Lass diese Seite offen.", "The host starts the season. Keep this page open.")}</p>
      <div class="zeile"><button data-act="g-umbenennen">${L("Namen ändern", "Change name")}</button></div></section></div></div>`;
  }
}
function feld(f, i, v) {
  if (f === "o-name") { osetup.name = v.trim() || osetup.name; }
  else if (f === "o-gname") osetup.gegner[i].name = v.trim() || osetup.gegner[i].name;
  else if (f === "o-gstr") osetup.gegner[i].strategie = v;
  else if (f === "o-gst") osetup.gegner[i].staerke = v;
  else return;
  speichernLS("fm_osetup", osetup); lobbySenden(); setTimeout(C.render);
}
function hostStart() {
  const { VEREINE } = C;
  if (H.fortsetzung) {
    const f = H.fortsetzung; H.fortsetzung = null;
    const sp = FS.laden(f.state);
    H.laeuft = true;
    C.set({ sp, meinVerein: f.meinVerein, gesehen: sp.ereignisse.length });
    alleWarten(null, "start");
    C.saisonSchleife(); return;
  }
  // Namen eindeutig machen
  const namen = new Set([osetup.name]);
  const frei = n => { let x = n, k = 2; while (namen.has(x)) x = n + " " + k++; namen.add(x); return x; };
  const gaeste = [...H.gaeste.values()];
  for (const x of gaeste) { const neu = frei(x.name); if (neu !== x.name) x.name = neu; }
  for (const k of osetup.gegner) k.name = frei(k.name);
  void VEREINE;
  const kis = C.kiCfgListe(osetup.gegner);
  const cfg = shuffle([{ name: osetup.name, mensch: true }, ...gaeste.map(x => ({ name: x.name, mensch: true })), ...kis]);
  const sp = new FS.Saison(cfg, new FM.RNG(rnd32()), null, C.varianteVon(osetup));
  sp.teams.forEach((t, i) => { if (!t.mensch) t.staerkeName = cfg[i].staerkeName; });
  H.sitze = {}; for (const x of gaeste) H.sitze[x.name] = x.cid;
  H.laeuft = true;
  for (const x of gaeste) sicherSenden(x.conn, { typ: "willkommen", name: x.name, raum: H.raum });
  C.set({ sp, meinVerein: osetup.name, gesehen: 0 });
  speichern();
  alleWarten(null, "start");
  C.saisonSchleife();
}
function klick(a, el) {
  const u = g().ui;
  switch (a) {
    case "o-wappen": C.vereinWaehlen(osetup, el.dataset.n); speichernLS("fm_osetup", osetup); lobbySenden(); C.render(); return;
    case "g-wappen": G.name = el.dataset.n; C.render(); return;
    case "o-neu": osetup = C.vereineUmstellen(lesenLS("fm_osetup") || osetup); H.fortsetzung = null; hostOeffnen(neueId()); C.set({ ui: { seite: "oLobby" } }); C.render(); return;
    case "o-fortsetzen": {
      const f = lesenLS("fm_online"); if (!f) return;
      hostOeffnen(f.raum);
      H.fortsetzung = f; H.sitze = f.sitze || {}; H.ersetzt = new Set(f.ersetzt || []);
      for (const x of f.gaeste || []) H.gaeste.set(x.cid, { cid: x.cid, name: x.name, conn: null, zuletzt: 0 });
      H.laeuft = true;   // Wiederkehrer werden direkt ihrem Verein zugeordnet
      C.set({ ui: { seite: "oLobby" } }); C.render(); return;
    }
    case "o-variante": osetup.variante = el.dataset.n; speichernLS("fm_osetup", osetup); lobbySenden(); C.render(); return;
    case "o-start": return hostStart();
    case "o-kopieren": { const inp = document.getElementById("olink"); inp.select(); try { navigator.clipboard.writeText(inp.value); } catch (e) { document.execCommand && document.execCommand("copy"); } el.textContent = L("Kopiert", "Copied"); return; }
    case "o-kick": { const x = H.gaeste.get(el.dataset.n); if (x) { sicherSenden(x.conn, { typ: "abgelehnt", grund: "laeuft" }); H.gaeste.delete(x.cid); } lobbySenden(); C.render(); return; }
    case "o-mehr": if (kiZahlOk() < 6) { const frei = C.VEREINE.filter(v => v !== osetup.name && ![...H.gaeste.values()].some(x => x.name === v) && !osetup.gegner.some(x => x.name === v)); osetup.gegner.push({ name: frei[0] || "KI-Verein", strategie: "wahl", staerke: "stark" }); } speichernLS("fm_osetup", osetup); lobbySenden(); C.render(); return;
    case "o-weniger": osetup.gegner.pop(); speichernLS("fm_osetup", osetup); lobbySenden(); C.render(); return;
    case "o-ersetzen": return ersetzen(el.dataset.n);
    case "o-verlassen": u.verlassenFrage = true; C.render(); return;
    case "o-verlassen-nein": u.verlassenFrage = false; C.render(); return;
    case "o-verlassen-ja": aus(); C.set({ m: null, ui: { seite: "start" } }); C.render(); return;
    case "g-beitreten": {
      const v = (document.getElementById("gname").value || "").trim();
      if (!v) return;
      G.name = v.slice(0, 30); G.fehler = ""; C.set({ ui: { seite: "gLobby" } }); C.render(); gastVerbinden(); return;
    }
    case "g-umbenennen": gastSchliessen(); C.set({ ui: { seite: "gBeitreten" } }); C.render(); return;
  }
}
function aus() {
  if (rolle === "host") hostSchliessen();
  if (rolle === "gast") gastSchliessen();
  rolle = null;
}

return {
  aus, host: () => rolle === "host" && H.laeuft, aktiv: () => (rolle === "host" && H.laeuft) || (rolle === "gast" && g().ui.seite[0] !== "g"), fern: istFern,
  speichern, alleBestaetigen, saisonFrage, alleWarten, saisonEnde,
  matchStart, matchWarten: req => matchWarten(req), matchFrage, matchErgebnis, matchWeiter,
  hostWartenHTML, kopfHTML, zeige, klick, feld, verlassenOk: () => false, beitretenSeite
};
};
