# Korean statement using a non-embedded CID font (UniKS-UCS2-H) — the case that needs pdf.js cMaps.
from reportlab.pdfgen import canvas
from reportlab.pdfbase import pdfmetrics
from reportlab.pdfbase.cidfonts import UnicodeCIDFont
pdfmetrics.registerFont(UnicodeCIDFont("HYSMyeongJo-Medium"))
c = canvas.Canvas("tests/files/korean-cid.pdf", pagesize=(595, 842))
c.setFont("HYSMyeongJo-Medium", 16); c.drawString(60, 790, "거래 내역서")
rows = [["날짜", "적요", "금액"], ["2026-11-01", "커피 원두", "12,500"], ["2026-11-03", "기차표 왕복", "48,000"], ["2026-11-12", "월세", "950,000"]]
c.setFont("HYSMyeongJo-Medium", 10)
for r, row in enumerate(rows):
    for x, cell in zip([60, 170, 420], row):
        c.drawString(x, 720 - r * 22, cell)
c.save()
