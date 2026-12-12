# 17: Receipt-assisted submission

**What to build:** A User optionally takes or uploads a receipt photo when submitting. They are reminded to cover card numbers; the image is made smaller and stored in a private bucket. PaddleOCR reads it in the browser and pre-fills the Store, date and lines. The User ticks the lines to submit, corrects any value, picks a Product by search or chooses "new Product", and each ticked line becomes its own Submission item linked to the receipt. The Admin sees the receipt image while reviewing. Once every item from the receipt is decided, the image is deleted. If OCR fails, the User can type everything.

**Blocked by:** 06 (OCR spike), 15 (Submit a new Product, plus Admin create-or-link)

**Status:** ready-for-agent

- [ ] A Receipt submission table exists (User, Store, date, image path)
- [ ] A private Storage bucket: only the submitter and Admins can read an image
- [ ] The image is shrunk before upload and the card-number reminder is shown
- [ ] OCR pre-fills values; every value can be corrected; uncertain values are marked
- [ ] The photo is shrunk to 1500 px for OCR (PP-OCRv6 small); while it reads, a message says it can take up to 2 minutes on a phone, and the User can keep typing
- [ ] Each ticked line creates a Submission item; items are approved or rejected one by one
- [ ] Lines for Listings with a scraped price are marked "already covered by online price" and cannot be submitted
- [ ] The image is deleted once all its items are decided; the data stays
- [ ] RLS and Storage rules added to the checklist
- [ ] Manual test checklist included in the pull request
