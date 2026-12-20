# 17: Receipt-assisted submission

**What to build:** A User optionally takes or uploads a receipt photo when submitting. They are reminded to cover card numbers; the image is made smaller and stored in a private bucket. PaddleOCR reads it in the browser and pre-fills the Store, date and lines. The User ticks the lines to submit, corrects any value, picks a Product by search or chooses "new Product", and each ticked line becomes its own Submission item linked to the receipt. The Admin sees the receipt image while reviewing. Once every item from the receipt is decided, the image is deleted. If OCR fails, the User can type everything.

**Blocked by:** 06 (OCR spike), 15 (Submit a new Product, plus Admin create-or-link)

**Status:** done on branch `feature/receipt-submission` (tested on 2026-12-20; not committed yet). The module that reads the receipt lines was moved here from ticket 18.

- [x] A Receipt submission table exists (User, Store, date, image path)
- [x] A private Storage bucket: only the submitter and Admins can read an image
- [x] The image is shrunk before upload and the card-number reminder is shown
- [x] OCR pre-fills values; every value can be corrected; uncertain values are marked
- [x] The photo is shrunk to 1500 px for OCR (PP-OCRv6 small); while it reads, a message says it can take up to 2 minutes on a phone, and the User can keep typing
- [x] Each ticked line creates a Submission item; items are approved or rejected one by one
- [x] Lines for Listings with a scraped price are marked "already covered by online price" and cannot be submitted
- [x] The image is deleted once all its items are decided; the data stays
- [x] RLS and Storage rules added to the checklist
- [ ] Manual test checklist included in the pull request
