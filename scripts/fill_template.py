#!/usr/bin/env python3
"""Fill the official IDBI Innovate 2026 submission template for ProspectIQ (Track 02).
Preserves the template's branded header/footer bands and section titles; adds content beneath.
Palette matched to the template (teal-green + IDBI orange).
Run: python3 scripts/fill_template.py
"""
import os, copy
from pptx import Presentation
from pptx.util import Inches, Pt, Emu
from pptx.dml.color import RGBColor
from pptx.enum.text import PP_ALIGN, MSO_ANCHOR
from pptx.enum.shapes import MSO_SHAPE, MSO_CONNECTOR
from pptx.oxml.ns import qn
from PIL import Image

TEMPLATE = "/Users/mohammad.fahad/Downloads/Prototype Submission Deck _ IDBI Innovate.pptx"
OUT = "/Users/mohammad.fahad/Downloads/Prototype Submission Deck _ IDBI Innovate - ProspectIQ.pptx"
SHOTS = os.path.join(os.path.dirname(__file__), "..", "docs", "shots")

# palette matched to template header
TEAL = RGBColor(0x0E, 0x9B, 0x8A)
TEAL_DK = RGBColor(0x0A, 0x5D, 0x53)
ORANGE = RGBColor(0xF7, 0x94, 0x1D)
INK = RGBColor(0x1C, 0x2B, 0x27)
INK_SOFT = RGBColor(0x45, 0x56, 0x4F)
MUTED = RGBColor(0x7E, 0x8C, 0x86)
CARD = RGBColor(0xFF, 0xFF, 0xFF)
LINE = RGBColor(0xD7, 0xE1, 0xDD)
PAPER = RGBColor(0xF1, 0xF7, 0xF5)
WHITE = RGBColor(0xFF, 0xFF, 0xFF)
DISPLAY = "Arial"   # guaranteed cross-platform; avoids serif fallback in PowerPoint/Keynote
BODY = "Calibri"
MONO = "Consolas"

prs = Presentation(TEMPLATE)
slides = list(prs.slides)


def _font(run, size, color, bold=False, font=BODY, italic=False):
    run.font.size = Pt(size); run.font.color.rgb = color
    run.font.bold = bold; run.font.name = font; run.font.italic = italic


def text(s, x, y, w, h, runs, align=PP_ALIGN.LEFT, anchor=MSO_ANCHOR.TOP, sp=3, line=1.04):
    tb = s.shapes.add_textbox(x, y, w, h); tf = tb.text_frame
    tf.word_wrap = True; tf.vertical_anchor = anchor
    for m in ("margin_left", "margin_right", "margin_top", "margin_bottom"):
        setattr(tf, m, 0)
    if isinstance(runs[0], tuple):
        runs = [runs]
    for i, para in enumerate(runs):
        p = tf.paragraphs[0] if i == 0 else tf.add_paragraph()
        p.alignment = align; p.space_after = Pt(sp); p.space_before = Pt(0); p.line_spacing = line
        for seg in para:
            t, size, color = seg[0], seg[1], seg[2]
            bold = seg[3] if len(seg) > 3 else False
            fnt = seg[4] if len(seg) > 4 else BODY
            ital = seg[5] if len(seg) > 5 else False
            r = p.add_run(); r.text = t; _font(r, size, color, bold, fnt, ital)
    return tb


def rect(s, x, y, w, h, fill=None, line_color=None, line_w=1.0, radius=True):
    shp = s.shapes.add_shape(MSO_SHAPE.ROUNDED_RECTANGLE if radius else MSO_SHAPE.RECTANGLE, x, y, w, h)
    if fill is None:
        shp.fill.background()
    else:
        shp.fill.solid(); shp.fill.fore_color.rgb = fill
    if line_color is None:
        shp.line.fill.background()
    else:
        shp.line.color.rgb = line_color; shp.line.width = Pt(line_w)
    shp.shadow.inherit = False
    if radius:
        try: shp.adjustments[0] = 0.08
        except Exception: pass
    return shp


def subtitle(s, txt):
    # one-line subtitle just under the section title
    text(s, Inches(0.4), Inches(1.42), Inches(9.2), Inches(0.35),
         [[(txt, 11.5, TEAL_DK, True, DISPLAY)]])


def card(s, x, y, w, h, title, body, accent=False):
    rect(s, x, y, w, h, fill=CARD, line_color=(ORANGE if accent else LINE), line_w=1.5 if accent else 1.0)
    text(s, x + Inches(0.16), y + Inches(0.12), w - Inches(0.32), Inches(0.4),
         [[(title, 11.5, (ORANGE if accent else TEAL_DK), True, DISPLAY)]])
    text(s, x + Inches(0.16), y + Inches(0.46), w - Inches(0.32), h - Inches(0.55),
         [[(body, 9.3, INK_SOFT, False)]], line=1.08)


def box(s, x, y, w, h, label, sub=None, fill=CARD, bcol=TEAL, tcol=INK, bold=True):
    rect(s, x, y, w, h, fill=fill, line_color=bcol, line_w=1.25)
    runs = [[(label, 10.5, tcol, bold, DISPLAY)]]
    if sub: runs.append([(sub, 8.2, (MUTED if tcol == INK else WHITE), False)])
    text(s, x + Inches(0.1), y, w - Inches(0.2), h, runs, align=PP_ALIGN.CENTER, anchor=MSO_ANCHOR.MIDDLE, sp=1, line=1.0)


def arrow(s, x1, y1, x2, y2, color=TEAL):
    c = s.shapes.add_connector(MSO_CONNECTOR.STRAIGHT, x1, y1, x2, y2)
    c.line.color.rgb = color; c.line.width = Pt(1.6)
    ln = c.line._get_or_add_ln(); ln.append(ln.makeelement(qn('a:tailEnd'), {'type': 'triangle', 'w': 'med', 'len': 'med'}))
    c.shadow.inherit = False


def pic_fit(s, name, x, y, max_h):
    p = os.path.join(SHOTS, name); iw, ih = Image.open(p).size
    w = Emu(int(int(max_h) * iw / ih))
    rect(s, x, y, w, max_h, fill=None, line_color=LINE)
    s.shapes.add_picture(p, x, y, width=w, height=max_h)
    return w


def keep_first_paragraph(shape):
    """Remove all but the first paragraph of a text frame (drops template reference prompts)."""
    tf = shape.text_frame
    ps = tf.paragraphs
    for p in ps[1:]:
        p._p.getparent().remove(p._p)


def set_box_text(shape, lines):
    tf = shape.text_frame; tf.clear()
    for i, segs in enumerate(lines):
        p = tf.paragraphs[0] if i == 0 else tf.add_paragraph()
        p.space_after = Pt(6)
        for seg in segs:
            t, size, color = seg[0], seg[1], seg[2]
            bold = seg[3] if len(seg) > 3 else False
            fnt = seg[4] if len(seg) > 4 else DISPLAY
            r = p.add_run(); r.text = t; _font(r, size, color, bold, fnt)


# ===== SLIDE 1 — Team Details =====
s = slides[0]
tb = [sh for sh in s.shapes if sh.has_text_frame][0]
set_box_text(tb, [
    [("ProspectIQ", 22, TEAL_DK, True), ("  — Intent & Capacity Lead Intelligence", 13, INK, False)],
    [("Team name:  ", 13, INK, True), ("FlexiMasters", 13, ORANGE, True)],
    [("Team leader name:  ", 13, INK, True), ("Aviskar Varpe", 13, ORANGE, True)],
    [("Problem Statement:  ", 13, INK, True), ("02 — Prospect Assist AI", 13, TEAL_DK, True)],
])

# ===== SLIDE 2 — Brief about the idea =====
s = slides[1]
text(s, Inches(0.4), Inches(1.55), Inches(5.55), Inches(3.7),
     [[("Retail lending is ", 11, INK_SOFT, False), ("spray-and-pray", 11, ORANGE, True),
       (" — the same offer blasted to the whole base on coarse filters (CIBIL, declared income). It converts at just 2–5%.", 11, INK_SOFT, False)],
      [("", 4, INK, False)],
      [("ProspectIQ reads the bank's own ", 11, INK_SOFT, False), ("first-party transaction data", 11, INK, True),
       (" to answer three questions for every customer, for every loan product:", 11, INK_SOFT, False)],
      [("", 3, INK, False)],
      [("Propensity", 11, TEAL_DK, True), ("  — will they take it?", 11, INK_SOFT, False)],
      [("Intent", 11, ORANGE, True), ("  — in-market now? (read from the money trail)", 11, INK_SOFT, False)],
      [("Capacity", 11, TEAL_DK, True), ("  — can they repay? (true income + FOIR)", 11, INK_SOFT, False)],
      [("", 3, INK, False)],
      [("These fuse into a 0–100 ", 11, INK_SOFT, False), ("Prospect Score", 11, INK, True),
       (" with explainable reason codes and an AI-generated outreach pitch — so an RM knows who to call, why, and what to say.", 11, INK_SOFT, False)]], line=1.12)
rect(s, Inches(6.2), Inches(1.55), Inches(3.4), Inches(3.55), fill=TEAL_DK)
text(s, Inches(6.42), Inches(1.72), Inches(3.0), Inches(0.3), [[("THE OUTCOME", 9.5, RGBColor(0xB9,0xE2,0xDA), True, MONO)]])
for i, (k, v) in enumerate([("34%", "top-decile conversion (vs 30% target)"),
                            ("4.2×", "lift over blanket-campaign base"),
                            ("0.89", "ranking AUC (convert vs not)"),
                            ("0.76", "income-inference R²  ·  13% MAPE")]):
    yy = Inches(2.12 + i*0.72)
    text(s, Inches(6.42), yy, Inches(3.0), Inches(0.7),
         [[(k, 22, WHITE, True, DISPLAY)], [(v, 8.8, RGBColor(0xB9,0xE2,0xDA), False, BODY)]], sp=0)

# ===== SLIDE 3 — Opportunities / USP =====
# strip the template's reference prompts (How different / How solves / USP) — we answer them in the cards
s = slides[2]
_title3 = [sh for sh in s.shapes if sh.has_text_frame and sh.text.strip().startswith("Opportunities")][0]
keep_first_paragraph(_title3)
cw = Inches(2.98)
card(s, Inches(0.4), Inches(1.8), cw, Inches(1.85), "How is it different?",
     "Most teams submit a CIBIL-plus-declared-income scorecard. ProspectIQ reads the customer's own money movements for real-time intent — a signal bureaus simply don't have.")
card(s, Inches(3.5), Inches(1.8), cw, Inches(1.85), "How it solves the problem",
     "Instead of lifting the average campaign, it ranks the whole base and works only the top decile — where propensity, intent and capacity align, pre-approved and personalized.")
card(s, Inches(6.6), Inches(1.8), Inches(3.0), Inches(1.85), "Our USP", accent=True, body=
     "Transaction-intent NLP + true-income estimation + FOIR guardrail + explainable reason codes + next-best-action — one engine answering BOTH halves of the problem.")
rect(s, Inches(0.4), Inches(3.85), Inches(9.2), Inches(1.5), fill=PAPER, line_color=LINE)
text(s, Inches(0.6), Inches(3.98), Inches(8.8), Inches(0.3), [[("WHY >30% CONVERSION IS ACHIEVABLE", 10, TEAL_DK, True, MONO)]])
text(s, Inches(0.6), Inches(4.3), Inches(8.9), Inches(0.95),
     [[("You don't lift the average — you ", 10.5, INK_SOFT, False), ("rank and contact only the top decile.", 10.5, INK, True),
       (" Backtested on 1,200 labeled customers: a blanket campaign converts at 8%; the top-ranked decile converts at 34% — a 4.2× lift, AUC 0.89. Every offer is sized against inferred income and capped so FOIR ≤ 50%.", 10.5, INK_SOFT, False)]], line=1.12)

# ===== SLIDE 4 — Features =====
s = slides[3]
feats = [
    ("Intent from the money trail", "NLP over transaction narrations flags builder tokens, dealer down-payments, competitor EMIs, tuition and salary hikes as in-market signals."),
    ("True-income estimator", "Income inferred from salary + recurring inflows, with a confidence band and a declared-vs-actual delta for prudent underwriting."),
    ("Explainable Prospect Score", "A transparent 0–100 Propensity × Intent × Capacity score per customer × product, with SHAP-style reason codes — audit-ready."),
    ("Campaign ROI Simulator", "Set a contact budget → see projected conversions, disbursals and lift vs a blanket campaign, and export the ranked call list."),
    ("FOIR guardrail", "Pre-approved amount capped at real repayment capacity; over-leveraged customers are declined, not offered."),
    ("Next-best-action + AI pitch", "Product, amount, ROI, channel, best contact window, and a Claude-generated personalized outreach message."),
]
for i, (t, d) in enumerate(feats):
    col = i % 3; row = i // 3
    card(s, Inches(0.4 + col*3.1), Inches(1.7 + row*1.75), Inches(2.95), Inches(1.6), t, d, accent=(i == 0))

# ===== SLIDE 5 — Process flow =====
s = slides[4]
subtitle(s, "From raw transactions to a booked loan")
steps = [("1. First-party data", "transactions, holdings, demographics"),
         ("2. Feature + intent NLP", "narration → life-events; inflows → income"),
         ("3. Score & rank", "P × I × C → 0–100, whole base ranked"),
         ("4. Next-best-action", "product, amount, channel, timing, pitch"),
         ("5. RM / omnichannel", "top-decile worked first"),
         ("6. Convert & learn", "outcomes retrain — closed loop")]
pos = [(0.4, 1.95), (3.5, 1.95), (6.6, 1.95), (6.6, 3.75), (3.5, 3.75), (0.4, 3.75)]
for i, ((t, d), (px, py)) in enumerate(zip(steps, pos)):
    box(s, Inches(px), Inches(py), Inches(3.0), Inches(1.15), t, d,
        fill=(TEAL_DK if i == 0 else CARD), tcol=(WHITE if i == 0 else INK),
        bcol=(ORANGE if i % 2 else TEAL))
arrow(s, Inches(3.4), Inches(2.52), Inches(3.5), Inches(2.52))
arrow(s, Inches(6.5), Inches(2.52), Inches(6.6), Inches(2.52))
arrow(s, Inches(8.1), Inches(3.1), Inches(8.1), Inches(3.75), ORANGE)
arrow(s, Inches(6.6), Inches(4.32), Inches(6.5), Inches(4.32))
arrow(s, Inches(3.5), Inches(4.32), Inches(3.4), Inches(4.32))

# ===== SLIDE 6 — Wireframes / mockups =====
s = slides[5]
subtitle(s, "The relationship-manager console")
pic_fit(s, "dashboard.png", Inches(0.4), Inches(1.9), Inches(3.05))
pic_fit(s, "prospect.png", Inches(5.35), Inches(1.9), Inches(3.05))
text(s, Inches(0.4), Inches(5.05), Inches(4.8), Inches(0.3), [[("Prospect Queue — the whole base ranked; work the top down.", 9, MUTED, False)]])
text(s, Inches(5.35), Inches(5.05), Inches(4.3), Inches(0.3), [[("Prospect detail — money trail + decision panel.", 9, MUTED, False)]])

# ===== SLIDE 7 — Architecture =====
s = slides[6]
subtitle(s, "How it's built")
box(s, Inches(0.4), Inches(1.9), Inches(9.2), Inches(0.75),
    "First-party data + alternate-data ecosystem", "Bank transactions · holdings · income — cross-checked with Account Aggregator / UPI / GST / EPFO / bureau",
    fill=PAPER, bcol=LINE, tcol=INK)
arrow(s, Inches(5.0), Inches(2.65), Inches(5.0), Inches(2.95), MUTED)
box(s, Inches(0.4), Inches(3.0), Inches(4.5), Inches(0.85),
    "Offline (TypeScript)", "generate-data → dataset · scoring → weights + benchmark",
    fill=CARD, bcol=ORANGE, tcol=INK)
box(s, Inches(5.1), Inches(3.0), Inches(4.5), Inches(0.85),
    "Scoring library (shared)", "intent.ts (narration NLP) · scoring.ts (P×I×C, reason codes, FOIR)",
    fill=CARD, bcol=TEAL, tcol=INK)
arrow(s, Inches(5.0), Inches(3.85), Inches(5.0), Inches(4.15), MUTED)
box(s, Inches(0.4), Inches(4.2), Inches(9.2), Inches(0.55),
    "Next.js 16 (App Router) on Vercel  ·  server components · Recharts · /api/pitch (Claude)",
    fill=TEAL_DK, bcol=TEAL_DK, tcol=WHITE)
for i, (t, d) in enumerate([("RM Dashboard", "ranked queue"), ("Prospect detail", "ledger · NBA"),
                            ("Analytics", "lift · AUC · FOIR"), ("Claude API", "live pitch")]):
    box(s, Inches(0.4 + i*2.32), Inches(4.9), Inches(2.15), Inches(0.55), t, d,
        fill=CARD, bcol=(ORANGE if i == 3 else TEAL), tcol=INK)

# ===== SLIDE 8 — Technologies =====
s = slides[7]
subtitle(s, "The stack")
groups = [("Frontend & App", ["Next.js 16 (App Router)", "TypeScript", "Tailwind CSS v4", "Recharts", "Vercel hosting"]),
          ("AI / ML", ["Claude API (claude-opus-4-8)", "@anthropic-ai/sdk", "Transaction-narration NLP", "Propensity / income models", "Explainable reason codes"]),
          ("Data & Engine", ["All-TypeScript synthetic data", "Single scoring source of truth", "Backtest / benchmark harness", "FOIR guardrail logic", "Pluggable data adapter"])]
for i, (g, items) in enumerate(groups):
    x = Inches(0.4 + i*3.1)
    rect(s, x, Inches(1.9), Inches(2.95), Inches(3.35), fill=CARD, line_color=LINE)
    rect(s, x, Inches(1.9), Inches(2.95), Inches(0.5), fill=(ORANGE if i == 1 else TEAL_DK))
    text(s, x, Inches(1.99), Inches(2.95), Inches(0.35), [[(g, 12, WHITE, True, DISPLAY)]], align=PP_ALIGN.CENTER)
    text(s, x + Inches(0.22), Inches(2.6), Inches(2.5), Inches(2.5),
         [[("•  " + it, 10.2, INK_SOFT, False)] for it in items], sp=8, line=1.05)

# ===== SLIDE 9 — Estimated implementation cost =====
s = slides[8]
subtitle(s, "Lean to pilot, scalable to production")
rows = [("Compute & hosting", "Vercel / cloud functions — serverless, scales to zero", "Low"),
        ("AI inference", "Claude API — only for high-value pitch + intent explanation, per-lead", "Usage-based"),
        ("Data pipeline", "Runs on the bank's existing warehouse / sandbox APIs", "Reuses infra"),
        ("Integration", "REST adapter into core banking + RM / CRM systems", "One-time"),
        ("Model ops", "Monthly retrain on conversion feedback — batch", "Minimal")]
rect(s, Inches(0.4), Inches(1.9), Inches(9.2), Inches(0.42), fill=INK, radius=False)
for lbl, xx, w in [("Component", 0.55, 2.6), ("What it needs", 3.2, 5.0), ("Cost profile", 8.3, 1.2)]:
    text(s, Inches(xx), Inches(1.97), Inches(w), Inches(0.3), [[(lbl, 10, WHITE, True, MONO)]])
for i, (a, b, c) in enumerate(rows):
    y = Inches(2.32 + i*0.5)
    rect(s, Inches(0.4), y, Inches(9.2), Inches(0.5), fill=(CARD if i % 2 == 0 else PAPER), line_color=LINE, radius=False)
    text(s, Inches(0.55), y + Inches(0.11), Inches(2.6), Inches(0.3), [[(a, 10.5, INK, True)]])
    text(s, Inches(3.2), y + Inches(0.11), Inches(5.0), Inches(0.3), [[(b, 9.8, INK_SOFT, False)]])
    text(s, Inches(8.3), y + Inches(0.11), Inches(1.3), Inches(0.3), [[(c, 10, TEAL_DK, True)]])
text(s, Inches(0.4), Inches(4.95), Inches(9.2), Inches(0.6),
     [[("The engine reuses the bank's own data and infrastructure and calls the LLM only where it adds value, so pilot cost is dominated by integration effort, not run-rate — and it pays for itself on the conversion lift alone.", 10, INK_SOFT, False)]], line=1.1)

# ===== SLIDE 10 — Snapshots =====
s = slides[9]
subtitle(s, "It's live and working")
pic_fit(s, "campaign.png", Inches(0.4), Inches(1.9), Inches(3.05))
pic_fit(s, "landing.png", Inches(5.35), Inches(1.9), Inches(3.05))
text(s, Inches(0.4), Inches(5.05), Inches(4.8), Inches(0.3), [[("Campaign ROI Simulator — projected conversions + call list.", 9, MUTED, False)]])
text(s, Inches(5.35), Inches(5.05), Inches(4.3), Inches(0.3), [[("Landing — the thesis + live metrics.", 9, MUTED, False)]])

# ===== SLIDE 11 — Performance / benchmarking =====
s = slides[10]
subtitle(s, "Backtested on 1,200 labeled customers")
for i, (k, v, acc) in enumerate([("34%", "top-decile conversion", True), ("4.2×", "lift over 8% base", False),
                                 ("0.89", "ranking AUC", False), ("0.76", "income R² (MAPE 13%)", False)]):
    x = Inches(0.4 + i*2.32)
    rect(s, x, Inches(1.85), Inches(2.15), Inches(1.15), fill=(ORANGE if acc else CARD), line_color=(ORANGE if acc else LINE))
    text(s, x, Inches(2.0), Inches(2.15), Inches(0.55), [[(k, 24, (WHITE if acc else TEAL_DK), True, DISPLAY)]], align=PP_ALIGN.CENTER)
    text(s, x, Inches(2.62), Inches(2.15), Inches(0.35), [[(v, 9, (WHITE if acc else MUTED), False)]], align=PP_ALIGN.CENTER)
pic_fit(s, "analytics.png", Inches(0.4), Inches(3.2), Inches(2.05))
rect(s, Inches(3.4), Inches(3.2), Inches(6.2), Inches(2.05), fill=CARD, line_color=LINE)
text(s, Inches(3.6), Inches(3.32), Inches(5.8), Inches(0.3), [[("HOW WE MEASURE", 9.5, TEAL_DK, True, MONO)]])
text(s, Inches(3.6), Inches(3.62), Inches(5.85), Inches(1.55),
     [[("• Lift curve — cumulative conversion working down the ranked queue.", 9.8, INK_SOFT, False)],
      [("• Decile bars — conversions concentrate in the top three deciles.", 9.8, INK_SOFT, False)],
      [("• AUC 0.89 — rank-quality of convert vs non-convert.", 9.8, INK_SOFT, False)],
      [("• Income R² 0.76 / MAPE 13% — inferred vs true income.", 9.8, INK_SOFT, False)],
      [("• FOIR — every offer capped ≤ 50%; over-leverage declined.", 9.8, INK_SOFT, False)]], sp=5, line=1.05)

# ===== SLIDE 12 — Additional details / future =====
s = slides[11]
subtitle(s, "Where it goes next")
future = [("Live sandbox integration", "Wire into IDBI sandbox APIs, AA / UPI / GST feeds and the real anonymised datasets from the prototype phase."),
          ("Reinforcement on outcomes", "Close the loop — every accepted / rejected offer retrains propensity and pitch models."),
          ("MSME & cross-sell", "Extend the same engine to MSME lending and deposit / card cross-sell — it's product-agnostic."),
          ("Bias & fairness audit", "Explainability is in place; add formal fairness testing before production."),
          ("RM mobile + voice", "Push top-decile leads to RM mobile with one-tap call and the AI pitch pre-loaded."),
          ("Consent & compliance", "DPDP-aligned consent ledger and full audit trail on every score and offer.")]
for i, (t, d) in enumerate(future):
    col = i % 2; row = i // 2
    x = Inches(0.4 + col*4.65); y = Inches(1.85 + row*1.15)
    rect(s, x, y, Inches(4.5), Inches(1.05), fill=CARD, line_color=LINE)
    text(s, x + Inches(0.16), y + Inches(0.1), Inches(4.2), Inches(0.3), [[(t, 11, TEAL_DK, True, DISPLAY)]])
    text(s, x + Inches(0.16), y + Inches(0.42), Inches(4.25), Inches(0.6), [[(d, 9, INK_SOFT, False)]], line=1.06)

# ===== SLIDE 13 — Links =====
s = slides[12]
links = [("GitHub — Public Repository", "https://github.com/fahad2310/Prospect-Assist-AI"),
         ("Demo Video (3 minutes)", "[ paste video URL ]"),
         ("Final Product — Live App", "https://prospect-assist-ai-theta.vercel.app")]
for i, (t, u) in enumerate(links):
    y = Inches(2.5 + i*0.92)
    rect(s, Inches(0.4), y, Inches(9.2), Inches(0.78), fill=PAPER, line_color=LINE)
    text(s, Inches(0.65), y + Inches(0.12), Inches(6), Inches(0.3), [[(t, 12.5, TEAL_DK, True, DISPLAY)]])
    vtb = text(s, Inches(0.65), y + Inches(0.44), Inches(8.8), Inches(0.3), [[(u, 11, ORANGE, True, MONO)]])
    # make real URLs clickable hyperlinks
    if u.startswith("http"):
        run = vtb.text_frame.paragraphs[0].runs[0]
        run.hyperlink.address = u

# ===== SLIDE 14 — Worked example (spare slide) =====
s = slides[13]
text(s, Inches(0.4), Inches(0.85), Inches(9.2), Inches(0.55), [[("How it works — a worked example", 22, TEAL_DK, True, DISPLAY)]])
text(s, Inches(0.4), Inches(1.5), Inches(9.2), Inches(0.35),
     [[("Ananya Rao · IDBI customer, 5 years · Lawyer, Mumbai · CIBIL 771 · declared income ₹1.31 L/mo", 10.5, INK, True)]])
rect(s, Inches(0.4), Inches(1.95), Inches(4.55), Inches(3.0), fill=CARD, line_color=LINE)
text(s, Inches(0.58), Inches(2.05), Inches(4.2), Inches(0.3), [[("WHAT HER TRANSACTIONS REVEAL", 9.5, ORANGE, True, MONO)]])
text(s, Inches(0.58), Inches(2.4), Inches(4.25), Inches(2.5),
     [[("• ₹7.49 L paid to \"Sobha Ltd\" (builder) last month", 10.2, INK, True)],
      [("   → she is buying a home right now (intent signal)", 9.4, INK_SOFT, False)],
      [("• Salary credits average ₹1.51 L/mo", 10.2, INK, True)],
      [("   → real income ₹20k higher than declared", 9.4, INK_SOFT, False)],
      [("• 5-yr relationship, 3 products, CIBIL 771", 10.2, INK, True)],
      [("   → strong propensity", 9.4, INK_SOFT, False)]], sp=4, line=1.06)
rect(s, Inches(5.05), Inches(1.95), Inches(4.55), Inches(3.0), fill=TEAL_DK)
text(s, Inches(5.23), Inches(2.05), Inches(4.2), Inches(0.3), [[("WHAT PROSPECTIQ DOES", 9.5, RGBColor(0xB9,0xE2,0xDA), True, MONO)]])
text(s, Inches(5.23), Inches(2.4), Inches(4.25), Inches(0.6),
     [[("Prospect Score 82  ·  ", 12, WHITE, True, DISPLAY), ("P 65 · I 85 · C 100", 10, RGBColor(0xB9,0xE2,0xDA), True, MONO)]])
text(s, Inches(5.23), Inches(2.95), Inches(4.25), Inches(2.0),
     [[("Recommends a Home Loan, pre-approved ", 10.2, WHITE, False), ("₹77.7 L @ 8.6% / 20y", 10.2, ORANGE, True),
       (" (EMI ₹67,922), sized against her real ₹1.51 L income and FOIR-capped at 45%.", 10.2, WHITE, False)],
      [("", 4, WHITE, False)],
      [("Next best action: RM call, weekday 11 AM–1 PM, with an AI-written pitch ready to send — reaching her ", 10.2, WHITE, False),
       ("while she is house-hunting.", 10.2, ORANGE, True)]], line=1.12)
text(s, Inches(0.4), Inches(5.05), Inches(9.2), Inches(0.4),
     [[("Old way: a generic SMS to everyone.   New way: the right pre-approved offer, at the right moment, to the right person.", 9.5, MUTED, False, BODY, True)]])

# ===== SLIDE 15 — Closing =====
s = slides[14]
title_ph = s.placeholders[0]; sub_ph = s.placeholders[1]
set_box_text(title_ph, [[("The signal was always there.", 30, WHITE, True)],
                        [("ProspectIQ just reads it.", 30, WHITE, True)]])
set_box_text(sub_ph, [[("Team FlexiMasters · IDBI Innovate 2026 · Track 02 — Prospect Assist AI", 13, WHITE, False)]])

prs.save(OUT)
print("saved", OUT)
print("slides", len(prs.slides._sldIdLst))
