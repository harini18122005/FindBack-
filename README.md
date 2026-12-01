# FindBack – Smart Campus Lost & Found Recovery Platform

## Project Overview

**FindBack** is a centralized campus lost-and-found recovery platform designed to connect students who lose their belongings with students or campus staff who find them. The platform aims to replace scattered informal channels with a structured, transparent, and easy-to-use recovery workflow.

> **Note:** This repository is currently in the initial documentation and planning phase. No application features have been implemented yet; all features and technologies listed below represent the planned MVP design.

---

## Problem Statement

Students frequently lose everyday belongings on campus, including ID cards, wallets, water bottles, books, and electronic accessories. Currently, recovery relies heavily on WhatsApp groups, word of mouth, and manual enquiries across campus offices. These methods are scattered, inconsistent, and time-consuming. Furthermore, there is no centralized and reliable process to connect item owners with finders or systematically review ownership claims.

---

## Proposed Solution

FindBack is planned as a dedicated web platform where campus members can:

- Report lost or found items with structured details.
- Browse and filter active listings across campus locations and categories.
- Discover potential matches between lost and found reports.
- Submit and review ownership claims in a privacy-conscious manner.
- Track the recovery and handover status until the item is returned to its rightful owner.

---

## Key Features – Planned MVP

All features listed below are **Planned MVP Features** (not yet implemented):

- **Report Lost Items:** Allow users to submit structured details about misplaced belongings, including category, approximate location, and date/time.
- **Report Found Items:** Enable finders to log items discovered on campus so owners can locate them easily.
- **Browse and Search Listings:** Provide a unified feed with keyword search across reported lost and found items.
- **Category and Location Filters:** Let users narrow down listings by item type (e.g., ID cards, electronics, books) and campus zones.
- **Potential Item Matching:** Surface likely matches between lost and found reports based on shared attributes.
- **Ownership Claim Submission:** Allow owners to submit a claim with supporting proof or identifying details.
- **Finder Review of Claims:** Give finders a clear view to inspect submitted claims and coordinate verification.
- **Return and Handover Status Tracking:** Track item progress from reported to claimed, handed over, and returned.

---

## Privacy and Verification

Protecting user privacy and ensuring fair ownership verification are core design principles of FindBack:

- **No Public Exposure of Private Details:** Private identifying details (such as specific ID numbers, serial numbers, or personal marks) will not be displayed publicly on item listings.
- **Supporting Verification Information:** Private details may be used internally as supporting information during potential matching and claim review.
- **Human-Centered Review:** A mismatch in automated or initial details must not automatically reject a claim; manual review by the finder and physical verification during handover will always remain possible.

---

## Target Users

- **College Students**
- **Faculty Members**
- **Campus Staff**

---

## Technology Stack – Planned

- **Frontend:** React.js, Vite
- **Styling:** Tailwind CSS
- **Backend:** Node.js, Express.js
- **Database:** MongoDB
- **Version Control:** Git and GitHub

---

## User Workflow

The planned end-to-end recovery flow follows these steps:

```text
Report Lost/Found → Browse Listings → Find Potential Match → Submit Claim → Finder Reviews Claim → Confirm Handover → Mark as Returned
```

1. **Report Lost/Found:** A student or staff member logs a lost or found item on the platform.
2. **Browse Listings:** Users search and filter existing reports by category and campus location.
3. **Find Potential Match:** Potential matches are identified between lost and found entries.
4. **Submit Claim:** The owner submits an ownership claim with supporting verification details.
5. **Finder Reviews Claim:** The finder reviews the claim details and coordinates verification.
6. **Confirm Handover:** Both parties complete physical verification and confirm the handover.
7. **Mark as Returned:** The listing status is updated to returned, closing the recovery cycle.

---

## Expected Impact

- **Faster Recovery:** Significantly reduce the time and effort needed to locate lost belongings on campus.
- **Better Campus Coordination:** Provide a single trusted space for students, faculty, and staff instead of fragmented group chats.
- **Structured & Reliable Process:** Establish a clear, privacy-aware workflow for verifying ownership and tracking item returns.

---



## Future Enhancements

- **Optional Notifications:** Alerts when potential item matches or claim updates occur.
- **Improved Matching:** Smarter matching logic to surface relevant lost-and-found pairs more accurately.
- **Admin Dashboard:** Administrative tools for campus coordinators to oversee listings, resolve disputes, and monitor recovery metrics.

---

