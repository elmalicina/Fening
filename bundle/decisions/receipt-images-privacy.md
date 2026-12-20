---
type: Decision
title: Receipt images are private and deleted after review
description: Receipt photos go to a private Storage bucket and are removed once every item is decided.
source: ["team decision, 2026-12-07", "ticket 17, 2026-12-20"]
verified: 2026-12-20
timestamp: 2026-12-20
tags: [privacy, supabase, receipts, decision]
---
# Receipt images

- Receipts are optional evidence for price submissions. They are not used for expense tracking.
- Images are stored in a **private** Supabase Storage bucket. Only the submitter and Admins can read them.
- An image is deleted once the Admin has decided every item from that receipt. Decisions and approved prices stay.
- The upload screen tells users to cover card numbers. The image is made smaller before upload.
- OCR runs in the browser (PaddleOCR, see [OCR engine](ocr-engine.md)), so no third party reads the image.
- Built in ticket 17: see [receipt submissions](receipt-submissions.md).

**Why:** receipts can show card digits, loyalty ids, times and purchases. Keep only what review needs.
