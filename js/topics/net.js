import { $, $$, Player, tabs, callout, cards, table, steps, graphSVG, gridHTML, rand, esc, toast } from '../core.js';

const S = 'net';

// ---------- shared: sequence diagram (two hosts, arrows down a timeline)
function seqSVG({ L = 'Client', R = 'Server', msgs, upto, stL = [], stR = [], w = 560 }) {
  const top = 46, gap = 44, H = top + msgs.length * gap + 30, xl = 120, xr = w - 120;
  let s = `<svg class="seq" viewBox="0 0 ${w} ${H}"><defs><marker id="sq-a" viewBox="0 0 10 10" refX="9" refY="5" markerWidth="7" markerHeight="7" orient="auto-start-reverse"><path d="M0,0 L10,5 L0,10 z" fill="context-stroke"/></marker></defs>
    <text class="sq-h" x="${xl}" y="20">${L}</text><text class="sq-h" x="${xr}" y="20">${R}</text>
    <line class="sq-life" x1="${xl}" y1="30" x2="${xl}" y2="${H - 10}"/><line class="sq-life" x1="${xr}" y1="30" x2="${xr}" y2="${H - 10}"/>`;
  msgs.forEach((m, i) => {
    if (i > upto) return;
    const y1 = top + i * gap, y2 = y1 + gap - 12, r = m.dir === 'r';
    const x1 = r ? xl : xr, x2 = r ? xr : xl;
    s += `<line class="sq-m ${i === upto ? 'on' : ''} ${m.lost ? 'lost' : ''}" x1="${x1}" y1="${y1}" x2="${m.lost ? (x1 + x2) / 2 : x2}" y2="${m.lost ? (y1 + y2) / 2 : y2}" ${m.lost ? '' : 'marker-end="url(#sq-a)"'}/>`;
    if (m.lost) s += `<text class="sq-x" x="${(x1 + x2) / 2 + 8}" y="${(y1 + y2) / 2 + 4}">✕</text>`;
    s += `<text class="sq-l ${i === upto ? 'on' : ''}" x="${w / 2}" y="${(y1 + y2) / 2 - 6}">${esc(m.label)}</text>`;
    if (stL[i]) s += `<text class="sq-st" x="${xl - 10}" y="${y1 + 4}" text-anchor="end">${stL[i]}</text>`;
    if (stR[i]) s += `<text class="sq-st" x="${xr + 10}" y="${y2 + 4}" text-anchor="start">${stR[i]}</text>`;
  });
  return s + '</svg>';
}
const seqPlayer = (host, cfg) => new Player(host, { render: (s, f) => { s.innerHTML = seqSVG({ ...cfg, upto: f.i }); } }).load(cfg.msgs.map((m, i) => ({ i, msg: m.msg })));

// ============================================================ 1. OSI & TCP/IP
const LAYERS = [
  ['Application', 'Data', 'HTTP, DNS, SMTP, FTP', 'Network services for apps'],
  ['Presentation', 'Data', 'TLS, JPEG, UTF-8', 'Encoding, encryption, compression'],
  ['Session', 'Data', 'RPC, NetBIOS', 'Open, manage and close dialogues'],
  ['Transport', 'Segment', 'TCP, UDP', 'Process-to-process delivery, ports, reliability'],
  ['Network', 'Packet', 'IP, ICMP, OSPF', 'Logical addressing & routing between networks'],
  ['Data Link', 'Frame', 'Ethernet, Wi-Fi, ARP', 'Node-to-node delivery, MAC addresses, error detection'],
  ['Physical', 'Bits', 'cables, radio, hubs', 'Raw bits as signals'],
];
const netModels = {
  id: 'net-models', section: S, group: 'Foundations', title: 'OSI & TCP/IP Models', icon: '🧅', level: 'Beginner',
  tags: ['OSI', 'TCP/IP', 'encapsulation', 'PDU'],
  summary: 'The 7 OSI layers and 4 TCP/IP layers, and how data gets wrapped in headers on the way down.',
  tldr: 'Networking is split into <b>layers</b>, each using the one below. Going down the sender\'s stack every layer adds its own header (<b>encapsulation</b>); the receiver strips them going up. OSI has 7 layers (a teaching model); the Internet actually runs on the 4-layer <b>TCP/IP</b> model.',
  html: `<h3>Watch encapsulation</h3><div class="panel"><div id="osi-p"></div></div>
  ${table(['#', 'OSI layer', 'PDU', 'Examples', 'Job', 'TCP/IP layer'], LAYERS.map((l, i) => [7 - i, `<b>${l[0]}</b>`, l[1], l[2], l[3], ['Application', 'Application', 'Application', 'Transport', 'Internet', 'Link', 'Link'][i]]))}
  ${callout('<b>Mnemonic</b> (top → bottom): <b>A</b>ll <b>P</b>eople <b>S</b>eem <b>T</b>o <b>N</b>eed <b>D</b>ata <b>P</b>rocessing.', 'tip')}
  ${cards([['Hub (L1)', 'Repeats bits to every port. One collision domain.', '🔌'], ['Switch (L2)', 'Forwards frames by MAC address using a learned table.', '🔀'], ['Router (L3)', 'Forwards packets between networks by IP address.', '🧭'], ['Gateway (L4–7)', 'Translates between different protocols.', '🚪'], ['Peer-to-peer communication', 'Each layer logically talks to the same layer on the other host.', '🤝'], ['Service access point', 'Where a layer offers its service to the layer above (e.g. a port).', '🔌']])}`,
  mount(root) {
    const pieces = (k) => {
      const p = [{ t: 'Data', c: 'd' }];
      if (k <= 3) p.unshift({ t: 'TCP hdr', c: 't' });
      if (k <= 4) p.unshift({ t: 'IP hdr', c: 'n' });
      if (k <= 5) { p.unshift({ t: 'MAC hdr', c: 'l' }); p.push({ t: 'FCS', c: 'l' }); }
      return k >= 6 ? '<span class="pdu-bits mono">0110100101110010…</span>' : p.map((x) => `<span class="pdu ${x.c}">${x.t}</span>`).join('');
    };
    const F = [];
    for (let k = 0; k < 7; k++) F.push({ side: 'L', k, msg: `<b>${LAYERS[k][0]}</b> (sender): ${k === 3 ? 'adds a TCP header with ports & sequence numbers' : k === 4 ? 'adds an IP header with source/destination IP' : k === 5 ? 'adds MAC header + FCS trailer for error detection' : k === 6 ? 'turns the frame into bits on the wire' : LAYERS[k][3]} → PDU: <b>${LAYERS[k][1]}</b>` });
    F.push({ side: 'W', k: 6, msg: 'Bits travel across the medium (cable, fibre, radio)…' });
    for (let k = 6; k >= 0; k--) F.push({ side: 'R', k, msg: `<b>${LAYERS[k][0]}</b> (receiver): ${k === 5 ? 'checks the FCS, strips MAC header' : k === 4 ? 'checks the IP is ours, strips IP header' : k === 3 ? 'uses the port to pick the right process, strips TCP header' : k === 0 ? 'the app receives the original data 🎉' : 'passes it up'}` });
    new Player($('#osi-p', root), {
      render: (s, f) => {
        const col = (side) => `<div class="osi-col"><div class="osi-h">${side === 'L' ? 'Sender' : 'Receiver'}</div>${LAYERS.map((l, i) => `<div class="osi-l ${f.side === side && f.k === i ? 'on' : ''}"><b>${7 - i}</b> ${l[0]}</div>`).join('')}</div>`;
        s.innerHTML = `<div class="osi">${col('L')}<div class="osi-mid"><div class="pdu-row">${pieces(f.k)}</div>${f.side === 'W' ? '<div class="wire">〰〰〰 ⚡ 〰〰〰</div>' : ''}</div>${col('R')}</div>`;
      }, height: 300,
    }).load(F);
  },
  quiz: [
    { q: 'The PDU at the network layer is called a…', o: ['Frame', 'Segment', 'Packet', 'Bit'], a: 2 },
    { q: 'Which device works at layer 2?', o: ['Hub', 'Switch', 'Router', 'Repeater'], a: 1 },
    { q: 'Port numbers belong to which layer?', o: ['Network', 'Data link', 'Transport', 'Physical'], a: 2 },
  ],
  terms: [
    ['OSI model', 'A 7-layer reference model: physical, data link, network, transport, session, presentation, application.', 'Talking about where a protocol or bug lives.'],
    ['TCP/IP model', 'The 4-layer model the Internet actually uses: link, internet, transport, application.', 'Real-world protocol stacks.'],
    ['Encapsulation', 'Each layer wraps the data from above with its own header (and sometimes trailer).', 'Understanding packet captures.'],
    ['PDU', 'Protocol data unit: the name of a chunk at each layer — data, segment, packet, frame, bits.', 'Precise networking vocabulary.'],
  ],
};

// ============================================================ 2. Physical layer
function encLevels(bits, scheme) {
  const out = []; let lvl = -1, last1 = -1;
  for (const b of bits) {
    if (scheme === 'nrzl') { const v = b ? 1 : -1; out.push(v, v); }
    if (scheme === 'nrzi') { if (b) lvl = -lvl; out.push(lvl, lvl); }
    if (scheme === 'man') out.push(...(b ? [-1, 1] : [1, -1]));
    if (scheme === 'dman') { if (!b) lvl = -lvl; out.push(lvl, -lvl); lvl = -lvl; }
    if (scheme === 'ami') { if (b) { last1 = -last1; out.push(last1, last1); } else out.push(0, 0); }
    if (scheme === 'uni') out.push(b, b);
  }
  return out;
}
function encSVG(bits, lv) {
  const bw = 46, W = bits.length * bw + 20, H = 100, y = (v) => 50 - v * 32;
  let d = '', s = `<svg class="enc" viewBox="0 0 ${W} ${H}" style="max-width:${W}px">`;
  bits.forEach((b, i) => { s += `<line class="enc-grid" x1="${10 + i * bw}" y1="6" x2="${10 + i * bw}" y2="${H - 4}"/><text class="enc-b" x="${10 + i * bw + bw / 2}" y="12">${b}</text>`; });
  s += `<line class="enc-zero" x1="10" y1="50" x2="${W - 10}" y2="50"/>`;
  lv.forEach((v, i) => { const x = 10 + (i * bw) / 2; d += `${i ? ' L' : 'M'} ${x} ${y(v)} L ${x + bw / 2} ${y(v)}`; });
  return s + `<path class="enc-sig" d="${d}"/></svg>`;
}
const netPhysical = {
  id: 'net-physical', section: S, group: 'Foundations', title: 'Physical Layer: Media, Encoding & Delay', icon: '〰️', level: 'Beginner',
  tags: ['Manchester', 'bandwidth', 'propagation delay', 'topology'],
  summary: 'How bits become signals: line coding, transmission media, topologies, switching and the four kinds of delay.',
  tldr: 'The physical layer turns bits into signals. <b>Line coding</b> (NRZ, Manchester…) decides the signal shape. Every packet suffers <b>transmission delay</b> (L/R, pushing bits out) and <b>propagation delay</b> (d/s, travel time), plus queueing and processing.',
  html: `<h3>Line encoding</h3>
  <div class="panel"><div class="row"><label>bits <input id="enc-b" class="mono" value="10110010" style="width:140px"></label></div><div id="enc-out"></div></div>
  <h3>Delay calculator</h3>
  <div class="panel"><div class="row"><label>packet <input type="number" id="dl-L" value="1500" style="width:90px"> bytes</label><label>bandwidth <input type="number" id="dl-R" value="100" style="width:80px"> Mbps</label><label>distance <input type="number" id="dl-d" value="3000" style="width:90px"> km</label></div><div class="stat-row" id="dl-out"></div></div>
  ${table(['Delay', 'Formula', 'Depends on'], [['Transmission', 'L / R', 'packet length and link bandwidth'], ['Propagation', 'd / s (s ≈ 2×10⁸ m/s in copper/fibre)', 'distance'], ['Queueing', 'varies', 'congestion at the router'], ['Processing', 'μs', 'header checks, lookups']])}
  <h3>Media, topologies & switching</h3>
  ${cards([['Twisted pair', 'Cheap copper (Cat5e/6). Twisting cancels interference. Up to 10 Gbps over 100 m.', '🧶'], ['Coaxial', 'Shielded copper core; cable TV / broadband.', '📺'], ['Optical fibre', 'Light by total internal reflection. Huge bandwidth, immune to EMI. Single-mode vs multi-mode.', '💡'], ['Wireless', 'Radio, microwave, infrared — shared medium, needs collision avoidance.', '📡'], ['Bus / Ring / Star / Mesh', 'Star is most common (via a switch). Full mesh needs n(n−1)/2 links.', '🕸️'], ['Circuit switching', 'Reserve a dedicated path first (old telephone). Guaranteed rate, wasteful when idle.', '📞'], ['Packet switching', 'Chop data into packets, each routed independently. Efficient, but delay varies.', '📦'], ['Multiplexing', 'Share one link: FDM (frequencies), TDM (time slots), WDM (light colours), CDM (codes).', '🎚️']])}
  ${callout('<b>Nyquist & Shannon:</b> a noiseless channel of bandwidth B with L levels carries at most 2B·log₂L bps. A noisy channel is capped at <b>C = B·log₂(1 + SNR)</b> no matter how clever the coding.', 'info')}`,
  mount(root) {
    const enc = () => {
      const bits = [...$('#enc-b', root).value.replace(/[^01]/g, '')].slice(0, 16).map(Number);
      $('#enc-out', root).innerHTML = [['uni', 'Unipolar NRZ', '1 = high, 0 = zero'], ['nrzl', 'NRZ-L (polar)', '1 = high, 0 = low'], ['nrzi', 'NRZ-I', 'invert on every 1'], ['man', 'Manchester (IEEE 802.3)', '0 = high→low, 1 = low→high; self-clocking'], ['dman', 'Differential Manchester', 'always a mid-bit transition; extra transition at the start of a 0'], ['ami', 'AMI (bipolar)', '0 = zero, 1s alternate + and −']].map(([k, n, d]) => `<div class="enc-row"><div><b>${n}</b><div class="muted small">${d}</div></div>${encSVG(bits, encLevels(bits, k))}</div>`).join('');
    };
    const dl = () => {
      const L = +$('#dl-L', root).value * 8, R = +$('#dl-R', root).value * 1e6, d = +$('#dl-d', root).value * 1e3;
      const tt = L / R, tp = d / 2e8, f = (x) => (x < 1e-3 ? `${(x * 1e6).toFixed(1)} μs` : x < 1 ? `${(x * 1e3).toFixed(2)} ms` : `${x.toFixed(2)} s`);
      const a = tp / tt;
      $('#dl-out', root).innerHTML = `<div class="stat"><b>${f(tt)}</b><span>transmission L/R</span></div><div class="stat"><b>${f(tp)}</b><span>propagation d/s</span></div><div class="stat"><b>${f(tt + tp)}</b><span>total (one hop)</span></div><div class="stat"><b>${Math.round(R * tp).toLocaleString()}</b><span>bits in flight (BDP)</span></div><div class="stat"><b>${(100 / (1 + 2 * a)).toFixed(1)}%</b><span>stop-and-wait efficiency</span></div>`;
    };
    $('#enc-b', root).addEventListener('input', enc);
    root.addEventListener('input', (e) => { if (e.target.id?.startsWith('dl-')) dl(); });
    enc(); dl();
  },
  quiz: [
    { q: 'Transmission delay for a 1000-bit packet on a 1 Mbps link is…', o: ['1 μs', '1 ms', '1 s', 'Depends on distance'], a: 1 },
    { q: 'Manchester encoding is popular because it is…', o: ['Bandwidth-efficient', 'Self-clocking', 'Encrypted', 'Unipolar'], a: 1, e: 'There is a transition in every bit, so the receiver can recover the clock (at the cost of double the bandwidth).' },
    { q: 'Shannon capacity depends on…', o: ['Only bandwidth', 'Bandwidth and signal-to-noise ratio', 'Number of signal levels', 'Cable length only'], a: 1 },
  ],
  terms: [
    ['Transmission delay', 'Time to push all the packet\'s bits onto the link: L / R.', 'Sizing packets and links.'],
    ['Propagation delay', 'Time for a bit to travel the length of the link: distance / signal speed.', 'Long-distance and satellite links.'],
    ['Bandwidth-delay product', 'Bits that fit "in the pipe": bandwidth × propagation delay.', 'Choosing window and buffer sizes.'],
    ['Manchester encoding', 'Each bit has a mid-bit transition, which also carries the clock.', 'Classic Ethernet.'],
    ['Shannon capacity', 'C = B log₂(1 + SNR): the maximum error-free rate of a noisy channel.', 'Upper bounds for any link.'],
    ['Packet switching', 'Data split into independently routed packets sharing links.', 'The Internet.'],
  ],
};

// ============================================================ 3. Error detection & correction
const errorDet = {
  id: 'error-detection', section: S, group: 'Data Link Layer', title: 'Error Detection & Correction (CRC, Hamming)', icon: '🛡️', level: 'Intermediate',
  tags: ['parity', 'CRC', 'Hamming code', 'checksum'],
  summary: 'Parity, checksums, CRC long division and Hamming codes that can find and fix a flipped bit.',
  tldr: 'Add redundant bits so the receiver can spot (or fix) corrupted bits. <b>Parity</b> catches odd numbers of flips; the <b>Internet checksum</b> adds 16-bit words; <b>CRC</b> divides by a generator polynomial and catches burst errors; <b>Hamming codes</b> locate a single flipped bit so it can be corrected.',
  html: `<h3>CRC — polynomial long division (XOR)</h3>
  <div class="panel"><div class="row"><label>data <input id="crc-d" class="mono" value="11010011101100" style="width:170px"></label><label>generator <input id="crc-g" class="mono" value="1011" style="width:80px"></label></div><div id="crc-p"></div></div>
  <h3>Hamming(7,4) — find and fix a flipped bit</h3>
  <div class="panel"><p class="small muted">Set 4 data bits. Then click any bit of the codeword to corrupt it "in transit" — the receiver\'s syndrome points straight at it.</p>
    <div class="row"><b>data</b><span id="hm-d" class="bits"></span></div><div id="hm-out"></div></div>
  ${table(['Method', 'Detects', 'Corrects', 'Used in'], [['Single parity bit', 'any odd number of bit errors', '—', 'serial ports, memory'], ['2D parity', 'all 1-, 2-, 3-bit errors', 'single-bit errors', 'teaching, RAID-ish'], ['Internet checksum', 'most errors, weak on reordering', '—', 'IP, TCP, UDP headers'], ['CRC-r', 'all bursts ≤ r bits, all odd errors (if (x+1) divides G)', '—', 'Ethernet, Wi-Fi, ZIP'], ['Hamming code', '2-bit errors (with extra parity)', 'single-bit errors', 'ECC RAM']])}
  ${callout('<b>Hamming distance:</b> to detect d errors you need minimum distance d+1; to correct t errors you need 2t+1. Hamming(7,4) has distance 3, so it corrects 1.', 'info')}`,
  mount(root) {
    const crcRun = () => {
      const d = $('#crc-d', root).value.replace(/[^01]/g, ''), g = $('#crc-g', root).value.replace(/[^01]/g, '').replace(/^0+/, '');
      if (g.length < 2 || !d) return;
      const r = g.length - 1; const a = [...(d + '0'.repeat(r))];
      const F = [{ a: [...a], i: -1, msg: `Append r = ${r} zeros (degree of the generator) to the data.` }];
      for (let i = 0; i + r < a.length; i++) {
        if (a[i] === '1') { for (let j = 0; j <= r; j++) a[i + j] = a[i + j] === g[j] ? '0' : '1'; F.push({ a: [...a], i, msg: `Leading bit at position ${i} is 1 → XOR the generator ${g} under it.` }); }
      }
      const rem = a.slice(-r).join('');
      F.push({ a: [...a], i: -2, rem, msg: `Remainder = <b>${rem}</b>. Send <b>${d}${rem}</b>. The receiver divides again — a zero remainder means no error detected.` });
      new Player($('#crc-p', root), {
        render: (s, f) => { s.innerHTML = `<div class="crc mono">${f.a.map((c, k) => `<span class="${f.i >= 0 && k >= f.i && k <= f.i + r ? 'x' : k >= f.a.length - r ? 'rem' : k < d.length ? 'dat' : ''}">${c}</span>`).join('')}</div>${f.i >= 0 ? `<div class="crc mono"><span style="width:${f.i}ch;display:inline-block"></span><span class="gen">${g}</span></div>` : ''}${f.rem ? `<div class="center">codeword: <b class="mono">${d}<span class="rem">${f.rem}</span></b></div>` : ''}`; }, height: 110,
      }).load(F);
    };
    $('#crc-d', root).addEventListener('change', crcRun); $('#crc-g', root).addEventListener('change', crcRun);
    crcRun();
    let data = [1, 0, 1, 1], flip = -1;
    const hm = () => {
      const c = Array(8).fill(0); [3, 5, 6, 7].forEach((p, i) => (c[p] = data[i]));
      c[1] = c[3] ^ c[5] ^ c[7]; c[2] = c[3] ^ c[6] ^ c[7]; c[4] = c[5] ^ c[6] ^ c[7];
      const rx = [...c]; if (flip > 0) rx[flip] ^= 1;
      const s1 = rx[1] ^ rx[3] ^ rx[5] ^ rx[7], s2 = rx[2] ^ rx[3] ^ rx[6] ^ rx[7], s4 = rx[4] ^ rx[5] ^ rx[6] ^ rx[7], syn = s4 * 4 + s2 * 2 + s1;
      $('#hm-d', root).innerHTML = data.map((b, i) => `<button class="bit ${b ? 'on' : ''}" data-di="${i}">${b}</button>`).join('');
      const cell = (arr, k, cls = '') => `<div class="hm-c ${[1, 2, 4].includes(k) ? 'par' : ''} ${cls}" data-p="${k}"><b>${arr[k]}</b><small>${[1, 2, 4].includes(k) ? `p${k}` : `d${[3, 5, 6, 7].indexOf(k) + 1}`} · ${k}</small></div>`;
      $('#hm-out', root).innerHTML = `<div class="row"><b style="width:90px">sent</b>${[1, 2, 3, 4, 5, 6, 7].map((k) => cell(c, k)).join('')}</div>
        <div class="row"><b style="width:90px">received</b>${[1, 2, 3, 4, 5, 6, 7].map((k) => cell(rx, k, `click ${k === flip ? 'bad' : ''}`)).join('')}</div>
        <p class="center">syndrome s₄s₂s₁ = <b class="mono">${s4}${s2}${s1}</b> = ${syn} → ${syn ? `<span class="badge-pill warn">error at position ${syn}</span> → flip it back ✔` : '<span class="badge-pill good">no error</span>'}</p>
        <p class="muted small center">p1 checks 1,3,5,7 · p2 checks 2,3,6,7 · p4 checks 4,5,6,7 (even parity)</p>`;
    };
    $('#hm-d', root).addEventListener('click', (e) => { const b = e.target.closest('[data-di]'); if (b) { data[b.dataset.di] ^= 1; hm(); } });
    $('#hm-out', root).addEventListener('click', (e) => { const b = e.target.closest('.hm-c.click'); if (b) { flip = flip === +b.dataset.p ? -1 : +b.dataset.p; hm(); } });
    hm();
  },
  quiz: [
    { q: 'For data 1101 and generator 1011 (x³+x+1), how many zeros are appended before dividing?', o: ['1', '3', '4', '0'], a: 1, e: 'Append degree(G) = 3 zeros.' },
    { q: 'In Hamming(7,4), the parity bits sit at positions…', o: ['1, 2, 3', '1, 2, 4', '5, 6, 7', '2, 4, 6'], a: 1, e: 'Powers of two.' },
    { q: 'To correct t errors, the minimum Hamming distance must be…', o: ['t', 't + 1', '2t + 1', '2t'], a: 2 },
  ],
  terms: [
    ['Parity bit', 'An extra bit that makes the count of 1s even (or odd).', 'Cheap single-bit error detection.'],
    ['CRC', 'Cyclic redundancy check: the remainder of dividing the data by a generator polynomial (XOR arithmetic).', 'Frame check sequences in Ethernet and Wi-Fi.'],
    ['Hamming code', 'Parity bits at power-of-two positions whose syndrome gives the position of a flipped bit.', 'ECC memory, single-error correction.'],
    ['Hamming distance', 'Number of bit positions in which two codewords differ.', 'Measuring a code\'s detection and correction power.'],
    ['Internet checksum', 'One\'s complement sum of 16-bit words.', 'IP, TCP and UDP headers.'],
  ],
};

// ============================================================ 4. ARQ / sliding window
function simARQ(proto, N, W, lostSet, D = 3, T = 9) {
  if (proto === 'sw') W = 1;
  const ev = [], acked = Array(N).fill(false), sentAt = {}, lostOnce = new Set(); let base = 0, next = 0, expected = 0; const buf = new Set(); const rq = [];
  const log = {};
  for (let t = 0; t < 90 && base < N; t++) {
    const L = (log[t] = []);
    // arrivals
    for (const e of ev) {
      if (e.t1 !== t) continue;
      if (e.k === 'data' && !e.lost) {
        if (proto === 'sr') {
          if (e.seq >= expected && e.seq < expected + W) { buf.add(e.seq); while (buf.has(expected)) { buf.delete(expected); expected++; } }
          ev.push({ k: 'ack', n: e.seq, t0: t, t1: t + D }); L.push(`Receiver gets F${e.seq} → ACK ${e.seq}`);
        } else {
          if (e.seq === expected) { expected++; L.push(`Receiver gets F${e.seq} ✓ → ACK ${expected}`); } else L.push(`Receiver gets F${e.seq} out of order — discard, re-ACK ${expected}`);
          ev.push({ k: 'ack', n: expected, t0: t, t1: t + D });
        }
      }
      if (e.k === 'ack') {
        if (proto === 'sr') { acked[e.n] = true; while (acked[base]) base++; }
        else if (e.n > base) { for (let i = base; i < e.n; i++) acked[i] = true; base = e.n; }
      }
    }
    // timeouts
    for (let s = base; s < Math.min(next, N); s++) {
      if (!acked[s] && sentAt[s] != null && t - sentAt[s] >= T) {
        if (proto === 'sr') { if (!rq.includes(s)) rq.push(s); sentAt[s] = null; L.push(`⏰ timeout F${s} → resend only F${s}`); }
        else { L.push(`⏰ timeout F${s} → go back and resend F${s}…F${next - 1}`); for (let i = s; i < next; i++) sentAt[i] = null; next = s; break; }
      }
    }
    if (next < base) next = base;
    // send one frame
    let seq = null;
    if (rq.length) seq = rq.shift(); else if (next < base + W && next < N) seq = next++;
    if (seq != null) {
      const lost = lostSet.has(seq) && !lostOnce.has(seq); if (lost) lostOnce.add(seq);
      sentAt[seq] = t; ev.push({ k: 'data', seq, t0: t, t1: t + D, lost }); L.push(`Sender sends F${seq}${lost ? ' — lost on the way!' : ''}`);
    }
  }
  return { ev, log, ticks: Math.max(...ev.map((e) => e.t1)) + 1 };
}
function arqSVG(ev, tick, W_) {
  const top = 30, dy = 9, H = top + (tick + 4) * dy + 20, xl = 130, xr = 470;
  let s = `<svg class="seq" viewBox="0 0 600 ${Math.max(H, 200)}"><text class="sq-h" x="${xl}" y="18">Sender</text><text class="sq-h" x="${xr}" y="18">Receiver</text><line class="sq-life" x1="${xl}" y1="24" x2="${xl}" y2="${Math.max(H, 200)}"/><line class="sq-life" x1="${xr}" y1="24" x2="${xr}" y2="${Math.max(H, 200)}"/>`;
  for (const e of ev) {
    if (e.t0 > tick) continue;
    const d = e.k === 'data', x1 = d ? xl : xr, x2 = d ? xr : xl, y1 = top + e.t0 * dy, frac = Math.min(1, (tick - e.t0) / (e.t1 - e.t0)), f = e.lost ? Math.min(frac, 0.5) : frac;
    const ex = x1 + (x2 - x1) * f, ey = y1 + (e.t1 - e.t0) * dy * f;
    s += `<line class="arq ${d ? 'data' : 'ack'} ${e.lost ? 'lost' : ''}" x1="${x1}" y1="${y1}" x2="${ex}" y2="${ey}"/>`;
    if (e.lost && frac >= 0.5) s += `<text class="sq-x" x="${ex}" y="${ey + 4}">✕</text>`;
    s += `<text class="arq-t ${d ? 'data' : 'ack'}" x="${d ? x1 - 8 : x1 + 8}" y="${y1 + 4}" text-anchor="${d ? 'end' : 'start'}">${d ? `F${e.seq}` : `ACK${e.n}`}</text>`;
  }
  return s + '</svg>';
}
const arq = {
  id: 'arq', section: S, group: 'Data Link Layer', title: 'Flow Control: Stop-and-Wait, Go-Back-N, Selective Repeat', icon: '🔁', level: 'Intermediate',
  tags: ['ARQ', 'sliding window', 'GBN', 'SR'],
  summary: 'How senders recover from lost frames: ACKs, timeouts and sliding windows, simulated side by side.',
  tldr: '<b>ARQ</b> (automatic repeat request) resends frames that are not acknowledged in time. <b>Stop-and-Wait</b> sends one frame at a time. <b>Go-Back-N</b> keeps up to N unACKed frames and, on a loss, resends everything from the lost one. <b>Selective Repeat</b> buffers out-of-order frames and resends only the lost one.',
  html: `<h3>Simulate a lost frame</h3>
  <div class="panel"><div class="row"><select id="arq-pr"><option value="sw">Stop-and-Wait</option><option value="gbn" selected>Go-Back-N</option><option value="sr">Selective Repeat</option></select>
    <label>window W <input type="number" id="arq-w" value="4" min="1" max="7"></label><label>frames <input type="number" id="arq-n" value="7" min="2" max="10"></label><label>lose frame(s) <input id="arq-l" value="2" style="width:70px"></label></div>
    <div id="arq-p"></div></div>
  ${table(['', 'Stop-and-Wait', 'Go-Back-N', 'Selective Repeat'], [['sender window', '1', 'N', 'N'], ['receiver window', '1', '1 (in-order only)', 'N (buffers)'], ['on loss resend', 'that frame', 'that frame and all after it', 'only that frame'], ['ACKs', 'per frame', 'cumulative', 'individual'], ['max window with m-bit seq #', '1 (seq 0/1)', '2ᵐ − 1', '2ᵐ⁻¹'], ['efficiency', 'low on long links', 'good; waste on loss', 'best; more complex']])}
  ${callout('<b>Efficiency:</b> with a = propagation / transmission delay, Stop-and-Wait achieves 1 / (1 + 2a). A sliding window of size W achieves min(1, W / (1 + 2a)) — so pick W ≥ 1 + 2a to keep the pipe full.', 'info')}
  ${cards([['Piggybacking', 'Carry the ACK inside a data frame going the other way to save frames.', '🐷'], ['Framing', 'Mark frame boundaries: character count, byte stuffing (FLAG/ESC), or bit stuffing (insert 0 after five 1s in HDLC).', '🧱'], ['HDLC / PPP', 'Classic data-link protocols that use these ideas.', '🔗']])}`,
  mount(root) {
    const p = new Player($('#arq-p', root), { render: (s, f) => { s.innerHTML = arqSVG(f.ev, f.t); }, height: 260 });
    const run = () => {
      const pr = $('#arq-pr', root).value, W = +$('#arq-w', root).value || 4, N = Math.min(10, +$('#arq-n', root).value || 7);
      const lost = new Set(($('#arq-l', root).value.match(/\d+/g) || []).map(Number));
      const { ev, log, ticks } = simARQ(pr, N, W, lost);
      const F = []; for (let t = 0; t < ticks; t++) F.push({ ev, t, msg: `t=${t}: ${(log[t] || []).join(' · ') || '…'}` });
      F.push({ ev, t: ticks + 2, msg: `All ${N} frames delivered. Total frames sent: <b>${ev.filter((e) => e.k === 'data').length}</b> (${ev.filter((e) => e.k === 'data').length - N} retransmissions).` });
      p.load(F);
    };
    root.addEventListener('change', (e) => { if (e.target.id?.startsWith('arq-')) run(); });
    run();
  },
  quiz: [
    { q: 'With a 3-bit sequence number, the maximum Go-Back-N window is…', o: ['3', '4', '7', '8'], a: 2, e: '2³ − 1 = 7.' },
    { q: 'With a 3-bit sequence number, the maximum Selective Repeat window is…', o: ['3', '4', '7', '8'], a: 1, e: '2³⁻¹ = 4, otherwise old and new frames with the same number get confused.' },
    { q: 'In Go-Back-N, if frame 3 of 0–6 is lost, the sender resends…', o: ['Only 3', '3, 4, 5, 6', '0–6', 'Nothing'], a: 1 },
  ],
  terms: [
    ['ARQ', 'Automatic repeat request: detect losses with ACKs and timeouts, then retransmit.', 'Reliable delivery over unreliable links.'],
    ['Stop-and-Wait', 'Send one frame, wait for its ACK, then send the next.', 'Simple links with short delay.'],
    ['Go-Back-N', 'Sliding window of N frames with cumulative ACKs; a loss forces resending from that frame on.', 'Simple receivers that only accept in order.'],
    ['Selective Repeat', 'Sliding window where the receiver buffers out-of-order frames and only lost ones are resent.', 'High-delay or lossy links.'],
    ['Sliding window', 'The range of sequence numbers a sender may have unacknowledged at once.', 'TCP flow control, link protocols.'],
    ['Bit stuffing', 'Inserting a 0 after five consecutive 1s so data never looks like a frame flag.', 'HDLC framing.'],
  ],
};

// ============================================================ 5. MAC
const mac = {
  id: 'mac', section: S, group: 'Data Link Layer', title: 'Multiple Access: ALOHA, CSMA/CD, Ethernet', icon: '📣', level: 'Intermediate',
  tags: ['ALOHA', 'CSMA/CD', 'CSMA/CA', 'Ethernet'],
  summary: 'How many stations share one channel without talking over each other: ALOHA, CSMA, backoff and Ethernet.',
  tldr: 'When stations share a medium, a <b>MAC protocol</b> decides who transmits. <b>ALOHA</b> just sends (max 18% throughput); <b>slotted ALOHA</b> doubles that to 37%. <b>CSMA</b> listens first; Ethernet adds <b>collision detection</b> with binary exponential backoff, Wi-Fi uses <b>collision avoidance</b>.',
  html: `<h3>Throughput vs offered load</h3>
  <div class="panel"><div class="row"><label>offered load G = <input type="range" id="al-g" min="0" max="300" value="50"> <b id="al-gv" class="mono"></b></label></div><div id="al-chart" class="center"></div></div>
  <h3>Slotted ALOHA in action</h3>
  <div class="panel"><div class="row"><label>stations <input type="number" id="sa-n" value="6" min="2" max="20"></label><label>p (send prob.) <input type="number" id="sa-p" value="0.17" step="0.01" min="0.01" max="1" style="width:70px"></label><button class="btn primary" id="sa-go">Run 60 slots</button></div><div id="sa-out"></div></div>
  ${table(['Protocol', 'Idea', 'Max throughput'], [['Pure ALOHA', 'send whenever; vulnerable for 2 frame times', '1/(2e) ≈ 18.4% at G = 0.5'], ['Slotted ALOHA', 'send only at slot boundaries', '1/e ≈ 36.8% at G = 1'], ['CSMA (1-/non-/p-persistent)', 'listen before talking', 'higher; depends on propagation delay'], ['CSMA/CD (Ethernet)', 'stop when a collision is heard, jam, back off', 'near 100% on short LANs'], ['CSMA/CA (Wi-Fi)', 'wait IFS + random backoff, optional RTS/CTS', 'avoids hidden-terminal collisions'], ['Token passing', 'only the token holder sends', 'no collisions, deterministic']])}
  ${cards([['Binary exponential backoff', 'After the k-th collision, wait a random number of slots in [0, 2^min(k,10) − 1]. Give up after 16.', '🎲'], ['Minimum frame size', 'Frame time ≥ 2 × propagation delay so a sender can still hear a collision: 64 bytes in classic Ethernet.', '📏'], ['Ethernet frame', 'Preamble · dest MAC · src MAC · type · payload 46–1500 B · CRC-32.', '🧾'], ['MAC address', '48-bit hardware address; first 24 bits identify the vendor (OUI).', '🏷️'], ['Switch learning', 'A switch records which port each source MAC came from and forwards only there.', '🧠'], ['VLAN & STP', 'VLANs split one switch into logical LANs; Spanning Tree Protocol removes loops.', '🌲']])}`,
  mount(root) {
    const chart = () => {
      const G = +$('#al-g', root).value / 100; $('#al-gv', root).textContent = G.toFixed(2);
      const W = 520, H = 220, xm = 3, ym = 0.4, X = (g) => 40 + (g / xm) * (W - 60), Y = (s) => H - 30 - (s / ym) * (H - 50);
      const path = (fn) => [...Array(121)].map((_, i) => { const g = (i / 120) * xm; return `${i ? 'L' : 'M'} ${X(g)} ${Y(fn(g))}`; }).join(' ');
      const pure = (g) => g * Math.exp(-2 * g), slot = (g) => g * Math.exp(-g);
      $('#al-chart', root).innerHTML = `<svg class="chart" viewBox="0 0 ${W} ${H}"><line class="ax" x1="40" y1="${H - 30}" x2="${W - 20}" y2="${H - 30}"/><line class="ax" x1="40" y1="10" x2="40" y2="${H - 30}"/>
        ${[0, 1, 2, 3].map((g) => `<text class="tk" x="${X(g)}" y="${H - 12}">${g}</text>`).join('')}${[0.1, 0.2, 0.3].map((s) => `<text class="tk" x="22" y="${Y(s) + 4}">${s}</text><line class="gl" x1="40" x2="${W - 20}" y1="${Y(s)}" y2="${Y(s)}"/>`).join('')}
        <path class="c1" d="${path(slot)}"/><path class="c2" d="${path(pure)}"/>
        <line class="cur" x1="${X(G)}" x2="${X(G)}" y1="10" y2="${H - 30}"/><circle class="c1" cx="${X(G)}" cy="${Y(slot(G))}" r="5"/><circle class="c2" cx="${X(G)}" cy="${Y(pure(G))}" r="5"/>
        <text class="lg c1" x="${W - 170}" y="26">slotted S = G·e⁻ᴳ = ${(slot(G) * 100).toFixed(1)}%</text><text class="lg c2" x="${W - 170}" y="44">pure S = G·e⁻²ᴳ = ${(pure(G) * 100).toFixed(1)}%</text><text class="tk" x="${W / 2}" y="${H}">G (frames per frame-time)</text></svg>`;
    };
    $('#al-g', root).addEventListener('input', chart); chart();
    const sim = () => {
      const n = +$('#sa-n', root).value || 6, p = +$('#sa-p', root).value || 0.1; let ok = 0, col = 0, idle = 0; const slots = [];
      for (let t = 0; t < 60; t++) { const k = [...Array(n)].filter(() => Math.random() < p).length; slots.push(k); k === 1 ? ok++ : k ? col++ : idle++; }
      $('#sa-out', root).innerHTML = `<div class="slots">${slots.map((k) => `<span class="slot s${Math.min(k, 2)}" title="${k} sender(s)">${k || ''}</span>`).join('')}</div>
        <div class="stat-row"><div class="stat"><b>${ok}</b><span>✅ success</span></div><div class="stat"><b>${col}</b><span>💥 collision</span></div><div class="stat"><b>${idle}</b><span>idle</span></div><div class="stat"><b>${((ok / 60) * 100).toFixed(0)}%</b><span>measured</span></div><div class="stat"><b>${(n * p * (1 - p) ** (n - 1) * 100).toFixed(0)}%</b><span>theory N·p(1−p)ᴺ⁻¹</span></div></div>
        <p class="muted small center">Best p is 1/N = ${(1 / n).toFixed(2)}.</p>`;
    };
    $('#sa-go', root).addEventListener('click', sim); sim();
  },
  quiz: [
    { q: 'Maximum throughput of slotted ALOHA is about…', o: ['18%', '37%', '50%', '100%'], a: 1 },
    { q: 'Why does Ethernet have a minimum frame size?', o: ['To save bandwidth', 'So the sender is still transmitting when a collision returns', 'To fit the MAC address', 'For encryption'], a: 1 },
    { q: 'Wi-Fi uses CSMA/CA rather than CD because…', o: ['Radios cannot easily listen while transmitting, and hidden terminals exist', 'It is faster', 'Wi-Fi has no collisions', 'Licensing'], a: 0 },
  ],
  terms: [
    ['ALOHA', 'Random access where stations send whenever they have data; slotted ALOHA aligns sends to time slots.', 'Understanding random-access limits.'],
    ['CSMA/CD', 'Carrier sense multiple access with collision detection: listen, send, stop and back off on collision.', 'Classic shared Ethernet.'],
    ['CSMA/CA', 'Collision avoidance: random backoff before sending, optional RTS/CTS handshake.', 'Wi-Fi (802.11).'],
    ['Binary exponential backoff', 'After k collisions, wait a random 0…2ᵏ−1 slots.', 'Resolving repeated collisions.'],
    ['MAC address', 'A 48-bit link-layer hardware address.', 'Delivering frames within a LAN.'],
    ['Hidden terminal problem', 'Two stations that cannot hear each other both reach the same access point and collide.', 'Why Wi-Fi uses RTS/CTS.'],
  ],
};

// ============================================================ 6. IP addressing & subnetting
const ip2n = (s) => { const p = s.trim().split('.').map(Number); if (p.length !== 4 || p.some((x) => !(x >= 0 && x <= 255))) return null; return ((p[0] << 24) >>> 0) + (p[1] << 16) + (p[2] << 8) + p[3]; };
const n2ip = (n) => [n >>> 24, (n >>> 16) & 255, (n >>> 8) & 255, n & 255].join('.');
const ipSubnet = {
  id: 'ip-subnet', section: S, group: 'Network Layer', title: 'IP Addressing, Subnetting & CIDR', icon: '🏠', level: 'Intermediate',
  tags: ['IPv4', 'CIDR', 'subnet mask', 'NAT'],
  summary: 'IPv4 addresses, classes, subnet masks and CIDR — with a calculator that shows the bits.',
  tldr: 'An IPv4 address is 32 bits, written as four bytes. A <b>prefix /n</b> (subnet mask) says the first n bits are the <b>network</b> and the rest are the <b>host</b>. Hosts in a /n = 2³²⁻ⁿ − 2 (network and broadcast addresses are reserved).',
  html: `<h3>Subnet calculator</h3>
  <div class="panel"><div class="row"><input id="ip-a" class="mono" value="192.168.10.77" style="width:150px"> / <input type="number" id="ip-p" value="26" min="0" max="32"><label>borrow <input type="number" id="ip-k" value="2" min="0" max="6"> bits to subnet</label></div><div id="ip-out"></div></div>
  ${table(['Class', 'First bits', 'Range', 'Default mask', 'Use'], [['A', '0', '1.0.0.0 – 126.255.255.255', '/8', 'huge networks'], ['B', '10', '128.0.0.0 – 191.255.255.255', '/16', 'medium'], ['C', '110', '192.0.0.0 – 223.255.255.255', '/24', 'small'], ['D', '1110', '224.0.0.0 – 239.255.255.255', '—', 'multicast'], ['E', '1111', '240.0.0.0 – 255.255.255.255', '—', 'reserved']])}
  ${cards([['CIDR', 'Classless addressing: any prefix length. Enables route aggregation (supernetting).', '🧮'], ['Private ranges', '10.0.0.0/8, 172.16.0.0/12, 192.168.0.0/16 — not routed on the Internet.', '🔒'], ['NAT', 'A router rewrites private source IPs/ports to its one public IP.', '🎭'], ['ARP', 'Asks "who has IP X?" on the LAN and caches the MAC reply.', '📢'], ['ICMP', 'Error and diagnostic messages: ping (echo), traceroute (TTL exceeded).', '🩺'], ['DHCP', 'Hands out IP, mask, gateway and DNS automatically.', '🎁'], ['IPv6', '128-bit addresses (2001:db8::1), no NAT needed, simplified header, no broadcast.', '6️⃣'], ['Fragmentation', 'IPv4 routers split packets larger than the MTU; offset field reassembles them.', '🧩']])}`,
  mount(root) {
    const draw = () => {
      const ip = ip2n($('#ip-a', root).value), p = Math.max(0, Math.min(32, +$('#ip-p', root).value)), k = Math.max(0, Math.min(6, +$('#ip-k', root).value || 0));
      if (ip == null) { $('#ip-out', root).innerHTML = '<p class="bad">Enter a valid IPv4 address.</p>'; return; }
      const mask = p ? (0xffffffff << (32 - p)) >>> 0 : 0, net = (ip & mask) >>> 0, bc = (net | (~mask >>> 0)) >>> 0;
      const hosts = p >= 31 ? (p === 31 ? 2 : 1) : 2 ** (32 - p) - 2, o1 = ip >>> 24;
      const cls = o1 < 128 ? 'A' : o1 < 192 ? 'B' : o1 < 224 ? 'C' : o1 < 240 ? 'D' : 'E';
      const priv = (ip >>> 24) === 10 || (ip >>> 20) === 0xac1 || (ip >>> 16) === 0xc0a8;
      const bits = ip.toString(2).padStart(32, '0');
      const bitRow = `<div class="ipbits mono">${[...bits].map((b, i) => `${i && i % 8 === 0 ? '<i>.</i>' : ''}<span class="${i < p ? 'nb' : i < p + k ? 'sb' : 'hb'}">${b}</span>`).join('')}</div><div class="muted small center"><span class="nb">■ network (${p})</span> <span class="sb">■ subnet (${Math.min(k, 32 - p)})</span> <span class="hb">■ host (${Math.max(0, 32 - p - k)})</span></div>`;
      const sp = p + k; let subs = '';
      if (k && sp <= 30) {
        const size = 2 ** (32 - sp);
        subs = table(['Subnet', 'Network', 'First host', 'Last host', 'Broadcast'], [...Array(Math.min(2 ** k, 16))].map((_, i) => { const n = net + i * size; return [`#${i + 1} /${sp}`, n2ip(n), n2ip(n + 1), n2ip(n + size - 2), n2ip(n + size - 1)]; })) + `<p class="muted small">${2 ** k} subnets × ${size - 2} usable hosts each.</p>`;
      }
      $('#ip-out', root).innerHTML = `${bitRow}<div class="stat-row">${[['network', n2ip(net)], ['broadcast', n2ip(bc)], ['first host', p < 31 ? n2ip(net + 1) : n2ip(net)], ['last host', p < 31 ? n2ip(bc - 1) : n2ip(bc)], ['mask', n2ip(mask)], ['wildcard', n2ip(~mask >>> 0)], ['usable hosts', hosts.toLocaleString()], ['class / scope', `${cls}${priv ? ' · private' : ' · public'}`]].map(([a, b]) => `<div class="stat"><b class="mono" style="font-size:1rem">${b}</b><span>${a}</span></div>`).join('')}</div>${subs}`;
    };
    root.addEventListener('input', (e) => { if (e.target.id?.startsWith('ip-')) draw(); });
    draw();
  },
  quiz: [
    { q: 'How many usable hosts in a /27?', o: ['32', '30', '27', '62'], a: 1, e: '2⁵ − 2 = 30.' },
    { q: 'The subnet mask for /20 is…', o: ['255.255.240.0', '255.255.255.240', '255.255.0.0', '255.240.0.0'], a: 0 },
    { q: 'Which is a private address?', o: ['8.8.8.8', '172.20.1.5', '192.169.1.1', '11.0.0.1'], a: 1, e: '172.16.0.0/12 covers 172.16–172.31.' },
  ],
  terms: [
    ['IPv4 address', 'A 32-bit logical address written as four decimal bytes.', 'Identifying hosts across networks.'],
    ['Subnet mask / prefix', 'Marks which bits of an address are the network part (/24 = 255.255.255.0).', 'Deciding whether a destination is local.'],
    ['CIDR', 'Classless inter-domain routing: arbitrary prefix lengths and route aggregation.', 'Allocating and summarising address blocks.'],
    ['NAT', 'Translating private addresses to a public one at the router.', 'Sharing one public IP across a home or office.'],
    ['ARP', 'Resolves an IP address to a MAC address on the local network.', 'Sending the first frame to a neighbour.'],
    ['ICMP', 'The Internet\'s error and diagnostic protocol (ping, traceroute).', 'Troubleshooting connectivity.'],
    ['IPv6', '128-bit addressing with a simpler header and no need for NAT.', 'The long-term replacement for IPv4.'],
  ],
};

// ============================================================ 7. Routing
const RN = [{ id: 'A', x: 80, y: 90 }, { id: 'B', x: 250, y: 50 }, { id: 'C', x: 250, y: 200 }, { id: 'D', x: 420, y: 120 }, { id: 'E', x: 560, y: 210 }];
const RE = [['A', 'B', 1], ['A', 'C', 5], ['B', 'C', 2], ['B', 'D', 4], ['C', 'D', 1], ['D', 'E', 3], ['C', 'E', 6]];
function dvRounds(nodes, edges, poison, init = null, maxR = 20) {
  const ids = nodes.map((n) => n.id), INF = 16, cost = (a, b) => { const e = edges.find((x) => (x[0] === a && x[1] === b) || (x[1] === a && x[0] === b)); return e ? e[2] : null; };
  let V = init || Object.fromEntries(ids.map((x) => [x, Object.fromEntries(ids.map((y) => [y, x === y ? [0, x] : cost(x, y) != null ? [cost(x, y), y] : [INF, '-']]))]));
  const out = [{ V, changed: [] }];
  for (let r = 0; r < maxR; r++) {
    const NV = {}, ch = [];
    for (const x of ids) {
      NV[x] = {};
      for (const y of ids) {
        if (x === y) { NV[x][y] = [0, x]; continue; }
        let best = [INF, '-'];
        for (const v of ids) {
          const c = cost(x, v); if (c == null) continue;
          let dv = V[v][y][0]; if (poison && V[v][y][1] === x) dv = INF;
          const t = Math.min(INF, c + dv); if (t < best[0]) best = [t, v];
        }
        NV[x][y] = best; if (best[0] !== V[x][y][0] || best[1] !== V[x][y][1]) ch.push(`${x}${y}`);
      }
    }
    V = NV; out.push({ V, changed: ch });
    if (!ch.length) break;
  }
  return out;
}
const routing = {
  id: 'routing', section: S, group: 'Network Layer', title: 'Routing: Distance Vector & Link State', icon: '🧭', level: 'Advanced',
  tags: ['RIP', 'OSPF', 'BGP', 'count to infinity'],
  summary: 'How routers build forwarding tables: Bellman-Ford distance vectors, Dijkstra link state, and why counting to infinity happens.',
  tldr: '<b>Distance vector</b> (RIP): each router tells its neighbours its distance to every destination and updates with Bellman-Ford, D(x,y) = min over neighbours v of c(x,v) + D(v,y). <b>Link state</b> (OSPF): every router floods its links, so all know the full map and run Dijkstra. Between ISPs, <b>BGP</b> uses path vectors and policy.',
  html: `<h3>Distance-vector rounds</h3>
  <div id="rt-tabs"></div>
  ${table(['', 'Distance vector', 'Link state'], [['knows', 'only neighbours\' vectors', 'the whole topology'], ['algorithm', 'Bellman-Ford (distributed)', 'Dijkstra (local)'], ['messages', 'vector to neighbours, periodically', 'link-state packets flooded to all'], ['convergence', 'slow; count-to-infinity', 'fast'], ['examples', 'RIP (max 15 hops)', 'OSPF, IS-IS']])}
  ${cards([['Split horizon / poison reverse', 'Do not advertise a route back to the neighbour you learned it from (or advertise it as ∞).', '☠️'], ['Intra- vs inter-domain', 'RIP/OSPF inside an autonomous system; BGP between ASes.', '🏢'], ['BGP', 'Path-vector protocol: routes carry the full AS path; chosen by policy, not just cost.', '🌍'], ['Longest prefix match', 'Forwarding picks the most specific matching route: /24 beats /16.', '🎯'], ['Static vs dynamic routing', 'Hand-configured routes vs routes learned from a protocol.', '⚙️'], ['Hierarchical routing', 'OSPF areas and ASes keep tables small.', '🗂️']])}`,
  mount(root) {
    const mk = (nodes, edges, initFn, note) => (el) => {
      el.innerHTML = `<div class="row"><label><input type="checkbox" class="rt-poison"> poison reverse</label><span class="muted small">${note}</span></div><div class="rt-p"></div>`;
      const ids = nodes.map((n) => n.id);
      const run = () => {
        const poison = $('.rt-poison', el).checked; const { R, broken } = initFn(poison);
        new Player($('.rt-p', el), {
          render: (s, f) => {
            const tbl = gridHTML(ids.length, ids.length, (r, c) => { const [d, h] = f.V[ids[r]][ids[c]]; return { cls: f.changed.includes(`${ids[r]}${ids[c]}`) ? 'active' : d >= 16 ? 'dim' : '', txt: d >= 16 ? '∞' : `${d}<sub>${h}</sub>` }; }, { rowHead: ids.map((x) => `${x}'s table`), colHead: ids.map((x) => `to ${x}`) });
            s.innerHTML = `<div class="rt-wrap">${graphSVG({ nodes, edges: edges.map(([u, v, w]) => ({ u, v, w })).concat(broken ? [{ u: broken[0], v: broken[1], w: '✕' }] : []), edgeCls: broken ? { [`${broken[0]}-${broken[1]}`]: 'bad' } : {}, w: 640, h: 250 })}<div>${tbl}<div class="muted small center">cell = cost<sub>next hop</sub></div></div></div>`;
          }, height: 300,
        }).load(R.map((x, i) => ({ ...x, msg: i === 0 ? (broken ? `Link ${broken[0]}–${broken[1]} just failed. Tables still hold the old routes.` : 'Round 0: each router only knows its direct links.') : x.changed.length ? `Round ${i}: every router recomputes min(c(x,v) + Dᵥ(y)). <b>${x.changed.length}</b> entries changed.` : `Round ${i}: nothing changed — <b>converged</b>.` })));
      };
      $('.rt-poison', el).addEventListener('change', run); run();
    };
    const line = [{ id: 'A', x: 100, y: 120 }, { id: 'B', x: 320, y: 120 }, { id: 'C', x: 540, y: 120 }];
    tabs($('#rt-tabs', root), [
      { label: 'Converge a network', mount: mk(RN, RE, (poison) => ({ R: dvRounds(RN, RE, poison) }), 'Five routers start knowing only their neighbours.') },
      { label: 'Count to infinity', mount: mk(line, [['A', 'B', 1]], (poison) => { const conv = dvRounds(line, [['A', 'B', 1], ['B', 'C', 1]], false).at(-1).V; return { R: dvRounds(line, [['A', 'B', 1]], poison, conv, 18), broken: ['B', 'C'] }; }, 'Link B–C fails. Without poison reverse, A and B bounce bad news up to 16 (= ∞ in RIP).') },
    ]);
  },
  quiz: [
    { q: 'Which protocol uses link-state routing?', o: ['RIP', 'OSPF', 'BGP', 'ARP'], a: 1 },
    { q: 'The count-to-infinity problem affects…', o: ['Link-state routing', 'Distance-vector routing', 'Static routing', 'Switches'], a: 1 },
    { q: 'Routes 10.1.0.0/16 and 10.1.2.0/24 both match 10.1.2.9. Which is used?', o: ['/16', '/24', 'Both', 'Neither'], a: 1, e: 'Longest prefix match.' },
  ],
  terms: [
    ['Distance-vector routing', 'Routers share distance tables with neighbours and update via Bellman-Ford.', 'RIP; small networks.'],
    ['Link-state routing', 'Routers flood link information and each computes shortest paths with Dijkstra.', 'OSPF, IS-IS in larger networks.'],
    ['Count-to-infinity', 'After a failure, distance-vector routers keep raising a route\'s cost via each other.', 'Why RIP caps distances at 16.'],
    ['Poison reverse', 'Advertise a route as infinite to the neighbour you route it through.', 'Preventing two-node routing loops.'],
    ['BGP', 'The path-vector protocol that routes between autonomous systems by policy.', 'Internet-scale routing.'],
    ['Longest prefix match', 'Choose the forwarding entry with the most specific matching prefix.', 'Router forwarding decisions.'],
  ],
};

// ============================================================ 8. TCP & UDP
const tcpUdp = {
  id: 'tcp-udp', section: S, group: 'Transport Layer', title: 'TCP vs UDP, Handshakes & Ports', icon: '🤝', level: 'Intermediate',
  tags: ['3-way handshake', 'ports', 'segment', 'TIME_WAIT'],
  summary: 'Reliable byte streams vs fire-and-forget datagrams; the 3-way handshake, sequence numbers and connection teardown.',
  tldr: '<b>TCP</b> is connection-oriented: a <b>3-way handshake</b> (SYN, SYN-ACK, ACK) sets up sequence numbers, then it gives reliable, ordered, flow- and congestion-controlled delivery. <b>UDP</b> just sends datagrams: no connection, no guarantees, tiny 8-byte header — ideal for real-time traffic and DNS.',
  html: `<h3>A TCP connection, start to finish</h3><div class="panel"><div id="tcp-p"></div></div>
  ${table(['', 'TCP', 'UDP'], [['connection', 'yes (handshake)', 'no'], ['reliability', 'ACKs, retransmission', 'none'], ['ordering', 'in-order byte stream', 'datagrams may reorder'], ['flow / congestion control', 'yes / yes', 'no / no'], ['header', '20–60 bytes', '8 bytes'], ['used by', 'HTTP/1–2, SMTP, SSH, FTP', 'DNS, VoIP, games, video, QUIC (HTTP/3)']])}
  ${table(['Port', 'Service'], [['20/21', 'FTP data / control'], ['22', 'SSH'], ['23', 'Telnet'], ['25', 'SMTP'], ['53', 'DNS'], ['67/68', 'DHCP'], ['80 / 443', 'HTTP / HTTPS'], ['110 / 143', 'POP3 / IMAP']])}
  ${cards([['Socket', 'An endpoint: (IP, port). A TCP connection is identified by the 4-tuple.', '🔌'], ['Sequence number', 'Byte offset of the segment\'s first byte; random initial value (ISN).', '🔢'], ['Cumulative ACK', 'ACK n = "I have everything before byte n".', '✅'], ['Flow control', 'Receiver advertises its free buffer (rwnd); the sender never sends more than that.', '🚰'], ['Fast retransmit', '3 duplicate ACKs → resend immediately, without waiting for the timeout.', '⚡'], ['SYN flood', 'Attack that leaves many half-open connections; mitigated by SYN cookies.', '🌊']])}`,
  mount(root) {
    seqPlayer($('#tcp-p', root), {
      msgs: [
        { dir: 'r', label: 'SYN seq=1000', msg: 'Client picks an initial sequence number and sends <b>SYN</b>.' },
        { dir: 'l', label: 'SYN-ACK seq=5000 ack=1001', msg: 'Server picks its own ISN and acknowledges client\'s SYN (SYN uses one sequence number).' },
        { dir: 'r', label: 'ACK seq=1001 ack=5001', msg: 'Client acknowledges — connection <b>ESTABLISHED</b> both sides. That\'s the 3-way handshake.' },
        { dir: 'r', label: 'DATA seq=1001 len=100', msg: 'Client sends 100 bytes starting at byte 1001.' },
        { dir: 'l', label: 'ACK ack=1101', msg: 'Server: "got everything up to 1100, next expected 1101" (cumulative ACK).' },
        { dir: 'r', label: 'FIN seq=1101', msg: 'Client is done sending → <b>FIN</b>.' },
        { dir: 'l', label: 'ACK ack=1102', msg: 'Server acknowledges. The connection is now half-closed.' },
        { dir: 'l', label: 'FIN seq=5001', msg: 'Server finishes too and sends its own FIN.' },
        { dir: 'r', label: 'ACK ack=5002', msg: 'Client ACKs and waits in <b>TIME_WAIT</b> (2×MSL) in case the ACK is lost. 4-way teardown complete.' },
      ],
      stL: ['SYN_SENT', '', 'ESTABLISHED', '', '', 'FIN_WAIT_1', 'FIN_WAIT_2', '', 'TIME_WAIT'],
      stR: ['SYN_RCVD', 'ESTABLISHED', '', '', '', 'CLOSE_WAIT', 'LAST_ACK', '', 'CLOSED'],
    });
  },
  quiz: [
    { q: 'The three segments of the TCP handshake are…', o: ['SYN, ACK, FIN', 'SYN, SYN-ACK, ACK', 'HELLO, OK, GO', 'SYN, FIN, ACK'], a: 1 },
    { q: 'DNS queries normally use…', o: ['TCP port 80', 'UDP port 53', 'TCP port 25', 'UDP port 67'], a: 1 },
    { q: 'Why does TIME_WAIT exist?', o: ['To save memory', 'So a lost final ACK can be resent and old segments die out', 'To encrypt data', 'It is a bug'], a: 1 },
  ],
  terms: [
    ['TCP', 'Connection-oriented transport giving a reliable, ordered byte stream with flow and congestion control.', 'Web, email, file transfer, SSH.'],
    ['UDP', 'Connectionless transport that sends independent datagrams with no delivery guarantee.', 'DNS, streaming, games, VoIP.'],
    ['Three-way handshake', 'SYN → SYN-ACK → ACK, which opens a TCP connection and syncs sequence numbers.', 'Connection setup and SYN-flood analysis.'],
    ['Port number', 'A 16-bit number identifying a process/service on a host.', 'Running many services on one IP.'],
    ['Flow control (rwnd)', 'The receiver advertises its free buffer space so the sender never overwhelms it.', 'Slow receivers.'],
    ['TIME_WAIT', 'State after closing that waits 2×MSL before reusing the connection.', 'Debugging "address already in use".'],
  ],
};

// ============================================================ 9. Congestion control
function cwndSim(variant, ss0, events, R = 30) {
  let cw = 1, ss = ss0; const pts = [];
  for (let t = 1; t <= R; t++) {
    pts.push({ t, cw, ss });
    const e = events[t];
    if (e === 'T') { ss = Math.max(2, Math.floor(cw / 2)); cw = 1; }
    else if (e === 'D') { ss = Math.max(2, Math.floor(cw / 2)); cw = variant === 'reno' ? ss : 1; }
    else if (cw < ss) cw = Math.min(cw * 2, ss);
    else cw += 1;
  }
  return pts;
}
const congestion = {
  id: 'congestion', section: S, group: 'Transport Layer', title: 'TCP Congestion Control', icon: '🚦', level: 'Advanced',
  tags: ['slow start', 'AIMD', 'Tahoe', 'Reno'],
  summary: 'Slow start, congestion avoidance, fast retransmit and fast recovery — plotted RTT by RTT.',
  tldr: 'TCP limits how much is in flight with a <b>congestion window (cwnd)</b>. <b>Slow start</b> doubles cwnd each RTT until <b>ssthresh</b>; then <b>congestion avoidance</b> adds 1 per RTT (additive increase). On loss, ssthresh = cwnd/2 (multiplicative decrease). <b>Tahoe</b> always restarts at 1; <b>Reno</b> resumes from ssthresh after 3 duplicate ACKs.',
  html: `<h3>cwnd over time</h3>
  <div class="panel"><div class="row"><label>initial ssthresh <input type="number" id="cg-ss" value="16" min="2" max="64"></label><label>loss events <input id="cg-ev" value="D@10, T@20" class="mono" style="width:140px"></label><span class="muted small">D = 3 dup ACKs, T = timeout, @ = RTT</span></div><div id="cg-chart" class="center"></div></div>
  ${table(['Event', 'Tahoe', 'Reno'], [['cwnd < ssthresh', 'slow start: cwnd ×2 per RTT', 'same'], ['cwnd ≥ ssthresh', 'congestion avoidance: +1 MSS per RTT', 'same'], ['3 duplicate ACKs', 'ssthresh = cwnd/2, cwnd = 1', 'ssthresh = cwnd/2, cwnd = ssthresh (fast recovery)'], ['timeout', 'ssthresh = cwnd/2, cwnd = 1', 'same']])}
  ${callout('<b>Effective window</b> = min(cwnd, rwnd). Congestion control protects the <i>network</i>; flow control protects the <i>receiver</i>.', 'info')}
  ${cards([['AIMD', 'Additive increase, multiplicative decrease — converges to a fair share between flows.', '📈'], ['CUBIC', 'Linux default: cwnd grows as a cubic function of time since the last loss.', '🧊'], ['BBR', 'Google\'s model-based approach: estimates bottleneck bandwidth and RTT instead of reacting to loss.', '🏎️'], ['RED / ECN', 'Routers drop or mark packets early to signal congestion before queues overflow.', '🚩']])}`,
  mount(root) {
    const draw = () => {
      const ss0 = +$('#cg-ss', root).value || 16, ev = {}; for (const m of $('#cg-ev', root).value.matchAll(/([DT])\s*@\s*(\d+)/gi)) ev[+m[2]] = m[1].toUpperCase();
      const A = cwndSim('tahoe', ss0, ev), B = cwndSim('reno', ss0, ev), max = Math.max(...A.map((p) => p.cw), ...B.map((p) => p.cw), ss0) + 2;
      const W = 600, H = 260, X = (t) => 40 + ((t - 1) / 29) * (W - 60), Y = (v) => H - 30 - (v / max) * (H - 50);
      const line = (pts, k = 'cw') => pts.map((p, i) => `${i ? 'L' : 'M'} ${X(p.t)} ${Y(p[k])}`).join(' ');
      $('#cg-chart', root).innerHTML = `<svg class="chart" viewBox="0 0 ${W} ${H}"><line class="ax" x1="40" y1="${H - 30}" x2="${W - 20}" y2="${H - 30}"/><line class="ax" x1="40" y1="10" x2="40" y2="${H - 30}"/>
        ${[5, 10, 15, 20, 25, 30].map((t) => `<text class="tk" x="${X(t)}" y="${H - 12}">${t}</text>`).join('')}${[...Array(5)].map((_, i) => { const v = Math.round(((i + 1) * max) / 5); return `<text class="tk" x="22" y="${Y(v) + 4}">${v}</text><line class="gl" x1="40" x2="${W - 20}" y1="${Y(v)}" y2="${Y(v)}"/>`; }).join('')}
        ${Object.entries(ev).map(([t, k]) => `<line class="cur" x1="${X(+t)}" x2="${X(+t)}" y1="10" y2="${H - 30}"/><text class="tk" x="${X(+t)}" y="20">${k === 'T' ? '⏰' : '3×dup'}</text>`).join('')}
        <path class="c3" d="${line(B, 'ss')}" stroke-dasharray="4 4"/><path class="c2" d="${line(A)}"/><path class="c1" d="${line(B)}"/>
        ${B.map((p) => `<circle class="c1" cx="${X(p.t)}" cy="${Y(p.cw)}" r="3"/>`).join('')}
        <text class="lg c1" x="60" y="30">Reno</text><text class="lg c2" x="60" y="48">Tahoe</text><text class="lg c3" x="60" y="66">ssthresh (Reno)</text><text class="tk" x="${W / 2}" y="${H}">transmission round (RTT)</text></svg>`;
    };
    root.addEventListener('input', (e) => { if (e.target.id?.startsWith('cg-')) draw(); });
    draw();
  },
  quiz: [
    { q: 'During slow start, cwnd…', o: ['Grows by 1 each RTT', 'Doubles each RTT', 'Stays constant', 'Halves each RTT'], a: 1 },
    { q: 'cwnd = 20 and a timeout occurs. New ssthresh and cwnd?', o: ['10 and 10', '10 and 1', '20 and 1', '1 and 1'], a: 1 },
    { q: 'What does Reno do on 3 duplicate ACKs that Tahoe does not?', o: ['Ignores them', 'Fast recovery: continues from ssthresh instead of 1', 'Closes the connection', 'Doubles cwnd'], a: 1 },
  ],
  terms: [
    ['Congestion window (cwnd)', 'Sender-side limit on unacknowledged data, adapted to network congestion.', 'Understanding TCP throughput.'],
    ['Slow start', 'cwnd doubles every RTT until it reaches ssthresh or a loss occurs.', 'Quickly finding available bandwidth.'],
    ['Congestion avoidance (AIMD)', 'Add one MSS per RTT; halve on loss.', 'Fair, stable sharing of a bottleneck.'],
    ['ssthresh', 'Slow-start threshold where TCP switches from doubling to linear growth.', 'Reading cwnd graphs.'],
    ['Fast retransmit / fast recovery', 'Resend after 3 duplicate ACKs and continue from ssthresh instead of 1.', 'TCP Reno and later.'],
  ],
};

// ============================================================ 10. Application layer
const appLayer = {
  id: 'app-layer', section: S, group: 'Application & Security', title: 'Application Layer: DNS, HTTP, DHCP, Email', icon: '🌐', level: 'Beginner',
  tags: ['DNS', 'HTTP', 'DHCP', 'SMTP'],
  summary: 'The protocols you use every day: name resolution, the web, automatic addressing and email.',
  tldr: '<b>DNS</b> turns names into IPs via root → TLD → authoritative servers. <b>HTTP</b> is request/response over TCP (or QUIC). <b>DHCP</b> hands out addresses in four steps (DORA). Email is pushed with <b>SMTP</b> and fetched with <b>POP3</b> or <b>IMAP</b>.',
  html: `<div id="app-tabs"></div>
  ${table(['HTTP version', 'Key idea'], [['HTTP/1.0', 'one request per TCP connection'], ['HTTP/1.1', 'persistent connections, pipelining, Host header'], ['HTTP/2', 'binary framing, many streams multiplexed on one connection, header compression'], ['HTTP/3', 'runs over QUIC (UDP), no head-of-line blocking, faster setup']])}
  ${table(['Status', 'Meaning'], [['1xx', 'informational'], ['200 OK, 201 Created, 204 No Content', 'success'], ['301 / 302 / 304', 'moved permanently / found / not modified (use cache)'], ['400 / 401 / 403 / 404', 'bad request / unauthenticated / forbidden / not found'], ['500 / 502 / 503', 'server error / bad gateway / unavailable']])}
  ${cards([['DNS records', 'A (IPv4), AAAA (IPv6), CNAME (alias), MX (mail), NS (name server), TXT.', '📇'], ['Recursive vs iterative', 'The resolver does the legwork (recursive for the client); root/TLD reply with referrals (iterative).', '🔄'], ['Cookies & sessions', 'HTTP is stateless; cookies carry session IDs between requests.', '🍪'], ['SMTP / POP3 / IMAP', 'SMTP sends (port 25/587); POP3 downloads and deletes; IMAP keeps mail on the server, synced.', '✉️'], ['FTP', 'Separate control (21) and data (20) connections; SFTP runs over SSH.', '📁'], ['Client-server vs P2P', 'Central servers vs peers that both serve and consume (BitTorrent).', '🧑‍🤝‍🧑']])}`,
  mount(root) {
    const nodes = [{ id: 'C', label: '💻', x: 60, y: 160 }, { id: 'R', label: 'Res', x: 230, y: 160 }, { id: 'Ro', label: 'Root', x: 430, y: 40 }, { id: 'T', label: '.com', x: 560, y: 160 }, { id: 'A', label: 'Auth', x: 430, y: 280 }];
    const dns = [['C', 'R', 'Laptop asks its resolver: "IP of www.example.com?" (cache miss)'], ['R', 'Ro', 'Resolver asks a root server'], ['Ro', 'R', 'Root: "I don\'t know, but here are the .com TLD servers"'], ['R', 'T', 'Resolver asks the .com TLD server'], ['T', 'R', 'TLD: "ask ns1.example.com (authoritative)"'], ['R', 'A', 'Resolver asks the authoritative server'], ['A', 'R', 'Authoritative: "www.example.com A 93.184.216.34, TTL 3600"'], ['R', 'C', 'Resolver caches it for the TTL and answers the laptop 🎉']];
    tabs($('#app-tabs', root), [
      { label: 'DNS lookup', mount: (el) => new Player(el, { render: (s, f) => { s.innerHTML = graphSVG({ nodes, edges: dns.map(([u, v]) => ({ u, v })), directed: true, edgeCls: { [`${f.u}-${f.v}`]: 'active' }, nodeCls: { [f.u]: 'sel', [f.v]: 'active' }, w: 640, h: 320, r: 26 }); }, height: 320 }).load(dns.map(([u, v, msg]) => ({ u, v, msg }))) },
      { label: 'DHCP (DORA)', mount: (el) => seqPlayer(el, { L: 'New laptop', R: 'DHCP server', msgs: [{ dir: 'r', label: 'DISCOVER (broadcast 255.255.255.255)', msg: '<b>D</b>iscover: "Any DHCP servers out there?" — the laptop has no IP yet, so it broadcasts from 0.0.0.0.' }, { dir: 'l', label: 'OFFER 192.168.1.42, lease 24h', msg: '<b>O</b>ffer: a server proposes an address, mask, gateway and DNS.' }, { dir: 'r', label: 'REQUEST 192.168.1.42', msg: '<b>R</b>equest: the laptop formally asks for the offered address (broadcast, so other servers know).' }, { dir: 'l', label: 'ACK', msg: '<b>A</b>ck: the lease is confirmed. The laptop configures its interface.' }] }) },
      { label: 'HTTP request', mount: (el) => seqPlayer(el, { L: 'Browser', R: 'Web server', msgs: [{ dir: 'r', label: 'GET /index.html HTTP/1.1  Host: example.com', msg: 'The browser sends a request line, headers and (for POST) a body.' }, { dir: 'l', label: '200 OK  Content-Type: text/html', msg: 'The server replies with a status line, headers and the HTML body.' }, { dir: 'r', label: 'GET /style.css  If-None-Match: "abc"', msg: 'The page references more resources; the browser sends a conditional request.' }, { dir: 'l', label: '304 Not Modified', msg: 'Unchanged since last time — use the cached copy. No body sent.' }] }) },
    ]);
  },
  quiz: [
    { q: 'Which DNS record maps a name to an IPv6 address?', o: ['A', 'AAAA', 'MX', 'CNAME'], a: 1 },
    { q: 'The four DHCP messages are…', o: ['SYN, ACK, FIN, RST', 'Discover, Offer, Request, Ack', 'Get, Put, Post, Delete', 'Hello, Update, Ack, Bye'], a: 1 },
    { q: 'Which protocol keeps email on the server and syncs folders?', o: ['SMTP', 'POP3', 'IMAP', 'FTP'], a: 2 },
  ],
  terms: [
    ['DNS', 'The distributed directory that maps domain names to IP addresses and other records.', 'Every web request starts here.'],
    ['DHCP', 'Automatically assigns IP configuration to hosts (Discover, Offer, Request, Ack).', 'Joining a network.'],
    ['HTTP', 'Stateless request/response protocol of the web.', 'Websites and REST APIs.'],
    ['SMTP / POP3 / IMAP', 'SMTP sends mail between servers; POP3 and IMAP let clients read it.', 'Email systems.'],
    ['QUIC', 'Encrypted, multiplexed transport over UDP used by HTTP/3.', 'Faster, more resilient web connections.'],
  ],
};

// ============================================================ 11. Network security
const gcd = (a, b) => (b ? gcd(b, a % b) : a);
const modpow = (b, e, m) => { let r = 1n; b = BigInt(b) % BigInt(m); e = BigInt(e); const M = BigInt(m); while (e > 0n) { if (e & 1n) r = (r * b) % M; b = (b * b) % M; e >>= 1n; } return Number(r); };
const modinv = (a, m) => { let [o, r] = [a, m], [s, t] = [1, 0]; while (r) { const q = Math.floor(o / r); [o, r] = [r, o - q * r]; [s, t] = [t, s - q * t]; } return o === 1 ? ((s % m) + m) % m : null; };
const isPrime = (n) => { if (n < 2) return false; for (let i = 2; i * i <= n; i++) if (n % i === 0) return false; return true; };
const netSec = {
  id: 'net-security', section: S, group: 'Application & Security', title: 'Network Security & Cryptography', icon: '🔐', level: 'Advanced',
  tags: ['RSA', 'Diffie-Hellman', 'TLS', 'firewall'],
  summary: 'Symmetric and public-key crypto, RSA and Diffie-Hellman by hand, signatures, TLS, firewalls and common attacks.',
  tldr: '<b>Symmetric</b> ciphers (AES) use one shared key — fast. <b>Public-key</b> crypto (RSA, ECC) uses a key pair — solves key distribution and enables <b>digital signatures</b>. <b>Diffie-Hellman</b> lets two strangers agree on a secret over a public channel. TLS combines all three.',
  html: `<div id="sec-tabs"></div>
  ${table(['Goal', 'Tool'], [['Confidentiality', 'encryption (AES, ChaCha20, RSA/ECC for key exchange)'], ['Integrity', 'hashes (SHA-256) and MACs (HMAC)'], ['Authentication', 'certificates, signatures, passwords + MFA'], ['Non-repudiation', 'digital signatures'], ['Availability', 'DDoS protection, redundancy']])}
  <h3>TLS 1.3 handshake (simplified)</h3>
  ${steps(['ClientHello: supported ciphers + a Diffie-Hellman key share.', 'ServerHello: chosen cipher + its key share → both compute the same session key.', 'Server sends its <b>certificate</b> (signed by a CA) and a signature proving it owns the private key.', 'Both send Finished; everything after is encrypted with fast symmetric AES-GCM.'])}
  ${cards([['Firewall', 'Packet filter (rules on IP/port), stateful (tracks connections), or application proxy.', '🧱'], ['IDS / IPS', 'Detects (or blocks) suspicious traffic by signatures or anomalies.', '🚨'], ['VPN / IPsec', 'Encrypted tunnel; IPsec has AH (integrity) and ESP (encryption), transport vs tunnel mode.', '🚇'], ['MITM', 'An attacker relays and alters traffic; defeated by authenticated key exchange (certificates).', '🕵️'], ['DoS / DDoS', 'Flooding a target; SYN floods, amplification attacks.', '🌊'], ['Spoofing & ARP poisoning', 'Forging source IPs or MAC mappings to intercept traffic.', '🎭'], ['Hash function', 'Fixed-size fingerprint; one-way and collision-resistant.', '#️⃣'], ['PKI', 'Certificate authorities vouch that a public key belongs to a name.', '📜']])}`,
  mount(root) {
    tabs($('#sec-tabs', root), [
      { label: 'RSA by hand', mount: (el) => {
        el.innerHTML = `<div class="row"><label>p <input type="number" id="rsa-p" value="61"></label><label>q <input type="number" id="rsa-q" value="53"></label><label>e <input type="number" id="rsa-e" value="17"></label><label>message m <input type="number" id="rsa-m" value="65"></label></div><div id="rsa-out"></div>`;
        const go = () => {
          const p = +$('#rsa-p', el).value, q = +$('#rsa-q', el).value, e = +$('#rsa-e', el).value, m = +$('#rsa-m', el).value, out = $('#rsa-out', el);
          if (!isPrime(p) || !isPrime(q) || p === q) return (out.innerHTML = '<p class="bad">p and q must be different primes.</p>');
          const n = p * q, phi = (p - 1) * (q - 1);
          if (gcd(e, phi) !== 1) return (out.innerHTML = `<p class="bad">e must be coprime with φ(n) = ${phi}.</p>`);
          const d = modinv(e, phi); if (m >= n) return (out.innerHTML = `<p class="bad">m must be smaller than n = ${n}.</p>`);
          const c = modpow(m, e, n), back = modpow(c, d, n);
          out.innerHTML = steps([`n = p·q = <b>${n}</b>`, `φ(n) = (p−1)(q−1) = <b>${phi}</b>`, `public key (e, n) = <b>(${e}, ${n})</b>`, `private d = e⁻¹ mod φ(n) = <b>${d}</b> (check: ${e}·${d} mod ${phi} = ${(e * d) % phi})`, `encrypt: c = m^e mod n = ${m}^${e} mod ${n} = <b>${c}</b>`, `decrypt: c^d mod n = ${c}^${d} mod ${n} = <b>${back}</b> ${back === m ? '✅ original message' : ''}`]) + '<p class="muted small">Security rests on factoring: knowing n, finding p and q is hard when they are ~1024-bit primes.</p>';
        };
        el.addEventListener('input', go); go();
      } },
      { label: 'Diffie-Hellman', mount: (el) => {
        el.innerHTML = `<div class="row"><label>public prime p <input type="number" id="dh-p" value="23"></label><label>generator g <input type="number" id="dh-g" value="5"></label><label>Alice secret a <input type="number" id="dh-a" value="6"></label><label>Bob secret b <input type="number" id="dh-b" value="15"></label></div><div id="dh-out"></div>`;
        const go = () => {
          const p = +$('#dh-p', el).value, g = +$('#dh-g', el).value, a = +$('#dh-a', el).value, b = +$('#dh-b', el).value;
          if (!isPrime(p)) return ($('#dh-out', el).innerHTML = '<p class="bad">p must be prime.</p>');
          const A = modpow(g, a, p), B = modpow(g, b, p), s1 = modpow(B, a, p), s2 = modpow(A, b, p);
          $('#dh-out', el).innerHTML = `<div class="dh"><div class="dh-c"><b>👩 Alice</b><p>secret a = ${a}</p><p>sends A = gᵃ mod p = <b>${A}</b></p><p>computes Bᵃ mod p = <b class="good">${s1}</b></p></div>
            <div class="dh-c pub"><b>🌍 Public (Eve sees)</b><p>p = ${p}, g = ${g}</p><p>A = ${A}, B = ${B}</p><p class="muted small">recovering a from A is the discrete-log problem</p></div>
            <div class="dh-c"><b>👨 Bob</b><p>secret b = ${b}</p><p>sends B = gᵇ mod p = <b>${B}</b></p><p>computes Aᵇ mod p = <b class="good">${s2}</b></p></div></div><p class="center">${s1 === s2 ? `Shared secret = <b>${s1}</b> — never sent over the wire 🎉` : 'Mismatch?!'}</p>`;
        };
        el.addEventListener('input', go); go();
      } },
      { label: 'Caesar & Vigenère', mount: (el) => {
        el.innerHTML = `<div class="row"><input id="cz-t" value="ATTACK AT DAWN" style="flex:1"><label>shift / key <input id="cz-k" value="3" style="width:90px"></label></div><div id="cz-out"></div>`;
        const go = () => {
          const t = $('#cz-t', el).value.toUpperCase(), k = $('#cz-k', el).value.toUpperCase(); const sh = /^\d+$/.test(k) ? [+k] : [...k].filter((c) => /[A-Z]/.test(c)).map((c) => c.charCodeAt(0) - 65);
          let j = 0; const enc = [...t].map((c) => (/[A-Z]/.test(c) ? String.fromCharCode(((c.charCodeAt(0) - 65 + (sh[j++ % sh.length] || 0)) % 26) + 65) : c)).join('');
          $('#cz-out', el).innerHTML = `<p>ciphertext: <b class="mono">${esc(enc)}</b></p><p class="muted small">${sh.length === 1 ? 'Caesar: one shift for every letter — only 25 keys, and letter frequencies survive. Broken instantly.' : 'Vigenère: the shift cycles through the key. Stronger, but broken by finding the key length (Kasiski test).'} Real systems use AES.</p>`;
        };
        el.addEventListener('input', go); go();
      } },
    ]);
  },
  quiz: [
    { q: 'In RSA, which key is used to verify a digital signature?', o: ['Signer\'s private key', 'Signer\'s public key', 'Verifier\'s private key', 'A shared secret'], a: 1 },
    { q: 'Diffie-Hellman is used to…', o: ['Sign documents', 'Agree on a shared secret over an insecure channel', 'Hash passwords', 'Compress data'], a: 1 },
    { q: 'Why does TLS switch to AES after the handshake?', o: ['Symmetric encryption is much faster', 'RSA is insecure', 'AES needs no key', 'To save certificates'], a: 0 },
  ],
  terms: [
    ['Symmetric encryption', 'One shared secret key encrypts and decrypts (AES).', 'Bulk data encryption.'],
    ['Public-key cryptography', 'A public key encrypts or verifies; the matching private key decrypts or signs.', 'Key exchange, signatures, certificates.'],
    ['RSA', 'Public-key system based on the difficulty of factoring n = p·q.', 'Signatures and key transport.'],
    ['Diffie-Hellman', 'Key agreement where both sides derive the same secret from exchanged public values.', 'Forward-secret TLS sessions.'],
    ['Digital signature', 'A value made with a private key that anyone can verify with the public key.', 'Authenticity and non-repudiation.'],
    ['Firewall', 'Filters traffic by rules on addresses, ports and connection state.', 'Network perimeter defence.'],
    ['TLS', 'Protocol that authenticates the server and encrypts traffic (HTTPS).', 'Secure web, email and APIs.'],
  ],
};

export default [netModels, netPhysical, errorDet, arq, mac, ipSubnet, routing, tcpUdp, congestion, appLayer, netSec];
