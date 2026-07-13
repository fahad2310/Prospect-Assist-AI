#!/usr/bin/env python3
"""Build the IDBI Innovate 2026 · Track 02 submission deck for ProspectIQ.
Run: python3 scripts/build_deck.py
Output: docs/ProspectIQ_IDBI_Innovate_2026.pptx
100% synthetic content; IDBI palette (not FlexiLoans)."""

from pptx import Presentation
from pptx.util import Inches, Pt, Emu
from pptx.dml.color import RGBColor
from pptx.enum.text import PP_ALIGN, MSO_ANCHOR
from pptx.enum.shapes import MSO_SHAPE, MSO_CONNECTOR
from pptx.oxml.ns import qn
import os

# ---- palette ----
FOREST = RGBColor(0x02, 0x68, 0x4F)
FOREST_BRIGHT = RGBColor(0x03, 0x97, 0x6F)
EMBER = RGBColor(0xFF, 0x4D, 0x01)
INK = RGBColor(0x0A, 0x1F, 0x1A)
INK_SOFT = RGBColor(0x35, 0x46, 0x3F)
PAPER = RGBColor(0xF5, 0xF7, 0xF5)
CARD = RGBColor(0xFF, 0xFF, 0xFF)
LINE = RGBColor(0xE2, 0xE7, 0xE3)
MUTED = RGBColor(0x7B, 0x8A, 0x83)
WHITE = RGBColor(0xFF, 0xFF, 0xFF)

DISPLAY = "Poppins"      # falls back gracefully
BODY = "Calibri"
MONO = "Consolas"

SHOTS = os.path.join(os.path.dirname(__file__), "..", "docs", "shots")

prs = Presentation()
prs.slide_width = Inches(13.333)
prs.slide_height = Inches(7.5)
SW, SH = prs.slide_width, prs.slide_height
BLANK = prs.slide_layouts[6]


def slide(bg=PAPER):
    s = prs.slides.add_slide(BLANK)
    r = s.shapes.add_shape(MSO_SHAPE.RECTANGLE, 0, 0, SW, SH)
    r.fill.solid(); r.fill.fore_color.rgb = bg; r.line.fill.background()
    r.shadow.inherit = False
    return s


def _set_font(run, size, color, bold=False, font=BODY, italic=False):
    run.font.size = Pt(size); run.font.color.rgb = color
    run.font.bold = bold; run.font.name = font; run.font.italic = italic


def text(s, x, y, w, h, runs, align=PP_ALIGN.LEFT, anchor=MSO_ANCHOR.TOP, sp_after=4, line=1.05):
    tb = s.shapes.add_textbox(x, y, w, h); tf = tb.text_frame
    tf.word_wrap = True; tf.vertical_anchor = anchor
    tf.margin_left = 0; tf.margin_right = 0; tf.margin_top = 0; tf.margin_bottom = 0
    if isinstance(runs[0], tuple):
        runs = [runs]
    for i, para in enumerate(runs):
        p = tf.paragraphs[0] if i == 0 else tf.add_paragraph()
        p.alignment = align; p.space_after = Pt(sp_after); p.space_before = Pt(0)
        p.line_spacing = line
        for seg in para:
            t, size, color = seg[0], seg[1], seg[2]
            bold = seg[3] if len(seg) > 3 else False
            fnt = seg[4] if len(seg) > 4 else BODY
            ital = seg[5] if len(seg) > 5 else False
            r = p.add_run(); r.text = t
            _set_font(r, size, color, bold, fnt, ital)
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
        try:
            shp.adjustments[0] = 0.06
        except Exception:
            pass
    return shp


def eyebrow(s, x, y, txt, color=MUTED):
    text(s, x, y, Inches(8), Inches(0.3), [[(txt.upper(), 11, color, True, MONO)]])


def header(s, num, kicker, title, title_color=INK):
    # left accent + top band
    bar = s.shapes.add_shape(MSO_SHAPE.RECTANGLE, 0, 0, Inches(0.16), SH)
    bar.fill.solid(); bar.fill.fore_color.rgb = FOREST; bar.line.fill.background(); bar.shadow.inherit = False
    eyebrow(s, Inches(0.7), Inches(0.5), kicker)
    text(s, Inches(0.7), Inches(0.78), Inches(11.9), Inches(1.0),
         [[(title, 30, title_color, True, DISPLAY)]])
    # slide number
    text(s, Inches(12.3), Inches(6.95), Inches(0.8), Inches(0.4),
         [[(f"{num:02d} / 15", 10, MUTED, False, MONO)]], align=PP_ALIGN.RIGHT)
    # footer tag
    text(s, Inches(0.7), Inches(6.95), Inches(8), Inches(0.4),
         [[("ProspectIQ · IDBI Innovate 2026 · Track 02 — Prospect Assist AI", 9, MUTED, False)]])


def card(s, x, y, w, h, title, body, accent=False, title_color=None):
    rect(s, x, y, w, h, fill=CARD, line_color=(EMBER if accent else LINE), line_w=1.25 if accent else 1.0)
    tc = title_color or (EMBER if accent else FOREST)
    text(s, x + Inches(0.22), y + Inches(0.18), w - Inches(0.44), Inches(0.5),
         [[(title, 15, tc, True, DISPLAY)]])
    text(s, x + Inches(0.22), y + Inches(0.62), w - Inches(0.44), h - Inches(0.8),
         [[(body, 12, INK_SOFT, False)]], line=1.12)


def pill(s, x, y, txt, w=Inches(1.7), fill=None, tcol=FOREST, bcol=FOREST):
    r = rect(s, x, y, w, Inches(0.36), fill=fill, line_color=bcol, line_w=1.0)
    text(s, x, y + Inches(0.03), w, Inches(0.3), [[(txt, 11, tcol, True, MONO)]],
         align=PP_ALIGN.CENTER, anchor=MSO_ANCHOR.MIDDLE)


def arrow(s, x1, y1, x2, y2, color=MUTED):
    c = s.shapes.add_connector(MSO_CONNECTOR.STRAIGHT, x1, y1, x2, y2)
    c.line.color.rgb = color; c.line.width = Pt(1.75)
    le = c.line._get_or_add_ln()
    end = le.makeelement(qn('a:tailEnd'), {'type': 'triangle', 'w': 'med', 'len': 'med'})
    le.append(end)
    c.shadow.inherit = False
    return c


def box(s, x, y, w, h, label, sub=None, fill=CARD, bcol=FOREST, tcol=INK, bold=True):
    rect(s, x, y, w, h, fill=fill, line_color=bcol, line_w=1.25)
    runs = [[(label, 12.5, tcol, bold, DISPLAY)]]
    if sub:
        runs.append([(sub, 9.5, MUTED, False)])
    text(s, x + Inches(0.12), y, w - Inches(0.24), h, runs, align=PP_ALIGN.CENTER,
         anchor=MSO_ANCHOR.MIDDLE, sp_after=2, line=1.0)


from PIL import Image

def pic_fit(s, name, x, y, max_h):
    """Place an image fitted to max_h (Inches Emu), width from true aspect ratio."""
    p = os.path.join(SHOTS, name)
    iw, ih = Image.open(p).size
    w = Emu(int(int(max_h) * iw / ih))
    rect(s, x, y, w, max_h, fill=None, line_color=LINE)
    return s.shapes.add_picture(p, x, y, width=w, height=max_h)


# ============ SLIDE 1 — Title / Team ============
s = slide(INK)
# radar mark
m = s.shapes.add_shape(MSO_SHAPE.OVAL, Inches(0.9), Inches(0.85), Inches(0.6), Inches(0.6))
m.fill.solid(); m.fill.fore_color.rgb = FOREST; m.line.fill.background(); m.shadow.inherit = False
text(s, Inches(1.65), Inches(0.92), Inches(6), Inches(0.5), [[("ProspectIQ", 20, WHITE, True, DISPLAY)]])
text(s, Inches(0.9), Inches(2.5), Inches(11.5), Inches(0.4),
     [[("IDBI INNOVATE 2026  ·  TRACK 02 — PROSPECT ASSIST AI", 13, EMBER, True, MONO)]])
text(s, Inches(0.9), Inches(3.0), Inches(11.6), Inches(2.0),
     [[("The bank already knows who wants a loan.", 40, WHITE, True, DISPLAY)],
      [("It's written in the transaction data.", 40, FOREST_BRIGHT, True, DISPLAY)]], line=1.02)
text(s, Inches(0.9), Inches(5.0), Inches(11.0), Inches(0.9),
     [[("An AI lead-intelligence platform that reads first-party transactions to rank in-market "
        "retail-lending prospects by Propensity × Intent × Capacity — with explainable scoring and next-best-action.",
        14, RGBColor(0xC9, 0xD4, 0xCF), False)]], line=1.2)
# team block
rect(s, Inches(0.9), Inches(6.1), Inches(11.53), Inches(0.95), fill=None, line_color=RGBColor(0x24, 0x3A, 0x33), line_w=1.0)
text(s, Inches(1.15), Inches(6.28), Inches(3.6), Inches(0.6),
     [[("TEAM", 10, MUTED, True, MONO)], [("[ Your Team Name ]", 15, WHITE, True, DISPLAY)]], sp_after=2)
text(s, Inches(5.0), Inches(6.28), Inches(3.4), Inches(0.6),
     [[("TEAM LEADER", 10, MUTED, True, MONO)], [("[ Team Leader Name ]", 15, WHITE, True, DISPLAY)]], sp_after=2)
text(s, Inches(8.6), Inches(6.28), Inches(3.6), Inches(0.6),
     [[("PROBLEM STATEMENT", 10, MUTED, True, MONO)], [("02 · Prospect Assist AI", 15, WHITE, True, DISPLAY)]], sp_after=2)

# ============ SLIDE 2 — Brief about the idea ============
s = slide(); header(s, 2, "Brief about the idea", "Precision prospecting, from the bank's own data")
text(s, Inches(0.7), Inches(1.9), Inches(7.3), Inches(3.2),
     [[("Retail lending today is ", 14, INK_SOFT, False), ("spray-and-pray", 14, EMBER, True),
       (" — offers blasted across the base on coarse filters (CIBIL, declared income, employer tier), "
        "converting at just 2–5%.", 14, INK_SOFT, False)],
      [("", 6, INK_SOFT, False)],
      [("ProspectIQ flips this. It reads a bank's ", 14, INK_SOFT, False),
       ("first-party transaction data", 14, INK, True),
       (" to answer three questions for every customer, for every loan product:", 14, INK_SOFT, False)],
      [("", 6, INK_SOFT, False)],
      [("•  Will they take it?  ", 13, FOREST, True), ("(Propensity)", 13, MUTED, False, BODY, True)],
      [("•  Are they in-market now?  ", 13, EMBER, True), ("(Intent — from the money trail)", 13, MUTED, False, BODY, True)],
      [("•  Can they repay?  ", 13, FOREST, True), ("(Capacity — true inferred income + FOIR)", 13, MUTED, False, BODY, True)],
      [("", 6, INK_SOFT, False)],
      [("The three fuse into a 0–100 Prospect Score with explainable reason codes and an AI-generated "
        "outreach pitch — so a relationship manager knows exactly who to call, why, and what to say.",
        14, INK_SOFT, False)]], line=1.15)
# right highlight column
rect(s, Inches(8.4), Inches(1.9), Inches(4.2), Inches(3.9), fill=FOREST)
text(s, Inches(8.7), Inches(2.15), Inches(3.6), Inches(0.4), [[("THE OUTCOME", 11, RGBColor(0xBF,0xE0,0xD5), True, MONO)]])
for i, (k, v) in enumerate([("34%", "top-decile conversion (vs 30% target)"),
                            ("4.2×", "lift over blanket-campaign base"),
                            ("0.89", "ranking AUC (convert vs not)"),
                            ("0.76", "income-inference R²  ·  13% MAPE")]):
    yy = Inches(2.55 + i*0.78)
    text(s, Inches(8.7), yy, Inches(3.7), Inches(0.75),
         [[(k, 26, WHITE, True, DISPLAY)], [(v, 11, RGBColor(0xBF,0xE0,0xD5), False)]], sp_after=1)

# ============ SLIDE 3 — Opportunities / USP ============
s = slide(); header(s, 3, "Opportunities", "How it's different, and why it wins")
card(s, Inches(0.7), Inches(1.95), Inches(3.75), Inches(2.1), "How is it different?",
     "Most teams will submit a CIBIL-plus-declared-income scorecard. ProspectIQ reads the customer's own "
     "money movements for real-time intent — a signal bureaus simply don't have.")
card(s, Inches(4.72), Inches(1.95), Inches(3.75), Inches(2.1), "How it solves the problem",
     "Instead of lifting the average campaign, it ranks the whole base and works only the top decile — "
     "where propensity, intent and capacity all align, pre-approved and personalized.")
card(s, Inches(8.74), Inches(1.95), Inches(3.85), Inches(2.1), "USP", accent=True, body=
     "Intent-from-transactions NLP + true-income estimation + FOIR guardrail + explainable reason codes + "
     "next-best-action — one engine that answers BOTH halves of the problem statement.")
rect(s, Inches(0.7), Inches(4.35), Inches(11.9), Inches(2.3), fill=CARD, line_color=LINE)
text(s, Inches(0.95), Inches(4.55), Inches(11.4), Inches(0.4),
     [[("WHY >30% CONVERSION IS ACHIEVABLE", 12, FOREST, True, MONO)]])
text(s, Inches(0.95), Inches(4.95), Inches(11.4), Inches(1.6),
     [[("You don't lift the average — you ", 14, INK_SOFT, False), ("rank and contact only the top decile.", 14, INK, True),
       (" Backtested on 1,200 labeled synthetic customers, a blanket campaign converts at 8%; working the "
        "top-ranked decile converts at 34% — a 4.2× lift, with an AUC of 0.89. Every offer is sized against "
        "inferred income and capped so FOIR stays ≤ 50%, so higher conversion never means reckless lending.",
        14, INK_SOFT, False)]], line=1.18)

# ============ SLIDE 4 — Features ============
s = slide(); header(s, 4, "Features", "What the solution offers")
feats = [
    ("Intent from the money trail", "NLP over transaction narrations flags builder tokens, dealer down-payments, competitor EMIs, tuition and salary hikes as in-market signals."),
    ("True-income estimator", "Income inferred from salary + recurring inflows, with a confidence band and a declared-vs-actual delta for prudent underwriting."),
    ("Propensity × Intent × Capacity score", "A transparent 0–100 Prospect Score per customer × product, ranking the entire base for a fixed contact budget."),
    ("Explainable reason codes", "SHAP-style signed contributions behind every score — audit-ready for the bank and the regulator."),
    ("FOIR guardrail", "Pre-approved amount capped at real repayment capacity; over-leveraged customers are declined, not offered."),
    ("Next-best-action + AI pitch", "Product, amount, ROI, channel, best contact window, and a Claude-generated personalized outreach message."),
]
for i, (t, d) in enumerate(feats):
    col = i % 3; row = i // 3
    x = Inches(0.7 + col*4.02); y = Inches(2.0 + row*2.35)
    card(s, x, y, Inches(3.82), Inches(2.15), t, d, accent=(i == 0))

# ============ SLIDE 5 — Process / use-case flow ============
s = slide(); header(s, 5, "Process flow", "From raw transactions to a booked loan")
steps = [
    ("First-party data", "CASA / salary / card transactions, product holdings, demographics"),
    ("Feature + intent NLP", "Narration parsing → life-event signals; inflow patterns → income"),
    ("Score & rank", "Propensity × Intent × Capacity → 0–100, whole base ranked"),
    ("Next-best-action", "Product, pre-approved amount, channel, timing, AI pitch"),
    ("RM / omnichannel", "Top-decile worked first; app-push / call / tele-calling"),
    ("Convert & learn", "Outcomes feed back to retrain — closed-loop lift"),
]
bw, bh = Inches(3.7), Inches(1.35)
pos = [(0.7, 2.1), (4.82, 2.1), (8.93, 2.1), (8.93, 4.35), (4.82, 4.35), (0.7, 4.35)]
for i, ((t, d), (px, py)) in enumerate(zip(steps, pos)):
    box(s, Inches(px), Inches(py), bw, bh, f"{i+1}. {t}", d,
        fill=(FOREST if i in (0,) else CARD), tcol=(WHITE if i == 0 else INK),
        bcol=(FOREST if i % 2 == 0 else EMBER))
# arrows (top row L→R, down, bottom row R→L)
arrow(s, Inches(4.4), Inches(2.77), Inches(4.82), Inches(2.77), FOREST)
arrow(s, Inches(8.52), Inches(2.77), Inches(8.93), Inches(2.77), FOREST)
arrow(s, Inches(10.78), Inches(3.45), Inches(10.78), Inches(4.35), EMBER)
arrow(s, Inches(8.93), Inches(5.02), Inches(8.52), Inches(5.02), FOREST)
arrow(s, Inches(4.82), Inches(5.02), Inches(4.4), Inches(5.02), FOREST)

# ============ SLIDE 6 — Wireframes / mockups ============
s = slide(); header(s, 6, "Wireframes / mockups", "The RM console")
pic_fit(s, "dashboard.png", Inches(0.7), Inches(2.0), Inches(3.95))
pic_fit(s, "prospect.png", Inches(7.2), Inches(2.0), Inches(3.95))
text(s, Inches(0.7), Inches(6.12), Inches(6.4), Inches(0.4),
     [[("Prospect Queue — the whole base ranked; work the top down.", 11, MUTED, False)]])
text(s, Inches(7.2), Inches(6.12), Inches(5.0), Inches(0.4),
     [[("Prospect detail — money trail + decision panel.", 11, MUTED, False)]])

# ============ SLIDE 7 — Architecture ============
s = slide(); header(s, 7, "Architecture", "How it's built")
# data layer
box(s, Inches(0.7), Inches(2.0), Inches(11.9), Inches(0.9),
    "First-party synthetic banking data", "1,200 customers · 8-month transaction trails · product holdings · true + declared income · convert labels",
    fill=PAPER, bcol=LINE, tcol=INK)
arrow(s, Inches(6.65), Inches(2.9), Inches(6.65), Inches(3.25), MUTED)
# offline
box(s, Inches(0.7), Inches(3.3), Inches(5.75), Inches(1.0),
    "Offline (TypeScript)", "generate-data → dataset JSON · scoring engine → weights + benchmark (lift, AUC, income R²)",
    fill=CARD, bcol=EMBER, tcol=INK)
box(s, Inches(6.85), Inches(3.3), Inches(5.75), Inches(1.0),
    "Scoring library (shared)", "intent.ts (narration NLP) · scoring.ts (Propensity×Intent×Capacity, reason codes, FOIR)",
    fill=CARD, bcol=FOREST, tcol=INK)
arrow(s, Inches(6.65), Inches(4.3), Inches(6.65), Inches(4.65), MUTED)
# app layer
box(s, Inches(0.7), Inches(4.7), Inches(11.9), Inches(0.85),
    "Next.js 16 (App Router) on Vercel", "Server components read the dataset · Recharts analytics · /api/pitch route",
    fill=FOREST, bcol=FOREST, tcol=WHITE, bold=True)
arrow(s, Inches(6.65), Inches(5.55), Inches(6.65), Inches(5.9), MUTED)
for i, (t, d) in enumerate([("RM Dashboard", "ranked queue + filters"),
                            ("Prospect detail", "ledger · score · NBA"),
                            ("Analytics", "lift · AUC · FOIR"),
                            ("Claude API", "live pitch generation")]):
    box(s, Inches(0.7 + i*3.0), Inches(5.95), Inches(2.8), Inches(0.85), t, d,
        fill=CARD, bcol=(EMBER if i == 3 else FOREST), tcol=INK)

# ============ SLIDE 8 — Technologies ============
s = slide(); header(s, 8, "Technologies", "The stack")
groups = [
    ("Frontend & App", ["Next.js 16 (App Router)", "TypeScript", "Tailwind CSS v4", "Recharts", "Deployed on Vercel"]),
    ("AI / ML", ["Claude API (claude-opus-4-8)", "@anthropic-ai/sdk", "Transaction-narration NLP", "Propensity / income models", "Explainable reason codes"]),
    ("Data & Engine", ["All-TypeScript synthetic data", "Single scoring source of truth", "Backtest / benchmark harness", "FOIR guardrail logic", "Pluggable data adapter"]),
]
for i, (g, items) in enumerate(groups):
    x = Inches(0.7 + i*4.02)
    rect(s, x, Inches(2.0), Inches(3.82), Inches(4.3), fill=CARD, line_color=LINE)
    rect(s, x, Inches(2.0), Inches(3.82), Inches(0.62), fill=(FOREST if i != 1 else EMBER))
    text(s, x, Inches(2.14), Inches(3.82), Inches(0.4), [[(g, 15, WHITE, True, DISPLAY)]], align=PP_ALIGN.CENTER)
    runs = [[("•  " + it, 13, INK_SOFT, False)] for it in items]
    text(s, x + Inches(0.3), Inches(2.85), Inches(3.3), Inches(3.3), runs, sp_after=10, line=1.05)

# ============ SLIDE 9 — Estimated implementation cost ============
s = slide(); header(s, 9, "Estimated implementation cost", "Lean to pilot, scalable to production")
rows = [
    ("Compute & hosting", "Vercel / cloud functions — serverless, scales to zero", "Low"),
    ("AI inference", "Claude API — only for high-value pitch + intent explanation, per-lead", "Usage-based"),
    ("Data pipeline", "Runs on the bank's existing warehouse / sandbox APIs", "Reuses infra"),
    ("Integration", "REST adapter into core banking + RM/CRM systems", "One-time"),
    ("Model ops", "Monthly retrain on conversion feedback — batch", "Minimal"),
]
rect(s, Inches(0.7), Inches(2.0), Inches(11.9), Inches(0.5), fill=INK)
for lbl, xx, w in [("Component", 0.95, 3.2), ("What it needs", 4.3, 6.6), ("Cost profile", 10.9, 1.5)]:
    text(s, Inches(xx), Inches(2.08), Inches(w), Inches(0.35), [[(lbl, 12, WHITE, True, MONO)]])
for i, (a, b, c) in enumerate(rows):
    y = Inches(2.5 + i*0.62)
    if i % 2 == 0:
        rect(s, Inches(0.7), y, Inches(11.9), Inches(0.62), fill=CARD, line_color=LINE, radius=False)
    text(s, Inches(0.95), y + Inches(0.13), Inches(3.3), Inches(0.4), [[(a, 12.5, INK, True)]])
    text(s, Inches(4.3), y + Inches(0.13), Inches(6.5), Inches(0.4), [[(b, 12, INK_SOFT, False)]])
    text(s, Inches(10.9), y + Inches(0.13), Inches(1.6), Inches(0.4), [[(c, 12, FOREST, True)]])
text(s, Inches(0.7), Inches(5.9), Inches(11.9), Inches(0.9),
     [[("Because the engine reuses the bank's own data and infrastructure and calls the LLM only where it "
        "adds value, the pilot cost is dominated by integration effort, not run-rate — and the model pays for "
        "itself on the conversion lift alone.", 13, INK_SOFT, False)]], line=1.18)

# ============ SLIDE 10 — Prototype snapshots ============
s = slide(); header(s, 10, "Snapshots of the prototype", "It's live and working")
pic_fit(s, "landing.png", Inches(0.7), Inches(2.0), Inches(3.95))
pic_fit(s, "analytics.png", Inches(7.2), Inches(2.0), Inches(3.95))
text(s, Inches(0.7), Inches(6.12), Inches(6.4), Inches(0.4), [[("Landing — the thesis + live metrics.", 11, MUTED, False)]])
text(s, Inches(7.2), Inches(6.12), Inches(5.0), Inches(0.4), [[("Performance — benchmark & guardrails.", 11, MUTED, False)]])

# ============ SLIDE 11 — Performance / benchmarking ============
s = slide(); header(s, 11, "Performance / benchmarking", "Backtested on 1,200 labeled customers")
for i, (k, v, acc) in enumerate([("34%", "top-decile conversion\n(vs 30% target — beaten)", True),
                                 ("4.2×", "lift over the 8%\nblanket-campaign base", False),
                                 ("0.89", "ranking AUC\n(convert vs non-convert)", False),
                                 ("0.76", "income-inference R²\n(MAPE 13%)", False)]):
    x = Inches(0.7 + i*3.0)
    rect(s, x, Inches(2.0), Inches(2.8), Inches(1.7), fill=(EMBER if acc else CARD), line_color=(EMBER if acc else LINE))
    kc = WHITE if acc else FOREST
    vc = RGBColor(0xFF,0xE2,0xD5) if acc else MUTED
    text(s, x, Inches(2.2), Inches(2.8), Inches(0.8), [[(k, 34, kc, True, DISPLAY)]], align=PP_ALIGN.CENTER)
    text(s, x, Inches(3.0), Inches(2.8), Inches(0.65), [[(v, 11, vc, False)]], align=PP_ALIGN.CENTER, line=1.05)
pic_fit(s, "analytics.png", Inches(0.7), Inches(3.95), Inches(2.65))
rect(s, Inches(4.4), Inches(3.95), Inches(8.2), Inches(2.75), fill=CARD, line_color=LINE)
text(s, Inches(4.65), Inches(4.15), Inches(7.7), Inches(0.4), [[("HOW WE MEASURE", 11, FOREST, True, MONO)]])
text(s, Inches(4.65), Inches(4.55), Inches(7.7), Inches(2.0),
     [[("• Lift curve: cumulative conversion working down the ranked queue.", 11.5, INK_SOFT, False)],
      [("• Decile bars: conversions concentrate in the top three deciles.", 11.5, INK_SOFT, False)],
      [("• AUC: rank-quality of convert vs non-convert.", 11.5, INK_SOFT, False)],
      [("• Income R²/MAPE: inferred vs true income.", 11.5, INK_SOFT, False)],
      [("• FOIR: every offer capped ≤ 50%; over-leverage declined.", 11.5, INK_SOFT, False)]], sp_after=7, line=1.08)

# ============ SLIDE 12 — Additional details / future ============
s = slide(); header(s, 12, "Additional details / future development", "Where it goes next")
future = [
    ("Live sandbox integration", "Wire into IDBI sandbox APIs, AA / UPI / GST feeds and real anonymised datasets provided in the prototype phase."),
    ("Reinforcement on outcomes", "Close the loop — every accepted / rejected offer retrains propensity and pitch models."),
    ("MSME & cross-sell", "Extend the same engine to MSME lending and deposit / card cross-sell — it's product-agnostic."),
    ("Bias & fairness audit", "Explainability already in place; add formal fairness testing before production."),
    ("RM mobile + voice", "Push top-decile leads to RM mobile with one-tap call and the AI pitch pre-loaded."),
    ("Consent & compliance", "DPDP-aligned consent ledger and full audit trail on every score and offer."),
]
for i, (t, d) in enumerate(future):
    col = i % 2; row = i // 2
    x = Inches(0.7 + col*6.05); y = Inches(2.0 + row*1.55)
    rect(s, x, y, Inches(5.85), Inches(1.4), fill=CARD, line_color=LINE)
    text(s, x + Inches(0.22), y + Inches(0.16), Inches(5.4), Inches(0.4), [[(t, 14, FOREST, True, DISPLAY)]])
    text(s, x + Inches(0.22), y + Inches(0.55), Inches(5.45), Inches(0.8), [[(d, 12, INK_SOFT, False)]], line=1.1)

# ============ SLIDE 13 — Links ============
s = slide(INK);
bar = s.shapes.add_shape(MSO_SHAPE.RECTANGLE, 0, 0, Inches(0.16), SH)
bar.fill.solid(); bar.fill.fore_color.rgb = FOREST; bar.line.fill.background(); bar.shadow.inherit = False
text(s, Inches(0.7), Inches(0.5), Inches(8), Inches(0.3), [[("LINKS", 11, MUTED, True, MONO)]])
text(s, Inches(0.7), Inches(0.78), Inches(11), Inches(0.8), [[("Explore the prototype", 30, WHITE, True, DISPLAY)]])
links = [
    ("GitHub — Public Repository", "[ paste repo URL ]"),
    ("Demo Video (3 min)", "[ paste video URL ]"),
    ("Final Product — Live App", "[ paste Vercel URL ]"),
]
for i, (t, u) in enumerate(links):
    y = Inches(2.2 + i*1.35)
    rect(s, Inches(0.7), y, Inches(11.9), Inches(1.1), fill=None, line_color=RGBColor(0x24,0x3A,0x33), line_w=1.25)
    text(s, Inches(1.1), y + Inches(0.2), Inches(6), Inches(0.4), [[(t, 16, FOREST_BRIGHT, True, DISPLAY)]])
    text(s, Inches(1.1), y + Inches(0.6), Inches(10.5), Inches(0.4), [[(u, 14, WHITE, False, MONO)]])
text(s, Inches(0.7), Inches(6.9), Inches(11), Inches(0.4),
     [[("ProspectIQ · IDBI Innovate 2026 · Track 02 — synthetic data, no real customers.", 10, MUTED, False)]])

# ============ SLIDE 14 — Closing ============
s = slide(INK)
m = s.shapes.add_shape(MSO_SHAPE.OVAL, Inches(0.9), Inches(2.6), Inches(0.7), Inches(0.7))
m.fill.solid(); m.fill.fore_color.rgb = FOREST; m.line.fill.background(); m.shadow.inherit = False
text(s, Inches(0.9), Inches(3.5), Inches(11.5), Inches(1.2),
     [[("The signal was always there.", 38, WHITE, True, DISPLAY)],
      [("ProspectIQ just reads it.", 38, FOREST_BRIGHT, True, DISPLAY)]], line=1.02)
text(s, Inches(0.9), Inches(5.2), Inches(11), Inches(0.5),
     [[("Thank you  ·  Team [ Your Team Name ]  ·  IDBI Innovate 2026", 14, RGBColor(0xC9,0xD4,0xCF), False)]])

# ============ SLIDE 15 — Appendix / disclaimer ============
s = slide(); header(s, 15, "Appendix", "Notes & disclaimers")
text(s, Inches(0.7), Inches(2.0), Inches(11.9), Inches(4.0),
     [[("Data", 15, FOREST, True, DISPLAY)],
      [("All figures and customers shown are 100% synthetic, generated for this submission. No proprietary, "
        "employer, or real customer data is used. Benchmark metrics come from a reproducible backtest on 1,200 "
        "labeled synthetic customers (seeded generator in the repo).", 13, INK_SOFT, False)],
      [("", 8, INK_SOFT, False)],
      [("Model", 15, FOREST, True, DISPLAY)],
      [("The Prospect Score fuses a propensity model, transaction-narration intent detection, and a capacity / "
        "income-inference model, with SHAP-style reason codes. A FOIR guardrail caps every pre-approved amount so "
        "the debt-to-income ratio stays ≤ 50%.", 13, INK_SOFT, False)],
      [("", 8, INK_SOFT, False)],
      [("Design", 15, FOREST, True, DISPLAY)],
      [("Lender-agnostic by design — a pluggable data adapter lets the same engine point at any bank's first-party "
        "transaction data. Built clean-room for IDBI Innovate 2026, Track 02.", 13, INK_SOFT, False)]], line=1.15)

out = os.path.join(os.path.dirname(__file__), "..", "docs", "ProspectIQ_IDBI_Innovate_2026.pptx")
prs.save(out)
print("saved", os.path.abspath(out), f"({len(prs.slides.__iter__.__self__._sldIdLst)} slides)")
