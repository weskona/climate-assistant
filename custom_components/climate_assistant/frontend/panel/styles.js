// Style sheet and logo of the panel.
export const LOGO = `<svg class="logo" xmlns="http://www.w3.org/2000/svg" viewBox="42 42 172 160" width="31" height="29" aria-hidden="true"> <defs> <linearGradient id="ca-bg" x1="0" y1="0" x2="0" y2="1"> <stop offset="0" stop-color="#1c212c"/><stop offset="1" stop-color="#0c0e13"/> </linearGradient> <linearGradient id="ca-arc" x1="46" y1="0" x2="210" y2="0" gradientUnits="userSpaceOnUse"> <stop offset="0" stop-color="#38bdf8"/><stop offset=".5" stop-color="#34d399"/><stop offset="1" stop-color="#fb923c"/> </linearGradient> <linearGradient id="ca-dot" x1="0" y1="0" x2="1" y2="1"> <stop offset="0" stop-color="#38bdf8"/><stop offset="1" stop-color="#fb923c"/> </linearGradient> <radialGradient id="ca-glow" cx="128" cy="134" r="110" gradientUnits="userSpaceOnUse"> <stop offset="0" stop-color="#fb923c" stop-opacity=".16"/><stop offset="1" stop-color="#fb923c" stop-opacity="0"/> </radialGradient> <filter id="ca-soft" x="-30%" y="-30%" width="160%" height="160%"><feGaussianBlur stdDeviation="5"/></filter> </defs> <path d="M 72.6 189.4 A 78 78 0 1 1 183.4 189.4" fill="none" stroke="#ffffff" stroke-opacity=".09" stroke-width="14" stroke-linecap="round"/> <path d="M 72.6 189.4 A 78 78 0 1 1 202.8 107.8" fill="none" stroke="url(#ca-arc)" stroke-width="14" stroke-linecap="round"/> <circle cx="202.8" cy="107.8" r="13" fill="#fb923c" opacity=".45" filter="url(#ca-soft)"/> <circle cx="202.8" cy="107.8" r="9" fill="#ffffff"/> <path d="M 90 138 L 128 105 L 166 138" fill="none" stroke="#f3f5f9" stroke-width="8" stroke-linecap="round" stroke-linejoin="round"/> <path d="M 99 131 V 168 a 6 6 0 0 0 6 6 H 151 a 6 6 0 0 0 6 -6 V 131" fill="none" stroke="#f3f5f9" stroke-width="8" stroke-linecap="round" stroke-linejoin="round"/> <circle cx="128" cy="150" r="9" fill="url(#ca-dot)"/> </svg>`;

export const CSS = `
        :host { --bg:#0b0d12; --panel:#14171e; --text:#f3f5f9; --muted:#8b91a1; --dim:#5d6373;
                --line:rgba(255,255,255,.065); --tile:rgba(255,255,255,.032); --tileb:rgba(255,255,255,.07);
                --heat:#fb923c; --cool:#38bdf8; --green:#34d399; --red:#f87171;
                --c1:#161920; --c2:#12151b; --hdr:rgba(11,13,18,.85); --hdr2:rgba(11,13,18,.92); --pkon:#2a2f3a; --tip:#1d212b; --gf:#10131a; --hl:#e5e7eb;
                --hov:rgba(255,255,255,.18); --amber:#f7b733; --cs:dark;
                display:block; min-height:100vh; color-scheme:dark; background:var(--bg); color:var(--text);
                font-family:'Outfit','Plus Jakarta Sans','Segoe UI',system-ui,sans-serif; }
        :host([data-theme="light"]) { --bg:#eef1f6; --panel:#ffffff; --text:#111827; --muted:#556070; --dim:#6b7686;
                --line:rgba(15,23,42,.12); --tile:rgba(15,23,42,.035); --tileb:rgba(15,23,42,.14);
                --heat:#ea580c; --cool:#0284c7; --green:#059669; --red:#dc2626;
                --c1:#ffffff; --c2:#f6f8fb; --hdr:rgba(238,241,246,.9); --hdr2:rgba(238,241,246,.95); --pkon:#e3e8f0; --tip:#ffffff; --gf:#ffffff; --hl:#334155;
                --hov:rgba(15,23,42,.3); --amber:#b45309; --cs:light; color-scheme:light; }
        :host([data-theme="light"]) .card, :host([data-theme="light"]) .aircard, :host([data-theme="light"]) .scard, :host([data-theme="light"]) .hcard { box-shadow:0 1px 2px rgba(15,23,42,.06); }
        :host([embedded]) { min-height:var(--ca-card-height, 0); }
        :host([embedded]) header { position:static; }
        :host([embedded]) header .menu { display:none; }
        * { box-sizing:border-box; }
        header { display:flex; align-items:center; gap:12px; padding:14px 22px; position:sticky; top:0; z-index:2;
                 background:var(--hdr); backdrop-filter:blur(10px); border-bottom:1px solid var(--line); }
        header h1 { font-size:15px; font-weight:600; letter-spacing:.14em; text-transform:uppercase;
                    color:var(--muted); margin:0; flex:1; display:flex; align-items:center; gap:10px; }
        header h1 .logo { width:31px; height:29px; flex:none; }
        header button { background:var(--tile); border:1px solid var(--tileb); color:var(--text); cursor:pointer;
                        border-radius:12px; width:38px; height:38px; font-size:18px; }
        header button[hidden] { display:none; }
        header button:hover { border-color:var(--hov); }
        header button.on { border-color:rgba(251,146,60,.5); color:var(--heat); }
        .bartitle { font-size:13px; font-weight:600; letter-spacing:.12em; text-transform:uppercase; color:var(--muted); margin-left:4px; }
        main { padding:22px; }
        .bar { display:flex; flex-wrap:wrap; gap:8px; align-items:center; margin-bottom:22px; }
        .bar .label { font-size:13px; font-weight:600; letter-spacing:.14em; text-transform:uppercase; color:var(--muted); margin-right:6px; }
        .outside { display:inline-flex; align-items:center; gap:5px; font-weight:600; font-variant-numeric:tabular-nums; white-space:nowrap; }
        .summary { margin-left:auto; color:var(--muted); font-size:14px; display:flex; align-items:center; gap:12px; }
        .obsrow { display:flex; flex-wrap:wrap; gap:8px; }
        .obs { display:flex; align-items:baseline; gap:10px; padding:8px 12px; border:1px solid var(--line); border-radius:12px; background:rgba(255,255,255,.02); }
        .obs span { font-weight:700; font-variant-numeric:tabular-nums; }
        .obs.cold { border-color:rgba(56,189,248,.5); }
        .obs small { color:#38bdf8; }
        .spark { display:block; width:132px; height:34px; overflow:visible; }
        .spark .area { fill:url(#sparkfill); }
        .spark .line { fill:none; stroke:var(--heat); stroke-width:1.8; stroke-linejoin:round; stroke-linecap:round; }
        .spark .now { fill:var(--heat); }
        .spark .lbl { fill:var(--muted); font-size:9px; }
        @media (max-width:640px) { .spark { width:92px; } }
        .grid { display:grid; grid-template-columns:repeat(auto-fill,minmax(min(270px,100%),1fr)); gap:14px; align-items:start; }
        .card { background:linear-gradient(180deg,var(--c1),var(--c2)); border:1px solid var(--line);
                border-radius:20px; padding:12px 14px; position:relative; overflow:hidden; }
        .card.heating { border-color:rgba(251,146,60,.35); box-shadow:0 0 40px -20px var(--heat) inset; }
        .card.cooling { border-color:rgba(56,189,248,.35); box-shadow:0 0 40px -20px var(--cool) inset; }
        .card.unavailable { opacity:.45; }
        .card h2 { font-size:13px; font-weight:600; letter-spacing:.12em; text-transform:uppercase;
                   color:var(--muted); margin:0 0 6px; cursor:pointer; white-space:nowrap; overflow:hidden; text-overflow:ellipsis; }
        .top { display:flex; align-items:flex-end; justify-content:space-between; gap:8px; }
        .cur { font-size:42px; font-weight:600; line-height:1; letter-spacing:-.02em; }
        .currow { display:flex; align-items:stretch; gap:6px; }
        .side { display:flex; flex-direction:column; justify-content:space-between; align-items:flex-start; padding:3px 0 2px; }
        .curl { font-size:10.5px; font-weight:600; letter-spacing:.1em; text-transform:uppercase; color:var(--dim); line-height:1; }
        .unit { font-size:15px; font-weight:400; line-height:1; color:var(--muted); }
        .badge { padding:2px 8px; border-radius:9px; font-size:11.5px; white-space:nowrap; font-weight:600; background:var(--tile); border:1px solid var(--tileb); color:var(--muted); }
        .badge.heating { color:var(--heat); background:rgba(251,146,60,.12); border-color:rgba(251,146,60,.35); }
        .badge.cooling { color:var(--cool); background:rgba(56,189,248,.12); border-color:rgba(56,189,248,.35); }
        .setpoint { display:flex; align-items:center; gap:6px; margin:0; padding:5px 6px; border-radius:14px; flex:none;
                    background:var(--tile); border:1px solid var(--tileb); }
        .setpoint .mid { min-width:66px; text-align:center; }
        .setpoint .lbl { font-size:10px; font-weight:600; letter-spacing:.1em; text-transform:uppercase; color:var(--dim); }
        .setpoint .val { font-size:21px; font-weight:600; line-height:1.15; }
        .round { width:34px; height:34px; border-radius:11px; border:1px solid var(--tileb); background:var(--tile);
                 color:var(--text); font:inherit; font-size:19px; line-height:1; cursor:pointer; transition:border-color .2s; }
        .round:hover:not(:disabled) { border-color:var(--heat); }
        .modes { display:flex; flex-wrap:wrap; gap:5px; }
        .main { display:flex; align-items:center; justify-content:space-between; gap:8px; margin:0 0 8px; }
        .row3 { display:flex; align-items:center; justify-content:space-between; flex-wrap:wrap; gap:6px 8px; }
        button.chip { display:inline-flex; align-items:center; gap:6px; font:inherit; font-size:12.5px; font-weight:600;
                padding:4px 10px; border-radius:10px; background:var(--tile); border:1px solid var(--tileb);
                color:inherit; cursor:pointer; white-space:nowrap; transition:border-color .2s; }
        button.chip:hover:not(:disabled) { border-color:rgba(255,255,255,.2); }
        button.chip.on { color:var(--heat); background:rgba(251,146,60,.12); border-color:rgba(251,146,60,.45); }
        button.chip.cool.on { color:var(--cool); background:rgba(56,189,248,.12); border-color:rgba(56,189,248,.45); }
        button.chip.save { color:var(--green); background:rgba(52,211,153,.12); border-color:rgba(52,211,153,.4); }
        button:disabled { opacity:.4; cursor:default; }
        select, input[type=number], input[type=text] { font:inherit; font-size:14px; color:var(--text); background:var(--tile);
                border:1px solid var(--tileb); border-radius:12px; padding:8px 12px; }
        select { margin-top:10px; width:100%; }
        /* the arrow is drawn by us: some browsers show none when the chosen entry is long, and the list could then not be opened */
        select { appearance:none; -webkit-appearance:none; padding-right:34px; text-overflow:ellipsis; cursor:pointer;
                background-image:url("data:image/svg+xml;utf8,<svg xmlns='http://www.w3.org/2000/svg' width='12' height='8' viewBox='0 0 12 8'><path d='M1 1.5l5 5 5-5' fill='none' stroke='%239aa3b2' stroke-width='1.6' stroke-linecap='round' stroke-linejoin='round'/></svg>");
                background-repeat:no-repeat; background-position:right 12px center; }
        .pkwrap { position:relative; }
        input.pk { margin-top:10px; width:100%; box-sizing:border-box; }
        .pklist { position:absolute; left:0; right:0; top:100%; z-index:30; max-height:240px; overflow:auto; margin-top:4px; background:var(--c1); border:1px solid var(--tileb); border-radius:12px; box-shadow:0 10px 30px rgba(0,0,0,.5); padding:4px; }
        .pklist[hidden] { display:none; }
        .pki, .pkmore { padding:7px 10px; border-radius:8px; font-size:13px; line-height:1.3; overflow-wrap:anywhere; }
        .pki { cursor:pointer; }
        .pki.on, .pki:hover { background:var(--pkon); }
        .pkmore { color:var(--dim); font-size:12px; }
        .card input.pk { margin-top:8px; padding:5px 10px; font-size:13px; border-radius:10px; }
        .card select { margin-top:8px; padding:5px 10px; font-size:13px; border-radius:10px; }
        /* the drop-down list of every select follows the dark design (it was light with white group headings) */
        select { color-scheme:var(--cs); }
        select option, select optgroup { background:var(--c1); color:var(--text); }
        select optgroup { color:var(--dim); font-style:normal; font-weight:600; }
        select option:checked { background:var(--pkon); color:var(--text); }
        .empty { text-align:center; color:var(--muted); margin-top:48px; grid-column:1/-1; }
        @media (max-width:700px) { main { padding:12px; } .grid { grid-template-columns:1fr; } }

        .chips { display:flex; flex-wrap:wrap; gap:6px; margin-bottom:6px; }
        .tag { display:inline-flex; align-items:center; gap:6px; padding:4px 6px 4px 12px; border-radius:12px; font-size:13px;
               background:rgba(52,211,153,.1); border:1px solid rgba(52,211,153,.3); }
        .tag button { background:none; border:0; color:inherit; cursor:pointer; font-size:16px; padding:0 4px; }
        .entry { display:flex; flex-wrap:wrap; align-items:center; gap:8px; padding:10px 0; border-top:1px solid var(--line); }
        .entry .days { display:flex; gap:4px; }
        .entry .days button { width:34px; padding:6px 0; justify-content:center; }
        .entry input[type=time] { width:120px; color-scheme:var(--cs); }
        .entry .x { flex:none; }
        .badge.warn { color:var(--cool); background:rgba(56,189,248,.12); border-color:rgba(56,189,248,.35); }
        .info { font-size:12px; color:var(--muted); margin-top:8px; display:flex; gap:12px; flex-wrap:wrap; }
        .floorwrap { grid-column:1/-1; min-width:0; }
        .floor { margin-bottom:20px; }
        .floorhd { display:flex; align-items:baseline; flex-wrap:wrap; gap:12px; font-size:15px; font-weight:600; letter-spacing:.14em;
                   text-transform:uppercase; color:var(--muted); margin:6px 0 14px; }
        .floorhd small { font-size:13px; letter-spacing:0; text-transform:none; color:var(--dim); font-weight:400; }
        .areas { display:flex; flex-wrap:wrap; align-items:flex-start; gap:4px 34px; }
        .cards { display:flex; flex-wrap:wrap; align-items:flex-start; gap:12px; }
        .card { width:316px; max-width:100%; }
        @media (max-width:700px) { .areas { display:block; } .card, .ccard { width:100%; } .cards { gap:10px; } }
        /* fingers instead of a mouse (tablet, phone): bigger touch targets */
        @media (pointer:coarse) { .chip { min-height:36px; } .ccard .rbtn { width:42px; height:42px; } .snb { min-height:42px; } .round { min-width:40px; min-height:40px; } }
        @media (max-width:640px) { .cntpill { padding:8px 9px; } .cntpill .seg { gap:4px; } .cntpill.win .seg + .seg { margin-left:2px; padding-left:8px; } }
        @media (max-width:430px) { header button { width:34px; height:34px; font-size:16px; border-radius:11px; } header { gap:6px; } header h1 { min-width:0; flex:1 1 0; gap:0; } header h1 .logo, header h1 span { display:none; } .daypill { display:none !important; } /* the shutter section says it too ("Heute: Werktag") */ .modepill, .daypill { padding:7px; } }
        /* very narrow phones */
        @media (max-width:360px) { header { gap:4px; padding:10px 6px; } header h1 { margin:0 -4px; } .cntpill { padding:8px 7px; } .cntpill.win .seg + .seg { padding-left:6px; } main { padding:8px; } header button { width:32px; height:32px; } .modepill { padding:6px; } .cntpill .seg { gap:3px; } .cntpill svg { width:14px; height:14px; } }
        .filters { margin-bottom:20px; }
        .frow { display:flex; flex-wrap:wrap; gap:8px; align-items:center; margin-bottom:8px; }
        .frow select { margin:0; width:auto; min-width:150px; }
        .frow input { flex:1; min-width:160px; margin:0; }
        .frow [hidden] { display:none; }
        .chip small { opacity:.65; margin-left:2px; }
        .airwrap { grid-column:1/-1; }
        .airtop { display:flex; flex-wrap:wrap; align-items:center; justify-content:space-between; gap:8px 16px; margin-bottom:14px; }
        .airsum { font-size:14px; color:var(--muted); } .airdays { display:flex; gap:6px; }
        .airgrid { display:grid; grid-template-columns:repeat(auto-fill,minmax(320px,1fr)); gap:14px; align-items:start; }
        .aircard { background:linear-gradient(180deg,var(--c1),var(--c2)); border:1px solid var(--line); border-radius:20px; padding:14px 16px; display:flex; flex-direction:column; gap:10px; }
        .aircard.bad { border-color:rgba(248,113,113,.45); } .aircard.mid { border-color:rgba(247,183,51,.4); } .aircard.good { border-color:rgba(52,211,153,.3); }
        .airhd { display:flex; justify-content:space-between; align-items:center; gap:8px; } .airhd h3 { margin:0; font-size:13px; font-weight:600; letter-spacing:.12em; text-transform:uppercase; color:var(--muted); }
        .airv { font-size:11.5px; font-weight:600; padding:1px 10px; border-radius:999px; border:1px solid var(--tileb); color:var(--muted); }
        .airv.good { color:var(--green); border-color:rgba(52,211,153,.4); background:rgba(52,211,153,.1); } .airv.mid { color:var(--gold, var(--amber)); border-color:rgba(247,183,51,.4); background:rgba(247,183,51,.12); } .airv.bad { color:var(--red); border-color:rgba(248,113,113,.4); background:rgba(248,113,113,.1); }
        .airtiles { display:grid; grid-template-columns:repeat(auto-fit,minmax(86px,1fr)); gap:8px; }
        .at { background:var(--tile); border:1px solid var(--tileb); border-radius:12px; padding:8px 10px; display:flex; flex-direction:column; gap:2px; }
        .at span { font-size:10.5px; font-weight:600; letter-spacing:.1em; text-transform:uppercase; color:var(--dim); } .at b { font-size:18px; font-weight:600; white-space:nowrap; } .at b.bad { color:var(--red); } .at b.mid { color:var(--gold, var(--amber)); } .at small { font-size:11px; color:var(--dim); }
        .airl { font-size:11px; letter-spacing:.1em; text-transform:uppercase; color:var(--dim); margin-bottom:-4px; }
        .airchart { width:100%; height:56px; } .airchart .ap { fill:none; stroke:var(--cool); stroke-width:1.8; stroke-linejoin:round; } .airchart .al { stroke-width:1; stroke-dasharray:4 4; opacity:.7; } .airchart .al.bad { stroke:var(--red); } .airchart .al.mid { stroke:var(--gold, var(--amber)); }
        .airtiles .at small { display:block; font-size:11px; opacity:.7; }
        .airflag { font-size:12.5px; border-radius:10px; padding:6px 10px; border:1px solid var(--tileb); } .airflag.bad { color:var(--red); background:rgba(248,113,113,.08); border-color:rgba(248,113,113,.3); } .airflag.mid { color:var(--gold, var(--amber)); background:rgba(247,183,51,.08); border-color:rgba(247,183,51,.3); }
        .airstats { font-size:12px; color:var(--muted); display:flex; flex-direction:column; gap:3px; } .airstats .dim { color:var(--dim); }
        .mini.hum { color:var(--cool); } .mini.hum.high { color:var(--red); } .mini.vent { color:var(--green); } .mini.vinfo { color:var(--muted, inherit); } .mini.vinfo.yes { color:var(--green); } .mini.co2.good { color:var(--green); } .mini.co2.mid { color:var(--gold, var(--amber)); } .mini.co2.bad { color:var(--red); }
        .card .area { font-size:11.5px; color:var(--dim); margin:-3px 0 6px; }
        .lgroup[hidden] { display:none; }
        /* ---- settings: navigation on the left, lists and details side by side ---- */
        .setwrap { grid-column:1/-1; }
        .set { display:flex; flex-direction:column; gap:14px; }
        .snav { display:flex; flex-direction:row; gap:4px; overflow:auto; border-bottom:1px solid var(--line); }
        .snav .snb { width:auto; white-space:nowrap; border-radius:12px 12px 0 0; border-width:0 0 2px; padding:11px 16px; }
        .snav .snb.on { background:none; border-color:var(--cool); color:var(--cool); }
        .rlayout { display:grid; grid-template-columns:250px minmax(0,1fr); gap:16px; align-items:start; }
        .rmain { min-width:0; }
        .rhead { margin-bottom:6px; } .rhead h3 { margin:0; font-size:18px; } .rhead small { color:var(--dim); font-size:12.5px; }
        .rlist { position:sticky; top:76px; max-height:calc(100vh - 100px); overflow:auto; background:linear-gradient(180deg,var(--c1),var(--c2)); border:1px solid var(--line); border-radius:16px; padding:8px; }
        .rfl { display:flex; justify-content:space-between; width:100%; font:inherit; font-size:11px; letter-spacing:.1em; text-transform:uppercase; color:var(--dim); background:none; border:0; padding:10px 8px 4px; cursor:pointer; text-align:left; } .rfl small { letter-spacing:0; text-transform:none; }
        .rrow { display:block; width:100%; text-align:left; font:inherit; color:var(--text); background:none; border:1px solid transparent; border-radius:10px; padding:8px 10px; cursor:pointer; }
        .rrow:hover { background:var(--tile); } .rrow.sel { border-color:var(--cool); background:var(--tile); } .rrow b { font-weight:600; } .rrow small { display:block; color:var(--dim); font-size:12px; } .rrow .rw { float:right; color:var(--red); font-size:12px; }
        .rtabs { display:flex; gap:6px; flex-wrap:wrap; border-bottom:1px solid var(--line); margin-bottom:14px; }
        .rtab { font:inherit; font-weight:600; color:var(--muted); background:none; border:0; border-bottom:2px solid transparent; padding:9px 14px; cursor:pointer; } .rtab small { margin-left:6px; font-size:11px; opacity:.7; } .rtab.on { color:var(--cool); border-bottom-color:var(--cool); }
        .rbody .rdev { margin-bottom:12px; }
        .snb { display:flex; align-items:center; justify-content:space-between; gap:8px; width:100%; text-align:left; font:inherit; font-size:14px;
               font-weight:600; color:var(--muted); background:none; border:1px solid transparent; border-radius:12px; padding:9px 12px; cursor:pointer; }
        .chip.ico { display:inline-flex; align-items:center; justify-content:center; padding:8px 10px; }
        .ovsec { margin-bottom:14px; padding:14px 16px; border:1px solid var(--line); border-radius:16px; background:#12151b; }
        .ovsec h3 { margin:0 0 4px; font-size:15px; font-weight:600; }
        .ovsec .sub { margin:0 0 8px; }
        .ovrow { display:flex; justify-content:space-between; gap:16px; padding:8px 0; border-top:1px solid var(--line); font-size:13px; }
        .ovrow span { color:var(--muted); }
        .ovrow b { font-weight:500; text-align:right; }
        @media (max-width:640px) { .ovrow { flex-direction:column; gap:2px; } .ovrow b { text-align:left; } }
        .snb small { font-size:12px; font-weight:500; color:var(--dim); }
        .snb:hover { background:var(--tile); color:var(--text); }
        .snb.on { background:var(--tile); border-color:var(--tileb); color:var(--text); }
        .sbody { min-width:0; }
        .sbody .scard + .scard { margin-top:14px; }
        .vcard { border-left:3px solid var(--tileb); } .vhead { display:flex; align-items:center; justify-content:space-between; gap:10px; } .vhead h4 { margin:0; } .vsub { margin:12px 0 6px; font-size:12px; letter-spacing:.08em; text-transform:uppercase; color:var(--dim); font-weight:600; }
        .hfields { display:grid; grid-template-columns:repeat(auto-fit,minmax(min(420px,100%),1fr)); gap:0 18px; } .hfields .in { margin-top:12px !important; }
        .wins > .scard { grid-column:1/-1; }
        .sgrid { display:grid; grid-template-columns:repeat(auto-fit,minmax(240px,1fr)); gap:14px 18px; align-items:start; }
        .stile { position:relative; padding:12px 14px; border:1px solid var(--line); border-radius:14px; background:rgba(255,255,255,.02); }
        .stile .in { margin:0; } .stile .inw { max-width:220px; }
        .stoggle .swrow { display:flex; align-items:center; gap:10px; font-weight:600; font-size:14px; cursor:pointer; } .stoggle .sub { margin-top:8px; }
        .chd { display:flex; align-items:center; justify-content:space-between; flex-wrap:wrap; gap:10px 16px; margin-bottom:6px; }
        .chd h3 { margin:0; position:relative; } .chd .cnt { color:var(--dim); font-size:12px; font-weight:500; margin:0 6px; text-transform:none; letter-spacing:0; white-space:nowrap; }
        .chd .msearch { flex:1 1 320px; max-width:560px; margin:0; display:flex; gap:8px; }
        .chd .tipbtn::after { left:auto; right:auto; width:min(420px,80vw); }
        .wins .wlist { display:grid; grid-template-columns:repeat(auto-fill,minmax(380px,1fr)); column-gap:28px; }
        .wins .wlist .listhd { grid-column:1/-1; }
        .wins .wrow:first-child { border-top:1px solid var(--line); }
        .wins .wlist .listhd + .wrow { border-top:1px solid var(--line); }
        .scard .sec select, .scard .sec .inw { max-width:520px; } /* the page is full width, single fields are not */
        .scard, .mlist, .mdetail { background:linear-gradient(180deg,var(--c1),var(--c2)); border:1px solid var(--line); border-radius:18px; padding:14px 16px; }
        .scard h3, .sec h4 { margin:0 0 8px; font-size:11.5px; font-weight:600; letter-spacing:.1em; text-transform:uppercase; color:var(--muted); }
        .gcols { column-width:370px; column-gap:14px; } .gcols > .scard { break-inside:avoid; margin:0 0 14px; display:block; padding:14px 16px; }
        .gcols .sub { font-size:12px; line-height:1.45; margin-top:6px; max-width:70ch; } .gcols .sub b { font-weight:600; }
        .gcols .more { display:inline; } .gcols .more summary { display:inline; cursor:pointer; color:var(--cool); list-style:none; } .gcols .more summary::after { content:" ▾"; } .gcols .more[open] summary { display:block; margin-top:4px; } .gcols .more[open] summary::after { content:" ▴"; }
        .gcols .inw, .gcols select, .gcols .in input[type=text] { max-width:300px; } .gcols .in2, .gcols .inrow { grid-template-columns:repeat(auto-fit,minmax(110px,160px)); }
        .gcols .scard .scard { background:none; border:0; box-shadow:none; padding:0; margin:10px 0 0; }
        .gcols .stile { background:none; border:0; padding:0; margin:8px 0 0; } .gcols .sgrid { display:block; }
        .gcols .row { margin-top:8px; } .gcols h3 { margin-bottom:8px; }
        .gcols .scard.flat { padding:0; background:none; border:0; box-shadow:none; } .gcols .scard.flat > .sec { margin-top:0 !important; }
        .cards2 { display:grid; grid-template-columns:repeat(auto-fit,minmax(300px,1fr)); gap:14px; }
        .inrow, .in2 { display:grid; gap:10px; align-items:end; } /* inputs line up even if one label wraps */
        .inrow { grid-template-columns:repeat(3,minmax(0,1fr)); }
        .in2 { grid-template-columns:repeat(2,minmax(0,1fr)); }
        .in > span, .set .lbl { display:block; font-size:11px; font-weight:600; letter-spacing:.06em; text-transform:uppercase; color:var(--dim); margin-bottom:4px; }
        .inw { display:flex; align-items:center; gap:6px; }
        .inw input { width:100%; min-width:0; padding:6px 10px; font-size:14px; }
        .inw i { font-style:normal; color:var(--dim); font-size:13px; }
        .set .sub { color:var(--muted); font-size:12.5px; margin-top:8px; }
        .set select { margin:0; width:100%; padding:6px 10px; font-size:13px; }
        .set label.row { display:flex; align-items:center; gap:8px; padding:3px 0; font-size:13.5px; }
        .set input[type=checkbox] { accent-color:var(--heat); width:16px; height:16px; flex:none; }
        .md { display:grid; grid-template-columns:290px minmax(0,1fr); gap:14px; align-items:start; }
        .mlist { padding:10px; position:sticky; top:76px; }
        .msearch { display:flex; gap:6px; margin-bottom:8px; }
        .msearch input { flex:1; min-width:0; padding:6px 10px; font-size:13px; }
        .list { overflow:auto; max-height:min(560px, calc(100vh - 230px)); min-height:120px; }
        .mrow { display:flex; align-items:center; gap:4px; padding:1px 4px; border-radius:10px; }
        .mrow[hidden], .lgroup[hidden] { display:none; }
        .mrow.sel, .mname.plan.sel { background:rgba(251,146,60,.1); }
        .mrow.off .mname { opacity:.5; }
        .mrow .ck { display:flex; padding:4px; cursor:pointer; }
        .mname { flex:1; min-width:0; display:flex; flex-direction:column; align-items:flex-start; background:none; border:0; border-radius:10px; color:inherit;
                 font:inherit; text-align:left; cursor:pointer; padding:6px 6px; }
        .mname.plan { width:100%; margin-bottom:2px; }
        .mname > span { font-size:14px; font-weight:600; max-width:100%; overflow:hidden; text-overflow:ellipsis; white-space:nowrap; }
        .mname small { font-size:11.5px; color:var(--dim); max-width:100%; overflow:hidden; text-overflow:ellipsis; white-space:nowrap; }
        .dot { display:inline-block; width:8px; height:8px; border-radius:50%; background:var(--dim); margin-right:7px; }
        .dot.on { background:var(--green); }
        .dhead { display:flex; align-items:center; gap:10px; margin-bottom:10px; flex-wrap:wrap; }
        .dhead h3 { margin:0; flex:1; min-width:0; font-size:16px; font-weight:600; }
        .dhead h3 small { display:block; margin-top:2px; font-size:12px; font-weight:400; color:var(--dim); }
        .dhead .pname { flex:1; min-width:140px; font-size:15px; font-weight:600; }
        .dgrid { display:grid; grid-template-columns:repeat(auto-fit,minmax(270px,1fr)); gap:12px; }
        .sec { border:1px solid var(--tileb); border-radius:14px; padding:10px 12px; background:var(--tile); margin-bottom:0; }
        .mdetail > .sec { margin-top:12px; }
        .entry { display:flex; flex-wrap:wrap; align-items:center; gap:8px 10px; padding:8px 0; border-top:1px solid var(--line); }
        .entry:first-of-type { border-top:0; }
        .entry .days { display:flex; gap:4px; }
        .entry .days button { width:30px; padding:5px 0; justify-content:center; }
        .entry .tms { display:flex; flex-wrap:wrap; align-items:center; gap:8px; max-width:100%; }
        .fgrp { display:flex; align-items:flex-start; gap:10px; padding:8px 0; border-top:1px solid var(--line); }
        .fgrp:first-of-type { border-top:0; padding-top:2px; }
        .fgrp .chips { margin:0; flex:1; min-width:0; }
        .fchip { flex:none; min-width:112px; display:inline-flex; align-items:center; justify-content:space-between; gap:8px; padding:6px 10px; border-radius:9px; cursor:pointer;
                 font:inherit; font-size:11.5px; font-weight:600; letter-spacing:.08em; text-transform:uppercase; color:var(--dim); background:transparent; border:1px dashed var(--tileb); }
        .fchip small { font-size:11px; letter-spacing:0; font-weight:500; }
        .fchip:hover { color:var(--text); border-color:rgba(255,255,255,.25); }
        .fchip.part { color:var(--gold, var(--amber)); border-color:rgba(247,183,51,.5); }
        .fchip.all { color:var(--heat); border-style:solid; border-color:rgba(251,146,60,.55); background:rgba(251,146,60,.1); }
        @media (max-width:640px) { .fgrp { flex-direction:column; gap:6px; } .fchip { align-self:flex-start; }  .entry input[type=time] { width:108px !important; padding:5px 4px !important; font-size:12px !important; } .entry .tms, .entry .tm { gap:5px; } }
        .entry .days { flex-wrap:wrap; }
        .entry .days button.wide { width:auto; padding:5px 10px; }
        .entry .tm { display:inline-flex; align-items:center; gap:5px; font-size:12px; color:var(--dim); }
        .entry input[type=time] { width:124px; color-scheme:var(--cs); padding:5px 8px; font-size:13px; }
        .entry .x { margin-left:auto; }
        .sbar { position:sticky; bottom:0; z-index:2; margin:16px -4px 0; display:flex; align-items:center; justify-content:flex-end; gap:10px;
                padding:10px 14px calc(10px + env(safe-area-inset-bottom, 0px)); background:var(--hdr2); backdrop-filter:blur(10px); border-top:1px solid var(--line); }
        .sbar .dirty { margin-right:auto; color:var(--gold, var(--amber)); font-size:13px; font-weight:600; }
        .sbar .err { color:var(--red); font-size:13px; }
        .sbar [hidden] { display:none; }
        @media (max-width:820px) {
          .set { grid-template-columns:1fr; gap:10px; }
          .snav { position:static; flex-direction:row; overflow:auto; }
          .snb { width:auto; white-space:nowrap; }
          .md { grid-template-columns:minmax(0,1fr); }
          .rlayout { grid-template-columns:minmax(0,1fr); } .rlist { position:static; max-height:260px; }
          .md > * { min-width:0; }
          .mlist { position:static; }
          .list { max-height:300px; }
          .inrow { grid-template-columns:repeat(2,minmax(0,1fr)); }
        }
        .listhd { font-size:11px; font-weight:600; letter-spacing:.1em; text-transform:uppercase; color:var(--dim); padding:12px 0 2px; }
        .chead { display:flex; align-items:flex-start; justify-content:space-between; gap:10px; margin-bottom:4px; }
        .chead h2 { margin:0; min-width:0; flex:1 1 auto; }
        .badges { display:flex; align-items:center; gap:10px; flex:none; margin-top:-2px; }
        .mini { display:inline-flex; align-items:center; gap:5px; font-size:14px; font-weight:600; color:var(--muted); font-variant-numeric:tabular-nums; white-space:nowrap; }
        .mini svg { flex:none; }
        .mini.vt.on { color:var(--heat); }
        .chip.idleplan { border-style:dashed; opacity:.8; }
        .mini.typ { color:var(--dim); font-weight:500; font-size:12px; } .mini.typ.ac { color:var(--cool, #38bdf8); }
        .mini.bat { color:var(--green); }
        .mini.bat.low { color:var(--red); }
        .hhero { display:flex; flex-wrap:wrap; align-items:stretch; gap:10px; margin-bottom:14px; padding:12px; border:1px solid var(--line); border-radius:18px; background:linear-gradient(135deg,#1a1d26,#13161d); }
        .hstate { display:flex; align-items:center; gap:12px; padding:6px 16px 6px 12px; border-radius:14px; background:var(--tile); min-width:170px; }
        .hstate i { width:12px; height:12px; border-radius:50%; background:var(--dim); flex:none; }
        .hstate.heat i { background:#fb923c; box-shadow:0 0 0 4px rgba(251,146,60,.2); } .hstate.dhw i { background:#38bdf8; box-shadow:0 0 0 4px rgba(56,189,248,.2); }
        .hstate span, .htile span { display:block; font-size:11px; font-weight:600; letter-spacing:.08em; text-transform:uppercase; color:var(--dim); } .hstate b { font-size:17px; font-weight:600; }
        .htiles { display:flex; flex-wrap:wrap; gap:8px; flex:1 1 360px; } .htile { flex:1 1 110px; padding:6px 12px; border-radius:12px; background:var(--tile); }
        .htile b { display:block; font-size:19px; font-weight:600; margin-top:2px; font-variant-numeric:tabular-nums; } .htile small { font-size:12px; color:var(--dim); font-weight:500; }
        .hchips { flex:1 1 100%; display:flex; flex-wrap:wrap; gap:6px; } .hchip { font-size:12px; color:var(--muted); padding:3px 10px; border:1px solid var(--line); border-radius:999px; } .hchip b { color:var(--text); font-weight:600; margin-left:3px; }
        .hbar { display:flex; align-items:center; justify-content:space-between; flex-wrap:wrap; gap:10px; margin-bottom:6px; }
        .htabs { display:inline-flex; flex-wrap:wrap; gap:4px; padding:4px; border-radius:14px; background:var(--tile); }
        .htab { border:0; background:none; color:var(--muted); font:inherit; font-size:13.5px; font-weight:500; padding:7px 16px; border-radius:10px; cursor:pointer; } .htab:hover { color:var(--text); }
        .htab.on { background:var(--heat, #fb923c); color:#1a1209; font-weight:600; }
        .hhero { padding:8px 10px; gap:8px; margin-bottom:10px; border-radius:14px; } .hhero .hstate { padding:4px 12px 4px 10px; min-width:150px; } .hhero .htiles { gap:6px; flex:1 1 300px; } .hhero .htile { flex:1 1 84px; padding:4px 10px; } .hhero .htile b { font-size:16px; } .hhero .hchips { gap:5px; } .hhero .hchip { font-size:11.5px; padding:2px 8px; }
        .htabs { max-width:100%; overflow-x:auto; flex-wrap:nowrap; scrollbar-width:none; } .htab { white-space:nowrap; padding:7px 13px; }
        .hverdict { display:flex; align-items:center; gap:12px; padding:12px 14px; margin-bottom:12px; border-radius:16px; border:1px solid var(--line); background:linear-gradient(180deg,var(--c1),var(--c2)); } .hverdict > div { flex:1; min-width:0; } .hverdict b { display:block; font-size:15px; font-weight:600; } .hverdict span { font-size:12.5px; color:var(--muted); }
        .hverdict i { width:12px; height:12px; border-radius:50%; flex:none; background:var(--dim); } .hverdict.ok i { background:#34d399; box-shadow:0 0 0 4px rgba(52,211,153,.2); } .hverdict.mid i { background:#fbbf24; box-shadow:0 0 0 4px rgba(251,191,36,.2); } .hverdict.bad i { background:#ef4444; box-shadow:0 0 0 4px rgba(239,68,68,.2); }
        @media (max-width:640px) { .hverdict { flex-wrap:wrap; } }
        .hrange { display:flex; gap:6px; } .hnote { margin:0 0 14px; font-size:12.5px; color:var(--muted); }
        .hmain { display:grid; grid-template-columns:minmax(0,3fr) minmax(0,2fr); gap:12px; align-items:start; } @media (max-width:860px) { .hmain { grid-template-columns:1fr; } }
        .hrecs { border-color:rgba(251,146,60,.35); }
        .heatwrap { grid-column:1/-1; min-width:0; max-width:100%; } .heatwrap > *, .hbar > * { min-width:0; } .hbar { max-width:100%; }
        .hrow { display:flex; align-items:center; flex-wrap:wrap; gap:8px; margin-bottom:14px; }
        .hcards { display:grid; grid-template-columns:repeat(auto-fit,minmax(150px,1fr)); gap:10px; margin-bottom:14px; }
        .hcard { position:relative; }
        .tipbtn::after, .hlegtip::after { content:attr(data-text); position:absolute; z-index:20; left:0; right:0; top:calc(100% + 8px); padding:10px 12px; border-radius:12px; background:var(--tip); border:1px solid var(--tileb); box-shadow:0 10px 30px rgba(0,0,0,.5); color:var(--text); font:inherit; font-size:12px; font-weight:400; line-height:1.5; letter-spacing:0; text-transform:none; text-align:left; white-space:normal; display:none; pointer-events:none; min-width:220px; max-width:min(320px,calc(100vw - 48px)); }
        .tipbtn:hover::after, .tipbtn:focus-visible::after, .tipbtn.open::after, .hlegtip:hover::after, .hlegtip:focus-visible::after { display:block; }
        .hlegtip { cursor:help; outline:0; } .hleg { position:relative; } .hlegtip::before { display:none !important; }
        .hcard, .hsec { background:linear-gradient(180deg,var(--c1),var(--c2)); border:1px solid var(--line); border-radius:16px; padding:12px 14px; }
        .hcard .hl { font-size:11px; font-weight:600; letter-spacing:.08em; text-transform:uppercase; color:var(--dim); }
        .hcard .hv { font-size:24px; font-weight:600; margin-top:4px; } .hcard .hv small { font-size:12px; font-weight:500; color:var(--dim); }
        .hscale { position:relative; height:5px; border-radius:3px; margin-top:8px; background:linear-gradient(90deg,#34d399,#facc15 50%,#ef4444); opacity:.85; }
        .hscale i { position:absolute; top:50%; width:11px; height:11px; margin:-5.5px 0 0 -5.5px; border-radius:50%; border:2px solid #0e1116; box-sizing:border-box; }
        .tipbtn { background:none; border:0; padding:0 2px; margin-left:2px; color:var(--dim); font:inherit; font-size:13px; cursor:pointer; line-height:1; } .tipbtn:hover { color:var(--text); }
        .hcard .hs { font-size:11.5px; color:var(--dim); margin-top:2px; }
        .hsec { margin-bottom:12px; } .hsec h3 { margin:0 0 8px; font-size:12px; font-weight:600; letter-spacing:.1em; text-transform:uppercase; color:var(--muted); }
        .hgrid { display:grid; grid-template-columns:repeat(auto-fit,minmax(min(320px,100%),1fr)); gap:12px; align-items:start; }
        .hsvg { width:100%; height:auto; display:block; }
        .hb1 { fill:#fb923c; } .hb2 { fill:#38bdf8; } .hb3 { fill:var(--amber); opacity:.9; } .hb3.thin { opacity:.35; }
        .hl1 { fill:none; stroke:var(--hl); stroke-width:1.2; opacity:.8; } .hg { stroke:var(--tileb); stroke-dasharray:3 3; stroke-width:1; }
        .radgrid { display:grid; grid-template-columns:repeat(auto-fill,minmax(112px,1fr)); gap:8px; margin-top:6px; }
        .radbtn { display:flex; flex-direction:column; align-items:center; gap:2px; background:var(--tile); border:1px solid var(--tileb); color:var(--muted); border-radius:10px; padding:8px 10px 6px; cursor:pointer; font:inherit; font-size:12px; }
        .radbtn:hover { color:var(--text); } .radbtn.on { border-color:#fb923c; color:#fb923c; background:rgba(251,146,60,.08); }
        .radres { color:var(--text); font-weight:600; } .radres.ok { color:#4ade80; } .radres.mid { color:#facc15; } .radres.bad { color:#f87171; } .radres.prov { color:var(--muted); } .radres.prov small { font-weight:400; }
        .ht { fill:var(--dim); font-size:9px; } .hv { fill:var(--text); font-size:9px; font-weight:600; }
        .rtable { display:flex; flex-direction:column; } .rtr { display:grid; grid-template-columns:minmax(120px,1.1fr) minmax(80px,1fr) 110px minmax(160px,2fr); gap:10px; align-items:center; padding:7px 0; border-top:1px solid var(--line); font-size:13px; }
        .rtr:first-child { border-top:0; } .rtr .rn { font-weight:500; overflow:hidden; text-overflow:ellipsis; white-space:nowrap; } .rtr small { color:var(--dim); font-size:11.5px; }
        .rtr .rb { position:relative; height:8px; background:var(--tile); border-radius:5px; overflow:hidden; } .rtr .rb i { position:absolute; left:0; top:0; bottom:0; background:rgba(251,146,60,.45); }
        .behrow { grid-template-columns:minmax(110px,1fr) repeat(4,minmax(0,1.3fr)); } @media (max-width:640px) { .behrow { grid-template-columns:1fr 1fr; } .behrow .rn { grid-column:1 / -1; } } .grph { display:block; width:100%; text-align:left; background:none; border:0; color:var(--muted); font:600 12px inherit; letter-spacing:.1em; text-transform:uppercase; padding:8px 0; cursor:pointer; } .grph:hover { color:var(--text); } .grp { background:none; border:0; padding:0; } .grpb { margin-top:4px; } .rtr .rb i.s { background:#ef4444; } .rtr .rb i.ok { background:#34d399; } .rtr .rb i.mid { background:#fbbf24; } .rtr .rb i.bad { background:#ef4444; } .radrow .rb { position:relative; } .radrow .rb::after { content:""; position:absolute; left:66.7%; top:0; bottom:0; width:1px; background:var(--text, #e5e7eb); opacity:.6; } .rtr.bad .rn { color:var(--red, #f87171); } .rtr.bad b { color:var(--red, #f87171); font-weight:600; }
        @media (max-width:640px) { .rtr { grid-template-columns:1fr 1fr; } .rtr .rb { grid-column:1 / -1; order:2; } }
        .rside { display:flex; flex-direction:column; align-items:flex-end; gap:6px; } .rrec { display:grid; grid-template-columns:auto 1fr auto; gap:6px 14px; align-items:center; padding:10px 0; border-top:1px solid var(--line); }
        .rrec:first-of-type { border-top:0; padding-top:0; } .rrec.muted .rtxt { color:var(--muted); }
        .rrec .rval { font-size:15px; white-space:nowrap; } .rrec .rval span { color:var(--dim); } .rrec .rval b { font-size:19px; font-weight:600; color:var(--heat); }
        .rrec .rtxt { font-size:13px; line-height:1.45; } .rrec.noval .rtxt { grid-column:1 / 3; }
        .rconf { font-size:11px; padding:2px 8px; border-radius:9px; border:1px solid var(--tileb); color:var(--dim); white-space:nowrap; }
        .rconf.medium { color:var(--gold, var(--amber)); border-color:rgba(247,183,51,.4); } .rconf.high { color:var(--green, #34d399); border-color:rgba(52,211,153,.4); }
        @media (max-width:640px) { .rrec { grid-template-columns:1fr; } }
        .hhint.bad, .rtr small.radbad { color:#f87171; } .hhint { padding:8px 0; border-top:1px solid var(--line); font-size:13px; color:var(--text); } .hhint:first-of-type { border-top:0; padding-top:0; }
        .hsec .sub { color:var(--muted); font-size:12.5px; margin-top:8px; }
        .hleg { display:flex; flex-wrap:wrap; gap:14px; font-size:11.5px; color:var(--dim); margin-top:2px; }
        .hleg span::before { content:""; display:inline-block; width:12px; height:0; border-top:2px solid var(--c); margin-right:5px; vertical-align:middle; }
        .dchart { margin:10px 0 4px; }
        .dchart svg { width:100%; height:auto; display:block; }
        .dchart .dg { stroke:var(--line); stroke-width:1; }
        .dchart .dr { fill:none; stroke:#fb923c; stroke-width:1.8; stroke-linejoin:round; }
        .dchart .dw { fill:none; stroke:var(--dim); stroke-width:1.3; stroke-dasharray:3 2; }
        .dchart .dv { fill:none; stroke:var(--cool); stroke-width:1.4; opacity:.85; }
        .dleg { display:flex; gap:14px; font-size:11.5px; color:var(--dim); margin-top:2px; }
        .dleg span::before { content:""; display:inline-block; width:12px; height:0; border-top:2px solid; margin-right:5px; vertical-align:middle; }
        .dleg .r::before { color:#fb923c; } .dleg .w::before { color:var(--dim); border-top-style:dashed; } .dleg .v::before { color:var(--cool); }
        .alerts { margin:0 0 16px; padding:12px 16px; border:1px solid rgba(247,183,51,.4); background:rgba(247,183,51,.08); border-radius:16px; }
        .alerts .ahead { display:flex; align-items:center; gap:8px; font-size:12px; font-weight:600; letter-spacing:.1em; text-transform:uppercase; color:var(--gold, var(--amber)); }
        .alerts .ahead small { font-size:12px; letter-spacing:0; font-weight:500; opacity:.8; }
        .alerts .arow { display:flex; flex-wrap:wrap; gap:4px 12px; padding:6px 0 0; font-size:13px; }
        .alerts .arow { color:var(--text); }
        .modepill { display:inline-flex; align-items:center; gap:7px; padding:6px 13px; border-radius:999px; font-size:13px; font-weight:600;
                    letter-spacing:0; text-transform:none; white-space:nowrap; border:1px solid var(--tileb); background:var(--tile); color:var(--muted); }
        .modepill svg { flex:none; }
        .cntpill { display:inline-flex; align-items:center; gap:7px; padding:6px 13px; border-radius:999px; font-size:13px; font-weight:600; letter-spacing:0; text-transform:none;
                   white-space:nowrap; border:1px solid var(--tileb); background:var(--tile); color:var(--muted); }
        .cntpill svg { flex:none; }
        .cntpill .seg { display:inline-flex; align-items:center; gap:6px; }
        .cntpill.win .seg + .seg { margin-left:6px; padding-left:12px; border-left:1px solid rgba(255,255,255,.14); }
        .cntpill.win.some .seg.t { color:var(--gold, var(--amber)); }
        .cntpill.win.onlyt { border-color:rgba(247,183,51,.4); background:rgba(247,183,51,.1); color:var(--gold, var(--amber)); }
        .cntpill.win.some { color:var(--cool); border-color:rgba(56,189,248,.4); background:rgba(56,189,248,.1); }
        .cntpill[hidden] { display:none; }
        .daypill { display:inline-flex; align-items:center; gap:7px; padding:6px 13px; border-radius:999px; font-size:13px; font-weight:600; letter-spacing:0; text-transform:none;
                   white-space:nowrap; border:1px solid var(--tileb); background:var(--tile); color:var(--muted); }
        .daypill svg { flex:none; }
        .daypill.free { color:var(--green); border-color:rgba(52,211,153,.35); background:rgba(52,211,153,.09); }
        .daypill[hidden] { display:none; }
        .modepill.winter { color:#7dd3fc; border-color:rgba(125,211,252,.4); background:rgba(125,211,252,.1); }
        .modepill.summer { color:var(--gold, var(--amber)); border-color:rgba(247,183,51,.4); background:rgba(247,183,51,.1); }
        .modepill.vacation { color:#a78bfa; border-color:rgba(167,139,250,.4); background:rgba(167,139,250,.1); }
        header h1 { min-width:0; white-space:nowrap; }
        header h1 span { overflow:hidden; text-overflow:ellipsis; }
        @media (max-width:640px) { .modepill span, .daypill span, .cntpill .lbl { display:none; } .modepill, .daypill { padding:8px; } .cntpill { padding:8px 10px; gap:5px; } header { gap:8px; padding:12px 12px; } header h1 { font-size:13px; letter-spacing:.08em; gap:8px; min-width:34px; } header h1 .logo { flex:none; } }
        .badge.summer { color:var(--gold, var(--amber)); background:rgba(247,183,51,.12); border-color:rgba(247,183,51,.4); }
        .card.summer .setpoint, .card.summer .modes, .card.summer select { opacity:.4; pointer-events:none; }
        .bar.summerdim .bulkwrap { opacity:.4; pointer-events:none; }
        .bulkwrap { position:relative; display:inline-block; }
        .bulkbtn { display:inline-flex; align-items:center; justify-content:space-between; gap:12px; min-width:150px; padding:6px 10px; font-size:13px; border-radius:11px; }
        .bulkbtn svg { flex:none; opacity:.7; transition:transform .15s; }
        .bulkbtn.on svg { transform:rotate(180deg); }
        .bulkmenu { position:absolute; top:calc(100% + 6px); left:0; z-index:30; min-width:230px; padding:6px; background:var(--c1); border:1px solid var(--tileb);
          border-radius:14px; box-shadow:0 20px 44px -14px rgba(0,0,0,.8); }
        .bulkhd { padding:9px 10px 4px; font-size:11px; font-weight:600; letter-spacing:.1em; text-transform:uppercase; color:var(--dim); }
        .bulkhd:first-child { padding-top:5px; }
        .bi { display:flex; align-items:center; justify-content:space-between; gap:16px; width:100%; padding:8px 10px; border:0; border-radius:9px; background:none;
          color:var(--text); font:inherit; font-size:14px; text-align:left; cursor:pointer; }
        .bi:hover, .bi:focus-visible { background:var(--tile); outline:none; }
        .bi b { font-weight:500; color:var(--muted); }
        button.chip.summer.on { color:var(--gold, var(--amber)); background:rgba(247,183,51,.12); border-color:rgba(247,183,51,.45); }
        .lowbat { color:var(--red); font-weight:600; }
        .exp { background:none; border:0; color:var(--muted); cursor:pointer; font-size:13px; line-height:1; padding:2px 0 2px 2px; }
        .exp:hover, .exp.on { color:var(--text); }
        .more { margin-top:8px; border-top:1px solid var(--line); padding-top:2px; }
        .bar { margin-bottom:10px; }
        .contact svg { vertical-align:-2px; margin-right:4px; }
        .dd { margin-top:6px; }
        .ddtitle { font-size:11px; font-weight:600; letter-spacing:.08em; text-transform:uppercase; color:var(--dim); margin-bottom:2px; }
        .ddrows { margin-top:6px; max-height:260px; overflow:auto; }
        .ddrow { display:flex; justify-content:space-between; gap:12px; width:100%; background:none; border:0; border-top:1px solid var(--line);
                 padding:6px 0; color:inherit; font:inherit; font-size:13px; text-align:left; cursor:pointer; }
        .ddrow:first-child { border-top:0; } .ddrow:hover .k { color:var(--text); }
        .ddrow .k { color:var(--muted); overflow:hidden; text-overflow:ellipsis; white-space:nowrap; }
        .ddrow .v { font-variant-numeric:tabular-nums; white-space:nowrap; }
        .ddrow.low .v { color:var(--red); font-weight:600; }
        .area-block { margin-bottom:14px; max-width:100%; }
        .room { border:1px solid var(--line, rgba(127,127,127,.25)); border-radius:16px; padding:12px 14px 6px; background:var(--panel-bg, rgba(127,127,127,.05)); }
        .room .areahd { justify-content:space-between; }
        .room .areahd .contact { margin-left:auto; }
        .issues { display:flex; flex-direction:column; gap:4px; margin:-4px 0 10px; }
        .issue { color:var(--red); font-size:13px; font-weight:600; }
        .areahd { display:flex; flex-wrap:wrap; align-items:center; gap:8px 10px; font-size:15px; font-weight:600; margin:2px 0 12px; }
        .contact { font-size:12px; font-weight:500; padding:3px 10px; border-radius:10px; border:1px solid var(--tileb);
                   background:var(--tile); color:var(--muted); white-space:nowrap; }
        .contact.tilted { color:var(--gold, var(--amber)); border-color:rgba(247,183,51,.45); background:rgba(247,183,51,.12); }
        .contact.open { color:var(--cool); border-color:rgba(56,189,248,.45); background:rgba(56,189,248,.12); }
        .contact.closed { color:var(--green); }
        .logrow.valve .c { color:var(--heat); }
        .logwrap { grid-column:1/-1; }
        .logfilters { display:flex; flex-wrap:wrap; gap:8px; margin-bottom:14px; align-items:center; }
        .logfilters select, .logfilters input { margin:0; width:auto; min-width:160px; }
        .logfilters input { flex:1; min-width:180px; }
        .logrows { background:linear-gradient(180deg,var(--c1),var(--c2)); border:1px solid var(--line); border-radius:24px; padding:6px 16px; }
        .logrow { display:grid; grid-template-columns:150px 170px 90px 1fr; gap:12px; padding:9px 0; border-top:1px solid var(--line); font-size:14px; align-items:baseline; }
        .logrow:first-child { border-top:0; }
        .logrow .t { color:var(--dim); font-variant-numeric:tabular-nums; }
        .logrow .d { color:var(--muted); white-space:nowrap; overflow:hidden; text-overflow:ellipsis; }
        .logrow .c { font-size:11px; font-weight:600; letter-spacing:.08em; text-transform:uppercase; color:var(--dim); }
        .logrow.window .c { color:var(--cool); } .logrow.plan .c { color:var(--green); } .logrow.user .c { color:var(--heat); }
        .logrow.error .c, .logrow.error .m { color:var(--red); }
        .logrow.cover .c { color:var(--gold, var(--amber)); }
        .inw input.bad { border-color:var(--red); }
        .inw i { white-space:nowrap; }
        .sbar .saved { margin-right:auto; color:var(--green); font-weight:600; font-size:13px; }
        .wrow { display:flex; align-items:center; gap:12px; padding:9px 4px; border-top:1px solid var(--line); }
        .wrow:first-child { border-top:0; }
        .wrow.ign { opacity:.55; }
        .wrow .ck { flex:none; }
        .wrow[hidden] { display:none; }
        .wdot { flex:none; width:10px; height:10px; border-radius:50%; background:var(--green); }
        .wdot.open { background:var(--cool); box-shadow:0 0 0 3px rgba(56,189,248,.2); }
        .wdot.unknown { background:var(--dim); }
        .wrow .wn { flex:1; min-width:0; }
        .wrow .wn b { display:block; font-weight:600; font-size:14px; overflow:hidden; text-overflow:ellipsis; white-space:nowrap; }
        .wrow .wn small { display:block; color:var(--dim); font-size:12px; margin-top:1px; }
        .wrow .ws { flex:none; font-size:13px; color:var(--muted); }
        .wrow .ws.open { color:var(--cool); }
        .azdiag { margin:6px 0 4px; }
        .azdiag svg { display:block; width:100%; max-width:380px; height:auto; }
        .azdiag .rose { fill:none; stroke:var(--tileb); stroke-width:1.2; }
        .azdiag .sun { fill:rgba(247,183,51,.18); stroke:var(--amber); stroke-width:1; stroke-opacity:.7; }
        .azdiag .dir { stroke:var(--heat); stroke-width:1.6; fill:none; }
        .azdiag .win { stroke:var(--heat); stroke-width:4.5; fill:none; stroke-linecap:round; }
        .azdiag .house { fill:var(--tile); stroke:var(--tileb); stroke-width:1.2; }
        .azdiag text { fill:var(--muted); font-size:10px; font-family:inherit; }
        .azdiag text.edge { fill:var(--amber); font-size:9.5px; font-weight:600; }
        .azdiag text.cap { fill:var(--dim); font-size:9.5px; letter-spacing:.1em; text-transform:uppercase; }
        .azdiag .cap2 { margin-top:2px; font-size:12px; color:var(--muted); }
        .ccard { width:316px; max-width:100%; display:grid; grid-template-columns:58px minmax(0,1fr); column-gap:14px; row-gap:10px; align-items:center;
                 background:linear-gradient(180deg,var(--c1),var(--c2)); border:1px solid var(--line); border-radius:20px; padding:14px; transition:border-color .2s, box-shadow .2s; }
        @media (max-width:700px) { .ccard { width:100%; } }
        /* big screens: bigger cards (there is room), everything in them grows with the width */
        @media (min-width:1280px) { .card, .ccard { width:360px; } .cur { font-size:48px; } .setpoint .val { font-size:24px; } .setpoint .mid { min-width:76px; } .round { width:38px; height:38px; }
          .card h2 { font-size:14px; } .card .chip { font-size:14px; } .card .mini { font-size:15px; } .ccard h2 { font-size:14px; } .cards { gap:14px; } }
        @media (min-width:1600px) { .card, .ccard { width:420px; } .cur { font-size:58px; } .setpoint .val { font-size:28px; } .setpoint .mid { min-width:88px; } .round { width:44px; height:44px; border-radius:13px; }
          .card h2 { font-size:15.5px; } .card .chip { font-size:15px; } .card .mini { font-size:16px; } .ccard h2 { font-size:15.5px; } .cards { gap:16px; } .ccard { grid-template-columns:70px minmax(0,1fr); } }
        @media (min-width:2200px) { .card, .ccard { width:500px; } .cur { font-size:70px; } .setpoint .val { font-size:34px; } .setpoint .mid { min-width:104px; } .round { width:52px; height:52px; border-radius:15px; }
          .card h2 { font-size:18px; } .card .chip { font-size:17px; } .card .mini { font-size:18px; } .ccard h2 { font-size:18px; } .cards { gap:20px; } .ccard { grid-template-columns:84px minmax(0,1fr); } }
        .ccard.m-shaded { border-color:rgba(247,183,51,.35); box-shadow:0 0 24px -10px rgba(247,183,51,.45); }
        .ccard.m-vent { border-color:rgba(56,189,248,.35); box-shadow:0 0 24px -10px rgba(56,189,248,.4); }
        .ccard .cgfx { grid-row:1; color:var(--dim); line-height:0; }
        .ccard.m-shaded .cgfx { color:var(--amber); } .ccard.m-vent .cgfx { color:var(--cool); }
        .ccard .gf { fill:var(--gf); stroke:var(--tileb); stroke-width:1.5; }
        .ccard .gp { fill:rgba(56,189,248,.07); }
        .ccard .gs { fill:currentColor; opacity:.28; }
        .ccard .gl { stroke:var(--gf); stroke-width:1.2; opacity:.7; }
        .ccard .gr { fill:currentColor; opacity:.9; }
        .ccard .gq { fill:var(--dim); font-size:16px; font-weight:600; }
        .ccard .cmain { min-width:0; }
        .ccard .chead { display:flex; align-items:center; justify-content:space-between; gap:8px; }
        .ccard h2 { font-size:13px; font-weight:600; letter-spacing:.12em; text-transform:uppercase; margin:0; color:var(--muted); overflow:hidden; text-overflow:ellipsis; white-space:nowrap; }
        .ccard .area { font-size:11.5px; color:var(--dim); margin:2px 0 0; }
        .ccard .cposrow { display:flex; align-items:flex-end; justify-content:space-between; gap:8px; margin-top:6px; }
        .ccard .cposrow .badge { margin-bottom:4px; }
        .ccard .cpos { font-size:26px; font-weight:600; line-height:1.15; }
        .ccard .cpos small { font-size:12px; font-weight:500; color:var(--dim); margin-left:5px; }
        .ccard .cfoot { grid-column:1 / -1; display:flex; align-items:center; justify-content:space-between; gap:10px; padding-top:10px; border-top:1px solid var(--line); }
        .ccard .noplan { color:var(--gold, var(--amber)); cursor:help; }
        .ccard .ctimes { font-size:12px; color:var(--dim); white-space:nowrap; overflow:hidden; text-overflow:ellipsis; }
        .ccard .cbtns { display:flex; gap:8px; flex:none; }
        .ccard .rbtn { width:36px; height:36px; border-radius:50%; display:inline-flex; align-items:center; justify-content:center; padding:0; cursor:pointer;
                       background:var(--tile); border:1px solid var(--tileb); color:var(--text); transition:border-color .15s, background .15s, transform .1s; }
        .ccard .rbtn:hover { border-color:rgba(255,255,255,.22); background:#1d212a; }
        .ccard .rbtn:active { transform:scale(.94); }
        .ccard .badge.shaded, .ccard .badge.vent { color:var(--gold, var(--amber)); background:rgba(247,183,51,.12); border-color:rgba(247,183,51,.4); }
        @media (max-width:700px) { .logrow { grid-template-columns:1fr; gap:2px; } }
`;
