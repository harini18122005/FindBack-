import assert from 'node:assert/strict';
import { after, before, describe, it } from 'node:test';
import mongoose from 'mongoose';

process.env.NODE_ENV = 'test';

let app;
let connectDB;
let Claim;
let Item;
let server;
let baseUrl;
const createdItemIds = [];

before(async () => {
  ({ connectDB } = await import('../src/config/db.js'));
  ({ default: app } = await import('../src/index.js'));
  ({ default: Claim } = await import('../src/models/Claim.js'));
  ({ default: Item } = await import('../src/models/Item.js'));

  const connected = await connectDB();
  assert.equal(connected, true, 'MongoDB must be running to execute backend tests');
  await new Promise((resolve) => {
    server = app.listen(0, () => {
      const { port } = server.address();
      baseUrl = `http://localhost:${port}/api`;
      resolve();
    });
  });
});

after(async () => {
  if (createdItemIds.length > 0) {
    await Claim.deleteMany({ itemId: { $in: createdItemIds } });
    await Item.deleteMany({ _id: { $in: createdItemIds } });
  }
  server?.closeAllConnections?.();
  await new Promise((resolve) => server.close(resolve));
  await mongoose.disconnect();
});

describe('FindBack End-to-End API Workflows', () => {
  let lostItemId;
  let foundItemId;
  let foundReviewCode;
  let rejectedClaimId;
  let approvedClaimId;

  it('reports health with connected database', async () => {
    const res = await fetch(`${baseUrl}/health`);
    assert.equal(res.status, 200);
    const body = await res.json();
    assert.equal(body.status, 'ok');
    assert.equal(body.database, 'connected');
  });

  it('validates required fields and rejects invalid item submissions', async () => {
    const res = await fetch(`${baseUrl}/items`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ type: 'lost', itemName: '' }),
    });
    assert.equal(res.status, 400);
    const body = await res.json();
    assert.ok(body.error);
  });

  it('creates lost and found items and keeps private details hidden publicly', async () => {
    const lostRes = await fetch(`${baseUrl}/items`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        type: 'lost',
        itemName: 'E2E Blue Laptop Charger',
        category: 'Electronics',
        location: 'Central Library',
        date: '2026-12-02',
        description: 'USB-C 65W charger with blue tape',
        privateDetails: 'SECRET-SERIAL-1122',
      }),
    });
    assert.equal(lostRes.status, 201);
    const lostData = await lostRes.json();
    lostItemId = lostData.item._id;
    createdItemIds.push(lostItemId);
    assert.equal('privateDetails' in lostData.item, false);
    assert.equal('reviewCode' in lostData.item, false);
    assert.ok(lostData.reviewCode);

    const foundRes = await fetch(`${baseUrl}/items`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        type: 'found',
        itemName: 'E2E USB-C Laptop Charger',
        category: 'Electronics',
        location: 'Central Library',
        date: '2026-12-02',
        description: 'Found charger with blue tape near study desk',
        privateDetails: 'SECRET-SERIAL-1122',
      }),
    });
    assert.equal(foundRes.status, 201);
    const foundData = await foundRes.json();
    foundItemId = foundData.item._id;
    foundReviewCode = foundData.reviewCode;
    createdItemIds.push(foundItemId);
  });

  it('supports keyword search, category/location/type filters, and potential matching', async () => {
    const searchRes = await fetch(
      `${baseUrl}/items?type=found&category=Electronics&location=Library&search=Charger`
    );
    assert.equal(searchRes.status, 200);
    const searchData = await searchRes.json();
    assert.ok(searchData.items.some((i) => i._id === foundItemId));
    assert.equal(JSON.stringify(searchData).includes('SECRET-SERIAL-1122'), false);

    const detailRes = await fetch(`${baseUrl}/items/${lostItemId}`);
    assert.equal(detailRes.status, 200);
    const detailData = await detailRes.json();
    assert.ok(detailData.matches.some((m) => m.item._id === foundItemId && m.score >= 40));
    assert.equal(JSON.stringify(detailData).includes('SECRET-SERIAL-1122'), false);
  });

  it('handles claim submission, manual review, rejection, and approval with privacy protection', async () => {
    const badClaim = await fetch(`${baseUrl}/items/${foundItemId}/claims`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ claimantName: 'Missing Fields' }),
    });
    assert.equal(badClaim.status, 400);

    // Mismatching claim must stay Pending (never auto-rejected)
    const claim1Res = await fetch(`${baseUrl}/items/${foundItemId}/claims`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        claimantName: 'Claimant One',
        claimantContact: 'one.private@campus.edu',
        description: 'White sticker on plug',
      }),
    });
    assert.equal(claim1Res.status, 201);
    const claim1Data = await claim1Res.json();
    rejectedClaimId = claim1Data.claim._id;
    assert.equal(claim1Data.claim.status, 'Pending');

    const claim2Res = await fetch(`${baseUrl}/items/${foundItemId}/claims`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        claimantName: 'Claimant Two',
        claimantContact: 'two.private@campus.edu',
        description: 'Serial 1122 with blue tape',
      }),
    });
    assert.equal(claim2Res.status, 201);
    approvedClaimId = (await claim2Res.json()).claim._id;

    // Public item detail must not expose claimantContact
    const publicRes = await fetch(`${baseUrl}/items/${foundItemId}`);
    const publicText = await publicRes.text();
    assert.equal(publicText.includes('one.private@campus.edu'), false);
    assert.equal(publicText.includes('SECRET-SERIAL-1122'), false);

    // Unauthorized review blocked
    const unauth = await fetch(`${baseUrl}/items/${foundItemId}/claims`, {
      headers: { 'x-review-code': 'INVALID' },
    });
    assert.equal(unauth.status, 403);

    // Authorized review shows private details + claims
    const authRes = await fetch(`${baseUrl}/items/${foundItemId}/claims`, {
      headers: { 'x-review-code': foundReviewCode },
    });
    assert.equal(authRes.status, 200);
    const authData = await authRes.json();
    assert.equal(authData.privateDetails, 'SECRET-SERIAL-1122');
    assert.equal(authData.claims.length, 2);

    // Handover blocked before approval
    const earlyHandover = await fetch(`${baseUrl}/items/${foundItemId}/handover`, {
      method: 'POST',
      headers: { 'x-review-code': foundReviewCode },
    });
    assert.equal(earlyHandover.status, 400);

    // Reject claim 1
    const rejRes = await fetch(`${baseUrl}/claims/${rejectedClaimId}`, {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json', 'x-review-code': foundReviewCode },
      body: JSON.stringify({ status: 'Rejected', rejectionReason: 'Details did not match' }),
    });
    assert.equal(rejRes.status, 200);
    assert.equal((await rejRes.json()).claim.status, 'Rejected');

    // Approve claim 2
    const appRes = await fetch(`${baseUrl}/claims/${approvedClaimId}`, {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json', 'x-review-code': foundReviewCode },
      body: JSON.stringify({ status: 'Approved' }),
    });
    assert.equal(appRes.status, 200);
    const appData = await appRes.json();
    assert.equal(appData.claim.status, 'Approved');
    assert.equal(appData.itemStatus, 'claimed');
  });

  it('confirms handover, blocks duplicates, and updates status to Returned', async () => {
    const handoverRes = await fetch(`${baseUrl}/items/${foundItemId}/handover`, {
      method: 'POST',
      headers: { 'x-review-code': foundReviewCode },
    });
    assert.equal(handoverRes.status, 200);
    const handoverData = await handoverRes.json();
    assert.equal(handoverData.item.status, 'returned');
    assert.ok(handoverData.item.returnedAt);

    const dupHandover = await fetch(`${baseUrl}/items/${foundItemId}/handover`, {
      method: 'POST',
      headers: { 'x-review-code': foundReviewCode },
    });
    assert.equal(dupHandover.status, 400);

    const receiptRes = await fetch(`${baseUrl}/claims/${approvedClaimId}/confirm-receipt`, {
      method: 'POST',
    });
    assert.equal(receiptRes.status, 200);
    assert.equal((await receiptRes.json()).item.claimantReceiptConfirmed, true);

    const dupReceipt = await fetch(`${baseUrl}/claims/${approvedClaimId}/confirm-receipt`, {
      method: 'POST',
    });
    assert.equal(dupReceipt.status, 400);
  });
});
