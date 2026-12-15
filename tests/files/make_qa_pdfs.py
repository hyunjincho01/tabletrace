# Regression PDFs from the independent QA review. Needs reportlab: python3 tests/files/make_qa_pdfs.py
from reportlab.pdfgen import canvas
D="tests/files/"
# 1. blank: only a rectangle
c=canvas.Canvas(D+"scanned-like.pdf",pagesize=(595,842)); c.rect(100,400,300,200,fill=1); c.save()
# 2. right-aligned numbers, negatives, formula-like + XSS text
c=canvas.Canvas(D+"right-aligned.pdf",pagesize=(595,842))
c.setFont("Helvetica-Bold",14); c.drawString(60,790,"Account activity - November 2026")
c.setFont("Helvetica",10)
rows=[("Date","Description","Debit","Credit","Balance"),
("2026-11-01","Opening balance","","","1,000.00"),
("2026-11-02","Salary","","3,250.00","4,250.00"),
("2026-11-03","Refund adj","-12.50","","4,237.50"),
("2026-11-04","=HYPERLINK(\"http://evil.example\",\"Click\")","5.00","","4,232.50"),
("2026-11-05","@SUM(1+1)","1,234.56","","2,997.94"),
("2026-11-06","+82 10 1234 5678 transfer","20.00","","2,977.94"),
("2026-11-07","<img src=x onerror=alert(1)>","7.00","","2,970.94"),
("2026-11-08","ATM","100.00","","2,870.94")]
for r,row in enumerate(rows):
    y=720-r*20
    c.drawString(60,y,row[0]); c.drawString(140,y,row[1])
    for x,v in zip([400,470,540],row[2:]):
        if v: c.drawRightString(x,y,v)
c.save()
# 3. 3-page statement, header/footer + page numbers, wrapped descriptions, empty cells
c=canvas.Canvas(D+"long-statement.pdf",pagesize=(595,842))
import random; random.seed(1)
n=0
for p in range(3):
    c.setFont("Helvetica-Bold",14); c.drawString(60,800,"Example Bank - Statement")
    c.setFont("Helvetica",8); c.drawString(400,800,"Account 000-1234-5678")
    c.setFont("Helvetica-Bold",10)
    y=740
    for x,h in zip([60,140,380,460,540],["Date","Description","Withdrawal","Deposit","Balance"]):
        (c.drawRightString if x>=380 else c.drawString)(x,y,h)
    c.setFont("Helvetica",10)
    y-=20
    for i in range(12):
        n+=1
        desc=f"Payment {n} to shop"
        c.drawString(60,y,f"2026-11-{n:02d}")
        c.drawString(140,y,desc)
        if i%3==0: c.drawRightString(460,y,f"{n*10}.00")
        else: c.drawRightString(380,y,f"{n*3}.25")
        c.drawRightString(540,y,f"{5000-n*7}.00")
        if i%4==1:
            y-=12; c.drawString(140,y,"(continued: card ending 4321, Seoul)")
        y-=20
    c.setFont("Helvetica",8); c.drawCentredString(297,30,f"Page {p+1} of 3"); c.drawString(60,30,"Confidential")
    c.showPage()
c.save()
from reportlab.pdfgen import canvas
c=canvas.Canvas("/tmp/qa-work/pdfs/wrapped-varied.pdf",pagesize=(595,842))
c.setFont("Helvetica",10)
rows=[("Date","Description","Amount"),("2026-11-01","Coffee",("12.50")),("2026-11-02","Hotel booking for the",("320.00")),(None,"annual conference",None),
("2026-11-03","Taxi","18.00"),("2026-11-04","Office chair, delivered",("210.00")),(None,"to Seongnam branch",None),("2026-11-05","Lunch","9.00"),("2026-11-06","Books","44.00"),("2026-11-07","Parking","5.00")]
y=720
for r in rows:
    if r[0]: c.drawString(60,y,r[0])
    c.drawString(150,y,r[1])
    if r[2]: c.drawRightString(450,y,r[2])
    y-=16
c.save()
from reportlab.pdfgen import canvas
D="tests/files/"
# two separate tables on one page
c=canvas.Canvas(D+"two-tables.pdf",pagesize=(595,842)); c.setFont("Helvetica-Bold",14); c.drawString(60,800,"Quarterly report")
c.setFont("Helvetica",10)
c.drawString(60,770,"Table 1. Sales by region")
for r,row in enumerate([("Region","Q1","Q2"),("North","120","130"),("South","98","101"),("East","77","80")]):
    c.drawString(60,750-r*16,row[0]); c.drawRightString(250,750-r*16,row[1]); c.drawRightString(330,750-r*16,row[2])
c.drawString(60,640,"The figures above are unaudited and may change in the final report next quarter.")
c.drawString(60,560,"Table 2. Staff by team")
for r,row in enumerate([("Team","Head","Count","Site"),("Sales","Kim","12","Seoul"),("Ops","Lee","8","Busan"),("R&D","Park","20","Pangyo"),("HR","Choi","3","Seoul"),("IT","Jung","9","Seoul")]):
    for x,v in zip([60,160,260,340],row): c.drawString(x,540-r*16,v)
c.drawCentredString(297,30,"Page 1"); c.save()
# table only content
c=canvas.Canvas(D+"table-only.pdf",pagesize=(595,842)); c.setFont("Helvetica",10)
for r,row in enumerate([("Code","Item","Qty","Price")]+[(f"A{i:03d}",f"Item {i}",str(i*3),f"{i*1.5:.2f}") for i in range(1,21)]):
    for x,v in zip([60,140,300,400],row): c.drawString(x,780-r*16,v)
c.save()
# 2-row table with title
c=canvas.Canvas(D+"two-rows.pdf",pagesize=(595,842)); c.setFont("Helvetica-Bold",14); c.drawString(60,790,"Receipt")
c.setFont("Helvetica",10)
for r,row in enumerate([("Item","Amount"),("Annual fee","120.00")]):
    c.drawString(60,740-r*18,row[0]); c.drawRightString(300,740-r*18,row[1])
c.drawString(60,680,"Thank you for your payment."); c.save()
